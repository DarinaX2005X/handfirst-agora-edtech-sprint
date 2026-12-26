import type { Finish, Mason } from "../engine/mason";
import { clump, dice, wall } from "./houses";
import { plant } from "./things";

type Hole = readonly [number, number, number, number];

export type CasaSpec = {
  width: number;
  floors: number;
  /** Glazed tiles in this colour, or a painted wall. */
  tiles?: string;
  paint: string;
  /** The colour of doors, shutters and railings. */
  accent: string;
  seed: number;
  ground: "open" | "doors";
  /** Seen only from afar. */
  plain?: boolean;
};

export const GROUND = 3.7;
const FLOOR = 3.15;
const STONE: Finish = { color: "#EFE4D6" };
const GLASS: Finish = { color: "#5C86B8", gloss: 0.9 };

/** How high such a house is up to the edge of its roof. */
export const heightOf = (floors: number) => GROUND + floors * FLOOR + 0.35;

/** A tall window that opens like a door onto a railing of thin iron. */
function window(m: Mason, r: () => number, [a, b, c, d]: Hole, s: CasaSpec, balcony: boolean) {
  const w = c - a, h = d - b, x = (a + c) / 2;
  m.use(GLASS);
  m.quad([a, b, -0.16], [c, b, -0.16], [c, d, -0.16], [a, d, -0.16]);
  if (r() < 0.75) {
    // Linen behind the glass, drawn back a little.
    m.use({ color: "#F7F1EA", surface: "cloth" });
    const k = 0.16 + r() * 0.24;
    m.quad([a, b, -0.15], [a + w * k, b, -0.15], [a + w * k * 0.7, d, -0.15], [a, d, -0.15]);
    m.quad([c - w * k, b, -0.15], [c, b, -0.15], [c, d, -0.15], [c - w * k * 0.7, d, -0.15]);
  }
  m.use({ color: "#FFFDF8" });
  m.box(x, b, -0.13, 0.05, h, 0.05);
  for (const y of [0.34, 0.68]) m.box(x, b + h * y, -0.13, w, 0.035, 0.045);
  for (const sx of [a + 0.025, c - 0.025]) m.box(sx, b, -0.13, 0.05, h, 0.05);
  // The frame of pale stone around it.
  m.use(STONE);
  m.box(a - 0.09, b - 0.02, 0.03, 0.18, h + 0.02, 0.07);
  m.box(c + 0.09, b - 0.02, 0.03, 0.18, h + 0.02, 0.07);
  m.box(x, d, 0.03, w + 0.36, 0.2, 0.08);
  if (!s.plain) m.box(x, d + 0.2, 0.05, w + 0.5, 0.06, 0.16);
  if (!balcony) {
    m.box(x, b - 0.1, 0.05, w + 0.4, 0.1, 0.14);
    return;
  }
  m.box(x, b - 0.14, 0.2, w + 0.5, 0.13, 0.46, 0.02);
  m.use({ color: s.accent });
  m.box(x, b + 0.92, 0.38, w + 0.42, 0.04, 0.035);
  m.box(x, b + 0.08, 0.38, w + 0.42, 0.025, 0.025);
  const n = s.plain ? 6 : 13;
  for (let i = 0; i <= n; i++) m.box(x - (w + 0.4) / 2 + ((w + 0.4) * i) / n, b, 0.38, 0.018, 0.92, 0.018);
  for (const e of [-1, 1]) m.box(x + (e * (w + 0.42)) / 2, b + 0.92, 0.2, 0.03, 0.03, 0.38);
  if (!s.plain && r() < 0.5) m.in(x + (r() - 0.5) * w * 0.6, b, 0.24, 0, () => plant(m, Math.floor(r() * 90), 0.55 + r() * 0.25, "#C9714A"));
}

/** Wash hung below a window, as every street of the old town has it. */
export function washing(m: Mason, r: () => number, x: number, y: number, w: number) {
  m.use({ color: "#8A93A8" });
  m.tube([[x - w / 2, y, 0.3], [x + w / 2, y, 0.3]], 0.006, 4, 0.05);
  const colors = ["#FFFDF8", "#FF7A66", "#FFD166", "#8FD3F4", "#FFFDF8", "#B9E4C9", "#C9B1E8"];
  let at = x - w / 2 + 0.08;
  while (at < x + w / 2 - 0.3) {
    const wide = 0.22 + r() * 0.26, long = 0.3 + r() * 0.4, t = y - 0.03;
    m.use({ color: colors[Math.floor(r() * colors.length)], sway: 0.4, surface: "cloth" });
    m.quad([at, t - long, 0.3], [at + wide, t - long, 0.3], [at + wide, t, 0.3], [at, t, 0.3]);
    m.quad([at + wide, t - long, 0.296], [at, t - long, 0.296], [at, t, 0.296], [at + wide, t, 0.296]);
    at += wide + 0.05 + r() * 0.1;
  }
}

/** A house of the old town: glazed tiles, pale stone, a roof of red clay with a window in it. */
export function casa(m: Mason, s: CasaSpec) {
  const r = dice(s.seed);
  const W = s.width / 2;
  const seed = Math.floor(r() * 4) / 4 + 0.05;
  const body: Finish = s.tiles ? { color: s.tiles, surface: "azulejo", seed, gloss: 0.35 } : { color: s.paint, surface: "plaster", seed: r() };
  const top = GROUND + s.floors * FLOOR;
  const n = Math.max(2, Math.round(s.width / 1.75));
  const step = s.width / n;

  // The foot of the house is stone, whatever is above it.
  if (s.ground === "doors") {
    const holes: Hole[] = [];
    for (let i = 0; i < n; i++) holes.push([-W + step * (i + 0.5) - 0.52, 0, -W + step * (i + 0.5) + 0.52, 2.75]);
    wall(m, -W, 0, W, GROUND, holes, { ...(s.tiles && r() < 0.4 ? body : { color: s.paint, surface: "plaster", seed: r() }), foot: 0.25 } as Finish);
    holes.forEach((h, i) => {
      const x = (h[0] + h[2]) / 2;
      m.use({ color: i % 3 === 1 ? "#8A5A3A" : s.accent, surface: "planks", foot: 0.2 });
      m.quad([h[0], 0, -0.14], [h[2], 0, -0.14], [h[2], 2.15, -0.14], [h[0], 2.15, -0.14], [0.8, 0.8, 1, 1]);
      m.use(GLASS);
      m.quad([h[0], 2.15, -0.14], [h[2], 2.15, -0.14], [h[2], 2.75, -0.14], [h[0], 2.75, -0.14]);
      m.use(STONE);
      m.box(h[0] - 0.1, 0, 0.03, 0.2, 2.75, 0.08);
      m.box(h[2] + 0.1, 0, 0.03, 0.2, 2.75, 0.08);
      m.box(x, 2.75, 0.03, 1.44, 0.22, 0.09);
      m.box(x, 0, 0.1, 1.2, 0.1, 0.3);
    });
  } else {
    m.use({ ...STONE, foot: 0.2 });
    for (const e of [-1, 1]) m.box(e * (W - 0.17), 0, -0.12, 0.34, GROUND, 0.3);
    // A little below the ceiling of the shop: two surfaces in one plane would flicker.
    wall(m, -W, 3.035, W, GROUND, [], STONE);
    m.quad([-W, 3.035, -0.27], [W, 3.035, -0.27], [W, 3.035, 0], [-W, 3.035, 0], [0.5, 0.5, 0.8, 0.8]);
  }
  m.use(STONE);
  m.box(0, GROUND - 0.1, 0.05, s.width, 0.2, 0.2);
  for (const e of [-1, 1]) m.box(e * (W - 0.12), GROUND, 0.02, 0.24, top - GROUND, 0.07);

  for (let f = 0; f < s.floors; f++) {
    const y = GROUND + f * FLOOR;
    const last = f === s.floors - 1;
    const low = last && s.floors > 2 ? 0.85 : 0.22;
    const holes: Hole[] = [];
    for (let i = 0; i < n; i++) holes.push([-W + step * (i + 0.5) - 0.47, y + low, -W + step * (i + 0.5) + 0.47, y + (last ? 2.35 : 2.5)]);
    wall(m, -W, y, W, y + FLOOR, holes, body);
    holes.forEach((h) => window(m, r, h, s, low < 0.5));
    if (!s.plain && low > 0.5 && r() < 0.7) washing(m, r, -W + step * (Math.floor(r() * n) + 0.5), y + 0.7, step * 0.95);
  }

  // The edge of the roof, the clay above it, and somebody who lives under it.
  m.use(STONE);
  m.box(0, top, 0.1, s.width + 0.04, 0.16, 0.42);
  m.box(0, top + 0.16, 0.16, s.width + 0.06, 0.12, 0.58);
  const rise = 2.1, deep = 4.2;
  m.use({ color: "#D9714A", surface: "roof", seed: r() });
  m.quad([-W, top + 0.28, 0.42], [W, top + 0.28, 0.42], [W, top + 0.28 + rise, -deep], [-W, top + 0.28 + rise, -deep]);
  m.quad([W, top + 0.28, -2 * deep], [-W, top + 0.28, -2 * deep], [-W, top + 0.28 + rise, -deep], [W, top + 0.28 + rise, -deep]);
  if (!s.plain && r() < 0.75) {
    const x = (r() - 0.5) * s.width * 0.4;
    m.use({ color: s.paint, surface: "plaster" });
    m.box(x, top + 0.5, -1.05, 1.3, 1.35, 1.2);
    m.use(GLASS);
    m.box(x, top + 0.85, -0.44, 0.8, 0.8, 0.03);
    m.use({ color: "#FFFDF8" });
    m.box(x, top + 0.85, -0.42, 0.05, 0.8, 0.03);
    m.use({ color: "#D9714A", surface: "roof" });
    m.quad([x - 0.8, top + 1.8, -0.3], [x, top + 2.3, -0.3], [x, top + 2.3, -2.4], [x - 0.8, top + 1.8, -2.4]);
    m.quad([x, top + 2.3, -0.3], [x + 0.8, top + 1.8, -0.3], [x + 0.8, top + 1.8, -2.4], [x, top + 2.3, -2.4]);
    m.use(STONE);
    m.slab([[x - 0.72, top + 1.8], [x + 0.72, top + 1.8], [x, top + 2.24]], -0.46, -0.4);
  }
  m.use({ color: "#EFD9C6", surface: "plaster" });
  m.box(W - 0.6, top + 1, -2.6, 0.5, 1.9, 0.5);
  m.use({ color: "#D9714A" });
  for (const dx of [-0.12, 0.12]) m.cylinder(W - 0.6 + dx, top + 2.9, -2.6, 0.07, 0.28, 0.06, 8);
  // Side walls, seen where a neighbour is lower.
  m.use({ color: s.paint, surface: "plaster", seed: 0.3 });
  for (const e of [1, -1]) {
    const x = e * W;
    const [p, q] = e > 0 ? [0, -2 * deep] : [-2 * deep, 0];
    m.quad([x, 0, p], [x, 0, q], [x, top + 0.28, q], [x, top + 0.28, p], [0.8, 0.8, 1, 1]);
    const a = m.point(x, top + 0.28, p, e, 0, 0), b = m.point(x, top + 0.28, q, e, 0, 0), c = m.point(x, top + 0.28 + rise, -deep, e, 0, 0);
    m.tri(a, b, c);
  }
  return top + 0.4;
}

/** A lantern on an arm of iron, on the wall of a house. */
export function lantern(m: Mason, x: number, y: number) {
  m.use({ color: "#24324A" });
  m.tube([[x, y, 0], [x, y + 0.1, 0.35], [x, y, 0.72]], 0.022, 6);
  m.tube([[x, y - 0.35, 0], [x, y - 0.02, 0.4]], 0.014, 5);
  m.box(x, y - 0.12, 0.72, 0.26, 0.05, 0.26);
  m.use({ color: "#FFF3D6", gloss: 0.8 });
  m.lathe(x, y - 0.55, 0.72, [[0.07, 0], [0.13, 0.42]], 6);
  m.use({ color: "#24324A" });
  m.lathe(x, y - 0.07, 0.72, [[0.16, 0], [0.06, 0.13], [0, 0.22]], 6);
  m.cylinder(x, y - 0.6, 0.72, 0.08, 0.05, 0.08, 6);
}

/** A jacaranda in June: more blossom than leaves, and a carpet of it on the stones. */
export function jacaranda(m: Mason, seed: number, height = 7, spread = 2.8) {
  const r = dice(seed);
  m.use({ color: "#7A6A78", surface: "plaster", foot: 0.3 });
  m.lathe(0, 0, 0, [[0.3, 0], [0.2, 0.25], [0.17, 1.3], [0.14, height * 0.42]], 10);
  const tones = ["#8E6AD8", "#A583E6", "#7A58C6", "#B99BF0", "#6E9A5A"];
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + seed, d = i === 0 ? 0 : spread * (0.35 + r() * 0.5);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = height * (0.72 + r() * 0.26) + (i === 0 ? 0.7 : 0);
    m.use({ color: "#7A6A78" });
    if (i) m.tube([[0, height * 0.38, 0], [x * 0.5, y - 1.2, z * 0.5], [x, y - 0.2, z]], 0.045, 5);
    m.use({ color: tones[i % 5], surface: "leaves", sway: 0.5, foot: 0.4 });
    clump(m, r, x, y, z, spread * (0.32 + r() * 0.16));
  }
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * spread * 1.25;
    m.use({ color: tones[Math.floor(r() * 4)] });
    m.in(Math.cos(a) * d, 0.012, Math.sin(a) * d, r() * 6, () => m.box(0, 0, 0, 0.05, 0.006, 0.03));
  }
}
