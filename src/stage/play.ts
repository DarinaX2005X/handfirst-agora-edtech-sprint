import { Studio, type Shot } from "./studio";

/** The most pixels one picture may have. Fewer are used when the device cannot keep up. */
const BUDGET = 1_600_000;
/** A picture is not drawn more often than this, also on a screen with 120 or 165 pictures a second. */
const GAP = 14;
/** So long after the last scroll the picture comes to life. */
const REST = 130;
/** A canvas whose size changes is stretched until it has been at rest for this long. */
const SETTLE = 180;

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
  settle?: ReturnType<typeof setTimeout>;
};

export type Loop = { stop(): void; once(): void };

const views = new Set<View>();
let live: View | null = null;
let holder: HTMLDivElement | null = null;
let request = 0;
let last = 0;
let quality = 1;
let late = 0;
let drawn = 0;
let scrolledAt = -1e9;
let listening = false;
let asleep = false;

function listen() {
  if (listening) return;
  listening = true;
  addEventListener("scroll", () => (scrolledAt = performance.now()), { passive: true, capture: true });
}

const pixels = (v: View) => [Math.round(v.w * v.ratio), Math.round(v.h * v.ratio)] as const;

function measure(v: View) {
  const w = v.still.clientWidth;
  const h = v.still.clientHeight;
  if (!w || !h) return false;
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((BUDGET * quality) / (w * h)));
  if (w === v.w && h === v.h && ratio === v.ratio) return false;
  v.w = w;
  v.h = h;
  v.ratio = ratio;
  // The one buffer is as large as the largest section needs it, so that moving on never makes a new one.
  Studio.get().reserve(...pixels(v));
  v.fit?.(w, h);
  return true;
}

const draw = (v: View) => Studio.get().render(v.shot, ...pixels(v));

/** Leaves the picture of a section in its own canvas, so that nothing goes empty when the live one moves on. */
function photograph(v: View) {
  const [w, h] = pixels(v);
  if (!w || !h) return;
  if (v.still.width !== w || v.still.height !== h) {
    v.still.width = w;
    v.still.height = h;
  }
  draw(v);
  Studio.get().copy(v.still);
  v.still.style.visibility = "";
}

/** Puts the live canvas over the section `v`. */
function stand(v: View) {
  const { canvas, size } = Studio.get();
  if (live && live !== v && views.has(live)) photograph(live);
  live = v;
  if (!holder) {
    holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.append(canvas);
  }
  const s = v.still;
  const look = getComputedStyle(s);
  // Chrome leaves out what an opaque thing covers of a live picture, for example the bar at the bottom. As pictures
  // from the graphics card are stored upside down, it takes that part off at the top. A filter that changes nothing
  // makes it put the whole picture together first.
  holder.style.cssText = `position:absolute;overflow:hidden;filter:brightness(1);pointer-events:none;left:${s.offsetLeft}px;top:${s.offsetTop}px;width:${v.w}px;height:${v.h}px;z-index:${look.zIndex};background:${look.backgroundColor}`;
  // Whatever the section says about its own canvas must not reach the live one.
  canvas.style.cssText = `position:absolute;inset:0 auto auto 0;opacity:1;transition:none;max-width:none;width:${size.w / v.ratio}px;height:${size.h / v.ratio}px`;
  draw(v);
  if (holder.previousElementSibling !== s) s.after(holder);
  s.style.visibility = "hidden";
}

/** Goes along with a section that is just changing its size: stretched, until the picture is drawn anew. */
function follow(v: View) {
  if (!holder) return;
  const s = v.still;
  const { canvas, size } = Studio.get();
  Object.assign(holder.style, { left: `${s.offsetLeft}px`, top: `${s.offsetTop}px`, width: `${s.clientWidth}px`, height: `${s.clientHeight}px` });
  canvas.style.width = `${(size.w / v.ratio) * (s.clientWidth / v.w)}px`;
  canvas.style.height = `${(size.h / v.ratio) * (s.clientHeight / v.h)}px`;
}

/** Takes the live canvas away when its section has gone and no other one is in sight. */
function leave() {
  if (!live || !holder || choose()) return;
  if (views.has(live)) live.still.style.visibility = "";
  live = null;
  holder.remove();
}

function choose() {
  let best: View | null = null;
  // A canvas marked with data-off lies behind another picture and rests.
  for (const v of views) if (v.part > 0 && !("off" in v.still.dataset) && (!best || v.part > best.part * 1.15)) best = v;
  return best;
}

function run(now: number) {
  request = requestAnimationFrame(run);
  if (now - scrolledAt < REST) {
    last = now;
    return;
  }
  const gap = now - last;
  if (gap < GAP) return;
  last = now;
  const v = choose();
  if (!v) {
    if (live && "off" in live.still.dataset) leave();
    return;
  }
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
  else draw(v);
  v.dirty = false;
  drawn++;
  // Many late pictures mean that this device needs a smaller one.
  if (drawn > 20) late = gap > 21 && gap < 200 ? late + 1 : Math.max(0, late - 0.34);
  if (late > 14 && quality > 0.34) {
    quality *= 0.72;
    late = 0;
    drawn = 0;
    if (measure(v)) v.dirty = true;
  }
}

function wake() {
  cancelAnimationFrame(request);
  if (asleep || ![...views].some((v) => v.part > 0)) return;
  last = performance.now();
  request = requestAnimationFrame(run);
}

/** While the page is being made ready nothing plays, so that all the time goes into the making. */
export function sleep(on: boolean) {
  asleep = on;
  wake();
}

/** The section that will be seen first when the page opens gets its live picture beforehand. */
export function settle() {
  for (const v of views) {
    const box = v.still.getBoundingClientRect();
    const w = Math.min(innerWidth, box.right) - Math.max(0, box.left);
    const h = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
    v.part = Math.max(0, w) * Math.max(0, h);
  }
  const v = choose();
  if (v) stand(v);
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
  if (live && views.has(live)) live.dirty = true;
  v.shape = new ResizeObserver(() => {
    if (!v.still.clientWidth) {
      // Its place on the page has gone. When it was out of sight already, nothing else says so.
      v.part = 0;
      if (v === live) leave();
      return;
    }
    if (v === live) follow(v);
    if (v.still.clientWidth === v.w && v.still.clientHeight === v.h) return;
    clearTimeout(v.settle);
    v.settle = setTimeout(() => {
      if (!measure(v)) return;
      if (v === live) v.dirty = true;
      else {
        photograph(v);
        if (live) live.dirty = true;
      }
    }, SETTLE);
  });
  v.watch = new IntersectionObserver(
    ([e]) => {
      v.part = e.intersectionRect.height * e.intersectionRect.width;
      if (v === live && !v.part && !v.still.clientWidth) leave();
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
      clearTimeout(v.settle);
      v.watch?.disconnect();
      v.shape?.disconnect();
      still.style.visibility = "";
      if (live === v) {
        live = null;
        holder?.remove();
      }
      wake();
    },
    once() {
      v.dirty = true;
    },
  };
}
