import { readFileSync } from "node:fs";
import { understand } from "@/call/understand";
import { differences, parse, score, table } from "@/call/understand/score";

// tsx scripts/call/score.ts en build        shows every mistake
// tsx scripts/call/score.ts en held         shows only the numbers: these sentences stay unseen
const [lang, set, only] = process.argv.slice(2) as ["en" | "vi", string, string | undefined];
const list = parse(readFileSync(new URL(`../../src/call/understand/sentences/${set}-${lang}.jsonl`, import.meta.url), "utf8"));
const read = (e: (typeof list)[number]) => understand({ text: e.text, lang, asked: e.asked });
if (set !== "held") {
  for (const e of list) {
    const d = differences(e, read(e)).filter((x) => !only || x.fact.startsWith(only));
    if (d.length) console.log(`[${e.asked ?? "-"}] ${e.text}\n${d.map((x) => `      ${x.kind} ${x.fact}  want ${x.want}  got ${x.got}`).join("\n")}`);
  }
}
console.log(table(`${lang} ${set}`, score(list, read)));
