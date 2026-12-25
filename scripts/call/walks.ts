import { EMERGENCIES, PEOPLE_WALKED, walk } from "@/call/walks";
import type { Lang } from "@/call";

// tsx scripts/call/walks.ts en "" baby            every emergency with a baby, from beginning to end
// tsx scripts/call/walks.ts vi choking            every person in every emergency with "choking" in its name
const [lang, emergency = "", person = ""] = process.argv.slice(2) as [Lang, string?, string?];
for (const e of EMERGENCIES.filter((x) => x.id.includes(emergency))) {
  for (const p of PEOPLE_WALKED.filter((x) => !person || x.id === person)) {
    console.log(`\n===== ${e.id}: ${p.id}`);
    for (const s of await walk(p, e, lang)) console.log(`${s.by}  ${s.text}`);
  }
}
