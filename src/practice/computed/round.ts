import type { Look, Recording } from "../types";
import { Chance } from "./chance";
import { type ComputedOptions, beatsOf, pressAt } from "./compressions";
import { ASPECT, type Posture, type Spot, person } from "./person";

type Hands = { left: Spot; right: Spot };
/** At this moment the hands are here; between two moments they glide. */
type Key = [number, Hands];

const CHEST: Spot = [0.9, 0.8];
const LAP: Hands = { left: [1.08, 0.66], right: [0.72, 0.66] };
const PRESS: Hands = { left: [0.912, 0.758], right: [0.888, 0.77] };

export interface RoundOptions extends ComputedOptions {
  /** How far beside its place the first pad is laid, in heights of the picture. */
  miss?: number;
  /** Touches the cushion while the machine looks at the heart. */
  touch?: boolean;
  /** Milliseconds between the shock and the first compression. */
  late?: number;
  /** The sheets have the colour of the cushion. */
  sameColour?: boolean;
}

/** Thirty compressions, two pads, hands off, a shock, compressions again. Calculated. */
export function computedRound(options: RoundOptions = {}): Recording {
  const { fps = 30, noise = 0.0025, seed = 5, miss = 0, touch = false, late = 2500, sameColour = false } = options;
  const chance = new Chance(seed);
  const first = beatsOf([{ reps: 30, rate: 110 }], 1800, chance);
  const keys: Key[] = [
    [0, LAP],
    [900, LAP],
    [1600, PRESS],
    [first.end + 300, PRESS],
    [first.end + 1000, LAP],
  ];
  // The arm of this figure is about 0.45 heights long; the places are the ones the judge asks for.
  const arm = 0.46;
  const pads: { at: Spot; laid: number }[] = [];
  let t = first.end + 2500;
  for (const [x, y] of [
    [0.2, -0.08],
    [0, 0.17],
  ]) {
    const place: Spot = [CHEST[0] + x * arm + (pads.length ? 0 : miss), CHEST[1] + y * arm];
    const hand: Spot = [place[0] + 0.001, place[1] - 0.021];
    const laying: Hands = { left: hand, right: LAP.right };
    keys.push([t, LAP], [t + 700, laying], [t + 1500, laying], [t + 2100, LAP]);
    pads.push({ at: place, laid: t + 1100 });
    t += 4000;
  }
  const clear = t;
  if (touch) keys.push([clear + 1500, LAP], [clear + 2000, PRESS], [clear + 2500, PRESS], [clear + 3100, LAP]);
  const shock = clear + (touch ? 7300 : 3000);
  const second = beatsOf([{ reps: 13, rate: 112 }], shock + late, chance);
  keys.push([shock + late - 700, LAP], [shock + late - 100, PRESS], [second.end + 2000, PRESS]);

  const beats = [...first.beats, ...second.beats];
  const looks: Look[] = [];
  for (let now = 0; now < second.end + 900; now += 1000 / fps + chance.around(0, 1.5)) {
    const hands = glide(keys, now);
    const press = pressAt(beats, now);
    const posture: Posture = {
      left: [hands.left[0], hands.left[1] + press],
      right: [hands.right[0], hands.right[1] + press],
      sink: press * 1.05,
      bend: hands.left[1] > 0.74 ? 172 : 140,
    };
    const look = person(now, posture, chance, noise);
    const colour = (pad: { laid: number }) => (now > pad.laid && !sameColour ? [0.94, 0.93, 0.9] : [0.35, 0.42, 0.62]);
    const pad = pads.find((p) => now < p.laid + 1500) ?? pads[1];
    look.patches = [...colour(pad), 0.35, 0.42, 0.62].map((c) => Math.round(chance.around(c, 0.006) * 1000) / 1000);
    looks.push(look);
  }
  return {
    format: 1,
    practice: "defibrillator-round",
    way: "camera",
    from: "computed",
    aspect: ASPECT,
    looks,
    marks: { reps: beats.map((b) => b.at) },
  };
}

function glide(keys: Key[], t: number): Hands {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  const [t0, a] = keys[i];
  const next = keys[i + 1];
  if (!next) return a;
  const part = Math.min(1, Math.max(0, (t - t0) / (next[0] - t0)));
  const s = part * part * (3 - 2 * part);
  const mix = (p: Spot, q: Spot): Spot => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
  return { left: mix(a.left, next[1].left), right: mix(a.right, next[1].right) };
}

export interface HoldOptions extends ComputedOptions {
  /** Seconds from the beginning at which the hands lift, and for how long. */
  lifts?: [number, number][];
  /** How high they are lifted, in heights of the picture: 0.05 is about five centimetres. */
  height?: number;
  seconds?: number;
  /** Heights of the picture by which the whole body sways. */
  sway?: number;
}

/** Two hands that press on a folded towel, and sometimes look under it. Calculated. */
export function computedHold(options: HoldOptions = {}): Recording {
  const { fps = 30, noise = 0.0025, seed = 3, lifts = [], height = 0.08, seconds = 66, sway = 0.006 } = options;
  const chance = new Chance(seed);
  const looks: Look[] = [];
  for (let now = 0; now < seconds * 1000; now += 1000 / fps + chance.around(0, 1.5)) {
    const s = now / 1000;
    const down = Math.min(1, Math.max(0, (s - 1) / 0.6));
    const up = Math.max(0, ...lifts.map(([from, long]) => Math.min(1, Math.max(0, Math.min((s - from) / 0.25, (from + long - s) / 0.25)))));
    const x = sway * Math.sin(s * 0.9);
    const y = 0.77 - 0.14 * (1 - down) - height * up;
    const apart = 0.12 * (1 - down);
    looks.push(person(now, { left: [0.912 + x + apart, y - 0.012], right: [0.888 + x - apart, y], sink: 0.02 * down + sway * 0.5 * Math.sin(s * 0.7), bend: 168 }, chance, noise));
  }
  return { format: 1, practice: "wound-pressure", way: "camera", from: "computed", aspect: ASPECT, looks, marks: { pauses: lifts.map(([a, l]) => [a * 1000, (a + l) * 1000]) } };
}
