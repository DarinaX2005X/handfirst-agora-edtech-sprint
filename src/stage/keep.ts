import { Studio, type Shot } from "./studio";

/**
 * Scenes that have been built stay for the whole visit. Whoever goes from the first page into a lesson
 * and back finds them ready, with everything still on the graphics card.
 */
const built = new Map<string, Promise<unknown>>();
const warm = new WeakSet<object>();

export function kept<T>(name: string, make: () => Promise<T>): Promise<T> {
  const known = built.get(name) as Promise<T> | undefined;
  if (known) return known;
  const made = make();
  made.catch(() => built.delete(name));
  built.set(name, made);
  return made;
}

/** Draws every state of a scene once, out of sight, unless that has been done already. */
export async function warmUp(shot: Shot, states: (() => void)[], draw = () => Studio.get().render(shot, 960, 600), whole = true) {
  if (warm.has(shot)) return;
  await Studio.get().prepare(shot);
  for (const state of states) {
    state();
    draw();
    await new Promise((done) => setTimeout(done, 0));
  }
  // Whoever needs only a part of the states leaves the others to the page that shows them.
  if (whole) warm.add(shot);
}
