import { changed, type Key } from "./moves";
import { ends, hand, FLAT, EASY } from "./poses";
import { AT, HAND, mix, stance, type Stance } from "./rig";
import type { HandPose } from "@/stage/pose";

const numbers = (h: HandPose) => [...h.at, ...h.fingers, ...h.palm, ...h.elbow, ...h.bend, h.spread ?? 0];
const foot = (at: number[], toe: number[], sole: number[], knee: number[]) => [...at, ...toe, ...sole, ...knee];
const Q = Math.PI / 2;

/**
 * Somebody goes down on the back. Everything is described from where the breastbone will come to
 * lie: the feet stand at x = 1.1 and the face looks to +x. `start` is the body as it stands there.
 */
export function collapse(start: Stance): Key[] {
  const lying = ends("lying")[0];
  const x = 1.08;
  const feet = {
    footL: foot([x, 0.085, -0.1], [1, 0, -0.18], [0, -1, 0], [1, 0, -0.1]),
    footR: foot([x - 0.03, 0.085, 0.1], [1, 0, 0.18], [0, -1, 0], [1, 0, 0.1]),
  };
  const clutch = numbers(hand([x + 0.2, 1.2, 0.03], [0.05, 0.3, -1], [-1, 0.1, -0.1], [0.3, -0.6, 1], [0.3, 0.5, 0.55, 0.6, 0.62]));
  const pressed = changed(start, {
    hips: [x - 0.01, 0.9, 0], turn: [Q, 0.14, 0], spine: [0, 0.14, 0], chest: [0, 0.12, 0], neck: [0, 0.16, 0], head: [0, 0.2, 0], shoulders: [0.1, 0.14], handR: clutch, ...feet,
  });
  const reeling = changed(pressed, {
    hips: [x - 0.08, 0.87, 0.05], turn: [Q + 0.16, 0.02, -0.12], spine: [0.05, 0.12, 0.08], chest: [0.08, 0.08, 0.06], neck: [0, 0.1, 0.08], head: [0.1, 0.12, 0.14], shoulders: [0.08, 0.14],
    handL: numbers(hand([x + 0.02, 0.98, -0.46], [0.3, -0.3, -1], [0.2, -1, 0.1], [-0.6, -0.3, -0.8], FLAT, 0.8)),
    footR: foot([x - 0.24, 0.085, 0.14], [1, 0, 0.3], [0, -1, 0], [1, 0, 0.2]),
  });
  // The knees give way and nothing holds any more: head and arms simply follow.
  const buckling = changed(reeling, {
    hips: [x - 0.24, 0.55, 0.1], turn: [Q + 0.24, 0.2, -0.2], spine: [0.05, 0.24, 0.08], chest: [0.05, 0.2, 0.06], neck: [0.1, 0.36, 0.16], head: [0.1, 0.42, 0.2], shoulders: [0.02, 0.02],
    handL: numbers(hand([x - 0.02, 0.44, -0.24], [0.25, -1, -0.15], [0.3, 0.1, 1], [-0.8, 0, -0.6], EASY, 0.3)),
    handR: numbers(hand([x + 0.02, 0.52, 0.32], [0.2, -1, 0.2], [0.2, 0.1, -1], [-0.7, 0, 0.8], EASY, 0.3)),
    footL: foot([x + 0.02, 0.09, -0.12], [1, -0.05, -0.25], [0.05, -1, 0], [1, 0.3, -0.35]),
    footR: foot([x - 0.18, 0.09, 0.16], [1, -0.05, 0.35], [0.05, -1, 0], [1, 0.3, 0.45]),
  });
  const seated = changed(buckling, {
    hips: [x - 0.56, 0.16, 0.05], turn: [Q + 0.12, -0.42, -0.16], spine: [0, 0.2, 0.05], chest: [0, 0.14, 0.04], neck: [0.05, 0.1, 0.12], head: [0.05, 0.12, 0.16], shoulders: [0.05, 0.05],
    handL: numbers(hand([x - 0.52, 0.16, -0.36], [0.7, -0.2, -0.7], [0, -1, 0], [-0.7, 0.1, -0.8], EASY, 0.4)),
    handR: numbers(hand([x - 0.46, 0.18, 0.46], [0.8, -0.2, 0.6], [0, -1, 0], [-0.6, 0.1, 0.9], EASY, 0.4)),
    footL: foot([x + 0.05, 0.1, -0.13], [0.75, 0.55, -0.3], [0.55, -0.75, 0], [0.6, 1, -0.45]),
    footR: foot([x - 0.02, 0.1, 0.17], [0.75, 0.55, 0.4], [0.55, -0.75, 0], [0.6, 1, 0.6]),
  });
  const landing = changed(lying, {
    hips: [0.3, 0.13, 0.0], turn: [Q + 0.03, -Q + 0.06, 0], chest: [0, 0.1, 0], neck: [0, 0.02, 0], head: [0, -0.05, 0.05],
    handL: numbers(hand([0.2, 0.15, -0.5], [0.4, 0.4, -0.8], [0.2, 0.8, -0.2], [0, -0.5, -1], EASY, 0.6)),
    handR: numbers(hand([0.12, 0.14, 0.52], [0.4, 0.35, 0.9], [0.1, 0.9, 0.1], [-0.2, -0.5, 1], EASY, 0.6)),
    footL: foot([1.1, 0.17, -0.12], [0.4, 0.9, -0.3], [1, -0.4, 0], [0.2, 1, -0.2]),
    footR: foot([1.08, 0.14, 0.15], [0.4, 0.8, 0.5], [1, -0.4, 0.1], [0.2, 1, 0.35]),
  });
  const rebound = changed(landing, { chest: [0, 0.05, 0], neck: [0, -0.16, 0], head: [-0.05, -0.2, 0.02] });
  return [
    { at: 0, pose: start },
    { at: 0.55, pose: pressed },
    { at: 1.25, pose: reeling },
    { at: 1.66, pose: buckling, ease: "in" },
    { at: 1.9, pose: seated },
    { at: 2.16, pose: landing, ease: "in" },
    { at: 2.34, pose: rebound, ease: "out" },
    { at: 2.95, pose: lying },
  ];
}

/** The seconds at which the body meets the ground, for dust, sound and the shake of the eyes. */
export const HITS = [1.9, 2.16] as const;

/** One gasp: the mouth falls open, the chin goes up, the shoulders lift, and then nothing again. */
export function gasp(s: Stance, u: number) {
  const up = Math.sin(Math.min(1, u * 1.6) * Math.PI) ** 2 * (u < 0.63 ? 1 : 0);
  s[AT.neck + 1] -= up * 0.14;
  s[AT.head + 1] -= up * 0.12;
  s[AT.chest + 1] -= up * 0.05;
  s[AT.shoulders] += up * 0.09;
  s[AT.shoulders + 1] += up * 0.09;
  return up;
}

export { HAND, mix, stance };
