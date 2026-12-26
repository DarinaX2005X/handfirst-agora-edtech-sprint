/**
 * Proves that what somebody has learned survives a reload, a second tab, the other language and the next days.
 *
 *   npm run check:progress -- [address]
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const DAY = 86_400_000;
const faults = [];
const expect = (good, what) => {
  console.log(`${good ? "ok  " : "FAIL"} ${what}`);
  if (!good) faults.push(what);
};
const browser = await chromium.launch({ args: ["--mute-audio"] });
const start = new Date(2026, 11, 26, 13, 12).getTime();

for (const right of [true, false]) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
  await context.clock.install({ time: start });
  const open = async (page, path) => {
    await page.goto(base + path);
    await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
    await page.waitForTimeout(300);
  };
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Four days ago the lesson about thrusts was finished, so today it is due.
  await page.addInitScript((at) => {
    if (!localStorage.getItem("handfirst.learned.1")) localStorage.setItem("handfirst.learned.1", JSON.stringify([{ topic: "abdominal-thrusts", at, how: "lesson", good: true }]));
  }, start - 4 * DAY);
  const card = (p, name) => p.locator("main section li", { hasText: name }).innerText().then((t) => t.replace(/\s+/g, " "));
  const panel = (p) => p.locator("main > div").first().innerText().then((t) => t.replace(/\s+/g, " "));
  await open(page, "/progress");
  expect((await card(page, "Thrusts")).includes("Time to come back"), `it is due after four days (${await card(page, "Thrusts")})`);

  // Answers until the wanted kind has come; the answers are shuffled every time.
  let kind = null;
  for (let i = 0; i < 12 && kind !== right; i++) {
    if (i) await page.getByRole("button", { name: "Another one" }).click();
    await page.waitForTimeout(150);
    const options = page.locator("main > div ul button");
    await options.nth(i % (await options.count())).click();
    await page.waitForTimeout(150);
    kind = await page.evaluate(() => JSON.parse(localStorage.getItem("handfirst.learned.1")).at(-1).good);
  }
  expect(kind === right, `answered ${right ? "right" : "wrong"}`);
  const next = right ? /in \d+ days/ : /tomorrow/;
  expect((await card(page, "Thrusts")).endsWith("Practised today"), `the card says today (${await card(page, "Thrusts")})`);

  await page.reload();
  await open(page, "/progress");
  expect((await card(page, "Thrusts")).endsWith("Practised today"), "after a reload it still says today");
  const rest = await panel(page);
  expect(/Nothing is due today/i.test(rest) && next.test(rest), `after a reload nothing is asked again (${rest.slice(0, 90)})`);

  const second = await context.newPage();
  await open(second, "/progress");
  expect((await card(second, "Thrusts")).endsWith("Practised today"), "a second tab knows it");
  await second.evaluate((at) => {
    const all = JSON.parse(localStorage.getItem("handfirst.learned.1"));
    localStorage.setItem("handfirst.learned.1", JSON.stringify([...all, { topic: "call", at, how: "call", good: true }]));
  }, start + 1000);
  await page.waitForTimeout(300);
  expect((await card(page, "Emergency call")).endsWith("Practised today"), "what a second tab does appears in the first one");
  await second.close();

  await open(page, "/vi/progress");
  expect(/hôm nay/.test(await card(page, "Ép bụng")), `in Vietnamese as well (${await card(page, "Ép bụng")})`);
  await open(page, "/progress");

  await context.clock.setSystemTime(start + DAY);
  await open(page, "/progress");
  expect(right ? (await card(page, "Thrusts")).endsWith("Practised yesterday") : (await card(page, "Thrusts")).includes("Time to come back"), `the next day (${await card(page, "Thrusts")})`);
  await page.getByRole("button", { name: "Forget everything" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  expect((await card(page, "Thrusts")).endsWith("Not learned yet") && /Nothing here yet/i.test(await panel(page)), "it can be deleted");
  expect(!errors.length, `no errors ${errors.join(" | ")}`);
  await context.close();
}
// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(faults.length ? `Failed: ${faults.join("; ")}` : "What was learned stays.");
process.exit(faults.length ? 1 : 0);
