/**
 * Takes the pictures that a link shows in a chat, one for each language, from the first screen of the site.
 * Start the site first, then: node scripts/preview.mjs http://localhost:3100
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [lang, path] of [["en", "/"], ["vi", "/vi"]]) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 840 }, deviceScaleFactor: 0.75 });
  await page.goto(base + path);
  await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 90000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `public/preview-${lang}.jpg`, type: "jpeg", quality: 88 });
  await page.close();
}
await browser.close();
