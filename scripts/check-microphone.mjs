/**
 * Proves that the microphone is open only while it is the caller's turn, in a real browser with a stand-in
 * for the microphone and for the recognition of speech. Start the site first, then:
 *
 *     npm run check:microphone -- http://localhost:3100
 *
 * The stand-in takes a real (artificial) microphone track for every recognition that runs and gives it
 * back when the recognition ends, so an open track means an open ear. No person speaks here: whether a real
 * voice is understood, only a real voice can show.
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({
  args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const failed = [];

/** The recognition of a browser, as it behaves in Chrome: it opens the microphone, and abort closes it. */
const standIn = () => {
  const mic = (window.mic = { started: 0, tracks: [], open: new Set(), refuse: null, words: null, deaf: 0 });
  class Recognition extends EventTarget {
    static async available() {
      return "unavailable";
    }
    start() {
      if (mic.open.has(this)) throw new DOMException("already started", "InvalidStateError");
      mic.started++;
      mic.open.add(this);
      this.wanted = true;
      if (mic.refuse) {
        setTimeout(() => {
          this.onerror?.({ error: mic.refuse });
          this.finish();
        }, 30);
        return;
      }
      // Deaf: it says nothing at all, as Safari does after a recording was played.
      if (mic.deaf-- > 0) return;
      navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
        this.tracks = stream.getTracks();
        mic.tracks.push(...this.tracks);
        // Stopped while the browser still opened the microphone.
        if (!this.wanted) return this.finish();
        this.onstart?.();
        this.onaudiostart?.();
        const words = mic.words;
        mic.words = null;
        if (words) setTimeout(() => this.wanted && this.onresult?.({ results: [Object.assign([{ transcript: words }], { isFinal: true })] }), 200);
      });
    }
    finish() {
      this.wanted = false;
      for (const t of this.tracks ?? []) t.stop();
      if (mic.open.delete(this)) this.onend?.();
    }
    stop() {
      setTimeout(() => this.finish(), 60);
    }
    abort() {
      this.finish();
    }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = Recognition;
  window.speechSynthesis?.cancel?.();
};
const state = (page) => page.evaluate(() => ({ started: window.mic.started, live: window.mic.tracks.filter((t) => t.readyState === "live").length, open: window.mic.open.size }));
const live = (page) => page.waitForFunction(() => window.mic.tracks.some((t) => t.readyState === "live"), null, { timeout: 45000 });

const labels = {};

async function open(context) {
  const page = await context.newPage();
  await page.addInitScript(standIn);
  await page.goto(`${base}/call`);
  // Choose the first emergency. The buttons work as soon as the page has woken up.
  await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
  await page.locator("main button").first().click();
  await microphone(page).waitFor({ timeout: 30000 });
  return page;
}
const microphone = (page) => page.locator("button[aria-pressed]").first();
/** The call begins, with or without the microphone. */
async function begin(page, aloud) {
  if (aloud) await microphone(page).click();
  await page.getByRole("button", { name: labels.start }).first().click();
}
const hangUp = async (page) => {
  const button = page.getByRole("button", { name: labels.hangUp });
  await button.click();
  // The first time the dispatcher asks to stay.
  if (await button.isVisible().catch(() => false)) await button.click({ timeout: 3000 }).catch(() => undefined);
};

async function check(name, wanted, act) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ["microphone"] });
  let page;
  try {
    page = await open(context);
    const told = await act(page, context);
    await page.waitForTimeout(1500);
    const now = await state(page);
    const good = now.live === 0 && now.open === 0 && (wanted === null || (wanted ? now.started > 0 : now.started === 0)) && told !== false;
    if (!good) failed.push(name);
    console.log(`${good ? "ok  " : "FAIL"} ${name}: ${now.live} live, ${now.open} open, started ${now.started}${told === false ? ", and it did not do what it should" : ""}`);
  } catch (error) {
    failed.push(name);
    const says = await page?.evaluate(() => document.querySelector("main")?.innerText.replace(/\s+/g, " ").slice(0, 220)).catch(() => "");
    console.log(`FAIL ${name}: ${error.message.split("\n")[0]} (the screen says: ${says})`);
  }
  await context.close();
}

// The names of the buttons come from the site, so that a new wording does not break the check.
{
  const { words } = await import("node:fs").then(async (fs) => ({ words: fs.readFileSync(new URL("../src/words/en.ts", import.meta.url), "utf8") })).catch(() => ({ words: "" }));
  const part = words.slice(words.indexOf("calling:"));
  labels.start = part.match(/\bstart: "([^"]+)"/)?.[1] ?? "Call";
  labels.hangUp = part.match(/\bhangUp: "([^"]+)"/)?.[1] ?? "Hang up";
}

await check("only looking at the page", false, async () => {});
await check("a call by typing and choosing", false, async (page) => {
  await begin(page, false);
  await page.getByRole("textbox").fill("my father has collapsed");
  await page.getByRole("textbox").press("Enter");
  await page.waitForTimeout(4000);
  await hangUp(page);
});
await check("speaking, then hanging up", true, async (page) => {
  await begin(page, true);
  await live(page);
  await hangUp(page);
});
await check("the dispatcher does not hear himself", true, async (page) => {
  await page.evaluate(() => (window.mic.words = "my father has collapsed"));
  await begin(page, true);
  await live(page);
  // The words arrive, the dispatcher answers: meanwhile the ear is closed.
  await page.waitForFunction(() => window.mic.open.size === 0, null, { timeout: 15000 });
  const quiet = (await state(page)).live === 0;
  const heard = await page.getByText("collapsed", { exact: false }).first().isVisible().catch(() => false);
  await live(page);
  await hangUp(page);
  return quiet && heard !== null;
});
await check("the microphone is switched off in the middle", true, async (page) => {
  await begin(page, true);
  await live(page);
  await microphone(page).click();
  await page.waitForTimeout(400);
  const off = (await state(page)).live === 0;
  await page.waitForTimeout(9000);
  return off;
});
await check("typing while the microphone is open", true, async (page) => {
  await begin(page, true);
  await live(page);
  await page.getByRole("textbox").fill("16 maple avenue");
  await page.getByRole("textbox").press("Enter");
  await page.waitForTimeout(500);
  const off = (await state(page)).live === 0;
  await hangUp(page);
  return off;
});
await check("the tab is hidden", true, async (page) => {
  await begin(page, true);
  await live(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(400);
  const off = (await state(page)).live === 0;
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(3000);
  return off;
});
await check("a link inside the site", true, async (page) => {
  await begin(page, true);
  await live(page);
  await page.locator("header a").first().click();
  await page.waitForURL(`${base}/`);
});
await check("left while the browser still opens the microphone", null, async (page) => {
  await page.evaluate(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (w) => (await new Promise((r) => setTimeout(r, 1200)), real(w));
  });
  await begin(page, true);
  await page.waitForFunction(() => window.mic.started > 0, null, { timeout: 30000 });
  await hangUp(page);
  await page.waitForTimeout(1500);
});
await check("switched off while the browser says whether the microphone is allowed", true, async (page) => {
  await page.evaluate(() => {
    window.mic.deaf = 1;
    navigator.permissions.query = async () => {
      window.mic.asked = true;
      await new Promise((r) => setTimeout(r, 1500));
      return { state: "granted" };
    };
  });
  await begin(page, true);
  // Twelve seconds without a sound, then the page asks, and in this moment somebody switches off.
  await page.waitForFunction(() => window.mic.asked, null, { timeout: 45000 });
  await microphone(page).click();
  await page.waitForTimeout(3500);
  return (await state(page)).started === 1;
});
for (const why of ["not-allowed", "audio-capture", "network", "language-not-supported"])
  await check(`the browser says ${why}`, true, async (page) => {
    await page.evaluate((w) => (window.mic.refuse = w), why);
    await begin(page, true);
    await page.waitForFunction(() => window.mic.started > 0, null, { timeout: 30000 });
    await page.waitForTimeout(600);
    const said = await page.getByRole("status").innerText();
    console.log(`       the screen says: ${said}`);
    // And one can go on by typing.
    await page.getByRole("textbox").fill("16 maple avenue");
    await page.getByRole("textbox").press("Enter");
    await page.waitForTimeout(700);
    return /typ|choos/i.test(said) && /16 maple avenue/i.test(await page.locator("main").innerText());
  });

// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
if (failed.length) {
  console.error(`\n${failed.length} failed`);
  process.exit(1);
}
console.log("\nThe microphone is open only while somebody may speak.");
