/** A name plate: the middle of its upper edge, and its size. */
export interface Plate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  job: string;
}

/** Whoever comes first here keeps the place, and the others make room. */
const FIRST = ["push", "next", "fetch", "call"];
const GAP = 8;

const rank = (job: string) => (FIRST.includes(job) ? FIRST.indexOf(job) : FIRST.length);
const cover = (a: Plate, b: Plate) => {
  const w = (a.w + b.w) / 2 + GAP - Math.abs(a.x - b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) + GAP - Math.max(a.y, b.y);
  return w > 0.5 && h > 0.5 ? w * h : 0;
};

/**
 * People who kneel together stand so close that their plates would cover each other. The plate of
 * the one who pushes stays where it is, every other one goes to the nearest free place, and none
 * leaves the picture. `taken` is what the screen itself needs, such as the panels with the buttons.
 */
export function apart(plates: readonly Plate[], room: { w: number; top: number; bottom: number }, taken: readonly Omit<Plate, "id" | "job">[] = []): Plate[] {
  const inside = (p: Plate): Plate => ({
    ...p,
    x: Math.min(room.w - p.w / 2 - GAP, Math.max(p.w / 2 + GAP, p.x)),
    y: Math.min(room.bottom - p.h, Math.max(room.top, p.y)),
  });
  const done: Plate[] = taken.map((t) => ({ ...t, id: "", job: "" }));
  for (const own of [...plates].sort((a, b) => rank(a.job) - rank(b.job)).map(inside)) {
    const xs = [own.x, ...done.flatMap((d) => [d.x - (d.w + own.w) / 2 - GAP, d.x + (d.w + own.w) / 2 + GAP])];
    const ys = [own.y, ...done.flatMap((d) => [d.y + d.h + GAP, d.y - own.h - GAP])];
    let best = own;
    let least = Infinity;
    for (const x of xs)
      for (const y of ys) {
        const p = inside({ ...own, x, y });
        // Where there is no free place at all, the least covered one is taken.
        const cost = done.reduce((sum, d) => sum + cover(p, d), 0) * 1000 + Math.hypot(p.x - own.x, p.y - own.y);
        if (cost < least) [best, least] = [p, cost];
      }
    done.push(best);
  }
  return done.slice(taken.length);
}
