import type { FindingId, PracticeId } from "@/practice/types";
import type { Person, Shown } from "./types";

/**
 * What a trainer can read out of the numbers that learners have shown. Everything here is worked out from
 * them on the trainer's screen; the server keeps only the numbers.
 */

type Rule = { id: FindingId; yet: (v: number) => boolean };

const speed: Rule = { id: "rate", yet: (v) => v < 97 || v > 123 };
const push: Rule[] = [speed, { id: "longest-pause", yet: (v) => v > 2 }, { id: "straight-arms", yet: (v) => v < 146 }, { id: "in-rhythm", yet: (v) => v < 0.75 }];

/**
 * The limits of the practices themselves (src/practice/judges), the most useful thing to begin a class with
 * first. A test holds them together.
 */
export const RULES: Record<PracticeId, Rule[]> = {
  compressions: push,
  "child-compressions": push,
  "baby-compressions": push,
  "defibrillator-round": [
    { id: "hands-off", yet: (v) => v > 0 },
    { id: "restart", yet: (v) => v > 5 },
    { id: "time-to-shock", yet: (v) => v > 30 },
    { id: "pad-places", yet: (v) => v < 2 },
    speed,
  ],
  "wound-pressure": [
    { id: "lifted", yet: (v) => v > 0 },
    { id: "held-time", yet: (v) => v < 59 },
    { id: "hands", yet: (v) => v < 2 },
  ],
  "back-blows": [
    { id: "swung", yet: (v) => v < 4 },
    { id: "count", yet: (v) => v < 5 },
  ],
  // The site gives the signal for each pull and sees nothing of it, so there is nothing to judge.
  "abdominal-thrusts": [],
};

/** The number that says most about each practice, for a small place. */
export const MAIN: Partial<Record<PracticeId, FindingId>> = {
  compressions: "rate",
  "child-compressions": "rate",
  "baby-compressions": "rate",
  "defibrillator-round": "restart",
  "wound-pressure": "held-time",
  "back-blows": "swung",
};

/** Whether anything was measured by which this practice can be judged. */
export const measured = (s: Pick<Shown, "p" | "v">) => RULES[s.p].some((r) => s.v[r.id] !== undefined);

/** What was not right yet in one practice. */
export const notYet = (s: Pick<Shown, "p" | "v">): FindingId[] => RULES[s.p].filter((r) => s.v[r.id] !== undefined && r.yet(s.v[r.id]!)).map((r) => r.id);

export const latest = (person: Person, p?: PracticeId): Shown | undefined => {
  const all = p ? person.shown.filter((s) => s.p === p) : person.shown;
  return all.reduce<Shown | undefined>((a, b) => (!a || b.at > a.at ? b : a), undefined);
};

export interface Stands {
  id: FindingId;
  /** Everybody for whom it was measured, with their number, and whether it is right already. */
  who: { person: Person; value: number; yet: boolean }[];
  yet: number;
}

/** So many have to be on a scale before it is shown to a room. With fewer everybody would know whose number it is. */
export const ROOM = 4;

/** What a whole room may see: the numbers without the people they belong to. */
export const nameless = (s: Stands): Stands => ({ ...s, who: s.who.map((w, i) => ({ ...w, person: { id: `${i}`, name: "", since: 0, shown: [] } })) });

/** For one practice: each thing that was measured, the one that most people still do wrong first. */
export function standings(people: Person[], p: PracticeId): Stands[] {
  const last = people.flatMap((person) => {
    const s = latest(person, p);
    return s ? [{ person, s }] : [];
  });
  return RULES[p]
    .map(({ id, yet }): Stands => {
      const who = last.flatMap(({ person, s }) => (s.v[id] === undefined ? [] : [{ person, value: s.v[id]!, yet: yet(s.v[id]!) }]));
      return { id, who, yet: who.filter((w) => w.yet).length };
    })
    .filter((x) => x.who.length)
    .sort((a, b) => b.yet / b.who.length - a.yet / a.who.length || b.yet - a.yet);
}

const DAY = 86_400_000;
/** After so long without a practice it is time to come back. The trial behind it practised every month. */
export const MONTH = 35;

export const noon = (day: string) => new Date(`${day}T12:00:00`).getTime();
export const dayOf = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/** Whole days from today to that day; negative when it is over. */
export const daysTo = (day: string, now: number) => Math.round((noon(day) - noon(dayOf(now))) / DAY);

/** Whom it is time to invite: nothing for more than a month, neither at home nor in the class itself. */
export function due(people: Person[], day: string, now: number): { person: Person; days: number }[] {
  if (daysTo(day, now) >= 0) return [];
  return people
    .map((person) => ({ person, days: Math.floor((now - Math.max(noon(day), latest(person)?.at ?? 0)) / DAY) }))
    .filter((x) => x.days > MONTH)
    .sort((a, b) => b.days - a.days);
}

/** The twelve months after the class, each with the number of practices in it. */
export function year(person: Person, day: string): number[] {
  const months = Array<number>(12).fill(0);
  const start = noon(day);
  for (const s of person.shown) {
    const m = Math.floor((s.at - start) / (30.44 * DAY));
    if (s.at >= start && m < 12) months[m]++;
  }
  return months;
}
