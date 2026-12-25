import { readFileSync } from "node:fs";
import { understand } from "@/call/understand";
import { parse } from "@/call/understand/score";

// tsx scripts/call/slow.ts vi own      sentences that take longer than 15 milliseconds
const [lang, set] = process.argv.slice(2) as ["en" | "vi", string];
const list = parse(readFileSync(new URL(`../../src/call/understand/sentences/${set}-${lang}.jsonl`, import.meta.url), "utf8"));
let total = 0;
for (const e of list) {
  process.stderr.write(`\r${e.text.slice(0, 60).padEnd(62)}`);
  const t = performance.now();
  understand({ text: e.text, lang, asked: e.asked });
  const ms = performance.now() - t;
  total += ms;
  if (ms > 15) console.log(`\n${ms.toFixed(0)} ms  [${e.asked}] ${e.text}`);
}
console.log(`\nmean ${(total / list.length).toFixed(1)} ms`);
