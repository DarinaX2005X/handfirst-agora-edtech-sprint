import type { Source, SourceNews } from "./source";

const TICK = 50;

/** Only the time. For practices that are led and not watched: no camera, no sensor, nothing to load. */
export function ledSource(): Source {
  let timer: ReturnType<typeof setInterval> | undefined;
  const pause = () => clearInterval(timer);
  return {
    stream: null,
    async start(tell: (news: SourceNews) => void) {
      pause();
      const began = performance.now();
      tell({ type: "open", aspect: 1 });
      timer = setInterval(() => tell({ type: "look", look: { t: performance.now() - began, pose: null, hands: [] } }), TICK);
    },
    pause,
    close: pause,
  };
}
