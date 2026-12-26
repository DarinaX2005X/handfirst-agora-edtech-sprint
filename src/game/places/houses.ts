import type { Finish, Mason } from "../engine/mason";
import { cooler, plant, tank } from "./things";

/** A repeatable stream of random numbers, so that a street looks the same on every visit. */
export function dice(seed: number) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

type Hole = readonly [x0: number, y0: number, x1: number, y1: number];

/** A wall in the plane z = 0 that looks to +z, with openings and the depth of the wall inside them. */
export function wall(m: Mason, x0: number, y0: number, x1: number, y1: number, holes: readonly Hole[], finish: Finish, thick = 0.22) {
  m.use(finish);
  const cuts = (a: number, b: number, list: number[]) => [...new Set([a, b, ...list.filter((v) => v > a && v < b)])].sort((p, q) => p - q);
  const xs = cuts(x0, x1, holes.flatMap((h) => [h[0], h[2]]));
  const ys = cuts(y0, y1, holes.flatMap((h) => [h[1], h[3]]));
  for (let j = 0; j < ys.length - 1; j++) {
    // Whole strips between two openings become one piece.
    let from = -1;
    for (let i = 0; i <= xs.length - 1; i++) {
      const inside = i < xs.length - 1 && !holes.some((h) => (xs[i] + xs[i + 1]) / 2 > h[0] && (xs[i] + xs[i + 1]) / 2 < h[2] && (ys[j] + ys[j + 1]) / 2 > h[1] && (ys[j] + ys[j + 1]) / 2 < h[3]);
      if (inside && from < 0) from = i;
      if (!inside && from >= 0) {
        m.quad([xs[from], ys[j], 0], [xs[i], ys[j], 0], [xs[i], ys[j + 1], 0], [xs[from], ys[j + 1], 0]);
        from = -1;
      }
    }
  }
  for (const [a, b, c, d] of holes) {
    const t = -thick;
    m.quad([a, b, t], [a, b, 0], [a, d, 0], [a, d, t], [0.5, 0.8, 0.8, 0.5]);
    m.quad([c, b, 0], [c, b, t], [c, d, t], [c, d, 0], [0.8, 0.5, 0.5, 0.8]);
    m.quad([a, d, 0], [c, d, 0], [c, d, t], [a, d, t], [0.7, 0.7, 0.4, 0.4]);
    m.quad([a, b, t], [c, b, t], [c, b, 0], [a, b, 0], [0.7, 0.7, 1, 1]);
  }
}

const LIT: Finish[] = [
  { color: "#FFC46B", glow: 0.2 },
  { color: "#FFD99A", glow: 0.26 },
  { color: "#FFAE5A", glow: 0.15 },
  { color: "#BFE6FF", glow: 0.17 },
  { color: "#FFB39A", glow: 0.14 },
];
const DARK: Finish = { color: "#22315F", gloss: 0.3 };

function pane(m: Mason, r: () => number, [a, b, c, d]: Hole, z = -0.2, chance = 0.55) {
  const lit = r() < chance;
  const f = lit ? LIT[Math.floor(r() * LIT.length)] : DARK;
  m.use(f);
  m.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z]);
  if (lit) {
    // Curtains, and sometimes the lamp behind them.
    const w = c - a;
    m.use({ color: r() < 0.5 ? "#C9565A" : "#D98B5A", glow: 0.05, surface: "cloth" });
    const k = 0.14 + r() * 0.26;
    m.quad([a, b, z + 0.02], [a + w * k, b, z + 0.02], [a + w * k * 0.8, d, z + 0.02], [a, d, z + 0.02]);
    if (r() < 0.7) m.quad([c - w * k, b, z + 0.02], [c, b, z + 0.02], [c, d, z + 0.02], [c - w * k * 0.8, d, z + 0.02]);
  }
  m.use({ color: "#E7DCE6" });
  m.box((a + c) / 2, b, z + 0.03, 0.045, d - b, 0.05);
  m.box((a + c) / 2, b + (d - b) * 0.68, z + 0.03, c - a, 0.045, 0.05);
}

function shutters(m: Mason, [a, b, c, d]: Hole, color: string, open: number) {
  m.use({ color, surface: "slats" });
  const w = (c - a) / 2;
  for (const s of [-1, 1]) m.in(s < 0 ? a : c, b, 0.02, s < 0 ? -Math.PI + open : -open + Math.PI, () => m.box(s < 0 ? -w / 2 : w / 2, 0, 0, w, d - b, 0.035));
}

export type HouseSpec = {
  width: number;
  floors: number;
  paint: string;
  trim: string;
  accent: string;
  seed: number;
  /** What the ground floor looks like; "open" leaves it to a shop. */
  ground: "open" | "shutter" | "door";
  depth?: number;
  /** Fewer things on houses that are never seen from near. */
  plain?: boolean;
};

export const GROUND_FLOOR = 3.5;
const FLOOR = 3.1;

/** A narrow Vietnamese tube house: four metres wide, as high as the family needed it. */
export function house(m: Mason, s: HouseSpec) {
  const r = dice(s.seed);
  const W = s.width / 2;
  const body: Finish = { color: s.paint, surface: "plaster", seed: r() };
  const trim: Finish = { color: s.trim };
  const top = GROUND_FLOOR + s.floors * FLOOR;
  const depth = s.depth ?? 9;

  if (s.ground !== "open") {
    const door: Hole = s.ground === "shutter" ? [-W + 0.35, 0, W - 0.35, 2.75] : [-W + 0.5, 0, W - 0.5, 2.6];
    wall(m, -W, 0, W, GROUND_FLOOR, [door], { ...body, foot: 0.35 });
    if (s.ground === "shutter") {
      m.use({ color: s.accent, surface: "slats", foot: 0.3 });
      m.quad([door[0], 0, -0.14], [door[2], 0, -0.14], [door[2], door[3], -0.14], [door[0], door[3], -0.14], [0.6, 0.6, 1, 1]);
    } else {
      m.use({ color: s.accent, surface: "planks", foot: 0.3 });
      const n = 4;
      const w = (door[2] - door[0]) / n;
      for (let i = 0; i < n; i++) m.box(door[0] + w * (i + 0.5), 0, -0.14, w - 0.03, door[3], 0.05, 0.01);
      if (r() < 0.7) {
        m.use({ color: "#FFD99A", glow: 0.22 });
        m.quad([door[0], door[3] - 0.45, -0.1], [door[2], door[3] - 0.45, -0.1], [door[2], door[3] - 0.06, -0.1], [door[0], door[3] - 0.06, -0.1]);
      }
    }
    m.use({ color: s.trim });
    m.box(0, door[3], 0.02, s.width - 0.5, 0.14, 0.12);
  } else {
    m.use({ ...body, foot: 0.3 });
    m.box(-W + 0.13, 0, -0.13, 0.26, GROUND_FLOOR, 0.26);
    m.box(W - 0.13, 0, -0.13, 0.26, GROUND_FLOOR, 0.26);
    // A little below the ceiling of the shop: two surfaces in one plane would flicker.
    wall(m, -W, 2.985, W, GROUND_FLOOR, [], body);
    m.quad([-W, 2.985, -0.26], [W, 2.985, -0.26], [W, 2.985, 0], [-W, 2.985, 0], [0.5, 0.5, 0.8, 0.8]);
  }

  for (let f = 0; f < s.floors; f++) {
    const y = GROUND_FLOOR + f * FLOOR;
    const style = Math.floor(r() * 4);
    m.use(trim);
    m.box(0, y - 0.07, 0.05, s.width, 0.14, 0.2);
    if (style === 0) {
      // A balcony over the whole width, with plants and a door of glass.
      const door: Hole = [-0.75, y + 0.12, 0.75, y + 2.35];
      const side: Hole = [W - 1.0, y + 0.95, W - 0.35, y + 2.1];
      const holes = W > 1.9 ? [door, side] : [door];
      wall(m, -W, y, W, y + FLOOR, holes, body);
      for (const h of holes) pane(m, r, h);
      m.use(trim);
      m.box(0, y - 0.02, 0.5, s.width - 0.1, 0.14, 1.0);
      m.use({ color: s.accent });
      m.box(0, y + 1.0, 0.95, s.width - 0.16, 0.05, 0.05);
      m.box(0, y + 0.2, 0.95, s.width - 0.16, 0.035, 0.035);
      const n = s.plain ? 8 : 15;
      for (let i = 0; i <= n; i++) m.box(-W + 0.12 + ((s.width - 0.24) * i) / n, y + 0.12, 0.95, 0.022, 0.9, 0.022);
      if (!s.plain) {
        for (let i = 0; i < 4; i++) m.in(-W + 0.4 + r() * (s.width - 0.8), y + 0.12, 0.72, 0, () => plant(m, Math.floor(r() * 90), 0.85 + r() * 0.5));
        if (r() < 0.6) laundry(m, r, -W + 0.3, y + 2.15, 0.6, s.width - 0.6);
      }
    } else if (style === 1) {
      // Two windows with wooden shutters.
      const holes: Hole[] = [[-W * 0.72, y + 0.85, -W * 0.16, y + 2.35], [W * 0.16, y + 0.85, W * 0.72, y + 2.35]];
      wall(m, -W, y, W, y + FLOOR, holes, body);
      for (const h of holes) {
        pane(m, r, h);
        shutters(m, h, s.accent, 0.35 + r() * 0.5);
        m.use(trim);
        m.box((h[0] + h[2]) / 2, h[1] - 0.09, 0.06, h[2] - h[0] + 0.2, 0.09, 0.18);
      }
      if (!s.plain && r() < 0.8) m.in(0, y + 0.2, 0, 0, () => cooler(m));
    } else if (style === 2) {
      // The caged balcony, full of what does not fit inside.
      const hole: Hole = [-W + 0.3, y + 0.15, W - 0.3, y + 2.6];
      wall(m, -W, y, W, y + FLOOR, [hole], body, 1.0);
      pane(m, r, hole, -1.0, 0.75);
      m.use({ color: "#AEB6CF" });
      const n = s.plain ? 7 : 12;
      for (let i = 0; i <= n; i++) m.box(hole[0] + ((hole[2] - hole[0]) * i) / n, hole[1], 0.02, 0.02, hole[3] - hole[1], 0.02);
      for (let i = 0; i < 4; i++) m.box(0, hole[1] + 0.02 + i * 0.8, 0.02, hole[2] - hole[0], 0.025, 0.025);
      if (!s.plain) {
        laundry(m, r, hole[0] + 0.1, y + 2.3, -0.3, hole[2] - hole[0] - 0.2);
        m.in(hole[0] + 0.5, y + 0.15, -0.35, 0, () => plant(m, Math.floor(r() * 90), 1.1));
        m.in(hole[2] - 0.55, y + 0.15, -0.35, 0, () => plant(m, Math.floor(r() * 90), 0.9, "#3FA9E0"));
      }
    } else {
      // A band of windows, an awning and an air conditioner.
      const hole: Hole = [-W + 0.45, y + 0.95, W - 0.45, y + 2.3];
      wall(m, -W, y, W, y + FLOOR, [hole], body);
      const n = 3;
      const w = (hole[2] - hole[0]) / n;
      for (let i = 0; i < n; i++) pane(m, r, [hole[0] + i * w, hole[1], hole[0] + (i + 1) * w, hole[3]], -0.16, 0.45);
      m.use({ color: s.accent, surface: "corrugated" });
      m.quad([hole[0] - 0.15, hole[3] + 0.02, 0.75], [hole[2] + 0.15, hole[3] + 0.02, 0.75], [hole[2] + 0.15, hole[3] + 0.42, 0], [hole[0] - 0.15, hole[3] + 0.42, 0]);
      m.quad([hole[0] - 0.15, hole[3] + 0.42, 0], [hole[2] + 0.15, hole[3] + 0.42, 0], [hole[2] + 0.15, hole[3] + 0.02, 0.75], [hole[0] - 0.15, hole[3] + 0.02, 0.75], [0.5, 0.5, 0.8, 0.8]);
      if (!s.plain) m.in(W - 0.75, y + 0.25, 0, 0, () => cooler(m));
    }
  }

  // Roof: a low wall, water, green, and a lamp somebody forgot.
  m.use(trim);
  m.box(0, top - 0.05, 0.04, s.width + 0.06, 0.2, 0.24);
  m.use(body);
  m.box(0, top, -0.1, s.width, 0.8, 0.2);
  m.use({ color: s.paint });
  m.quad([-W, top, 0], [W, top, 0], [W, top, -depth], [-W, top, -depth]);
  if (r() < 0.75) m.in(-W * 0.35, top, -1.4 - r(), 0, () => tank(m), 0.85);
  if (r() < 0.6) {
    m.use({ color: "#7E8AAE", surface: "corrugated" });
    const z = -2.6;
    m.quad([-W, top + 2.3, z + 2.2], [W, top + 2.3, z + 2.2], [W, top + 2.9, z - 1.2], [-W, top + 2.9, z - 1.2]);
    m.quad([-W, top + 2.9, z - 1.2], [W, top + 2.9, z - 1.2], [W, top + 2.3, z + 2.2], [-W, top + 2.3, z + 2.2], [0.5, 0.5, 0.7, 0.7]);
    m.use({ color: "#5B6488" });
    for (const x of [-W + 0.1, W - 0.1]) m.box(x, top, z + 2.1, 0.07, 2.35, 0.07);
  }
  if (!s.plain) for (let i = 0; i < 3; i++) m.in(-W + 0.4 + r() * (s.width - 0.8), top + 0.75, -0.1, 0, () => plant(m, Math.floor(r() * 90), 1.2));
  // The side walls rise above lower neighbours.
  m.use({ color: s.paint, surface: "plaster", seed: 0.3 });
  m.quad([W, 0, 0], [W, 0, -depth], [W, top + 0.6, -depth], [W, top + 0.6, 0], [0.7, 0.7, 1, 1]);
  m.quad([-W, 0, -depth], [-W, 0, 0], [-W, top + 0.6, 0], [-W, top + 0.6, -depth], [0.7, 0.7, 1, 1]);
  return top;
}

function laundry(m: Mason, r: () => number, x: number, y: number, z: number, w: number) {
  m.use({ color: "#6E7694" });
  m.tube([[x, y, z], [x + w, y, z]], 0.008, 4, 0.06);
  const colors = ["#FF6A5E", "#FFE9DF", "#7EC8F2", "#FFB13D", "#BDF3E1", "#C9A0E8"];
  let at = x + 0.12;
  while (at < x + w - 0.35) {
    const wide = 0.24 + r() * 0.22;
    const long = 0.34 + r() * 0.35;
    m.use({ color: colors[Math.floor(r() * colors.length)], sway: 0.35, surface: "cloth" });
    const t = y - 0.05;
    m.quad([at, t - long, z], [at + wide, t - long, z], [at + wide, t, z], [at, t, z]);
    m.quad([at + wide, t - long, z - 0.004], [at, t - long, z - 0.004], [at, t, z - 0.004], [at + wide, t, z - 0.004]);
    at += wide + 0.07 + r() * 0.12;
  }
}

/** A pole of concrete with everything the city has ever hung on it. */
export function pole(m: Mason, r: () => number, lamp = true, reach = 1.9) {
  m.use({ color: "#8E93AE", surface: "plaster", foot: 0.3 });
  m.cylinder(0, 0, 0, 0.16, 8.4, 0.11, 10);
  m.use({ color: "#5B6488" });
  for (const y of [6.4, 7.1, 7.8]) m.box(0, y, 0, 1.5, 0.09, 0.09);
  m.use({ color: "#C98A5A", gloss: 0.4 });
  for (const y of [6.49, 7.19, 7.89]) for (const x of [-0.62, -0.3, 0.3, 0.62]) m.cylinder(x, y, 0, 0.035, 0.12, 0.028, 7);
  // The bundle of old lines, wound up and left there.
  m.use({ color: "#1E2142" });
  for (let i = 0; i < 6; i++) {
    const y = 5.0 + r() * 0.9;
    const a = r() * 6.28;
    const s = 0.16 + r() * 0.16;
    m.in(Math.cos(a) * 0.17, y, Math.sin(a) * 0.17, a, () => {
      const n = 14;
      const ring = Array.from({ length: n + 1 }, (_, k) => [Math.cos((k / n) * 6.283) * s, Math.sin((k / n) * 6.283) * s * 1.15, 0] as [number, number, number]);
      m.tube(ring, 0.014, 4);
    });
  }
  m.use({ color: "#C4CBDF", foot: 0.2 });
  m.box(0, 1.35, 0.2, 0.36, 0.5, 0.2, 0.02);
  if (!lamp) return;
  m.use({ color: "#6E7694" });
  m.tube([[0, 6.0, 0], [0, 6.35, reach * 0.55], [0, 6.42, reach]], 0.035, 7);
  m.use({ color: "#5B6488" });
  m.box(0, 6.36, reach + 0.12, 0.2, 0.1, 0.52, 0.03);
  m.use({ color: "#FFE3A8", glow: 1 });
  m.box(0, 6.345, reach + 0.12, 0.15, 0.02, 0.42);
}

/** Lines between two poles: some tight, some hanging low. */
export function lines(m: Mason, r: () => number, ax: number, az: number, bx: number, bz: number) {
  m.use({ color: "#1B1D3E" });
  const across = Math.atan2(bz - az, bx - ax);
  const ox = -Math.sin(across), oz = Math.cos(across);
  for (const y of [6.62, 7.32, 8.02]) for (const o of [-0.62, 0.3, 0.62]) m.tube([[ax + ox * o, y, az + oz * o], [bx + ox * o, y, bz + oz * o]], 0.011, 3, 0.3 + r() * 0.25);
  for (let i = 0; i < 9; i++) {
    const y = 5.1 + r() * 0.9;
    m.tube([[ax, y, az + 0.1], [bx, y + r() * 0.4 - 0.2, bz + 0.1]], 0.012 + r() * 0.012, 3, 0.45 + r() * 0.8);
  }
}

/** An old street tree, its foot painted white. */
export function tree(m: Mason, seed: number, height = 7.5, spread = 2.7) {
  const r = dice(seed);
  m.use({ color: "#6B5A78", surface: "plaster", foot: 0.3 });
  m.lathe(0, 0, 0, [[0.36, 0], [0.24, 0.22], [0.2, 1.2], [0.17, height * 0.5], [0.1, height * 0.72]], 11);
  m.use({ color: "#E9E4F2", foot: 0.3 });
  m.lathe(0, 0, 0, [[0.372, 0], [0.252, 0.22], [0.213, 1.12]], 11);
  const greens = ["#1F7F63", "#2A9270", "#17685A", "#37A47A"];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const d = i === 0 ? 0 : spread * (0.42 + r() * 0.4);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const y = height * (0.78 + r() * 0.24) + (i === 0 ? 0.9 : 0);
    m.use({ color: "#6B5A78" });
    if (i) m.tube([[0, height * (0.4 + r() * 0.16), 0], [x * 0.55, y - 1.1, z * 0.55], [x, y - 0.3, z]], 0.05, 5);
    m.use({ color: greens[i % 4], surface: "leaves", sway: 0.55, foot: 0.5 });
    clump(m, r, x, y, z, spread * (0.4 + r() * 0.16));
  }
}

/** A cloud of leaves: a ball with a ragged outline. */
export function clump(m: Mason, r: () => number, x: number, y: number, z: number, size: number) {
  const a = r() * 6.28, b = r() * 6.28;
  const seg = 14, rows = 9;
  const start: number[] = [];
  for (let k = 0; k <= rows; k++) {
    const t = (k / rows) * Math.PI;
    for (let s = 0; s <= seg; s++) {
      const u = ((s % seg) / seg) * Math.PI * 2;
      const nx = Math.cos(u) * Math.sin(t), ny = -Math.cos(t), nz = Math.sin(u) * Math.sin(t);
      const bump = 1 + 0.16 * Math.sin(u * 5 + a + t * 3) * Math.sin(t) + 0.12 * Math.sin(t * 7 + b + u * 3) * Math.sin(t);
      start.push(m.point(x + nx * size * bump, y + ny * size * 0.66 * bump, z + nz * size * bump, nx, ny * 1.3, nz, 0.45 + 0.55 * (ny * 0.5 + 0.5)));
    }
  }
  for (let k = 0; k < rows; k++)
    for (let s = 0; s < seg; s++) {
      const i = k * (seg + 1) + s;
      m.tri(start[i], start[i + seg + 1], start[i + seg + 2]);
      m.tri(start[i], start[i + seg + 2], start[i + 1]);
    }
}
