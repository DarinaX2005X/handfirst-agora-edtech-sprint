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
// With the graphics of the computer. Without them the processor draws every scene, and a second page waits for its pictures.
const browser = await chromium.launch({ args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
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
  const card = (p, topic) => p.locator(`li[data-topic="${topic}"]`).innerText().then((t) => t.replace(/\s+/g, " "));
  const panel = (p) => p.locator("[data-now]").innerText().then((t) => t.replace(/\s+/g, " "));
  await open(page, "/lessons");
  expect((await card(page, "abdominal-thrusts")).includes("Time to repeat"), `it is due after four days (${await card(page, "abdominal-thrusts")})`);

  // Answers until the wanted kind has come; the answers are shuffled every time.
  let kind = null;
  for (let i = 0; i < 12 && kind !== right; i++) {
    if (i) await page.getByRole("button", { name: "Another question" }).click();
    await page.waitForTimeout(150);
    const options = page.locator("[data-now] ul button");
    await options.nth(i % (await options.count())).click();
    await page.waitForTimeout(150);
    kind = await page.evaluate(() => JSON.parse(localStorage.getItem("handfirst.learned.1")).at(-1).good);
  }
  expect(kind === right, `answered ${right ? "right" : "wrong"}`);
  const next = right ? /in \d+ days/ : /tomorrow/;
  expect((await card(page, "abdominal-thrusts")).endsWith("today"), `the card says today (${await card(page, "abdominal-thrusts")})`);

  await page.reload();
  await open(page, "/lessons");
  expect((await card(page, "abdominal-thrusts")).endsWith("today"), "after a reload it still says today");
  const rest = (await page.locator("section dl", { hasText: "Thrusts" }).last().innerText()).replace(/\s+/g, " ");
  expect(!(await page.locator("[data-now] ul button").count()) && next.test(rest), `after a reload nothing is asked again, and it says when (${rest.slice(0, 60)})`);

  const second = await context.newPage();
  await open(second, "/lessons");
  expect((await card(second, "abdominal-thrusts")).endsWith("today"), "a second tab knows it");
  await second.evaluate((at) => {
    const all = JSON.parse(localStorage.getItem("handfirst.learned.1"));
    localStorage.setItem("handfirst.learned.1", JSON.stringify([...all, { topic: "call", at, how: "call", good: true }]));
  }, start + 1000);
  // A tab in the background gets its news late on a busy computer. That it comes is what counts.
  await page.waitForFunction(() => /today\s*$/.test(document.querySelector('li[data-topic="call"]')?.innerText ?? ""), null, { timeout: 8000, polling: 200 }).catch(() => undefined);
  expect((await card(page, "call")).endsWith("today"), "what a second tab does appears in the first one");
  await second.close();

  await open(page, "/vi/lessons");
  expect(/hôm nay/.test(await card(page, "abdominal-thrusts")), `in Vietnamese as well (${await card(page, "abdominal-thrusts")})`);
  await open(page, "/lessons");

  await context.clock.setSystemTime(start + DAY);
  await open(page, "/lessons");
  expect(right ? (await card(page, "abdominal-thrusts")).endsWith("yesterday") : (await card(page, "abdominal-thrusts")).includes("Time to repeat"), `the next day (${await card(page, "abdominal-thrusts")})`);
  await page.getByRole("button", { name: "Delete my progress" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  expect((await card(page, "abdominal-thrusts")).endsWith("Not started") && /Begin with the heart/i.test(await panel(page)), "it can be deleted");

  if (right) {
    // Whoever leaves a lesson in the middle finds it there again, on this page and in the lesson.
    await page.evaluate(() => localStorage.setItem("handfirst.learned.1", "[]"));
    await open(page, "/lessons/cardiac-arrest");
    const next = () => page.locator("main ~ nav > button").last().click();
    await next();
    await page.getByRole("button", { name: "Shake and ask" }).click();
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: "Shake and ask" }).click();
    await page.waitForTimeout(600);
    await next();
    await page.waitForTimeout(300);
    const title = await page.locator("main h1").innerText();
    await open(page, "/lessons");
    const now = await panel(page);
    expect(/Go on where you stopped/i.test(now) && /step 3 of 8/i.test(now), `it offers to go on (${now.slice(0, 90)})`);
    expect((await card(page, "compressions")).endsWith("Started"), `its cushion says that it has begun (${await card(page, "compressions")})`);
    expect(/Step 3 of 8/i.test(await page.locator("a[href$='/cardiac-arrest'] [data-state]").first().innerText()), "the plate under its picture says so too");
    await page.locator("[data-now] a").first().click();
    await page.waitForURL(/cardiac-arrest/);
    await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
    await page.waitForTimeout(300);
    expect((await page.locator("main h1").innerText()) === title, `the lesson opens at the same step (${title})`);
  }
  if (right) {
    // Everything goes along to another device, joins what that one knows, and the address is clean afterwards.
    await open(page, "/lessons");
    await page.evaluate((at) => {
      localStorage.setItem("handfirst.learned.1", JSON.stringify([{ topic: "back-blows", at, how: "lesson", good: true }]));
      localStorage.setItem("handfirst.runs.2", JSON.stringify([{ practice: "compressions", at: at + 60000, way: "camera", good: true, values: { rate: 112, count: 104 } }]));
    }, start);
    await open(page, "/lessons");
    await page.evaluate(() => {
      window.copied = "";
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => void (window.copied = t) }, configurable: true });
    });
    await page.getByRole("button", { name: "Take this to another device" }).click();
    expect(await page.getByRole("img", { name: "Code with everything you have learned" }).isVisible(), "a code for the camera of a phone stands there");
    await page.getByRole("button", { name: "Copy the link" }).click();
    const link = await page.evaluate(() => window.copied);
    const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await other.clock.install({ time: start + DAY + 3600000 });
    const phone = await other.newPage();
    const asked = [];
    phone.on("request", (r) => asked.push(r.url()));
    await phone.addInitScript((at) => {
      if (!localStorage.getItem("handfirst.learned.1")) localStorage.setItem("handfirst.learned.1", JSON.stringify([{ topic: "wound-pressure", at, how: "lesson", good: true }]));
    }, start);
    await phone.goto(link);
    await phone.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
    await phone.waitForTimeout(400);
    const said = (await phone.locator("main").innerText()).replace(/\s+/g, " ");
    expect(/2 of 9 lessons done/i.test(said), `the other device knows both now, and a practice alone is no lesson (${said.slice(0, 60)})`);
    expect(/This device now knows what you have done on the other one/i.test(said), "and says that it has worked");
    expect(!(await phone.evaluate(() => location.hash)), "the address is clean again");
    expect(!asked.some((u) => u.includes("take-")), "no request to the server carried any of it");
    // On a phone every page has the same menu, and every way of the site stands in it.
    await phone.getByRole("button", { name: "Menu" }).click();
    const ways = await phone.getByRole("dialog").getByRole("link").evaluateAll((all) => all.map((l) => l.getAttribute("href")));
    expect(["/lessons", "/call", "/game", "/together", "/trainers"].every((w) => ways.includes(w)), `the menu leads everywhere (${ways.join(" ")})`);
    await phone.getByRole("dialog").getByRole("link", { name: "Emergency call" }).click();
    await phone.waitForURL(/\/call/);
    expect(true, "and it does so in one press");
    for (const path of ["/", "/lessons/bleeding", "/together", "/trainers", "/licences"]) {
      await open(phone, path);
      expect((await phone.getByRole("button", { name: "Menu" }).count()) === 1, `the menu stands on ${path} as well`);
    }
    await phone.goto(link);
    await phone.waitForTimeout(600);
    expect(/This device already knew all of it/i.test(await phone.locator("main").innerText()), "opened twice, nothing is doubled");
    await Promise.race([other.close(), new Promise((go) => setTimeout(go, 5000))]);
  }
  expect(!errors.length, `no errors ${errors.join(" | ")}`);
  await context.close();
}
// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(faults.length ? `Failed: ${faults.join("; ")}` : "What was learned stays.");
process.exit(faults.length ? 1 : 0);
