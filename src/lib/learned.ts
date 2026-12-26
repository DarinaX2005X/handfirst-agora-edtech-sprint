import type { Topic } from "@/lessons/checks/types";
import { adoptRuns, forgetRuns, type Run, runs } from "./runs";
import { adoptSteps, forgetSteps, type Stays } from "./steps";

/** Something the learner has really done: a lesson to its end, a practice, a call or a short check. It stays in this browser. */
export interface Mark {
  topic: Topic;
  /** Milliseconds since 1970. */
  at: number;
  how: "lesson" | "practice" | "check" | "call";
  good: boolean;
  /** Which check it was, so that the same story does not come again at once. */
  check?: string;
}

const KEY = "handfirst.learned.1";
const DAY = 86_400_000;
/** After so many days the site asks again; after every return a little later. This rhythm is ours. */
const RHYTHM = [3, 10, 30, 90];

function kept(): Mark[] {
  try {
    const all: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(all) ? (all as Mark[]) : [];
  } catch {
    return [];
  }
}

export function mark(m: Omit<Mark, "at">): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...kept(), { ...m, at: Date.now() }].slice(-600)));
    dispatchEvent(new Event("handfirst-runs"));
  } catch {
    // A private window may refuse to keep anything. The lesson itself does not need it.
  }
}

/** What this device has kept itself, without the practices, which lie in runs.ts. */
export const keptMarks = kept;

/** Everything the learner has done, the oldest first. */
export function marks(): Mark[] {
  return [...kept(), ...runs().map((r): Mark => ({ topic: r.practice, at: r.at, how: "practice", good: r.good }))].sort((a, b) => a.at - b.at);
}

/** Puts what two devices know together in the place of what this one knew. */
export function adopt(marks: readonly Mark[], all: readonly Run[], stays: Stays): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(marks.slice(-600)));
    adoptRuns(all);
    adoptSteps(stays);
    dispatchEvent(new Event("handfirst-runs"));
    return true;
  } catch {
    return false;
  }
}

/** Deletes everything the site knows of the learner on this device: lessons, checks, calls and practices. */
export function forget(): void {
  localStorage.removeItem(KEY);
  forgetSteps();
  forgetRuns();
}

export interface Fresh {
  /** When it was done last, or null when never. */
  last: number | null;
  /** 1 directly after practising, 0 when it is time to come back. */
  full: number;
  due: boolean;
  /** Days on the calendar since it was done last, and until the site asks again. */
  ago: number;
  next: number;
}

/** The number of a day on the calendar of this place, so that two practices of one morning are one day. */
const dayOf = (at: number) => Math.floor((at - new Date(at).getTimezoneOffset() * 60_000) / DAY);

/** How fresh a skill is. Each day on which it was done makes the next wait longer. */
export function freshness(all: readonly Mark[], topic: Topic, now: number): Fresh {
  const own = all.filter((m) => m.topic === topic);
  const last = own.at(-1);
  if (!last) return { last: null, full: 0, due: false, ago: 0, next: 0 };
  const days = new Set(own.map((m) => dayOf(m.at))).size;
  // What did not work comes back sooner.
  const wait = last.good ? RHYTHM[Math.min(days, RHYTHM.length) - 1] : 1;
  // A mark can be a moment younger than the clock of the page. That is today and never tomorrow.
  const ago = Math.max(0, dayOf(now) - dayOf(last.at));
  const due = ago >= wait;
  const full = due ? 0 : Math.min(1, Math.max(0.05, 1 - (now - last.at) / (wait * DAY)));
  return { last: last.at, full, due, ago, next: Math.max(0, wait - ago) };
}

let seen = "";
let known: Mark[] = [];
/** For useSyncExternalStore: the same list as long as nothing has changed. */
export function snapshot(): Mark[] {
  const now = `${localStorage.getItem(KEY)}|${localStorage.getItem("handfirst.runs.2")}`;
  if (now !== seen) {
    seen = now;
    known = marks();
  }
  return known;
}
export function listen(changed: () => void): () => void {
  addEventListener("handfirst-runs", changed);
  addEventListener("storage", changed);
  return () => {
    removeEventListener("handfirst-runs", changed);
    removeEventListener("storage", changed);
  };
}
