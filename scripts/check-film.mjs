/**
 * Plays a film to the camera of the finished site and expects its compressions to be counted, the camera
 * to go off when the practice is finished, and to go on again only after a press on "Once more".
 *
 *   npm run check:film -- <film.mjpeg> [address] [least number of pushes]
 *
 * The film stays outside the repository. It has to be a .mjpeg or .y4m with one person who pushes, for example:
 *   ffmpeg -i film.webm -vf scale=640:-2,fps=25 -an -c:v mjpeg -q:v 5 film.mjpeg
 */
import path from "node:path";
import { chromium } from "playwright-core";

const [film, base = "http://localhost:3100", least = "15"] = process.argv.slice(2);
if (!film) {
  console.log("Which film? npm run check:film -- <film.mjpeg> [address] [least number of pushes]");
  process.exit(2);
}
const browser = await chromium.launch({
  args: [
    "--mute-audio",
    "--use-angle=d3d11",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    `--use-file-for-fake-video-capture=${path.resolve(film)}`,
  ],
});
const context = await browser.newContext({ viewport: { width: 1536, height: 760 }, permissions: ["camera"] });
const page = await context.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message));
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 300)));
await page.addInitScript(() => {
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.camera = { asked: 0, tracks: [] };
  navigator.mediaDevices.getUserMedia = async (wish) => {
    window.camera.asked++;
    const stream = await real(wish);
    window.camera.tracks.push(...stream.getTracks());
    return stream;
  };
});
const live = () => page.evaluate(() => window.camera.tracks.filter((t) => t.readyState === "live").length);
const faults = [];
const expect = (good, what) => {
  console.log(`${good ? "ok  " : "FAIL"} ${what}`);
  if (!good) faults.push(what);
};

await page.goto(`${base}/lessons/cardiac-arrest`);
await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
await page.locator("main ~ nav ol button").last().click();
await page.getByRole("button", { name: "Use the camera" }).click();
const pressed = Date.now();

// What the screen says, second by second, so that a failure can be understood.
let count = 0;
let first = null;
let said = "";
while (Date.now() - pressed < 60000 && count < Number(least)) {
  await page.waitForTimeout(250);
  const now = await page.evaluate(() => ({
    count: Number(document.querySelector("main :has(> figure) ~ div strong")?.textContent ?? 0),
    says: document.querySelector("main figure p[data-on]")?.textContent ?? document.querySelector("main figure h2")?.textContent ?? "",
  }));
  if (now.says !== said || (now.count && first === null)) console.log(`${((Date.now() - pressed) / 1000).toFixed(1).padStart(6)} s  ${String(now.count).padStart(3)}  ${now.says}`);
  said = now.says;
  count = Math.max(count, now.count);
  if (now.count && first === null) first = (Date.now() - pressed) / 1000;
}
expect(count >= Number(least), `${count} pushes counted, the first after ${first?.toFixed(1) ?? "–"} s, at least ${least} expected`);
expect((await live()) === 1, "the camera is on while the practice runs");
const finish = page.getByRole("button", { name: "Finish" });
if (await finish.isVisible()) {
  await finish.click();
  await page.waitForTimeout(700);
  expect((await live()) === 0, "it is off after Finish");
  await page.waitForTimeout(2000);
  expect((await live()) === 0, "it stays off while the result stands");
  await page.getByRole("button", { name: "Once more" }).click();
  await page.waitForFunction(() => window.camera.asked === 2, null, { timeout: 5000 });
  await page.waitForTimeout(1500);
  expect((await live()) === 1, "a press on Once more turns it on again");
  await page.getByRole("button", { name: "Turn the camera off" }).click();
  await page.waitForTimeout(700);
  expect((await live()) === 0, "it is off after Turn the camera off");
} else expect(false, "the practice could be finished");
// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
process.exit(faults.length ? 1 : 0);
