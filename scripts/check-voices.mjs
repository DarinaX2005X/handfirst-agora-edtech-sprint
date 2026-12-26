/**
 * Proves in a real browser, without a sound from the loudspeakers, that the recordings play: that somebody
 * on the left is heard on the left, far away means quiet, a changed sentence stays silent, and everybody
 * falls silent when told to. Then it looks whether every file of the lists is there.
 *
 *     npm run check:voices
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = new URL("..", import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const failed = [];
const say = (good, what) => {
  if (!good) failed.push(what);
  console.log(`${good ? "ok  " : "FAIL"} ${what}`);
};

const lists = Object.fromEntries(["en", "vi"].map((lang) => [lang, JSON.parse(read(`public/voice/${lang}.json`))]));
for (const [lang, list] of Object.entries(lists)) {
  const files = new Set(Object.values(list).map(([id]) => id));
  const missing = [...files].filter((id) => !existsSync(new URL(`public/voice/${lang}/${id}.mp3`, root)));
  const size = [...files].filter((id) => !missing.includes(id)).reduce((n, id) => n + statSync(new URL(`public/voice/${lang}/${id}.mp3`, root)).size, 0);
  say(!missing.length, `${lang}: ${Object.keys(list).length} lines in ${files.size} files, ${(size / 1e6).toFixed(1)} MB, ${missing.length} missing`);
}

const { outputFiles } = await build({ entryPoints: [new URL("src/voice/index.ts", root).pathname.replace(/^\/(\w:)/, "$1")], bundle: true, write: false, format: "iife", globalName: "V", alias: { "@": new URL("src", root).pathname.replace(/^\/(\w:)/, "$1") } });
const browser = await chromium.launch({ args: ["--mute-audio"] });
const page = await browser.newPage();
await page.route("**/*", (route) => {
  const { pathname } = new URL(route.request().url());
  if (pathname === "/") return route.fulfill({ contentType: "text/html", body: "<button>start</button>" });
  const file = new URL(`public${pathname}`, root);
  return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: pathname.endsWith("json") ? "application/json" : "audio/mpeg" }) : route.fulfill({ status: 404 });
});
// Everything that would go to the loudspeakers goes through here, and both sides are measured.
await page.addInitScript(() => {
  const Real = window.AudioContext;
  window.AudioContext = class extends Real {
    constructor() {
      super();
      const split = new ChannelSplitterNode(this, { numberOfOutputs: 2 });
      this.tap = new GainNode(this, { channelCount: 2, channelCountMode: "explicit" });
      this.tap.connect(split);
      this.tap.connect(super.destination);
      window.ears = [0, 1].map((side) => {
        const a = new AnalyserNode(this, { fftSize: 2048 });
        split.connect(a, side);
        return a;
      });
    }
    get destination() {
      return this.tap ?? super.destination;
    }
  };
  /** The mean loudness of both sides over some time. */
  window.level = async (ms) => {
    const sum = [0, 0];
    let n = 0;
    const end = performance.now() + ms;
    while (performance.now() < end) {
      window.ears.forEach((a, i) => {
        const d = new Float32Array(a.fftSize);
        a.getFloatTimeDomainData(d);
        sum[i] += d.reduce((s, x) => s + x * x, 0) / d.length;
      });
      n++;
      await new Promise((r) => setTimeout(r, 30));
    }
    return sum.map((s) => Math.sqrt(s / n));
  };
});
await page.goto("http://voices.test/");
await page.addScriptTag({ content: outputFiles[0].text });

const key = process.argv[2] ?? "shout/give-water";
const { SHOUTS } = await (async () => {
  const { outputFiles: o } = await build({ stdin: { contents: 'export { SHOUTS } from "@/lessons/rules"', resolveDir: new URL(".", root).pathname.replace(/^\/(\w:)/, "$1"), loader: "ts" }, bundle: true, write: false, format: "esm", alias: { "@": new URL("src", root).pathname.replace(/^\/(\w:)/, "$1") } });
  return import(`data:text/javascript;base64,${Buffer.from(o[0].contents).toString("base64")}`);
})();
const text = SHOUTS.find((s) => `shout/${s.id}` === key).shout;

for (const lang of ["en", "vi"]) {
  if (!lists[lang][key]) {
    say(false, `${lang}: ${key} has a recording`);
    continue;
  }
  await page.evaluate(([t, l]) => V.crowd().ready([t], l), [text, lang]);
  const early = await page.evaluate(([t, l]) => V.crowd().say("a", t, l, { x: 0, z: 0 }), [text, lang]);
  if (lang === "en") say(early === null, "before the first click nothing pretends to speak");
  await page.getByRole("button").click();
  await page.evaluate(() => V.crowd().unlock());
  await page.waitForTimeout(300);
  const from = async (at, words = text) =>
    page.evaluate(
      async ([t, l, spot]) => {
        // The player stands in the middle and looks along z. Seen from above, with y up, left is +x.
        V.crowd().hear({ x: 0, z: 0 }, { x: 0, z: 1 });
        const s = V.crowd().say("a", t, l, spot);
        if (!s) return null;
        const sides = await window.level(900);
        V.crowd().hush();
        const whole = await s.done;
        await new Promise((r) => setTimeout(r, 200));
        return { sides, whole, after: await window.level(200), ms: s.ms };
      },
      [words, lang, at],
    );
  const left = await from({ x: 3, z: 0.01 });
  const right = await from({ x: -3, z: 0.01 });
  const near = await from({ x: 0, z: 1.5 });
  const far = await from({ x: 0, z: 14 });
  const sum = (r) => Math.hypot(...r.sides);
  say(left.sides[0] > 3 * left.sides[1] && right.sides[1] > 3 * right.sides[0], `${lang}: left ${left.sides.map((x) => x.toFixed(3))}, right ${right.sides.map((x) => x.toFixed(3))}`);
  say(sum(near) > 2.5 * sum(far) && sum(far) > 0.002, `${lang}: near ${sum(near).toFixed(3)}, fourteen metres away ${sum(far).toFixed(3)}`);
  say(left.whole === false && Math.hypot(...left.after) < 0.001, `${lang}: silent as soon as it is told`);
  say((await from({ x: 0, z: 1 }, { en: `${text.en} Now!`, vi: `${text.vi} Nha!` })) === null, `${lang}: a changed sentence stays silent`);
}
await browser.close();
if (failed.length) {
  console.error(`\n${failed.length} failed`);
  process.exit(1);
}
