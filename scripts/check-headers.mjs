/**
 * Proves that every page is sent with the headers that protect it, that nothing on the page breaks because of
 * them, that no other site can show it in a frame, and that camera, microphone, sensor and speech still work.
 *
 *   npm run check:headers -- [address]
 */
import http from "node:http";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const PAGES = ["/", "/vi", "/call", "/vi/call", "/game", "/progress", "/lessons/cardiac-arrest", "/lessons/defibrillator", "/vi/lessons/bleeding", "/lessons/onto-the-side", "/practice-lab", "/trainers", "/together", "/nothing"];
const WANTED = {
  "content-security-policy": ["frame-ancestors 'none'", "object-src 'none'", "default-src 'self'"],
  "permissions-policy": ["camera=(self)", "microphone=(self)", "geolocation=()"],
  "referrer-policy": ["no-referrer"],
  "x-content-type-options": ["nosniff"],
};
const faults = [];
const expect = (good, what) => {
  console.log(`${good ? "ok  " : "FAIL"} ${what}`);
  if (!good) faults.push(what);
};
const browser = await chromium.launch({
  args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ["camera", "microphone"] });
await context.addInitScript(() => {
  window.refused = [];
  addEventListener("securitypolicyviolation", (e) => window.refused.push(`${e.effectiveDirective} ${e.blockedURI}`));
});

for (const path of PAGES) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  const answer = await page.goto(base + path);
  const sent = answer.headers();
  const missing = Object.entries(WANTED).flatMap(([name, parts]) => parts.filter((p) => !(sent[name] ?? "").includes(p)).map((p) => `${name}: ${p}`));
  await page.waitForFunction(() => !document.querySelector('[data-stage="loading"],[data-stage="falling"]'), null, { timeout: 60000 }).catch(() => errors.push("the loading screen stays"));
  await page.waitForTimeout(500);
  const refused = await page.evaluate(() => [...new Set(window.refused)]);
  expect(!missing.length && !refused.length && !errors.length, `${path} ${[...missing, ...refused.map((r) => `refused ${r}`), ...errors].join(" | ")}`.trim());
  await page.close();
}

// Another site tries to show the page in a frame.
const foreign = http.createServer((_, res) => {
  res.setHeader("content-type", "text/html");
  res.end(`<!doctype html><iframe id="f" allow="camera; microphone" src="${base}/lessons/cardiac-arrest" width="900" height="600"></iframe>`);
});
await new Promise((ready) => foreign.listen(0, ready));
{
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${foreign.address().port}/`);
  await page.waitForTimeout(2500);
  const inside = page.frames().find((f) => f !== page.mainFrame());
  const shown = inside ? await inside.evaluate(() => document.querySelectorAll("h1").length).catch(() => 0) : 0;
  expect(shown === 0, "another site cannot show the page in a frame");
  await page.close();
}
foreign.close();

// What the page itself needs has to go on working.
{
  const page = await context.newPage();
  await page.goto(`${base}/call`);
  const open = (what) =>
    page.evaluate(async (w) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ [w]: true });
        const live = stream.getTracks().length;
        for (const t of stream.getTracks()) t.stop();
        return live;
      } catch (e) {
        return e.name;
      }
    }, what);
  expect((await open("video")) === 1, "the page may open the camera");
  expect((await open("audio")) === 1, "the page may open the microphone");
  // The browser's own speech service has no network here. What counts is that the page is allowed to ask for it.
  const speech = await page.evaluate(
    () =>
      new Promise((done) => {
        const Make = window.SpeechRecognition ?? window.webkitSpeechRecognition;
        if (!Make) return done("this browser has none");
        const r = new Make();
        r.onstart = () => done("started");
        r.onerror = (e) => done(e.error);
        setTimeout(() => done("no answer"), 5000);
        r.start();
      }),
  );
  expect(speech !== "not-allowed" && speech !== "service-not-allowed", `speech recognition is not refused (${speech})`);
  const sensor = await context.newCDPSession(page);
  for (const type of ["accelerometer", "linear-acceleration", "gyroscope"]) {
    await sensor.send("Emulation.setSensorOverrideEnabled", { enabled: true, type, metadata: { available: true, maximumFrequency: 60 } });
    await sensor.send("Emulation.setSensorOverrideReadings", { type, reading: { xyz: { x: 1, y: 2, z: 3 } } });
  }
  const felt = await page.evaluate(
    () =>
      new Promise((done) => {
        addEventListener("devicemotion", (e) => e.acceleration?.z && done(e.acceleration.z), { passive: true });
        setTimeout(() => done(0), 5000);
      }),
  );
  expect(felt === 3, `the motion sensor of a phone reaches the page (${felt})`);
  await page.close();
}
await browser.close();
console.log(faults.length ? `Failed: ${faults.join("; ")}` : "Every page is protected, and everything it needs still works.");
process.exit(faults.length ? 1 : 0);
