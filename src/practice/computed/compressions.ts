import { KEPT } from "../body";
import type { Look, Recording } from "../types";
import { Chance } from "./chance";

/** A stretch of the run: so many compressions at this rate, or a rest. */
export type Stretch = { reps: number; rate: number; depth?: number; bend?: number } | { rest: number };

export interface ComputedOptions {
  fps?: number;
  /** Trembling of the points, in heights of the picture. */
  noise?: number;
  /** Share of pictures in which nobody is found. */
  gaps?: number;
  /** Mirror left and right. */
  flip?: boolean;
  seed?: number;
  /** Milliseconds before the first compression. */
  before?: number;
}

const ASPECT = 16 / 9;

/**
 * A kneeling person seen from the front and a little from the side, pressing on a cushion on the
 * floor. Calculated, not filmed: it is for drawing a screen and for tests of the counting.
 */
export function computedCompressions(stretches: Stretch[], options: ComputedOptions = {}): Recording {
  const { fps = 30, noise = 0.0025, gaps = 0, flip = false, seed = 7, before = 1800 } = options;
  const chance = new Chance(seed);
  const reps: number[] = [];
  const pauses: [number, number][] = [];
  const bends: [number, number][] = [];
  let t = before;
  let depth = 0.045;
  const depths: number[] = [];
  for (const s of stretches) {
    if ("rest" in s) {
      pauses.push([reps.at(-1) ?? t, t + s.rest]);
      t += s.rest;
      continue;
    }
    bends.push([t, s.bend ?? 172]);
    depth = s.depth ?? 0.045;
    for (let i = 0; i < s.reps; i++) {
      const step = 60000 / s.rate;
      t += chance.around(step, step * 0.035);
      reps.push(Math.round(t));
      depths.push(chance.around(depth, depth * 0.08));
    }
  }
  for (const p of pauses) p[1] = reps.find((r) => r > p[0] + 1) ?? p[1];
  const end = t + 1500;

  const looks: Look[] = [];
  let at = 0;
  let from = 0;
  while (at < end) {
    const now = at;
    while (from < reps.length - 1 && reps[from + 1] < now - 400) from++;
    let press = 0;
    for (let i = Math.max(0, from - 1); i < Math.min(reps.length, from + 4); i++) {
      const left = i > 0 ? Math.min(600, reps[i] - reps[i - 1]) : 600;
      const right = i < reps.length - 1 ? Math.min(600, reps[i + 1] - reps[i]) : 600;
      const d = now - reps[i];
      const width = d < 0 ? left : right;
      if (Math.abs(d) < width / 2) press = Math.max(press, depths[i] * (0.5 + 0.5 * Math.cos((2 * Math.PI * d) / width)));
    }
    const bend = [...bends].reverse().find(([when]) => when <= now + 700)?.[1] ?? 172;
    const begun = Math.min(1, Math.max(0, (now - before + 900) / 700));
    looks.push(chance.next() < gaps ? empty(now) : pose(now, press, bend, begun, noise, chance, flip));
    at += 1000 / fps + chance.around(0, 1.5);
  }
  return { format: 1, practice: "compressions", way: "camera", from: "computed", aspect: ASPECT, looks, marks: { reps, pauses } };
}

function empty(t: number): Look {
  return { t: Math.round(t), pose: null, hands: [], light: 0.5, work: 18 };
}

function pose(t: number, press: number, bend: number, begun: number, noise: number, chance: Chance, flip: boolean): Look {
  const lean = press * 0.7;
  const rest = 1 - begun;
  // Heights of the picture; x is divided by the shape of the picture at the end.
  const at: Record<number, [number, number]> = {
    0: [0.93, 0.2 + lean],
    7: [0.98, 0.19 + lean],
    8: [0.87, 0.19 + lean],
    11: [1.05, 0.33 + lean],
    12: [0.77, 0.32 + lean],
    23: [1.03, 0.68 + lean * 0.3],
    24: [0.86, 0.67 + lean * 0.3],
    25: [1.16, 0.88],
    26: [0.7, 0.87],
    27: [1.1, 0.95],
    28: [0.78, 0.95],
  };
  const hands: [number, number] = [0.9, 0.77 + press - rest * 0.16];
  for (const [shoulder, elbow, wrist, side] of [
    [11, 13, 15, 1],
    [12, 14, 16, -1],
  ]) {
    const s = at[shoulder];
    const w: [number, number] = [hands[0] + side * 0.012, hands[1] - (side === 1 ? 0.012 : 0)];
    const dx = w[0] - s[0];
    const dy = w[1] - s[1];
    const d = Math.hypot(dx, dy);
    // The elbow stands out from the line between shoulder and wrist by as much as the angle asks for.
    const out = (d / 2) * Math.tan((((180 - (rest > 0.3 ? 140 : bend)) / 2) * Math.PI) / 180);
    at[elbow] = [(s[0] + w[0]) / 2 + (side * out * Math.abs(dy)) / d, (s[1] + w[1]) / 2 - (side * out * dx) / d];
    at[wrist] = w;
  }
  const flat: number[] = [];
  for (const i of KEPT) {
    const p = at[i];
    const x = chance.around(p[0], noise) / ASPECT;
    flat.push(round(flip ? 1 - x : x), round(chance.around(p[1], noise)), 0, i > 26 ? 0.4 : 0.97);
  }
  return {
    t: Math.round(t),
    pose: flat,
    hands: [hand(at[16], "right", chance, noise, flip), hand(at[15], "left", chance, noise, flip)],
    light: 0.52,
    work: Math.round(chance.around(18, 3)),
  };
}

/** A hand laid flat, fingers towards the camera and a little to the side. */
function hand(wrist: [number, number], side: "left" | "right", chance: Chance, noise: number, flip: boolean): Look["hands"][number] {
  const p: number[] = [];
  const dir = side === "left" ? -1 : 1;
  const put = (x: number, y: number) => {
    const u = chance.around(wrist[0] + dir * x, noise) / ASPECT;
    p.push(rough(flip ? 1 - u : u), rough(chance.around(wrist[1] + y, noise)), 0);
  };
  put(0, 0);
  for (let finger = 0; finger < 5; finger++) {
    for (let joint = 1; joint <= 4; joint++) {
      const reach = finger === 0 ? 0.017 * joint : 0.03 + 0.014 * joint;
      const turn = 0.35 + finger * 0.28;
      put(Math.cos(turn) * reach, Math.sin(turn) * reach * 0.8);
    }
  }
  return { side, sure: 0.9, p };
}

function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function rough(n: number): number {
  return Math.round(n * 1000) / 1000;
}
