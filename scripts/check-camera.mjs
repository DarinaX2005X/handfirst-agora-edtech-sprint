/**
 * Proves that the camera is on only while somebody practises, in a real browser with a stand-in camera.
 * Start the site first, then: npm run check:camera -- http://localhost:3100
 *
 * Every track the page ever receives is kept in a list. After each way of ending a practice no track may
 * be live, and the page may never have asked for the camera more often than somebody has pressed for it.
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({
  args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const failed = [];

const watch = () => {
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.camera = { asked: 0, given: 0, tracks: [], wait: 0, refuse: false, faults: [] };
  navigator.mediaDevices.getUserMedia = async (wish) => {
    window.camera.asked++;
    if (window.camera.wait) await new Promise((done) => setTimeout(done, window.camera.wait));
    if (window.camera.refuse) throw new DOMException("refused", "NotAllowedError");
    // The camera service of the browser has just ended: it says so in one of three ways, and is back a moment later.
    const fault = window.camera.faults.shift();
    if (fault === "nothing") await new Promise(() => undefined);
    if (fault) throw new DOMException(fault, fault);
    const stream = await real(wish);
    window.camera.given++;
    window.camera.tracks.push(...stream.getTracks());
    return stream;
  };
};
const state = (page) => page.evaluate(() => ({ asked: window.camera.asked, live: window.camera.tracks.filter((t) => t.readyState === "live").length }));

async function open(context) {
  const page = await context.newPage();
  await page.addInitScript(watch);
  await page.goto(`${base}/lessons/cardiac-arrest`);
  await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 });
  await page.locator("main ~ nav ol button").last().click();
  await page.getByRole("button", { name: "Use the camera" }).waitFor();
  return page;
}
const press = (page) => page.getByRole("button", { name: "Use the camera" }).click();
const on = (page) => page.waitForFunction(() => window.camera.tracks.some((t) => t.readyState === "live"), null, { timeout: 30000 });

async function check(name, asked, act) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ["camera"] });
  let page;
  try {
    page = await open(context);
    const told = await act(page, context);
    // Long enough for anything that would switch the camera on again by itself.
    await page.waitForTimeout(1500);
    const now = await state(page);
    const good = now.live === 0 && now.asked === asked && told !== false;
    if (!good) failed.push(`${name}: ${now.live} live, asked ${now.asked} of ${asked}`);
    console.log(`${good ? "ok  " : "FAIL"} ${name}: ${now.live} live, asked ${now.asked} of ${asked}`);
  } catch (error) {
    // Did the page not ask, did the browser not answer, or did the page do nothing with the answer?
    const how = await page
      ?.evaluate(() => `asked ${window.camera.asked}, given ${window.camera.given}, the screen says: ${document.querySelector("main")?.innerText.replace(/\s+/g, " ").slice(0, 160)}`)
      .catch(() => "");
    failed.push(`${name}: ${error.message.split("\n")[0]} (${how})`);
    console.log(`FAIL ${name}: ${error.message.split("\n")[0]}`);
  }
  await context.close();
}

await check("nobody has pressed", 0, async () => {});

await check("back to the choice", 1, async (page) => {
  await press(page);
  await on(page);
  const said = await page.getByText("The camera is on", { exact: true }).isVisible();
  await page.getByRole("button", { name: "Turn the camera off" }).click();
  return said;
});

await check("another step of the lesson", 1, async (page) => {
  await press(page);
  await on(page);
  await page.locator("main ~ nav ol button").first().click();
  // And the step of the practice once more: it must not open the camera by being shown.
  await page.locator("main ~ nav ol button").last().click();
});

await check("the tab is hidden", 1, async (page) => {
  await press(page);
  await on(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(300);
  const off = (await state(page)).live === 0;
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  return off;
});

await check("the page is left", 1, async (page) => {
  await press(page);
  await on(page);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide")));
});

await check("a link inside the site", 1, async (page) => {
  await press(page);
  await on(page);
  await page.locator("header a").first().click();
  await page.waitForURL(`${base}/`);
});

await check("left while the browser still asks", 1, async (page) => {
  await page.evaluate(() => (window.camera.wait = 1200));
  await press(page);
  await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Choose another way" }).click();
  await page.waitForTimeout(1500);
});

for (const fault of ["NotFoundError", "NotReadableError", "nothing"])
  await check(`the browser says "${fault}" at first, and the same press gets the camera`, 2, async (page) => {
    await page.evaluate((f) => window.camera.faults.push(f), fault);
    await press(page);
    await on(page);
    await page.getByRole("button", { name: "Turn the camera off" }).click();
  });

await check("turned away while the page asks again", 1, async (page) => {
  await page.evaluate(() => window.camera.faults.push("NotReadableError"));
  await press(page);
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Choose another way" }).click();
  await page.waitForTimeout(2500);
});

await check("no camera at all", 4, async (page) => {
  await page.evaluate(() => window.camera.faults.push(...Array(4).fill("NotFoundError")));
  await press(page);
  await page.locator("main").getByRole("alert").getByRole("button", { name: "Try again" }).waitFor();
});

await check("the camera is refused", 1, async (page) => {
  await page.evaluate(() => (window.camera.refuse = true));
  await press(page);
  await page.locator("main").getByRole("alert").getByRole("button", { name: "Try again" }).waitFor();
});

await check("refused, then allowed and turned off", 2, async (page) => {
  await page.evaluate(() => (window.camera.refuse = true));
  await press(page);
  const again = page.locator("main").getByRole("alert").getByRole("button", { name: "Try again" });
  await again.waitFor();
  await page.evaluate(() => (window.camera.refuse = false));
  await again.click();
  await on(page);
  await page.getByRole("button", { name: "Turn the camera off" }).click();
});

await check("the camera is unplugged", 1, async (page) => {
  await press(page);
  await on(page);
  await page.evaluate(() => {
    for (const t of window.camera.tracks) {
      t.stop();
      t.dispatchEvent(new Event("ended"));
    }
  });
  const told = page.locator("main").getByRole("alert");
  await told.waitFor();
  // The failure has to stay. Files that arrive late must not put the learner back to waiting.
  await page.waitForTimeout(2000);
  return told.isVisible();
});

// Everything is known by now, and some browsers never finish closing after a camera or a microphone.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);
console.log(failed.length ? `Failed: ${failed.join("; ")}` : "The camera was off after every one of them.");
process.exit(failed.length ? 1 : 0);
