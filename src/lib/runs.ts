import type { FindingId, PracticeId, PracticeResult, Way } from "@/practice/types";

/** One practice that was really done. It stays in this browser and is sent nowhere. */
export interface Run {
  practice: PracticeId;
  /** Milliseconds since 1970. */
  at: number;
  way: Way;
  /** Nothing had to be changed. */
  good: boolean;
  /** What was measured, for the comparison with the next time. */
  values: Partial<Record<FindingId, number | null>>;
}

const KEY = "handfirst.runs.2";

/** What counts as a finished run. A few movements while trying the camera are not kept. */
const ENOUGH: Record<PracticeId, (value: (id: FindingId) => number, result: PracticeResult) => boolean> = {
  compressions: (v) => v("count") >= 30,
  "child-compressions": (v) => v("count") >= 30,
  "baby-compressions": (v) => v("count") >= 30,
  "defibrillator-round": (v, r) => r.findings.some((f) => f.id === "time-to-shock" && f.value !== null),
  "wound-pressure": (v) => v("held-time") >= 15,
  "back-blows": (v) => v("count") >= 5,
  "abdominal-thrusts": (v) => v("count") >= 5,
};

export function finished(result: PracticeResult): boolean {
  // Where the site only leads, whoever has stayed to the end has practised.
  if (result.way === "led") return result.lasted > 0;
  return ENOUGH[result.practice]((id) => result.findings.find((f) => f.id === id)?.value ?? 0, result);
}

export function runs(): Run[] {
  try {
    const all: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(all) ? (all as Run[]) : [];
  } catch {
    return [];
  }
}

/** `good` is given where only the learner can say how it went. */
export function keep(result: PracticeResult, good?: boolean): Run {
  const run: Run = {
    practice: result.practice,
    at: Date.now(),
    way: result.way,
    good: good ?? result.findings.every((f) => f.verdict !== "not-yet"),
    values: Object.fromEntries(result.findings.map((f) => [f.id, f.value])),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify([...runs(), run].slice(-400)));
    dispatchEvent(new Event("handfirst-runs"));
  } catch {
    // A private window may refuse to keep anything; the practice itself does not need it.
  }
  return run;
}

export function adoptRuns(all: readonly Run[]): void {
  localStorage.setItem(KEY, JSON.stringify(all.slice(-400)));
}

/** Deletes every practice from this device, the ones of older versions included. */
export function forgetRuns(): void {
  for (const key of [KEY, "handfirst.runs", "handfirst.runs.1"]) localStorage.removeItem(key);
  dispatchEvent(new Event("handfirst-runs"));
}
