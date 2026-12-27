/**
 * Proves that nothing is counted, praised or kept while nobody is in the picture. The stand-in camera of
 * Chromium shows a green pattern with a shape that goes round, about as fast as compressions.
 * Start the site first, then: npm run check:nobody -- http://localhost:3100
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
/** Milliseconds in front of the pattern once the model looks, and after how many of them the screen must have said that it sees nobody. */
const WATCHED = Number(process.argv[3] ?? 18000);
const SAID = 5000;
const LESSONS = ["cardiac-arrest", "child-compressions", "baby-compressions", "defibrillator", "bleeding", "back-blows"];
const browser = await chromium.launch({
  args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const failed = [];
const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ["camera"] });

for (const lesson of LESSONS) {
  const page = await context.newPage();
  const faults = [];
  try {
    await page.goto(`${base}/lessons/${lesson}`);
    await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
    await page.locator("main ~ nav ol button").last().click();
    await page.getByRole("button", { name: "Use the camera" }).click();
    // While the model is on its way, a sheet lies over the picture. On a busy computer that takes a while.
    await page.locator("main figure h2").waitFor({ timeout: 10000 }).catch(() => undefined);
    await page.locator("main figure h2").waitFor({ state: "detached", timeout: 90000 });
    const pressed = Date.now();
    let most = 0;
    let told = null;
    let praise = "";
    while (Date.now() - pressed < WATCHED) {
      const now = await page.evaluate(() => {
        const line = document.querySelector("main figure p[data-on]");
        return {
          number: Number(document.querySelector("main :has(> figure) ~ div strong")?.textContent ?? 0),
          says: line?.textContent ?? "",
          trouble: !!line?.hasAttribute("data-trouble"),
        };
      });
      most = Math.max(most, now.number);
      if (now.trouble) told ??= Date.now() - pressed;
      if (/good|keep/i.test(now.says)) praise = now.says;
      await page.waitForTimeout(250);
    }
    if (most) faults.push(`${most} counted`);
    if (praise) faults.push(`it said "${praise}"`);
    if (told === null || told > SAID) faults.push("it did not say that it sees nobody");
    if (await page.getByRole("button", { name: "Finish" }).isVisible()) faults.push("it could be finished");
    await page.getByRole("button", { name: "Turn the camera off" }).click();
    await page.waitForTimeout(500);
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("handfirst.runs.2") ?? "[]").length);
    if (kept) faults.push(`${kept} runs were kept`);
  } catch (error) {
    faults.push(error.message.split("\n")[0]);
  }
  console.log(`${faults.length ? "FAIL" : "ok  "} ${lesson}${faults.length ? `: ${faults.join(", ")}` : ""}`);
  if (faults.length) failed.push(lesson);
  await page.close();
}

// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(failed.length ? `Failed: ${failed.join(", ")}` : "Nobody was there, and nothing was counted or kept.");
process.exit(failed.length ? 1 : 0);
