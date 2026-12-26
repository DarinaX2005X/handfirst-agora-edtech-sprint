import type { LessonId } from "@/lessons/types";

/** How far somebody has come in a lesson he has not finished. It stays in this browser. */
export interface Stay {
  /** The step at which he stopped. */
  step: string;
  /** The steps whose task is done. */
  done: string[];
  /** Milliseconds since 1970. */
  at: number;
}
export type Stays = Partial<Record<LessonId, Stay>>;

const KEY = "handfirst.steps.1";

let seen: string | null = null;
let known: Stays = {};
/** Every lesson that was begun and not finished; the same object as long as nothing has changed. */
export function stays(): Stays {
  try {
    const now = localStorage.getItem(KEY);
    if (now !== seen) {
      seen = now;
      const all: unknown = JSON.parse(now ?? "{}");
      known = all && typeof all === "object" && !Array.isArray(all) ? (all as Stays) : {};
    }
  } catch {
    known = {};
  }
  return known;
}

function write(all: Stays) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
    dispatchEvent(new Event("handfirst-runs"));
  } catch {
    // A private window may refuse to keep anything. The lesson itself does not need it.
  }
}

/** Called at every step. As long as nothing is done and the first step stands there, nothing has begun. */
export function stayAt(lesson: LessonId, step: string, done: readonly string[], first: boolean): void {
  if (first && !done.length) return;
  write({ ...stays(), [lesson]: { step, done: [...done], at: Date.now() } });
}

/** The lesson was done to its end, so it begins at the beginning again. */
export function leave(lesson: LessonId): void {
  if (!stays()[lesson]) return;
  const rest = { ...stays() };
  delete rest[lesson];
  write(rest);
}

export function adoptSteps(all: Stays): void {
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function forgetSteps(): void {
  localStorage.removeItem(KEY);
}
