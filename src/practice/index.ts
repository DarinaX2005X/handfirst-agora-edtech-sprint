import { PRACTICES } from "./info";
import { Session } from "./session";
import type { Practice, PracticeId, PracticeInfo, PracticeOptions, Recording } from "./types";

export * from "./types";
export { PRACTICES } from "./info";
export { say } from "./words";

export function createPractice(id: PracticeId, options?: PracticeOptions): Practice {
  return new Session(id, options);
}

export function practiceInfo(id: PracticeId): PracticeInfo | null {
  return PRACTICES[id] ?? null;
}

/** A recorded run that a screen can play without a camera. */
export async function loadExample(id: PracticeId): Promise<Recording> {
  const answer = await fetch(`/practice/examples/${id}.json`);
  if (!answer.ok) throw new Error(`There is no example of ${id}`);
  return (await answer.json()) as Recording;
}
