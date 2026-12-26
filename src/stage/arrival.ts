import { langOf } from "@/words/address";
import { letters } from "@/words/letters";
import { pageIsReady } from "@/words/way";
import { settle, sleep } from "./play";

/**
 * What the page waits for before it opens. Every part of it that has to be built announces itself
 * here. The parts are built one after another, each in small pieces, so that the loading screen
 * keeps moving, and nothing is left to be loaded, built or compiled later.
 */
export type Progress = { part: number; name: string | null; open: boolean };
type Listener = (p: Progress) => void;

const waiting: { name: string; make: (step: (part: number) => void) => Promise<void> }[] = [];
const listeners = new Set<Listener>();
let total = 0;
let done = 0;
let running = false;
let progress: Progress = { part: 0, name: null, open: false };

const tell = (next: Partial<Progress>) => {
  progress = { ...progress, ...next };
  for (const l of listeners) l(progress);
};
const breath = () => new Promise<void>((go) => setTimeout(go, 0));

async function work() {
  if (running) return;
  running = true;
  sleep(true);
  // All sections announce themselves in the same moment; wait until the last one has.
  await breath();
  await letters(langOf(location.pathname));
  while (waiting.length) {
    const { name, make } = waiting.shift()!;
    const step = (part: number) => tell({ part: (done + Math.min(1, part)) / total });
    tell({ name });
    try {
      await make(step);
    } catch (e) {
      // A part that fails does not hold the others up.
      console.error(e);
    }
    done++;
    step(0);
    await breath();
  }
  running = false;
  total = done = 0;
  settle();
  tell({ part: 1, name: null, open: true });
  sleep(false);
  // The first moments after opening belong to the movement on the screen.
  setTimeout(pageIsReady, 1600);
}

/** Builds one part of the page when its turn has come. */
export function build(name: string, make: (step: (part: number) => void) => Promise<void>) {
  total++;
  waiting.push({ name, make });
  if (progress.open) progress = { part: 0, name, open: false };
  void work();
}

export function onArrival(listener: Listener) {
  listeners.add(listener);
  // A page without anything to prepare opens at once. All sections have announced themselves by now.
  if (!running && !waiting.length && !progress.open) {
    progress = { part: 1, name: null, open: true };
    setTimeout(pageIsReady, 400);
  }
  listener(progress);
  return () => {
    listeners.delete(listener);
  };
}
