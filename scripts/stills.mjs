/**
 * Makes the pictures on the cards of the page of lessons out of the rooms of the lessons themselves, so that they
 * never show anything else than the lesson does. After a change of a pose or a room, start the site and run
 *
 *   node scripts/stills.mjs [address] [name]
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const only = process.argv[3];
const root = new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const out = `${root}public/shelf`;
mkdirSync(out, { recursive: true });
/** The same order as SHEET in src/data/shelf.ts. */
const NAMES = ["compressions", "defibrillator-round", "child-compressions", "baby-compressions", "back-blows", "abdominal-thrusts", "baby-choking", "wound-pressure", "recovery-position", "call", "game", "together"];

const { outputFiles } = await build({
  entryPoints: [`${root}scripts/stills/draw.ts`],
  bundle: true,
  write: false,
  format: "iife",
  alias: { "@": `${root}src` },
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".css": "empty" },
});
const browser = await chromium.launch({ args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
await page.goto(`${base}/licences`);
await page.addScriptTag({ content: outputFiles[0].text });
await page.evaluate(() => document.fonts.load("800 60px 'Phudu Variable'"));
for (const name of NAMES) {
  if (only && only !== name) continue;
  const data = await page.evaluate((n) => window.still(n), name);
  writeFileSync(`${out}/${name}.webp`, Buffer.from(data.split(",")[1], "base64"));
}
// The page of lessons shows them all at once, so there they come as one file.
const all = NAMES.map((n) => `data:image/webp;base64,${readFileSync(`${out}/${n}.webp`).toString("base64")}`);
const sheet = await page.evaluate((list) => window.sheet(list), all);
writeFileSync(`${out}/all.webp`, Buffer.from(sheet.split(",")[1], "base64"));
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 5000))]);

console.log([...NAMES, "all"].map((n) => `${n} ${(statSync(`${out}/${n}.webp`).size / 1024).toFixed(0)} KB`).join(", "));
process.exit(0);
