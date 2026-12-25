import { Studio, type Shot } from "./studio";

/** The most pixels one picture may have. Fewer are used when the device cannot keep up. */
const BUDGET = 2_300_000;
let quality = 1;

export type Loop = { stop(): void; once(): void };

/**
 * Draws a shot into a canvas of the page while it can be seen. `frame` moves the scene and returns
 * false when nothing has changed, and then nothing is drawn.
 */
export function play(canvas: HTMLCanvasElement, shot: Shot, frame: (dt: number, now: number) => boolean | void, fit?: (w: number, h: number) => void): Loop {
  let seen = false;
  let request = 0;
  let last = 0;
  let dirty = true;
  let slow = 0;
  let steady = 0;

  const size = () => {
    const box = canvas.getBoundingClientRect();
    const w = canvas.clientWidth || box.width;
    const h = canvas.clientHeight || box.height;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((BUDGET * quality) / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    fit?.(w, h);
    dirty = true;
  };

  const run = (now: number) => {
    request = requestAnimationFrame(run);
    const gap = now - last;
    last = now;
    const dt = Math.min(0.05, gap / 1000);
    const changed = frame(dt, now) !== false;
    if (changed || dirty) {
      Studio.get().draw(shot, canvas);
      dirty = false;
      // Twenty late pictures in a row mean that this device needs a smaller picture.
      if (gap > 24 && gap < 200) slow++;
      else slow = Math.max(0, slow - 1);
      steady++;
      if (slow > 20 && steady > 60 && quality > 0.3) {
        quality *= 0.7;
        slow = 0;
        steady = 0;
        size();
      }
    }
  };

  const watch = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    cancelAnimationFrame(request);
    if (seen) {
      last = performance.now();
      request = requestAnimationFrame(run);
    }
  }, { rootMargin: "80px" });
  const shape = new ResizeObserver(size);
  size();
  shape.observe(canvas);
  watch.observe(canvas);

  return {
    stop() {
      cancelAnimationFrame(request);
      watch.disconnect();
      shape.disconnect();
    },
    once() {
      dirty = true;
    },
  };
}
