import { Session } from "./session";
import type { Practice, PracticeId, PracticeOptions, Recording } from "./types";

export * from "./types";
export { PRACTICES } from "./info";
export { say } from "./words";
export { createTeam } from "./team";

export function createPractice(id: PracticeId, options?: PracticeOptions): Practice {
  return new Session(id, options);
}

/** Where a recorded run lies. A page that shows one at once asks for it with `preload` while it is still being read. */
export const exampleAt = (id: PracticeId) => `/practice/examples/${id}.json`;

/** A recorded run that a screen can play without a camera. */
export async function loadExample(id: PracticeId): Promise<Recording> {
  const answer = await fetch(exampleAt(id));
  if (!answer.ok) throw new Error(`There is no example of ${id}`);
  return (await answer.json()) as Recording;
}
