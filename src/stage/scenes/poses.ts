import type { HandPose, Pose } from "../pose";

const Q = Math.PI / 2;

/** Hands on top of one another, the lower one flat, the upper one closed between its fingers. */
const lower: Pick<HandPose, "bend" | "spread"> = { bend: [0.15, 0.02, 0, 0, 0.02], spread: 0.6 };
const upper: Pick<HandPose, "bend" | "spread"> = { bend: [0.35, 0.5, 0.52, 0.52, 0.5], spread: 0.5 };

/**
 * Kneeling behind somebody who lies across the picture, arms straight, shoulders above the hands.
 * `down` runs from 0, the chest at rest, to 1, the deepest point.
 */
export function pressing(down: number, top = 0.25, glance = 0): Pose {
  const y = top - down * 0.055;
  const dip = down * 0.05;
  return {
    hips: [0, 0.475 + down * 0.006, -0.345 + down * 0.012],
    turn: [0, 0.6 + down * 0.05, 0],
    spine: [0, 0.16 + down * 0.05, 0],
    chest: [0, 0.1 + down * 0.05, 0],
    neck: [glance * 0.25, -0.2 - down * 0.04, 0],
    head: [glance * 0.45, -0.22 - down * 0.03, glance * -0.05],
    shoulders: [0.1 - dip, 0.1 - dip],
    handL: {
      at: [0.045, y + 0.062, -0.03],
      fingers: [-0.86, -0.12, 0.5],
      palm: [-0.05, -1, -0.12],
      elbow: [1, 0, -0.35],
      ...upper,
    },
    handR: {
      at: [-0.045, y + 0.03, -0.035],
      fingers: [0.8, -0.1, 0.6],
      palm: [0.05, -1, -0.1],
      elbow: [-1, 0, -0.35],
      ...lower,
    },
    footL: { at: [0.13, 0.075, -0.76], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
    footR: { at: [-0.13, 0.075, -0.76], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
  };
}

/** Flat on the back, head to the left of the picture. The breastbone lies at x = 0. */
export const lying: Pose = {
  hips: [0.3, 0.118, 0],
  turn: [Q, -Q, 0],
  spine: [0, 0, 0],
  chest: [0, 0.03, 0],
  neck: [0, -0.12, 0],
  head: [-0.14, -0.22, 0.03],
  shoulders: [0.05, 0.02],
  handL: { at: [0.27, 0.045, -0.34], fingers: [0.9, -0.1, -0.2], palm: [0.1, 1, 0.1], elbow: [0, -0.3, -1], bend: [0.25, 0.3, 0.35, 0.4, 0.45] },
  handR: { at: [0.16, 0.045, 0.42], fingers: [0.75, -0.05, 0.6], palm: [0.05, 1, 0.1], elbow: [-0.4, -0.2, 1], bend: [0.25, 0.28, 0.34, 0.4, 0.46], spread: 0.4 },
  footL: { at: [1.12, 0.1, -0.12], toe: [0.25, 0.9, -0.4], sole: [1, -0.25, 0], knee: [0, 1, -0.2] },
  footR: { at: [1.12, 0.1, 0.13], toe: [0.25, 0.8, 0.6], sole: [1, -0.25, 0.1], knee: [0, 1, 0.3] },
};
