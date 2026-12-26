/**
 * Proves that the way back in the browser shows the page one left, at the place where one left it, with what was
 * chosen there: from a lesson, the call and the game to the first page, from a lesson to all lessons, and from the
 * call back into a lesson, on a laptop and on a phone.
 *
 *   node scripts/check-back.mjs [address]
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({ args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
let faults = 0;
const expect = (good, what) => {
  if (!good) faults++;
  console.log(`${good ? "ok  " : "FAIL"} ${what}`);
};
const open = (page) => page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 90000 }).then(() => page.waitForTimeout(500));
const at = (page) =>
  page.evaluate(() => ({ y: Math.round(scrollY), path: location.pathname + location.hash, h1: document.querySelector("h1")?.textContent, skill: document.querySelector("#skills [role=tab][aria-selected=true]")?.id }));

/** Goes on by a press on a link, comes back, and compares what stands there with what one left. */
async function there(page, what, link, sign) {
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const before = await at(page);
  await link.click();
  await page.waitForFunction((h1) => document.querySelector("h1")?.textContent !== h1, before.h1, { timeout: 60000 });
  await page.waitForTimeout(700);
  await page.goBack();
  const back = await page.waitForFunction((h1) => document.querySelector("h1")?.textContent === h1, before.h1, { timeout: 15000 }).catch(() => null);
  await open(page);
  await page.waitForTimeout(2600);
  const now = await at(page);
  expect(!!back && now.path === before.path, `${what}: the page one left stands there again (${now.path}, "${now.h1}")`);
  expect(Math.abs(now.y - before.y) < 60, `${what}: at the place one left (${before.y} px, now ${now.y})`);
  if (sign) expect(sign(before, now), `${what}: with what was chosen there`);
}

for (const [width, height] of [[390, 844], [1366, 768]]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 600, hasTouch: width < 600 });
  const page = await context.newPage();
  page.on("pageerror", (e) => expect(false, e.message.slice(0, 160)));
  await page.goto(`${base}/`);
  await open(page);
  await page.locator('main a[href$="#skills"]').first().click();
  await page.waitForTimeout(1200);
  expect((await at(page)).y > 200, `${width}: a link with # goes to its section`);
  await page.locator("#skills [role=tab]").nth(1).click();
  await page.waitForTimeout(700);
  await there(page, `${width}, from a lesson`, page.locator('#skills a[href$="/lessons/defibrillator"]').first(), (a, b) => a.skill === b.skill && b.skill?.includes("defibrillator"));
  await there(page, `${width}, from the call`, page.locator('main a[href$="/call"]').first());
  await there(page, `${width}, from the game`, page.locator('#game a[href$="/game"]').first());
  await there(page, `${width}, from a lesson in the footer`, page.locator('footer a[href$="/lessons/cardiac-arrest"]').first());
  await page.goto(`${base}/lessons`);
  await open(page);
  await there(page, `${width}, from a lesson to all lessons`, page.locator('main a[href$="/lessons/bleeding"]').first());
  // In the middle of a lesson: the step one left.
  await page.goto(`${base}/lessons/defibrillator`);
  await open(page);
  await page.getByRole("button", { name: "Begin" }).last().click();
  await page.waitForTimeout(500);
  const step = (await at(page)).h1;
  await page.locator("header").getByRole("link", { name: "Lessons" }).click();
  await page.waitForFunction((h1) => document.querySelector("h1")?.textContent !== h1, step, { timeout: 60000 });
  await page.goBack();
  await page.waitForFunction((h1) => document.querySelector("h1")?.textContent === h1, step, { timeout: 15000 }).catch(() => null);
  expect((await at(page)).h1 === step, `${width}, back into a lesson: at the step one left ("${(await at(page)).h1}")`);
  await context.close();
}
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(faults ? `Failed: ${faults}` : "The way back leads to the place one left.");
process.exit(faults ? 1 : 0);
