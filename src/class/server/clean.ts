import { PRACTICES } from "@/practice/info";
import type { FindingId, PracticeId } from "@/practice/types";
import { MAIN } from "../insight";
import type { Round, Shown } from "../types";
import { Refused } from "./refused";

/** Everything that comes from outside goes through here. What does not fit is refused or left out. */

const DAY = 86_400_000;

/** A line somebody typed: no control signs, no hidden letters that turn the direction, no rows of spaces. */
export function line(value: unknown, most: number, least = 1): string {
  if (typeof value !== "string" || value.length > most * 4) throw new Refused("wrong");
  const clean = value
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\u2028\u2029]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const letters = [...clean];
  if (letters.length < least || letters.length > most) throw new Refused("wrong");
  return clean;
}

/** A secret made by the browser: 128 bits that say nothing about anybody. */
export function key(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{22}$/.test(value)) throw new Refused("wrong");
  return value;
}

/** The ids of one person or of several. */
export function ids(value: unknown, most: number): string[] {
  const all = Array.isArray(value) ? (value as unknown[]) : [value];
  if (all.length > most || !all.every((x): x is string => typeof x === "string" && /^[A-Za-z0-9_-]{10}$/.test(x))) throw new Refused("wrong");
  return all;
}

/** A day that exists, not longer ago and not farther away than given. */
export function day(value: unknown, now: number, before: number, after: number): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Refused("wrong");
  const at = Date.parse(`${value}T12:00:00Z`);
  if (Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== value) throw new Refused("wrong");
  if (at < now - (before + 1) * DAY || at > now + (after + 1) * DAY) throw new Refused("wrong");
  return value;
}

const isPractice = (p: unknown): p is PracticeId => typeof p === "string" && Object.hasOwn(PRACTICES, p);

export function skills(value: unknown): PracticeId[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) throw new Refused("wrong");
  const known = [...new Set(value.filter(isPractice))];
  if (!known.length) throw new Refused("wrong");
  return known;
}

/** The largest number each measurement can sensibly have. */
const RANGE: Record<FindingId, number> = {
  count: 2000,
  rate: 300,
  "in-rhythm": 1,
  "longest-pause": 600,
  "straight-arms": 180,
  hands: 2,
  swung: 200,
  "held-time": 3600,
  lifted: 200,
  "pad-places": 2,
  "time-to-shock": 600,
  "hands-off": 200,
  restart: 600,
};

export function shown(value: unknown, now: number, withNumbers: boolean): Shown[] {
  if (!Array.isArray(value) || value.length > 20) throw new Refused("wrong");
  return value.map((one: Partial<Shown> | null) => {
    if (!one || !isPractice(one.p) || !moment(one.at, now)) throw new Refused("wrong");
    const v: Shown["v"] = {};
    if (withNumbers && MAIN[one.p] && one.v && typeof one.v === "object")
      for (const [id, n] of Object.entries(one.v))
        if (Object.hasOwn(RANGE, id) && typeof n === "number" && n >= 0 && n <= RANGE[id as FindingId])
          v[id as FindingId] = Math.round(n * 100) / 100;
    return { p: one.p, at: Math.round(one.at!), way: one.way === "phone" ? "phone" : "camera", v };
  });
}

/** Clocks of devices differ a little; a practice older than a year says nothing any more. */
const moment = (at: unknown, now: number) => typeof at === "number" && at > now - 400 * DAY && at < now + 10 * 60_000;

const seconds = (n: unknown) => {
  if (typeof n !== "number" || !(n >= 0 && n <= 3600)) throw new Refused("wrong");
  return Math.round(n * 10) / 10;
};

export function round(value: unknown, now: number, people: string[]): Round {
  const r = value as Partial<Round> | null;
  if (!r || !moment(r.at, now) || !Array.isArray(r.who) || !Array.isArray(r.changes) || r.changes.length > 20) throw new Refused("wrong");
  return {
    at: Math.round(r.at!),
    who: people.filter((id) => r.who!.includes(id)),
    lasted: seconds(r.lasted),
    still: seconds(r.still),
    changes: r.changes.map(seconds),
  };
}
