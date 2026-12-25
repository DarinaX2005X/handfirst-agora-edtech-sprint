import type { Look, Recording } from "../types";
import { Chance } from "./chance";
import { ASPECT, nobody, person } from "./person";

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
  /** One hand presses, the other lies on the thigh. */
  oneHand?: boolean;
}

/** The moments of the lowest points, and how deep each is. */
export interface Beat {
  at: number;
  depth: number;
}

export function beatsOf(stretches: Stretch[], start: number, chance: Chance): { beats: Beat[]; end: number; bends: [number, number][] } {
  const beats: Beat[] = [];
  const bends: [number, number][] = [];
  let t = start;
  for (const s of stretches) {
    if ("rest" in s) {
      t += s.rest;
      continue;
    }
    bends.push([t, s.bend ?? 172]);
    const depth = s.depth ?? 0.045;
    for (let i = 0; i < s.reps; i++) {
      const step = 60000 / s.rate;
      t += chance.around(step, step * 0.035);
      beats.push({ at: Math.round(t), depth: chance.around(depth, depth * 0.08) });
    }
  }
  return { beats, end: t, bends };
}

/** How far down the hands are at this moment. */
export function pressAt(beats: Beat[], now: number): number {
  let press = 0;
  beats.forEach((b, i) => {
    const d = now - b.at;
    if (Math.abs(d) > 320) return;
    const width = d < 0 ? Math.min(600, i ? b.at - beats[i - 1].at : 600) : Math.min(600, i < beats.length - 1 ? beats[i + 1].at - b.at : 600);
    if (Math.abs(d) < width / 2) press = Math.max(press, b.depth * (0.5 + 0.5 * Math.cos((2 * Math.PI * d) / width)));
  });
  return press;
}

/**
 * A kneeling person seen from the front, pressing on a cushion on the floor. Calculated, not
 * filmed: it is for drawing a screen and for tests of the counting.
 */
export function computedCompressions(stretches: Stretch[], options: ComputedOptions = {}): Recording {
  const { fps = 30, noise = 0.0025, gaps = 0, flip = false, seed = 7, before = 1800, oneHand = false } = options;
  const chance = new Chance(seed);
  const { beats, end, bends } = beatsOf(stretches, before, chance);
  const looks: Look[] = [];
  for (let now = 0; now < end + 1200; now += 1000 / fps + chance.around(0, 1.5)) {
    const press = pressAt(beats, now);
    const bend = [...bends].reverse().find(([when]) => when <= now + 700)?.[1] ?? 172;
    const lift = 0.16 * (1 - Math.min(1, Math.max(0, (now - before + 900) / 700)));
    const y = 0.77 + press - lift;
    const posture = { left: [0.912, y - 0.012], right: oneHand ? [0.72, 0.7] : [0.888, y], sink: press * 1.05, bend: lift > 0.05 ? 140 : bend };
    looks.push(chance.next() < gaps ? nobody(now) : person(now, posture as Parameters<typeof person>[1], chance, noise, flip));
  }
  const reps = beats.map((b) => b.at);
  const pauses: [number, number][] = [];
  for (let i = 1; i < reps.length; i++) if (reps[i] - reps[i - 1] > 1500) pauses.push([reps[i - 1], reps[i]]);
  return { format: 1, practice: "compressions", way: "camera", from: "computed", aspect: ASPECT, looks, marks: { reps, pauses } };
}
