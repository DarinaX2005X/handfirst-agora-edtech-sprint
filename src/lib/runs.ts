import type { PracticeId, PracticeResult } from "@/practice/types";

/** One practice that was really done. It stays in this browser and is sent nowhere. */
export interface Run {
  practice: PracticeId;
  /** Milliseconds since 1970. */
  at: number;
  count: number;
  rate: number | null;
  inRhythm: number | null;
  longestPause: number | null;
  /** Every finding that could be seen was good. */
  good: boolean;
}

const KEY = "handfirst.runs";

export function runs(): Run[] {
  try {
    const all: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(all) ? (all as Run[]) : [];
  } catch {
    return [];
  }
}

export function keep(result: PracticeResult): void {
  const value = (id: string) => result.findings.find((f) => f.id === id)?.value ?? null;
  const run: Run = {
    practice: result.practice,
    at: Date.now(),
    count: value("count") ?? 0,
    rate: value("rate"),
    inRhythm: value("in-rhythm"),
    longestPause: value("longest-pause"),
    good: result.findings.every((f) => f.verdict !== "not-yet"),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify([...runs(), run].slice(-400)));
  } catch {
    // A private window may refuse to keep anything; the practice itself does not need it.
  }
}
