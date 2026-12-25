import type { Recording } from "../types";
import type { Source, SourceNews } from "./source";

/** Plays the numbers of a recording at the speed at which they were taken. */
export function replaySource(recording: Recording, speed: number): Source {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pause = () => clearTimeout(timer);
  return {
    stream: null,
    pause,
    close: pause,
    async start(tell: (news: SourceNews) => void) {
      pause();
      const looks = recording.looks ?? [];
      const moves = recording.moves ?? [];
      const all = looks.length ? looks : moves;
      let i = 0;
      tell({ type: "open", aspect: recording.aspect });
      const began = performance.now();
      const step = () => {
        const t = (performance.now() - began) * speed + (all[0]?.t ?? 0);
        // Late pictures are given one after another, so that nothing is lost on a busy page.
        const from = i;
        while (i < all.length && all[i].t <= t) i++;
        if (looks.length) for (const look of looks.slice(from, i)) tell({ type: "look", look });
        else if (i > from) tell({ type: "moves", moves: moves.slice(from, i) });
        if (i >= all.length) {
          tell({ type: "end" });
          return;
        }
        timer = setTimeout(step, Math.max(4, (all[i].t - t) / speed));
      };
      step();
    },
  };
}
