import { Studio, type Shot } from "./studio";

/** The most pixels one picture may have. Fewer are used when the device cannot keep up. */
const BUDGET = 1_600_000;
/** A picture is not drawn more often than this, also on a screen with 120 or 165 pictures a second. */
const GAP = 14;
/** So long after the last scroll the picture comes to life. */
const REST = 130;

type Frame = (dt: number, now: number) => boolean | void;
type View = {
  still: HTMLCanvasElement;
  shot: Shot;
  frame: Frame;
  fit?: (w: number, h: number) => void;
  w: number;
  h: number;
  ratio: number;
  part: number;
  dirty: boolean;
  watch?: IntersectionObserver;
  shape?: ResizeObserver;
};

export type Loop = { stop(): void; once(): void };

const views = new Set<View>();
let live: View | null = null;
let request = 0;
let last = 0;
let quality = 1;
let late = 0;
let drawn = 0;
let scrolledAt = -1e9;
let listening = false;

const scrolling = (now: number) => now - scrolledAt < REST;

function listen() {
  if (listening) return;
  listening = true;
  addEventListener("scroll", () => (scrolledAt = performance.now()), { passive: true, capture: true });
}

function measure(v: View) {
  const w = v.still.clientWidth;
  const h = v.still.clientHeight;
  if (!w || !h) return false;
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((BUDGET * quality) / (w * h)));
  if (w === v.w && h === v.h && ratio === v.ratio) return false;
  v.w = w;
  v.h = h;
  v.ratio = ratio;
  v.fit?.(w, h);
  v.dirty = true;
  return true;
}

/** Leaves the last picture of a section in its own canvas, so that nothing goes empty when the live one moves on. */
function photograph(v: View) {
  const w = Math.round(v.w * v.ratio);
  const h = Math.round(v.h * v.ratio);
  if (!w || !h) return;
  if (v.still.width !== w || v.still.height !== h) {
    v.still.width = w;
    v.still.height = h;
  }
  Studio.get().draw(v.shot, v.still);
}

function stand(v: View) {
  const { canvas } = Studio.get();
  if (live && live !== v) photograph(live);
  live = v;
  const s = v.still;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = `position:absolute;left:${s.offsetLeft}px;top:${s.offsetTop}px;width:${v.w}px;height:${v.h}px;pointer-events:none;z-index:${getComputedStyle(s).zIndex}`;
  Studio.get().size(Math.round(v.w * v.ratio), Math.round(v.h * v.ratio));
  Studio.get().render(v.shot);
  if (canvas.previousElementSibling !== s) s.after(canvas);
}

function choose() {
  let best: View | null = null;
  for (const v of views) if (v.part > 0 && (!best || v.part > best.part * 1.15)) best = v;
  return best;
}

function run(now: number) {
  request = requestAnimationFrame(run);
  if (scrolling(now)) {
    last = now;
    return;
  }
  const gap = now - last;
  if (gap < GAP) return;
  last = now;
  const v = choose();
  if (!v) return;
  if (v !== live) {
    v.dirty = false;
    v.frame(0, now);
    stand(v);
    drawn = 0;
    return;
  }
  const changed = v.frame(Math.min(0.05, gap / 1000), now) !== false;
  if (!changed && !v.dirty) return;
  if (v.dirty) stand(v);
  else Studio.get().render(v.shot);
  v.dirty = false;
  drawn++;
  // Many late pictures mean that this device needs a smaller one.
  if (drawn > 20) late = gap > 21 && gap < 200 ? late + 1 : Math.max(0, late - 0.34);
  if (late > 14 && quality > 0.34) {
    quality *= 0.72;
    late = 0;
    drawn = 0;
    measure(v);
  }
}

function wake() {
  cancelAnimationFrame(request);
  if (![...views].some((v) => v.part > 0)) return;
  last = performance.now();
  request = requestAnimationFrame(run);
}

/**
 * Gives a canvas of the page a moving picture. Only the section that is looked at most is drawn, and
 * never while the page scrolls; the others show their last picture. `frame` moves the scene and
 * returns false when nothing has changed.
 */
export function play(still: HTMLCanvasElement, shot: Shot, frame: Frame, fit?: (w: number, h: number) => void): Loop {
  listen();
  const v: View = { still, shot, frame, fit, w: 0, h: 0, ratio: 0, part: 0, dirty: true };
  measure(v);
  frame(0, performance.now());
  photograph(v);
  if (live && live !== v) {
    // The live canvas has lent its size for the photograph.
    const { w, h, ratio } = live;
    Studio.get().size(Math.round(w * ratio), Math.round(h * ratio));
    Studio.get().render(live.shot);
  }
  v.shape = new ResizeObserver(() => {
    if (!measure(v)) return;
    if (v !== live) {
      v.dirty = false;
      photograph(v);
      if (live) live.dirty = true;
    }
  });
  v.watch = new IntersectionObserver(
    ([e]) => {
      v.part = e.intersectionRect.height * e.intersectionRect.width;
      wake();
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
  );
  views.add(v);
  v.shape.observe(still);
  v.watch.observe(still);
  return {
    stop() {
      views.delete(v);
      v.watch?.disconnect();
      v.shape?.disconnect();
      if (live === v) {
        live = null;
        Studio.get().canvas.remove();
      }
      wake();
    },
    once() {
      v.dirty = true;
    },
  };
}
