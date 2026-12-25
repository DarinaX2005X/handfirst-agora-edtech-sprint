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
    hips: [x - 0.1, 0.86, 0.04], turn: [Q + 0.1, -0.05, -0.1], spine: [0, 0.06, 0.06], chest: [0.05, 0.02, 0.05], neck: [0, -0.06, 0.05], head: [0.1, -0.1, 0.1], shoulders: [0.12, 0.2],
    handL: numbers(hand([x + 0.12, 1.12, -0.42], [0.4, 0.2, -1], [0.1, -1, -0.1], [-0.6, -0.5, -0.8], FLAT, 0.9)),
    footR: foot([x - 0.24, 0.085, 0.14], [1, 0, 0.3], [0, -1, 0], [1, 0, 0.2]),
  });
  const buckling = changed(reeling, {
    hips: [x - 0.34, 0.52, 0.05], turn: [Q + 0.06, -0.12, -0.08], spine: [0, 0.2, 0], chest: [0, 0.16, 0], neck: [0, 0.2, 0.1], head: [0, 0.3, 0.12], shoulders: [0.25, 0.2],
    handL: numbers(hand([x - 0.1, 0.86, -0.52], [0.2, 0.6, -1], [0.3, -0.8, -0.3], [-0.7, 0.2, -0.8], EASY, 0.8)),
    handR: numbers(hand([x - 0.12, 0.82, 0.3], [0.7, -0.3, 0.6], [0, -1, 0], [-0.5, 0, 1], EASY, 0.5)),
    footL: foot([x + 0.02, 0.09, -0.12], [1, -0.05, -0.25], [0.05, -1, 0], [1, 0.3, -0.25]),
    footR: foot([x - 0.18, 0.09, 0.16], [1, -0.05, 0.35], [0.05, -1, 0], [1, 0.3, 0.35]),
  });
  const seated = changed(buckling, {
    hips: [x - 0.6, 0.15, 0.03], turn: [Q + 0.02, -0.62, -0.03], spine: [0, 0.2, 0], chest: [0, 0.12, 0], neck: [0, 0.2, 0], head: [0, 0.32, 0.05], shoulders: [0.3, 0.3],
    handL: numbers(hand([x - 0.72, 0.42, -0.5], [-0.3, 0.7, -0.8], [0.4, -0.5, -0.6], [-0.7, -0.4, -0.8], EASY, 0.8)),
    handR: numbers(hand([x - 0.7, 0.36, 0.52], [-0.2, 0.6, 0.9], [0.4, -0.6, 0.5], [-0.5, -0.4, 1], EASY, 0.7)),
    footL: foot([x + 0.05, 0.1, -0.13], [0.7, 0.6, -0.3], [0.6, -0.7, 0], [0.6, 1, -0.3]),
    footR: foot([x - 0.02, 0.1, 0.17], [0.7, 0.6, 0.4], [0.6, -0.7, 0], [0.6, 1, 0.45]),
  });
  const landing = changed(lying, {
    hips: [0.3, 0.13, 0.0], chest: [0, 0.1, 0], neck: [0, 0.05, 0], head: [0, 0.02, 0],
    handL: numbers(hand([0.02, 0.24, -0.6], [-0.2, 0.6, -0.8], [0.2, 0.7, -0.4], [0, -0.5, -1], EASY, 0.6)),
    handR: numbers(hand([-0.05, 0.2, 0.62], [-0.2, 0.5, 0.9], [0.1, 0.8, 0.2], [-0.2, -0.5, 1], EASY, 0.6)),
    footL: foot([1.1, 0.2, -0.12], [0.4, 0.9, -0.3], [1, -0.4, 0], [0.2, 1, -0.2]),
    footR: foot([1.08, 0.16, 0.15], [0.4, 0.8, 0.5], [1, -0.4, 0.1], [0.2, 1, 0.35]),
  });
  const rebound = changed(landing, { chest: [0, 0.05, 0], neck: [0, -0.16, 0], head: [-0.05, -0.2, 0.02] });
  return [
    { at: 0, pose: start },
    { at: 0.55, pose: pressed },
    { at: 1.25, pose: reeling },
    { at: 1.62, pose: buckling, ease: "in" },
    { at: 1.92, pose: seated, ease: "in" },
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
