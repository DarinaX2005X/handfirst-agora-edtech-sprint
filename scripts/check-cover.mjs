/**
 * Proves that nothing lies over a picture that does not belong there: in every step of every lesson, with every
 * answer opened, at the top and at the end of the page, in both languages and at five sizes; on the landing page
 * at every height; that no text lies on another or runs out of its button, on any page; and that a jump during the opening ends it.
 *
 * Chrome with a window cuts a live picture at the top when something opaque covers its lower edge. A browser
 * without a window never shows that, so this looks for the cure (a filter around the picture), not for the fault.
 *
 *   npm run check:cover -- [address] [lessons|pages|texts|opening]
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const only = process.argv[3];
const SIZES = [[1536, 730], [1536, 760], [1280, 720], [1024, 640], [390, 844]];
const LESSONS = ["cardiac-arrest", "defibrillator", "child-compressions", "baby-compressions", "bleeding", "back-blows", "abdominal-thrusts", "choking-baby", "onto-the-side"];
const faults = [];
const expect = (good, what) => {
  if (!good) faults.push(what);
  if (!good) console.log(`FAIL ${what}`);
};
const browser = await chromium.launch({ args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = (page) => page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 90000 }).then(() => page.waitForTimeout(400));

/** Looks at 60 points of the live picture and names what lies over it. */
const look = (page, lesson) =>
  page.evaluate((inLesson) => {
    const wrong = [];
    const live = [...document.querySelectorAll("div[aria-hidden] > canvas")].find((c) => c.parentElement.style.position === "absolute");
    if (!live) return wrong;
    const holder = live.parentElement;
    const still = holder.previousElementSibling;
    if (getComputedStyle(holder).filter === "none") wrong.push("the live picture has lost its cure");
    const a = holder.getBoundingClientRect();
    const b = still.getBoundingClientRect();
    if (Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height)) > 1.5) wrong.push(`the live picture lies beside its place by ${Math.round(a.x - b.x)}, ${Math.round(a.y - b.y)}, ${Math.round(a.width - b.width)}, ${Math.round(a.height - b.height)}`);
    if (!inLesson) return wrong;
    const all = document.createElement("style");
    all.textContent = "* { pointer-events: auto !important }";
    document.head.append(all);
    const panel = document.querySelector("main > div:not([aria-hidden])");
    const allowed = (e) => e.closest("header, nav") || panel?.contains(e);
    for (let i = 0; i < 10; i++)
      for (let k = 0; k < 6; k++) {
        const x = a.x + ((i + 0.5) / 10) * a.width;
        const y = a.y + ((k + 0.5) / 6) * a.height;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        for (const e of document.elementsFromPoint(x, y)) {
          if (e === live || e === holder) break;
          if (allowed(e)) {
            // The words may lie beside the picture and the bar across its edge, and what they cover is not looked at.
            if (getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)") break;
            continue;
          }
          const style = getComputedStyle(e);
          if (style.visibility === "hidden" || +style.opacity === 0) continue;
          if (style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.backgroundImage !== "none" || /^(IMG|CANVAS|VIDEO)$/.test(e.tagName)) {
            wrong.push(`${e.tagName.toLowerCase()}.${e.className} lies over the picture`);
            break;
          }
        }
      }
    all.remove();
    return [...new Set(wrong)];
  }, lesson);

async function sizes(page, where, lesson) {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    // A busy browser may take long for its next pictures, and only with them it tells the page about the new size.
    await page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(go)))));
    await page.waitForTimeout(320);
    for (const at of ["top", "end", "top"]) {
      await page.evaluate((end) => scrollTo({ top: end ? 1e6 : 0, behavior: "instant" }), at === "end");
      await page.waitForTimeout(170);
      for (const w of await look(page, lesson)) expect(false, `${where} at ${width}x${height}, ${at} of the page: ${w}`);
    }
  }
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.waitForTimeout(250);
}

async function lessons(lang) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => expect(false, `${lang}: ${e.message.slice(0, 140)}`));
  for (const slug of LESSONS) {
    await page.goto(`${base}${lang === "vi" ? "/vi" : ""}/lessons/${slug}`);
    await open(page);
    const steps = page.locator("main ~ nav li button");
    const n = (await steps.count()) - 1;
    for (let i = 0; i < n; i++) {
      await steps.nth(i).click();
      await page.waitForTimeout(350);
      // Every answer is opened once, the wrong ones as well, so that the page becomes as long as it can.
      const buttons = page.locator("main > div button");
      for (let k = 0; k < Math.min(12, await buttons.count()); k++) {
        await buttons.nth(k).click({ timeout: 800, noWaitAfter: true }).catch(() => undefined);
        await page.waitForTimeout(90);
      }
      await sizes(page, `${lang} ${slug}, step ${i + 1}`, true);
    }
    console.log(`     ${lang} ${slug}: ${n} steps`);
  }
  await context.close();
}

async function pages(lang) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => expect(false, `${lang}: ${e.message.slice(0, 140)}`));
  for (const path of ["", "/call", "/lessons"])
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.goto(`${base}${lang === "vi" ? "/vi" : ""}${path}` || base);
      await open(page);
      const end = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < end; y += Math.round(height * 0.6)) {
        await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(260);
        for (const w of await look(page, false)) expect(false, `${lang} ${path || "/"} at ${width}x${height}, ${y} px down: ${w}`);
      }
    }
  console.log(`     ${lang}: landing page, call and lessons at every height`);
  await context.close();
}

const TEXTS = ["", "/lessons", "/call", "/together", "/trainers", "/licences", ...LESSONS.map((l) => `/lessons/${l}`)];

/** Text that lies on other text or runs out of its button: one language has longer words or higher letters than the other. */
const onEachOther = () => {
  const all = [];
  const found = new Set();
  const pen = document.createElement("canvas").getContext("2d");
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent.trim();
    const of = node.parentElement;
    if (!text || of.closest("[data-stage], script, style, noscript, svg") || !of.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // What is clipped away, as a word kept only for screen readers, is not seen.
    const box = of.getBoundingClientRect();
    if (box.width < 3 || box.height < 3) continue;
    let fixed = false;
    for (let up = of; up; up = up.parentElement) if (["fixed", "sticky"].includes(getComputedStyle(up).position)) fixed = true;
    if (fixed) continue;
    // The box of a line is higher than its letters, so the letters themselves are measured.
    const style = getComputedStyle(of);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const m = pen.measureText(style.textTransform === "uppercase" ? text.toUpperCase() : text);
    const range = document.createRange();
    range.selectNodeContents(node);
    const button = of.closest("button, a, label, [role=tab], [role=radio]");
    const control = button?.getBoundingClientRect();
    // Its words can also push a button out of the box in which it stands. Offsets leave out what only moves for a moment.
    const holder = button?.parentElement;
    const from = button?.offsetParent === holder ? 0 : holder?.offsetLeft;
    if (control && getComputedStyle(button).display !== "inline" && button.offsetLeft - from + button.offsetWidth > holder.offsetWidth + 2) found.add(`"${text.slice(0, 40)}" pushes its button out of the box`);
    // The nearest box with a colour of its own is the field in which the words stand.
    let field = of;
    // Something narrow, such as a scale with its marks beside it, is no field.
    while (field !== document.body && (getComputedStyle(field).backgroundColor === "rgba(0, 0, 0, 0)" || field.clientWidth < 40)) field = field.parentElement;
    const ground = field.getBoundingClientRect();
    for (const r of range.getClientRects()) {
      if (r.left < ground.left - 1 || r.right > ground.right + 1) found.add(`"${text.slice(0, 40)}" runs out of its field`);
      if (control && (r.left < control.left - 2 || r.right > control.right + 2)) found.add(`"${text.slice(0, 40)}" does not fit into its button`);
      const base = r.top + ((r.bottom - r.top) * m.fontBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
      all.push({ of, text: text.slice(0, 40), left: r.left + 1, right: r.right - 1, top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent });
    }
  }
  for (const [i, a] of all.entries())
    for (const b of all.slice(i + 1)) {
      if (a.of === b.of) continue;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) found.add(`"${a.text}" lies on "${b.text}"`);
    }
  return [...found].slice(0, 6);
};

/** A learner who has done a lot: words like "Done 45 days ago" are longer than the ones a new visitor sees. */
const LEARNED = [
  ["compressions", [100, 96, 85, 45]],
  ["defibrillator-round", [1]],
  ["child-compressions", [60, 55, 12]],
  ["back-blows", [9]],
  ["wound-pressure", [0]],
  ["call", [40, 30]],
];
const learnedMarks = () => LEARNED.flatMap(([topic, days]) => days.map((d) => ({ topic, how: topic === "call" ? "call" : "lesson", good: true, at: Date.now() - d * 864e5 })));

async function texts(lang) {
  const sizes = [...SIZES, [1600, 840], [1190, 700], [1181, 700], [900, 700], [861, 700], [820, 1100], [640, 900], [360, 640]];
  let looks = 0;
  for (const [marks, paths] of [[null, TEXTS], [learnedMarks(), ["", "/lessons", "/lessons/cardiac-arrest"]]]) {
    const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
    if (marks) {
      await context.addInitScript((all) => {
        localStorage.setItem("handfirst.learned.1", JSON.stringify(all));
        localStorage.setItem("handfirst.steps.1", JSON.stringify({ "baby-compressions": { step: "breath", done: ["found", "call"], at: Date.now() } }));
      }, marks);
    }
    const page = await context.newPage();
    for (const path of paths) {
      await page.goto(`${base}${lang === "vi" ? "/vi" : ""}${path}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      if (marks) await page.waitForTimeout(600);
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(150);
        looks++;
        for (const w of await page.evaluate(onEachOther)) expect(false, `${lang} ${path || "/"}${marks ? " with much learned" : ""} at ${width}x${height}: ${w}`);
      }
    }
    await context.close();
  }
  console.log(`     ${lang}: looked at all texts ${looks} times`);
}

/** Somebody who already goes somewhere while the ground still falls must not find the name lying over the page. */
async function opening() {
  const ways = {
    "a press on the menu": (p) => p.locator('header a[href$="#learn"]').first().click({ force: true, noWaitAfter: true }),
    "the keyboard": (p) => p.keyboard.press("PageDown"),
    "the wheel": (p) => p.mouse.wheel(0, 500),
    "another address": (p) => p.evaluate(() => void (location.hash = "#skills")),
  };
  for (const [name, go] of Object.entries(ways)) {
    const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForSelector('[data-stage="falling"]', { timeout: 90000 });
    await page.waitForTimeout(150);
    // Measured in the page itself. How long it takes depends on what else the computer does; that it ends does not.
    const took = page.evaluate(
      () =>
        new Promise((tell) => {
          const from = performance.now();
          const look = () => {
            const gone = !document.querySelector("[data-stage]");
            if (gone || performance.now() - from > 4000) tell(gone ? Math.round(performance.now() - from) : null);
            else setTimeout(look, 16);
          };
          look();
        }),
    );
    await go(page);
    const ms = await took;
    expect(ms !== null && ms < 1500, `after ${name} during the opening it is gone (${ms === null ? "still there after 4 seconds" : `${ms} ms`})`);
    console.log(`     opening: ${name}, gone after ${ms} ms`);
    await context.close();
  }
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
  const page = await context.newPage();
  await page.goto(`${base}/#skills`);
  await open(page);
  expect(await page.evaluate(() => Math.abs(document.getElementById("skills").getBoundingClientRect().top) < 140), "an address with #skills opens at the skills");
  // Out of the game and at once on: something may announce itself again while the ground falls.
  await page.goto(`${base}/game`);
  await page.waitForTimeout(1500);
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 30000 }).catch(() => expect(false, "after the way back from the game the opening ends"));
  await context.close();
}

if (!only || only === "opening") await opening();
if (!only || only === "pages") await Promise.all([pages("en"), pages("vi")]);
if (!only || only === "texts") await Promise.all([texts("en"), texts("vi")]);
if (!only || only === "lessons") await Promise.all([lessons("en"), lessons("vi")]);
// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(faults.length ? `Failed: ${faults.length} places` : "Nothing lies over a picture that does not belong there.");
process.exit(faults.length ? 1 : 0);
