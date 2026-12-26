import { FLOW } from "../body";

/** Points of the small picture. Nothing in it moves further than this between two pictures. */
const FARTHEST = 6;
/** Fewer points of a cell than this that are still in the picture say nothing. */
const POINTS = 20;

/**
 * How far each cell of a coarse grid has moved down from one small grey picture to the next: one step
 * of Lucas and Kanade, so hands that hide each other and backs without a face show it just as well as a
 * body that a model has found. A step is right for a movement of about one point. When the pictures
 * come seldom the hands are further away by then, and a second step begins at the place the first
 * one has found.
 */
export function shift(old: ArrayLike<number>, now: ArrayLike<number>, w: number, h: number, seldom: boolean): number[] {
  const out: number[] = [];
  for (let row = 0; row < FLOW.rows; row++) {
    for (let column = 0; column < FLOW.columns; column++) {
      const x0 = Math.max(1, Math.floor((column * w) / FLOW.columns));
      const x1 = Math.min(w - 1, Math.floor(((column + 1) * w) / FLOW.columns));
      const y0 = Math.max(1, Math.floor((row * h) / FLOW.rows));
      const y1 = Math.min(h - 1, Math.floor(((row + 1) * h) / FLOW.rows));
      let right = 0;
      let down = 0;
      let texture = 0;
      for (let step = 0; step < (seldom ? 2 : 1); step++) {
        const dx = Math.round(right);
        const dy = Math.round(down);
        if (step && !dx && !dy) break;
        let xx = 0;
        let yy = 0;
        let xy = 0;
        let xt = 0;
        let yt = 0;
        let n = 0;
        for (let y = Math.max(y0, 1 + dy); y < Math.min(y1, h - 1 + dy); y++) {
          for (let x = Math.max(x0, 1 + dx); x < Math.min(x1, w - 1 + dx); x++) {
            const i = y * w + x;
            const j = (y - dy) * w + x - dx;
            const gx = (now[i + 1] - now[i - 1] + old[j + 1] - old[j - 1]) / 4;
            const gy = (now[i + w] - now[i - w] + old[j + w] - old[j - w]) / 4;
            const gt = now[i] - old[j];
            xx += gx * gx;
            yy += gy * gy;
            xy += gx * gy;
            xt += gx * gt;
            yt += gy * gt;
            n++;
          }
        }
        if (n < POINTS) break;
        // A flat wall has nothing to hold on to: the constant keeps its drift at zero.
        const a = xx / n + FLOW.calm;
        const d = yy / n + FLOW.calm;
        const b = xy / n;
        const det = a * d - b * b;
        const u = -((d * xt) / n - (b * yt) / n) / det;
        const v = -((a * yt) / n - (b * xt) / n) / det;
        if (!step) texture = Math.sqrt(yy / n);
        // From the right place only a little is missing. If it is more, the first step had lost its way.
        else if (Math.hypot(u, v) > 1.5 + Math.hypot(right - dx, down - dy)) break;
        right = within(dx + u);
        down = seldom ? within(dy + v) : v;
      }
      out.push(Math.round((down / h) * 1e5), Math.round(texture * 10));
    }
  }
  return out;
}

const within = (n: number) => Math.max(-FARTHEST, Math.min(FARTHEST, n));
