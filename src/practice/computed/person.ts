import { KEPT } from "../body";
import type { Look } from "../types";
import type { Chance } from "./chance";

export const ASPECT = 16 / 9;
/** Heights of the picture; x runs as far as the shape of the picture. */
export type Spot = [number, number];

export interface Posture {
  left: Spot;
  right: Spot;
  /** How far the whole upper body has come down. */
  sink: number;
  /** Angle of the elbows. */
  bend: number;
}

/** A kneeling person seen from the front, built around the places of the two hands. */
export function person(t: number, { left, right, sink, bend }: Posture, chance: Chance, noise: number, flip = false): Look {
  const at: Record<number, Spot> = {
    0: [0.93, 0.2 + sink],
    7: [0.98, 0.19 + sink],
    8: [0.87, 0.19 + sink],
    11: [1.05, 0.33 + sink],
    12: [0.77, 0.32 + sink],
    23: [1.03, 0.68 + sink * 0.3],
    24: [0.86, 0.67 + sink * 0.3],
    25: [1.16, 0.88],
    26: [0.7, 0.87],
    27: [1.1, 0.95],
    28: [0.78, 0.95],
  };
  for (const [shoulder, side, w] of [
    [11, 1, left],
    [12, -1, right],
  ] as [number, number, Spot][]) {
    const s = at[shoulder];
    const dx = w[0] - s[0];
    const dy = w[1] - s[1];
    const d = Math.hypot(dx, dy) || 1;
    // The elbow stands out from the line between shoulder and wrist by as much as the angle asks for.
    const out = (d / 2) * Math.tan((((180 - bend) / 2) * Math.PI) / 180);
    at[shoulder + 2] = [(s[0] + w[0]) / 2 + (side * out * Math.abs(dy)) / d, (s[1] + w[1]) / 2 - (side * out * dx) / d];
    at[shoulder + 4] = w;
    at[shoulder + 6] = [w[0] - side * 0.012, w[1] + 0.03];
    at[shoulder + 8] = [w[0] + side * 0.008, w[1] + 0.034];
  }
  const flat: number[] = [];
  for (const i of KEPT) {
    const x = chance.around(at[i][0], noise) / ASPECT;
    flat.push(fine(flip ? 1 - x : x), fine(chance.around(at[i][1], noise)), 0, i > 26 ? 0.4 : 0.97);
  }
  return {
    t: Math.round(t),
    pose: flat,
    hands: [hand(right, "right", chance, noise, flip), hand(left, "left", chance, noise, flip)],
    light: 0.52,
    work: Math.round(chance.around(18, 3)),
  };
}

export function nobody(t: number): Look {
  return { t: Math.round(t), pose: null, hands: [], light: 0.5, work: 18 };
}

/** A hand laid flat, fingers towards the camera and a little to the side. */
function hand(wrist: Spot, side: "left" | "right", chance: Chance, noise: number, flip: boolean): Look["hands"][number] {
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

function fine(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function rough(n: number): number {
  return Math.round(n * 1000) / 1000;
}
