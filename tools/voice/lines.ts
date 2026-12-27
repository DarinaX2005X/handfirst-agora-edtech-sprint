import { writeFileSync } from "node:fs";
import { hasForms, inForm, LINES, voiceKey, type Form, type Line, type LineId, type MoodId, type SpeakerId } from "@/call/lines";
import type { Lang } from "@/call/types";
import { LISBON } from "@/game/places/lisbon.words";
import { A, C, CALL, fill, W } from "@/game/play/words";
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
import { PROFESSIONALS, SHOUTS, SPEAK_UP } from "@/lessons/rules";
import { say as practice } from "@/practice/words";

/**
 * Everything that is spoken on the site, read from where it is written, as one list for speak.py.
 *
 *     npx tsx tools/voice/lines.ts <file.json>
 *
 * A key is the name under which `src/voice` plays a line. Whoever changes a text gets a new recording by
 * running speak.py again: only what has changed is spoken anew.
 */
type Voice = SpeakerId | "me" | "machine" | "young-woman" | "eater";
interface Spoken {
  key: string;
  lang: Lang;
  text: string;
  /** The words on the screen, when they are not the same. */
  shown?: string;
  who: Voice;
  mood: MoodId;
}
const out: Spoken[] = [];
const labels: string[] = [];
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
    if (step.must) both(`lesson/${lesson.id}/${step.id}/must`, step.must, "teacher", "firm");
  }
}
/* What the learner hears while both hands are at work. */
for (const [id, en] of Object.entries(practice.hint)) {
  const vi = (sayVi.hint as Record<string, string>)[id];
  if (!vi) continue;
  // The screen shows them with and without a full stop.
  both(`practice/${id}`, { en: `${en}.`, vi: `${vi}.` }, "teacher", "firm");
  for (const [lang, text] of [["en", en], ["vi", vi]] as const) out.push({ key: `practice/${id}/short`, lang, text: `${text}.`, shown: text, who: "teacher", mood: "firm" });
}
/* What is wrong, for somebody who cannot look: the phone lies under the cushion or stands two metres away. */
for (const [id, en] of Object.entries(practice.trouble)) {
  const vi = (sayVi.trouble as Record<string, string>)[id];
  if (vi) both(`practice/trouble/${id}`, { en, vi }, "teacher", "firm");
}

/* What people in the street shout, what the player answers, and who comes to help. */
const SHOUTER: Record<string, Voice> = { "give-water": "woman", "take-my-motorbike": "man", "prick-fingers": "old-woman", "sit-him-up": "eater", "still-breathing": "young-woman" };
const BY: Record<string, Voice> = { relative: "relative", "passer-by": "man", vendor: "woman" };
for (const s of SHOUTS) {
  both(`shout/${s.id}`, s.shout, SHOUTER[s.id] ?? BY[s.who], s.good ? "urgent" : "worried");
  both(`shout/${s.id}/reply`, s.reply, "me", "firm");
}
for (const s of SPEAK_UP) both(`speak-up/${s.id}`, s.say, "me", "firm");
for (const p of PROFESSIONALS) both(`professional/${p.id}`, p.says, p.id === "doctor" ? "doctor" : p.id === "nurse" ? "nurse" : "young-man", "firm");

/* The game: the first word of a name says who speaks. Everything else in there are labels and buttons. */
const GAME: [RegExp, Voice, MoodId][] = [
  [/^meStop/, "me", "afraid"],
  [/^me(Shake|Help|Clear|Traffic|Motorbike|Cough)/, "me", "urgent"],
  [/^me(Talk|Seller|Her|Lie)/, "me", "warm"],
  [/^callsAtLast|^letThrough/, "man", "urgent"],
  [/^sheIsSilent|^helperBreath/, "woman", "worried"],
  // What the player answers to advice. "yesGo" and the others are people who come to help.
  [/^(?:yes|no)$/, "me", "firm"],
  [/^yesJacket/, "young-man", "urgent"],
  [/^letSee/, "young-man", "unsure"],
  [/^sellerWakes/, "ill-woman", "weak"],
  [/^me[A-Z]|^doctorAsk|^toldWatched/, "me", "firm"],
  [/^offersHelp/, "man", "warm"],
  [/^daughter(Fall|Plead|Scream)/, "relative", "afraid"],
  [/^daughterBreath/, "relative", "relieved"],
  [/^daughter/, "relative", "worried"],
  [/^cook/, "woman", "worried"],
  [/^rider(Weak|Cold|Thanks)/, "young-man", "weak"],
  [/^yes(Metro|Go|Traffic|Kit)|^rider/, "man", "urgent"],
  [/^yes/, "woman", "urgent"],
  [/^noDoctor/, "man", "worried"],
  [/^nurse/, "nurse", "firm"],
  [/^pharmacy/, "woman", "urgent"],
  [/^caller/, "woman", "urgent"],
  [/^machineHere|^kitHere/, "man", "relieved"],
  [/^thanks/, "crew", "warm"],
  // "The crew gave a shock" is read in the look back and said by nobody.
  [/^crew(?!Shock|Listens)/, "crew", "firm"],
  [/^m[A-Z][a-z]+$/, "machine", "calm"],
  [/^stopsHere/, "nurse", "relieved"],
  [/^friend(Scream|Down)/, "young-woman", "afraid"],
  [/^friendRelief/, "young-woman", "relieved"],
  [/^friend/, "young-woman", "warm"],
  [/^laughs/, "eater", "warm"],
  [/^(answers|free)/, "eater", "weak"],
  [/^seller(Scream|Again)/, "old-woman", "afraid"],
  [/^seller/, "old-woman", "worried"],
  [/^screech/, "woman", "afraid"],
];
/** The time on the player's watch in Saigon and in Lisbon, see src/game/play/accident.ts. */
const CLOCK = "18:47";
const CLOCK_LISBON = "09:24";
/** "(coughs) It went... " is a stage direction and what is said. */
const said = (text: { en: string; vi: string }) => ({ en: spokenOnly(text.en), vi: spokenOnly(text.vi) });
const spokenOnly = (t: string) => t.replace(/\([^)]*\)\s*/g, "").trim();
for (const [name, words] of [["street", W], ["table", C], ["road", A], ["lisbon", LISBON.W], ["lisbon-road", LISBON.A]] as const) {
  for (const [id, raw] of Object.entries(words) as [string, { en: string; vi: string }][]) {
    const text = fill(raw, { time: CLOCK });
    const g = name === "table" && id === "thanks" ? ([/./, "eater", "relieved"] as const) : GAME.find(([re]) => re.test(id));
    if (!g || !said(text).en) {
      if (!g) labels.push(`${name}/${id}`);
      continue;
    }
    // The words on the screen name the recording, also when a part of them is only shown.
    for (const lang of ["en", "vi"] as const) out.push({ key: `game/${name}/${id}`, lang, text: said(text)[lang], shown: text[lang], who: g[1], mood: g[2] });
    if (raw.en.includes("{time}")) both(`game/${name}/${id}/lisbon`, fill(raw, { time: CLOCK_LISBON }), g[1], g[2]);
  }
}

both("game/call/lost", CALL.lost, "dispatcher", "firm");
both("game/call/wrongNumber", CALL.wrongNumber, "dispatcher", "calm");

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
if (process.argv.includes("--labels")) console.log(`not spoken: ${labels.join(", ")}`);
