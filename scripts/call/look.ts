import { understand } from "@/call/understand";
import { lineEn } from "@/call/understand/en";
import { lineVi } from "@/call/understand/vi";
import type { FactId, Lang } from "@/call/types";

// tsx scripts/call/look.ts en - "he is not breathing"     what the rules see and find in one sentence
const [lang, asked, ...texts] = process.argv.slice(2) as [Lang, FactId | "-", ...string[]];
for (const text of texts) {
  const a = asked === "-" ? null : asked;
  console.log((lang === "vi" ? lineVi : lineEn)(text, a).norm);
  console.log(JSON.stringify(understand({ text, lang, asked: a }), null, 1).replace(/\n\s*/g, " "));
}
