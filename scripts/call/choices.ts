import { answersTo, type Topic } from "@/call/answers";
import { SITUATIONS, type Situation } from "@/call/situations";
import type { Lang } from "@/call/types";

/**
 * The four answers to every question of every emergency, the true one marked.
 *
 *     npx tsx scripts/call/choices.ts <en|vi> [situation]
 */
const lang = (process.argv[2] ?? "en") as Lang;
const only = process.argv[3];
const TOPICS: Topic[] = ["street", "number", "near", "confirm", "happened", "awake", "breathing", "age", "people", "bleeding", "danger", "phone", "cough", "pregnant", "safe", "power", "doing", "wait"];

for (const s of SITUATIONS as readonly Situation[]) {
  if (only && s.id !== only) continue;
  console.log(`\n${s.id}: ${s.see[lang]}`);
  for (const topic of TOPICS) {
    if ((topic === "number" && !s.address?.number) || (topic === "near" && !s.address?.near)) continue;
    const list = answersTo({ topic, situation: s, truth: s.truth, form: s.form, amiss: null, hidden: !!s.hidden?.[topic], random: Math.random });
    console.log(`  ${topic}${s.hidden?.[topic] ? " (hidden)" : ""}: ${list.map((c) => `${c.worth === "good" ? "+" : "-"} ${c.text[lang]}`).join(" | ")}`);
  }
  for (const c of s.changes) console.log(`  ${c.id}: ${c.say.map((x) => `${x.worth === "good" ? "+" : "-"} ${x.text[lang]}`).join(" | ")}`);
}
