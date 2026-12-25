import { writeFileSync } from "node:fs";
import { hasForms, inForm, LINES, voiceKey, type Form, type Line, type LineId, type MoodId, type SpeakerId } from "@/call/lines";
import type { Lang } from "@/call/types";
import { C, W } from "@/game/play/words";
import { abdominalThrusts } from "@/lessons/abdominal-thrusts";
import { babyChoking } from "@/lessons/baby-choking";
import { babyCompressions } from "@/lessons/baby-compressions";
import { backBlows } from "@/lessons/back-blows";
import { bleeding } from "@/lessons/bleeding";
import { cardiacArrest } from "@/lessons/cardiac-arrest";
import { childCompressions } from "@/lessons/child-compressions";
import { defibrillator } from "@/lessons/defibrillator";
import { sayVi } from "@/lessons/practice-vi";
import { recoveryPosition } from "@/lessons/recovery-position";
import { PROFESSIONALS, SHOUTS } from "@/lessons/rules";
import { say as practice } from "@/practice/words";

/**
 * Everything that is spoken on the site, read from where it is written, as one list for speak.py.
 *
 *     npx tsx tools/voice/lines.ts <file.json>
 *
 * A key is the name under which `src/voice` plays a line. Whoever changes a text gets a new recording by
 * running speak.py again: only what has changed is spoken anew.
 */
type Voice = SpeakerId | "machine" | "young-woman" | "eater";
interface Spoken {
  key: string;
  lang: Lang;
  text: string;
  who: Voice;
  mood: MoodId;
}
const out: Spoken[] = [];
const both = (key: string, text: { en: string; vi: string }, who: Voice, mood: MoodId) => {
  for (const lang of ["en", "vi"] as const) out.push({ key, lang, text: text[lang], who, mood });
};

/* The call and the people of the street. */
for (const [id, line] of Object.entries(LINES) as [LineId, Line][]) {
  out.push({ key: voiceKey(id, "vi"), lang: "vi", text: line.vi, who: line.who, mood: line.mood });
  for (const form of (hasForms(line) ? ["m", "f", "n"] : ["n"]) as Form[]) out.push({ key: voiceKey(id, "en", form), lang: "en", text: inForm(line.en, form), who: line.who, mood: line.mood });
}

/* The teacher: the short sentence of each step for busy hands, and the longer one beside the picture. */
for (const lesson of [cardiacArrest, defibrillator, childCompressions, babyCompressions, bleeding, backBlows, abdominalThrusts, babyChoking, recoveryPosition]) {
  for (const step of lesson.steps) {
    both(`lesson/${lesson.id}/${step.id}/say`, step.say, "teacher", "firm");
    both(`lesson/${lesson.id}/${step.id}/line`, step.line, "teacher", "warm");
  }
}
/* What the learner hears while both hands are at work. */
for (const [id, en] of Object.entries(practice.hint)) {
  const vi = (sayVi.hint as Record<string, string>)[id];
  if (vi) both(`practice/${id}`, { en: `${en}.`, vi: `${vi}.` }, "teacher", "firm");
}

/* What people in the street shout, and who comes to help. */
const SHOUTER: Record<string, Voice> = { "give-water": "woman", "take-my-motorbike": "man", "prick-fingers": "old-woman", "sit-him-up": "eater", "still-breathing": "young-woman" };
const BY: Record<string, Voice> = { relative: "relative", "passer-by": "man", vendor: "woman" };
for (const s of SHOUTS) both(`shout/${s.id}`, s.shout, SHOUTER[s.id] ?? BY[s.who], s.good ? "urgent" : "worried");
for (const p of PROFESSIONALS) both(`professional/${p.id}`, p.says, p.id === "doctor" ? "doctor" : p.id === "nurse" ? "nurse" : "young-man", "firm");

/* The game: the first word of a name says who speaks. What the player says himself has no voice. */
const GAME: [RegExp, Voice, MoodId][] = [
  [/^daughter(Fall|Plead|Scream)/, "relative", "afraid"],
  [/^daughterBreath/, "relative", "relieved"],
  [/^daughter/, "relative", "worried"],
  [/^cook/, "woman", "worried"],
  [/^yesMetro|^yesGo|^rider/, "man", "urgent"],
  [/^yes/, "woman", "urgent"],
  [/^noDoctor/, "man", "worried"],
  [/^nurse/, "nurse", "firm"],
  [/^pharmacy/, "woman", "urgent"],
  [/^caller/, "woman", "urgent"],
  [/^machineHere/, "man", "relieved"],
  [/^crew/, "crew", "firm"],
  [/^m[A-Z][a-z]+$/, "machine", "calm"],
  [/^friend(Scream|Down)/, "young-woman", "afraid"],
  [/^friendRelief/, "young-woman", "relieved"],
  [/^friend/, "young-woman", "warm"],
  [/^laughs/, "young-man", "warm"],
];
for (const [name, words] of [["street", W], ["table", C]] as const) {
  for (const [id, text] of Object.entries(words) as [string, { en: string; vi: string }][]) {
    if (/^me[A-Z]/.test(id)) continue;
    const g = GAME.find(([re]) => re.test(id));
    if (g && !/[{(]/.test(text.en)) both(`game/${name}/${id}`, text, g[1], g[2]);
  }
  if ("thanks" in words) both(`game/${name}/thanks`, words.thanks, name === "street" ? "crew" : "eater", name === "street" ? "warm" : "relieved");
}

const file = process.argv[2];
const seen = new Set<string>();
const list = out.filter((x) => {
  const id = `${x.lang} ${x.key}`;
  if (seen.has(id)) return false;
  seen.add(id);
  return true;
});
if (file) writeFileSync(file, JSON.stringify(list, null, 1));
const count = (f: (x: Spoken) => string) => Object.entries(list.reduce<Record<string, number>>((n, x) => ((n[f(x)] = (n[f(x)] ?? 0) + 1), n), {})).map(([k, n]) => `${k} ${n}`).join(", ");
console.log(`${list.length} recordings, ${list.reduce((n, x) => n + x.text.length, 0)} letters\n${count((x) => x.lang)}\n${count((x) => x.who)}\n${count((x) => x.mood)}`);
