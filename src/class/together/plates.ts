/** A name plate: the middle of its upper edge, and its size. */
export interface Plate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  job: string;
}

export type Area = Omit<Plate, "id" | "job">;

/** Whoever comes first here keeps the place, and the others make room. */
const FIRST = ["push", "next", "lay", "shock", "fetch", "call"];
const GAP = 8;
/** So many pixels a plate rather moves than hide a whole face. */
const FACE = 700;

const rank = (job: string) => (FIRST.includes(job) ? FIRST.indexOf(job) : FIRST.length);
const cover = (a: Area, b: Area) => {
  const w = (a.w + b.w) / 2 + GAP - Math.abs(a.x - b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) + GAP - Math.max(a.y, b.y);
  return w > 0.5 && h > 0.5 ? w * h : 0;
};

/** A plate in its place. Without room for it, `clear` is false and it is not shown: half a name helps nobody. */
export type Placed = Plate & { clear: boolean };

/**
 * People who kneel together stand so close that their plates would cover each other. The plate of
 * the one who pushes stays where it is, every other one goes to the nearest free place, and none
 * leaves the picture. `taken` is what has to stay free: the panels with the buttons, and the people at the cushion.
 * A face stays free as long as there is any other place, also far away.
 */
export function apart(plates: readonly Plate[], room: { w: number; top: number; bottom: number }, taken: readonly Area[] = [], faces: readonly Area[] = []): Placed[] {
  const inside = (p: Plate): Plate => ({
    ...p,
    x: Math.min(room.w - p.w / 2 - GAP, Math.max(p.w / 2 + GAP, p.x)),
    y: Math.min(room.bottom - p.h, Math.max(room.top, p.y)),
  });
  const done: Plate[] = taken.map((t) => ({ ...t, id: "", job: "" }));
  return [...plates]
    .sort((a, b) => rank(a.job) - rank(b.job))
    .map(inside)
    .map((own) => {
      const round = [...done, ...faces];
      const xs = [own.x, ...round.flatMap((d) => [d.x - (d.w + own.w) / 2 - GAP, d.x + (d.w + own.w) / 2 + GAP])];
      const ys = [own.y, ...round.flatMap((d) => [d.y + d.h + GAP, d.y - own.h - GAP])];
      let best = own;
      let least = Infinity;
      let clear = false;
      for (const x of xs)
        for (const y of ys) {
          const p = inside({ ...own, x, y });
          const hidden = done.reduce((sum, d) => sum + cover(p, d), 0);
          const face = faces.reduce((sum, f) => sum + cover(p, f) / (f.w * f.h), 0);
          const cost = hidden * 1000 + face * FACE + Math.hypot(p.x - own.x, p.y - own.y);
          if (cost < least) [best, least, clear] = [p, cost, hidden === 0];
        }
      if (clear) done.push(best);
      return { ...best, clear };
    });
}
