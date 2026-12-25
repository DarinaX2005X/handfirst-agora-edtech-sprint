import { AT, FOOT, HAND, mix, SIZE, stance, type Root, type Stance } from "./rig";
import { ends, type PoseName } from "./poses";

/** Something a body does over time. It writes where hips, hands and feet are at a moment. */
export type Move = {
  /** Seconds it takes, or Infinity for what goes on by itself. */
  length: number;
  sample(t: number, out: Stance): void;
};

export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Stays in a pose, moving a little between its two ends. `speed` is rounds a second. */
export function hold(name: PoseName, speed = 0.22, phase = 0): Move {
  const [a, b] = ends(name);
  return { length: Infinity, sample: (t, out) => void mix(a, b, 0.5 - 0.5 * Math.cos((t * speed + phase) * Math.PI * 2), out) };
}

/** A pose whose ends are reached by somebody else, such as the depth of a push. */
export function between(name: PoseName, how: () => number): Move {
  const [a, b] = ends(name);
  return { length: Infinity, sample: (_, out) => void mix(a, b, how(), out) };
}

export type Key = { at: number; pose: Stance; ease?: "in" | "out" | "both" };

/** Goes through poses at given moments and stays in the last one. */
export function through(keys: Key[]): Move {
  return {
    length: keys[keys.length - 1].at,
    sample(t, out) {
      let i = 0;
      while (i < keys.length - 2 && t >= keys[i + 1].at) i++;
      const [a, b] = [keys[i], keys[i + 1]];
      let u = clamp((t - a.at) / (b.at - a.at));
      if (b.ease === "in") u = u * u;
      else if (b.ease === "out") u = 1 - (1 - u) * (1 - u);
      else u = ease(u);
      mix(a.pose, b.pose, u, out);
    },
  };
}

const swing = (o: Stance, i: number, x: number, y: number, z: number, side: number, bend: number) => {
  o[i] = x; o[i + 1] = y; o[i + 2] = z;
  o[i + HAND.fingers] = -0.08 * side; o[i + HAND.fingers + 1] = -1 + bend * 1.3; o[i + HAND.fingers + 2] = 0.2 + bend;
  o[i + HAND.palm] = -side; o[i + HAND.palm + 1] = -0.1; o[i + HAND.palm + 2] = 0.1;
  o[i + HAND.elbow] = 0.4 * side; o[i + HAND.elbow + 1] = 0; o[i + HAND.elbow + 2] = -1;
  for (let k = 0; k < 5; k++) o[i + HAND.bend + k] = 0.34 + bend * 0.4 + k * 0.04;
  o[i + HAND.spread] = 0.1;
};

/** How far one goes with a left and a right step together. */
export const cycle = (speed: number, size: number) => (1.02 + 0.36 * Math.min(speed, 4)) * size;

/** Walking and running are one movement with more or less of everything. `phase` counts double steps. */
export function stride(phase: number, speed: number, size: number, o: Stance) {
  const run = ease((speed - 1.9) / 1.3);
  const go = clamp(speed / 0.9);
  const p = phase - Math.floor(phase);
  const wave = Math.sin(p * Math.PI * 2);
  const bob = Math.cos(p * Math.PI * 4);
  const duty = 0.62 - 0.26 * run;
  const reach = (cycle(speed, 1) * duty * 0.5) * go;
  void size;
  o[0] = wave * 0.018; o[1] = 0.9 - 0.035 * run + bob * (0.014 + 0.02 * run) * go; o[2] = 0;
  o[AT.turn] = wave * -0.09 * go; o[AT.turn + 1] = 0.03 + 0.15 * run; o[AT.turn + 2] = wave * 0.035 * go;
  o[AT.spine] = wave * 0.07 * go; o[AT.spine + 1] = 0.02; o[AT.spine + 2] = -wave * 0.025;
  o[AT.chest] = wave * 0.1 * go; o[AT.chest + 1] = 0.03; o[AT.chest + 2] = 0;
  o[AT.neck] = wave * -0.05; o[AT.neck + 1] = 0.04 - 0.06 * run; o[AT.neck + 2] = 0;
  o[AT.head] = wave * -0.03; o[AT.head + 1] = -0.02 - 0.06 * run; o[AT.head + 2] = 0;
  o[AT.shoulders] = 0.03; o[AT.shoulders + 1] = 0.03;
  const arm = (0.17 + 0.12 * run) * go;
  const high = 0.27 * run;
  swing(o, AT.handL, 0.235 - 0.03 * run, 0.872 + high + Math.max(0, -wave) * 0.05, 0.05 + 0.08 * run - wave * arm, 1, run * 0.75);
  swing(o, AT.handR, -0.235 + 0.03 * run, 0.872 + high + Math.max(0, wave) * 0.05, 0.05 + 0.08 * run + wave * arm, -1, run * 0.75);
  for (let k = 0; k < 2; k++) {
    const f = k ? AT.footR : AT.footL;
    const side = k ? -1 : 1;
    let u = p + (k ? 0.5 : 0);
    u -= Math.floor(u);
    let z: number, y = 0.085, pitch: number;
    if (u < duty) {
      const s = u / duty;
      z = reach * (1 - 2 * s);
      const heel = clamp((s - 0.62) / 0.38);
      y += heel * heel * 0.075 * go;
      pitch = heel * -0.75 * go + clamp(1 - s * 6) * 0.3 * go;
    } else {
      const s = (u - duty) / (1 - duty);
      z = -reach + 2 * reach * ease(s);
      y += (Math.sin(s * Math.PI) * (0.06 + 0.2 * run) + (1 - s) * (1 - s) * 0.075) * go;
      pitch = (s < 0.45 ? -0.75 - 0.35 * run : -0.75 + ((s - 0.45) / 0.55) * 1.05) * go;
    }
    o[f] = side * (0.09 - 0.03 * run); o[f + 1] = y; o[f + 2] = z;
    o[f + FOOT.toe] = side * 0.12; o[f + FOOT.toe + 1] = Math.sin(pitch); o[f + FOOT.toe + 2] = Math.cos(pitch);
    o[f + FOOT.sole] = 0; o[f + FOOT.sole + 1] = -Math.cos(pitch); o[f + FOOT.sole + 2] = Math.sin(pitch);
    o[f + FOOT.knee] = side * 0.08; o[f + FOOT.knee + 1] = 0.05; o[f + FOOT.knee + 2] = 1;
  }
}

const PLACES = [AT.hips, AT.handL, AT.handR, AT.footL, AT.footR];
const WAYS = [AT.handL + 3, AT.handL + 6, AT.handL + 9, AT.handR + 3, AT.handR + 6, AT.handR + 9, AT.footL + 3, AT.footL + 6, AT.footL + 9, AT.footR + 3, AT.footR + 6, AT.footR + 9];

/** The same body described from another spot, so that somebody can step from their own feet into the frame of a patient. */
export function rebase(s: Stance, from: Root, to: Root) {
  const a = from.yaw, b = to.yaw;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const k = from.size / to.size;
  for (const i of PLACES) {
    const x = s[i] * from.size, z = s[i + 2] * from.size;
    const wx = ca * x + sa * z + from.x - to.x, wz = -sa * x + ca * z + from.z - to.z;
    s[i] = (cb * wx - sb * wz) / to.size;
    s[i + 1] = s[i + 1] * k + (from.y - to.y) / to.size;
    s[i + 2] = (sb * wx + cb * wz) / to.size;
  }
  const c = Math.cos(a - b), d = Math.sin(a - b);
  for (const i of WAYS) {
    const x = s[i], z = s[i + 2];
    s[i] = c * x + d * z;
    s[i + 2] = -d * x + c * z;
  }
  let yaw = s[AT.turn] + a - b;
  while (yaw > Math.PI) yaw -= Math.PI * 2;
  while (yaw < -Math.PI) yaw += Math.PI * 2;
  s[AT.turn] = yaw;
}

/** A stance made from another one with a few numbers changed. */
export function changed(s: Stance, change: Partial<Record<keyof typeof AT, readonly number[]>>): Stance {
  const o = stance();
  o.set(s);
  for (const [k, v] of Object.entries(change)) o.set(v, AT[k as keyof typeof AT]);
  return o;
}

/** Left becomes right: for whoever kneels on the other side. */
export function mirrored(s: Stance): Stance {
  const o = stance();
  o.set(s);
  o[0] = -s[0];
  for (const i of [AT.turn, AT.spine, AT.chest, AT.neck, AT.head]) {
    o[i] = -s[i];
    o[i + 2] = -s[i + 2];
  }
  o[AT.shoulders] = s[AT.shoulders + 1];
  o[AT.shoulders + 1] = s[AT.shoulders];
  const swap = (a: number, b: number, size: number, flips: number[]) => {
    for (let k = 0; k < size; k++) {
      const sign = flips.includes(k) ? -1 : 1;
      o[a + k] = s[b + k] * sign;
      o[b + k] = s[a + k] * sign;
    }
  };
  swap(AT.handL, AT.handR, 18, [0, 3, 6, 9]);
  swap(AT.footL, AT.footR, 12, [0, 3, 6, 9]);
  return o;
}

/** A pose seen in a mirror, moving between its two ends. */
export function holdMirrored(name: PoseName, speed = 0.22, phase = 0): Move {
  const [a, b] = ends(name).map(mirrored);
  return { length: Infinity, sample: (t, out) => void mix(a, b, 0.5 - 0.5 * Math.cos((t * speed + phase) * Math.PI * 2), out) };
}
