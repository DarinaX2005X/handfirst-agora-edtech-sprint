import { checkChoices, GENERAL, SITUATIONS, stateChoices, type Choice } from "@/call/situations";
import type { Check, FactId, Lang, Question } from "@/call/types";
import { understand } from "@/call/understand";

/**
 * What the call understands of every sentence that the page offers, with the question it answers.
 *
 *     npx tsx scripts/call/choices.ts <en|vi> [fact]
 */
const lang = process.argv[2] as Lang;
const only = process.argv[3];
const seen = new Set<string>();

async function show(where: string, asked: Question | null, list: Choice[] | undefined) {
  for (const c of list ?? []) {
    const text = c.text[lang];
    if (text.includes("{")) continue;
    const id = `${asked} ${text}`;
    if (seen.has(id) || (only && asked !== only)) continue;
    seen.add(id);
    const u = await understand({ text, lang, asked });
    const facts = Object.entries(u.facts).map(([k, f]) => `${k}=${JSON.stringify((f as { value: unknown }).value)}`);
    console.log(`${where} [${asked ?? "-"}] ${text}\n      ${facts.join(" ")} ${u.unknown.length ? `unknown:${u.unknown}` : ""} ${u.acts.length ? `acts:${u.acts}` : ""}`);
  }
}

for (const s of SITUATIONS) {
  await show(s.id, "place", s.say.first);
  await show(s.id, null, s.say.first);
  for (const [fact, list] of Object.entries(s.say)) if (fact !== "first") await show(s.id, fact as FactId, list);
  for (const c of s.changes) await show(`${s.id}/${c.id}`, null, c.say);
  for (const f of ["awake", "breathing"] as const) await show(s.id, f, stateChoices(f, s.truth));
}
for (const [fact, list] of Object.entries(GENERAL)) await show("general", fact === "doing" || fact === "wait" ? null : (fact as Question), list);
for (const c of ["pregnant", "power", "safe", "cough"] as Check[]) await show("check", c, checkChoices(c, null));
