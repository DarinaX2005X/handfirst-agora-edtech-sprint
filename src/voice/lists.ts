import { CALLS, spokenAnywhere, spokenIn, spokenToAMan } from "@/call/spoken";
import type { Lang } from "@/call/types";
import { PACKS as GAME } from "@/game/play/lines";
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
import { say as practice } from "@/practice/words";
import type { Wanted } from "./pack";

/** What belongs into one pack of recordings. The packs are made while the site is built, see api/voice. */
const LESSONS = [cardiacArrest, defibrillator, childCompressions, babyCompressions, bleeding, backBlows, abdominalThrusts, babyChoking, recoveryPosition];

const words = (en: Record<string, string>, vi: Record<string, string>, lang: Lang): Wanted[] =>
  Object.keys(en).filter((id) => vi[id]).flatMap((id) => (lang === "en" ? [en[id], `${en[id]}.`] : [vi[id], `${vi[id]}.`])).map((text) => ({ text }));

export const LISTS: Record<string, (lang: Lang) => Wanted[]> = {
  ...Object.fromEntries(CALLS.map((id) => [`call-${id}`, (lang: Lang) => spokenIn(id, lang)])),
  "call-free": spokenAnywhere,
  ...Object.fromEntries(LESSONS.map((l) => [`lesson-${l.id}`, (lang: Lang) => l.steps.flatMap((s) => [s.line, ...(s.must ? [s.must] : [])]).map((t) => ({ text: t[lang] }))])),
  "game-street": (lang) => GAME["game-street"].map((t) => ({ text: t[lang] })),
  "game-dispatcher": spokenToAMan,
  practice: (lang) => [...words(practice.hint, sayVi.hint, lang), ...Object.keys(practice.trouble).filter((id) => (sayVi.trouble as Record<string, string>)[id]).map((id) => ({ text: (lang === "en" ? practice.trouble : sayVi.trouble)[id as keyof typeof practice.trouble] }))],
};
