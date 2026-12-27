/**
 * Proves that nothing is counted, praised or kept while nobody is in the picture. The stand-in camera of
 * Chromium shows a green pattern with a shape that goes round, about as fast as compressions.
 * Start the site first, then: npm run check:nobody -- http://localhost:3100 [some of the lessons, or together]
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
/** Milliseconds in front of the pattern once the model looks, and after how many of them the screen must have said that it sees nobody. */
const WATCHED = 18000;
const SAID = 5000;
const only = process.argv.slice(3);
const wanted = (name) => !only.length || only.includes(name);
const LESSONS = ["cardiac-arrest", "child-compressions", "baby-compressions", "defibrillator", "bleeding", "back-blows"].filter(wanted);
const browser = await chromium.launch({
  args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const failed = [];
const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ["camera"] });
// A busy computer draws the scene of a lesson slowly, and a button is pressed only when it stands still.
context.setDefaultTimeout(90000);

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
    // The test camera itself ends now and then. Only the screen tells that apart from a fault of the page.
    const screen = await page.evaluate(() => (document.querySelector("main [role=alert]") ?? document.querySelector("main"))?.innerText.replace(/\s+/g, " ").slice(0, 160)).catch(() => "");
    faults.push(`${error.message.replace(/\s+/g, " ").slice(0, 120)}, and the screen says: ${screen}`);
  }
  console.log(`${faults.length ? "FAIL" : "ok  "} ${lesson}${faults.length ? `: ${faults.join(", ")}` : ""}`);
  if (faults.length) failed.push(lesson);
  await page.close();
}

// A round with several people: the same, and every push would be a line in the strip below.
if (wanted("together")) {
  const page = await context.newPage();
  const faults = [];
  try {
    await page.goto(`${base}/together/round`);
    for (const name of ["Ann", "Ben"]) {
      await page.locator("form input").fill(name);
      await page.locator("form button[type=submit]").click();
    }
    await page.getByRole("button", { name: "Begin with the camera" }).click();
    await page.getByRole("button", { name: "Go", exact: true }).click();
    await page.waitForTimeout(WATCHED);
    const pushes = await page.locator("i[style*='--at']").count();
    if (pushes) faults.push(`${pushes} counted`);
  } catch (error) {
    faults.push(error.message.replace(/\s+/g, " ").slice(0, 220));
  }
  console.log(`${faults.length ? "FAIL" : "ok  "} together${faults.length ? `: ${faults.join(", ")}` : ""}`);
  if (faults.length) failed.push("together");
  await page.close();
}

// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(failed.length ? `Failed: ${failed.join(", ")}` : "Nobody was there, and nothing was counted or kept.");
process.exit(failed.length ? 1 : 0);
