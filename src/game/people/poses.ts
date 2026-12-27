import type { FootPose, HandPose, Pose } from "@/stage/pose";
import { pack, type Stance } from "./rig";

/**
 * How people stand, sit, kneel and lie, described the way one would say it aloud. A person looks
 * towards +z and the left hand is on +x. `t` is a small movement of its own, 0 to 1.
 */
type V = readonly [number, number, number];
const Q = Math.PI / 2;

export const EASY = [0.3, 0.3, 0.36, 0.42, 0.48] as const;
export const FLAT = [0.05, 0.06, 0.06, 0.08, 0.1] as const;
export const FIST = [0.75, 1, 1, 1, 1] as const;
export const HOLD = [0.4, 0.62, 0.66, 0.7, 0.72] as const;

export const hand = (at: V, fingers: V, palm: V, elbow: V, bend: HandPose["bend"] = EASY, spread = 0.2): HandPose => ({ at, fingers, palm, elbow, bend, spread });
export const flip = (h: HandPose): HandPose => ({
  ...h,
  at: [-h.at[0], h.at[1], h.at[2]],
  fingers: [-h.fingers[0], h.fingers[1], h.fingers[2]],
  palm: [-h.palm[0], h.palm[1], h.palm[2]],
  elbow: [-h.elbow[0], h.elbow[1], h.elbow[2]],
});
export const down = (s: 1 | -1, y = 0.86, z = 0.05): HandPose => {
  const h = hand([0.238, y, z], [0.02, -1, 0.14], [-1, 0, 0.1], [0.45, 0, -1]);
  return s > 0 ? h : flip(h);
};
export const foot = (x: number, z: number, out = 0.2, y = 0.085): FootPose => ({
  at: [x, y, z],
  toe: [out * Math.sign(x || 1), 0, 1],
  sole: [0, -1, 0],
  knee: [0.12 * Math.sign(x || 1), 0, 1],
});

export const upright = (over: Partial<Pose> = {}): Pose => ({
  hips: [0, 0.915, 0],
  turn: [0, 0.02, 0],
  spine: [0, 0.03, 0],
  chest: [0, 0.02, 0],
  neck: [0, 0.06, 0],
  head: [0, 0.0, 0],
  shoulders: [0.02, 0.02],
  handL: down(1),
  handR: down(-1),
  footL: foot(0.105, 0.02),
  footR: foot(-0.105, -0.02),
  ...over,
});

export const POSES = {
  /** Waiting, the weight on one leg. */
  stand: (t: number) => upright({ hips: [0.022, 0.91, 0], turn: [0, 0.02, -0.035], spine: [0, 0.03, 0.03], chest: [0, 0.02 + t * 0.015, 0.02], head: [0.05, 0.02, 0.02], footR: foot(-0.13, 0.05, 0.35) }),
  standOther: (t: number) =>
    upright({
      hips: [-0.022, 0.91, 0], turn: [0.08, 0.02, 0.04], spine: [0, 0.03, -0.03], chest: [-0.06, 0.02 + t * 0.015, -0.02],
      handR: flip(hand([0.225, 1.0, 0.02], [-0.75, -0.55, 0.1], [-0.3, 0.1, -1], [1, 0.1, -0.5], FLAT)),
      footL: foot(0.14, 0.05, 0.35),
    }),
  armsCrossed: (t: number) =>
    upright({
      hips: [0.02, 0.91, 0], turn: [0, -0.01, -0.03], spine: [0, 0.02, 0.03], chest: [0, t * 0.02, 0], shoulders: [0.06, 0.06],
      handL: hand([-0.05, 1.13, 0.215], [-1, 0.1, 0.05], [0, -0.1, -1], [1, -0.7, 0.2]),
      handR: hand([0.04, 1.165, 0.185], [1, 0.12, -0.1], [0, -0.1, -1], [-1, -0.7, 0.2]),
      footR: foot(-0.14, 0.04, 0.4),
    }),
  /** Looking at the own phone. */
  reading: (t: number) =>
    upright({
      hips: [0.02, 0.91, 0], neck: [0, 0.26, 0], head: [0, 0.26 + t * 0.02, 0],
      handR: hand([-0.09, 1.09, 0.27], [0.2, 0.75, 0.5], [0.3, 0.45, -0.85], [-1, -0.9, -0.2], [0.5, 0.42, 0.46, 0.5, 0.56]),
      handL: down(1, 0.865, 0.06),
    }),
  /** A phone at the ear. */
  calling: (t: number) =>
    upright({
      turn: [0.15, 0.03, 0], neck: [0.1, 0.06, -0.05], head: [0.15 + t * 0.15, 0.08, -0.1], shoulders: [0.05, 0.12],
      handL: hand([0.36, 1.02 + t * 0.06, 0.28], [0.65, 0.1, 0.7], [-0.2, 0.9, 0.3], [1, -0.6, -0.2], EASY, 0.8),
      handR: hand([-0.155, 1.5, 0.075], [0.3, 0.9, -0.1], [1, -0.2, -0.15], [-1, -0.8, 0.2], [0.2, 0.55, 0.6, 0.62, 0.66]),
    }),
  /** Holding a phone up to film. */
  filming: (t: number) =>
    upright({
      neck: [0, 0.05, 0], head: [0, 0.08, 0.03],
      handR: hand([-0.06, 1.36 + t * 0.012, 0.34], [0.35, 0.85, 0.1], [0.2, 0, -1], [-1, -1, 0], [0.5, 0.45, 0.5, 0.55, 0.6]),
      handL: hand([0.1, 1.33 + t * 0.012, 0.33], [-0.45, 0.8, 0.1], [-0.2, 0, -1], [1, -1, 0], [0.4, 0.5, 0.55, 0.6, 0.65]),
    }),
  /** Both hands before the mouth. */
  afraid: (t: number) =>
    upright({
      hips: [0.01 - t * 0.02, 0.905, -0.02], neck: [0, 0.18, 0], head: [0.05 - t * 0.1, 0.16, 0.04], shoulders: [0.16 + t * 0.05, 0.16 + t * 0.05],
      handL: hand([0.08, 1.335, 0.2], [-0.72, 1, -0.12], [-0.35, 0.05, -1], [0.5, -1, 0.2], [0.2, 0.14, 0.16, 0.2, 0.25]),
      handR: hand([-0.08, 1.335, 0.2], [0.72, 1, -0.12], [0.35, 0.05, -1], [-0.5, -1, 0.2], [0.2, 0.14, 0.16, 0.2, 0.25]),
      footL: foot(0.08, 0.02, 0.1), footR: foot(-0.08, -0.03, 0.1),
    }),
  /** Hands on the head, not knowing what to do. */
  lost: (t: number) =>
    upright({
      turn: [t * 0.3 - 0.15, 0.0, 0], neck: [0, 0.1, 0], head: [0.1 - t * 0.2, 0.1, 0], shoulders: [0.45, 0.45],
      handL: hand([0.13, 1.68, 0.02], [-0.75, 0.55, -0.3], [-0.6, -0.6, 0], [1, 0.1, 0.3], [0.2, 0.25, 0.28, 0.3, 0.34], 0.8),
      handR: hand([-0.13, 1.68, 0.02], [0.75, 0.55, -0.3], [0.6, -0.6, 0], [-1, 0.1, 0.3], [0.2, 0.25, 0.28, 0.3, 0.34], 0.8),
    }),
  /** Half a step back with both palms out. */
  stepping: (t: number) =>
    upright({
      hips: [0.02, 0.89, -0.05 - t * 0.02], turn: [-0.1, -0.06, 0], neck: [0, 0.16, 0], head: [0.05, 0.16, 0], shoulders: [0.2, 0.2],
      handL: hand([0.27, 1.12 + t * 0.03, 0.32], [0.2, 1, 0.15], [-0.1, -0.15, 1], [1, -0.8, -0.2], [0.05, 0.1, 0.12, 0.15, 0.2], 0.9),
      handR: hand([-0.27, 1.16 - t * 0.03, 0.3], [-0.2, 1, 0.15], [0.1, -0.15, 1], [-1, -0.8, -0.2], [0.05, 0.1, 0.12, 0.15, 0.2], 0.9),
      footL: foot(0.12, 0.1), footR: foot(-0.13, -0.18, 0.4),
    }),
  /** Bent forward to see better, hands on the knees. */
  leaning: (t: number) =>
    upright({
      hips: [0, 0.83, -0.12], turn: [0, 0.62, 0], spine: [0, 0.18, 0], chest: [0, 0.1 + t * 0.02, 0], neck: [0, -0.28, 0], head: [0.05 - t * 0.1, -0.28, 0],
      handL: hand([0.15, 0.58, 0.16], [-0.1, -0.9, 0.35], [-0.1, -0.35, -1], [1, 0.1, -0.2], FLAT, 0.6),
      handR: hand([-0.15, 0.58, 0.16], [0.1, -0.9, 0.35], [0.1, -0.35, -1], [-1, 0.1, -0.2], FLAT, 0.6),
      footL: foot(0.15, 0.03), footR: foot(-0.15, 0.03),
    }),
  /** One hand on the own chest: may I help? */
  asking: (t: number) =>
    upright({
      turn: [0.08, 0.2 + t * 0.04, 0], neck: [0, -0.02, 0], head: [0, 0.03, 0.05], shoulders: [0.05, 0.05],
      handL: hand([0.3, 0.98, 0.36], [0.1, -0.05, 1], [-0.1, 1, 0.2], [1, -0.4, -0.4], EASY, 0.6),
      handR: hand([-0.12, 1.15, 0.2], [1, 0.35, 0.05], [0.1, 0, -1], [-1, -0.6, 0.1], [0.2, 0.1, 0.1, 0.12, 0.14], 0.5),
    }),
  /** Shouting advice with one arm thrown out. */
  shouting: (t: number) =>
    upright({
      hips: [0, 0.9, 0.04], turn: [-0.1, 0.12, 0], neck: [0, -0.02, 0], head: [0.05, -0.02 - t * 0.04, 0.03], shoulders: [0.06, 0.2],
      handL: hand([0.3, 1.0, 0.22], [0.5, 0.2, 0.9], [-0.3, 0.8, 0.4], [1, -0.7, -0.3], EASY, 0.7),
      handR: hand([-0.23, 1.23 + t * 0.09, 0.42], [0.05, 0.3 - t * 0.5, 1], [0.6, -0.4, 0.1], [-1, -0.6, 0], [0.4, 0.05, 0.6, 0.75, 0.8], 0.3),
      footL: foot(0.12, 0.12), footR: foot(-0.12, -0.08, 0.3),
    }),
  /** One arm high up, so that the ambulance finds the place. */
  waving: (t: number) =>
    upright({
      turn: [-0.2, 0, 0.03], neck: [-0.1, -0.08, 0], head: [-0.15, -0.06, 0], shoulders: [0.55, 0.02],
      handL: hand([0.18 + t * 0.26, 1.83 - t * 0.05, 0.05], [0.15 + t * 0.5, 1, 0], [-0.2, 0, 1], [1, 0.2, -0.3], [0, 0, 0, 0, 0], 1),
      footL: foot(0.15, 0.02), footR: foot(-0.15, -0.02),
    }),
  /** Arms spread, holding people back. */
  keepingAway: (t: number) =>
    upright({
      hips: [0, 0.88, 0], turn: [t * 0.3 - 0.15, 0.05, 0], shoulders: [0.25, 0.25],
      handL: hand([0.52, 1.14 + t * 0.05, 0.22], [0.75, 0.6, 0.2], [0.2, -0.2, 1], [0.4, -1, -0.4], [0, 0.02, 0.02, 0.04, 0.06], 1),
      handR: hand([-0.52, 1.18 - t * 0.05, 0.22], [-0.75, 0.6, 0.2], [-0.2, -0.2, 1], [-0.4, -1, -0.4], [0, 0.02, 0.02, 0.04, 0.06], 1),
      footL: foot(0.2, 0.02), footR: foot(-0.2, 0.02),
    }),
  /** At the stove: one hand turns the meat, the other one fans the coals. */
  cooking: (t: number) =>
    upright({
      turn: [0.05, 0.14, 0], neck: [0, 0.2, 0], head: [0.05, 0.22, 0],
      handR: hand([-0.14 + t * 0.05, 1.0 + t * 0.025, 0.4], [0.2, -0.45, 0.9], [0.4, -0.6, -0.2], [-1, -0.5, -0.3], [0.5, 0.5, 0.75, 0.85, 0.9]),
      handL: hand([0.26 - t * 0.09, 0.98, 0.3], [-0.4, -0.1, 1], [-0.8, -0.1, -0.2], [1, -0.4, -0.3], [0.6, 0.85, 0.88, 0.9, 0.92]),
    }),
  /** On a low plastic stool, the bowl in front. `t` is the way of the spoon to the mouth. */
  eating: (t: number): Pose => ({
    hips: [0, 0.385, -0.06],
    turn: [0, 0.14 + (1 - t) * 0.1, 0],
    spine: [0, 0.14, 0],
    chest: [0, 0.12, 0],
    neck: [0, 0.06, 0],
    head: [0, 0.16 - t * 0.05, 0],
    shoulders: [0.05, 0.05 + t * 0.05],
    handL: hand([0.17, 0.62, 0.36], [-0.6, 0.05, 0.75], [-0.4, 0.6, 0.2], [1, -0.4, -0.3], HOLD),
    handR: hand([-0.12 + t * 0.045, 0.66 + t * 0.2, 0.36 - t * 0.17], [0.55, -0.25 + t * 0.3, 0.7 - t * 0.35], [0.45, -0.75, -0.2], [-1, -0.5 + t * 0.3, 0], [0.6, 0.55, 0.7, 0.8, 0.85]),
    footL: foot(0.16, 0.42, 0.25),
    footR: foot(-0.16, 0.38, 0.25),
  }),
  sitting: (t: number): Pose => ({
    hips: [0, 0.385, -0.06],
    turn: [0, 0.16, 0],
    spine: [0, 0.16, 0],
    chest: [0, 0.1 + t * 0.02, 0],
    neck: [0.1, -0.05, 0],
    head: [0.15 - t * 0.15, 0.0, 0.02],
    shoulders: [0.03, 0.03],
    handL: hand([0.13, 0.56, 0.27], [-0.35, -0.55, 0.8], [-0.1, -1, -0.4], [1, 0, -0.3]),
    handR: hand([-0.13, 0.57, 0.25], [0.35, -0.55, 0.8], [0.1, -1, -0.4], [-1, 0, -0.3]),
    footL: foot(0.17, 0.4, 0.3),
    footR: foot(-0.17, 0.35, 0.3),
  }),
  /** Half lying on the saddle of the own motorbike, as drivers do between two fares. */
  resting: (t: number): Pose => ({
    hips: [0, 0.83, -0.18],
    turn: [0, -0.62, 0],
    spine: [0, 0.1, 0],
    chest: [0, 0.14 + t * 0.02, 0],
    neck: [0, 0.32, 0],
    head: [0, 0.3, 0.06],
    shoulders: [0.02, 0.02],
    handL: hand([0.02, 1.03, 0.1], [-0.8, 0.2, 0.3], [-0.1, -0.6, -0.8], [1, -0.4, -0.3]),
    handR: hand([-0.05, 1.12, 0.17], [0.3, 0.85, 0.35], [0.25, 0.5, -0.8], [-1, -0.7, -0.2], [0.5, 0.42, 0.46, 0.5, 0.56]),
    footL: { at: [0.1, 0.86, 0.62], toe: [0.1, 1, 0.35], sole: [0, -0.3, 1], knee: [0.3, 1, 0.1] },
    footR: { at: [-0.08, 0.9, 0.66], toe: [-0.1, 1, 0.35], sole: [0, -0.3, 1], knee: [-0.3, 1, 0.1] },
  }),
  /** Down on the heels at the engine of a motorbike. */
  squatting: (t: number): Pose => ({
    hips: [0, 0.3, -0.12],
    turn: [0, 0.34, 0],
    spine: [0, 0.2, 0],
    chest: [0, 0.16, 0],
    neck: [0, -0.12, 0],
    head: [0.05, -0.02, 0.03],
    shoulders: [0.05, 0.08],
    handL: hand([0.12, 0.48, 0.52], [-0.4, -0.2, 0.9], [-0.7, -0.5, -0.2], [1, -0.2, -0.2], HOLD),
    handR: hand([-0.1 + t * 0.03, 0.52 + t * 0.05, 0.5], [0.35, 0.1, 0.9], [0.5, -0.7, -0.2], [-1, -0.2, -0.1], [0.6, 0.85, 0.9, 0.95, 1]),
    footL: { at: [0.17, 0.1, 0.12], toe: [0.3, -0.12, 1], sole: [0, -1, -0.15], knee: [0.5, 0.6, 1] },
    footR: { at: [-0.17, 0.1, 0.08], toe: [-0.3, -0.12, 1], sole: [0, -1, -0.15], knee: [-0.5, 0.6, 1] },
  }),
  /** Riding: straight back, hands on the bars. */
  riding: (): Pose => ({
    hips: [0, 0.83, -0.12],
    turn: [0, 0.08, 0],
    spine: [0, 0.1, 0],
    chest: [0, 0.06, 0],
    neck: [0, 0.0, 0],
    head: [0, -0.04, 0],
    shoulders: [0.05, 0.05],
    handL: hand([0.27, 1.0, 0.36], [-0.2, -0.1, 1], [-0.1, -1, -0.1], [1, -0.6, -0.4], HOLD),
    handR: hand([-0.27, 1.0, 0.36], [0.2, -0.1, 1], [0.1, -1, -0.1], [-1, -0.6, -0.4], HOLD),
    footL: { at: [0.14, 0.36, 0.2], toe: [0.1, 0, 1], sole: [0, -1, 0], knee: [0.25, 0.4, 1] },
    footR: { at: [-0.14, 0.36, 0.2], toe: [-0.1, 0, 1], sole: [0, -1, 0], knee: [-0.25, 0.4, 1] },
  }),
  /** A pole over the shoulder with a basket at each end. */
  /** A crate held before the belly with both arms, the back leaning against it. */
  bearing: (t: number) =>
    upright({
      turn: [0, -0.07, 0], spine: [0, -0.03, 0], shoulders: [0.02, 0.02], neck: [0, 0.05, 0], head: [0, 0.03, 0],
      handL: hand([0.235, 0.99 + t * 0.008, 0.34], [-0.25, 0.1, 1], [-1, 0.25, 0.1], [1, -0.5, -0.7], HOLD, 0.6),
      handR: hand([-0.235, 0.99 + t * 0.008, 0.34], [0.25, 0.1, 1], [1, 0.25, 0.1], [-1, -0.5, -0.7], HOLD, 0.6),
    }),
  carrying: (t: number) =>
    upright({
      turn: [0, 0.06, 0.02], shoulders: [0.1, 0.16], neck: [0, 0.02, -0.06], head: [0, 0.02, 0.06],
      handR: hand([-0.17, 1.36, 0.27], [0.2, 0.75, 0.2], [0.2, 0.3, -1], [-1, -1, 0.1], HOLD),
      handL: down(1, 0.88 + t * 0.01, 0.08),
    }),

  /* At the side of somebody who lies on the ground: the breastbone of the lying person is the
     origin, the head lies towards -x, and the helper kneels on -z. */

  pressing: (d: number): Pose => {
    const y = 0.25 - d * 0.055;
    const dip = d * 0.05;
    return {
      hips: [0, 0.475 + d * 0.006, -0.345 + d * 0.012],
      turn: [0, 0.6 + dip, 0],
      spine: [0, 0.16 + dip, 0],
      chest: [0, 0.1 + dip, 0],
      neck: [0, -0.2 - d * 0.04, 0],
      head: [0, -0.22 - d * 0.03, 0],
      shoulders: [0.1 - dip, 0.1 - dip],
      handL: { at: [0.045, y + 0.062, -0.03], fingers: [-0.86, -0.12, 0.5], palm: [-0.05, -1, -0.12], elbow: [1, 0, -0.35], bend: [0.35, 0.5, 0.52, 0.52, 0.5], spread: 0.5 },
      handR: { at: [-0.045, y + 0.03, -0.035], fingers: [0.8, -0.1, 0.6], palm: [0.05, -1, -0.1], elbow: [-1, 0, -0.35], bend: [0.15, 0.02, 0, 0, 0.02], spread: 0.6 },
      footL: { at: [0.13, 0.075, -0.76], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
      footR: { at: [-0.13, 0.075, -0.76], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
    };
  },
  /**
   * The same push for the own eyes: the shoulders stay behind, so that the arms come into the picture
   * from below. Seen from outside it would be wrong, so nobody else ever sees it.
   */
  pushing: (d: number): Pose => {
    const y = 0.25 - d * 0.055;
    const dip = d * 0.05;
    return {
      hips: [0, 0.43 + d * 0.004, -0.63 + d * 0.012],
      turn: [0, 0.56 + dip, 0],
      spine: [0, 0.16 + dip, 0],
      chest: [0, 0.1 + dip, 0],
      neck: [0, -0.2, 0],
      head: [0, -0.2, 0],
      shoulders: [0.12 - dip, 0.12 - dip],
      handL: { at: [0.045, y + 0.062, -0.05], fingers: [-0.8, -0.12, 0.62], palm: [-0.05, -1, -0.12], elbow: [1, -0.2, -0.2], bend: [0.35, 0.5, 0.52, 0.52, 0.5], spread: 0.5 },
      handR: { at: [-0.045, y + 0.03, -0.055], fingers: [0.72, -0.1, 0.7], palm: [0.05, -1, -0.1], elbow: [-1, -0.2, -0.2], bend: [0.15, 0.02, 0, 0, 0.02], spread: 0.6 },
      footL: { at: [0.13, 0.075, -1.02], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
      footR: { at: [-0.13, 0.075, -1.02], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
    };
  },
  /** Leaning with straight arms on something low, an arm that lies on the ground. `d` is how much weight is on it. */
  holding: (d: number): Pose => {
    const y = 0.125 - d * 0.02;
    return {
      hips: [0, 0.42, -0.42],
      turn: [0, 0.78 + d * 0.06, 0],
      spine: [0, 0.18 + d * 0.03, 0],
      chest: [0, 0.12, 0],
      neck: [0, -0.24, 0],
      head: [0, -0.2, 0],
      shoulders: [0.1 - d * 0.05, 0.1 - d * 0.05],
      handL: { at: [0.045, y + 0.06, -0.03], fingers: [-0.86, -0.12, 0.5], palm: [-0.05, -1, -0.12], elbow: [1, 0, -0.35], bend: [0.35, 0.5, 0.52, 0.52, 0.5], spread: 0.4 },
      handR: { at: [-0.045, y + 0.03, -0.035], fingers: [0.8, -0.1, 0.6], palm: [0.05, -1, -0.1], elbow: [-1, 0, -0.35], bend: [0.2, 0.12, 0.12, 0.14, 0.16], spread: 0.4 },
      footL: { at: [0.13, 0.075, -0.84], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
      footR: { at: [-0.13, 0.075, -0.84], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
    };
  },
  /** The same for the own eyes, with the shoulders behind. */
  gripping: (d: number): Pose => {
    const y = 0.125 - d * 0.02;
    return {
      hips: [0, 0.36, -0.64 + d * 0.02],
      turn: [0, 0.68 + d * 0.06, 0],
      spine: [0, 0.18 + d * 0.03, 0],
      chest: [0, 0.12, 0],
      neck: [0, -0.2, 0],
      head: [0, -0.2, 0],
      shoulders: [0.12 - d * 0.06, 0.12 - d * 0.06],
      handL: { at: [0.045, y + 0.06, -0.05], fingers: [-0.8, -0.12, 0.62], palm: [-0.05, -1, -0.12], elbow: [1, -0.2, -0.2], bend: [0.35, 0.5, 0.52, 0.52, 0.5], spread: 0.4 },
      handR: { at: [-0.045, y + 0.03, -0.055], fingers: [0.72, -0.1, 0.7], palm: [0.05, -1, -0.1], elbow: [-1, -0.2, -0.2], bend: [0.2, 0.12, 0.12, 0.14, 0.16], spread: 0.4 },
      footL: { at: [0.13, 0.075, -1.02], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
      footR: { at: [-0.13, 0.075, -1.02], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
    };
  },
  /** Kneeling back on the heels, hands on the own thighs. */
  kneeling: (t: number): Pose => ({
    hips: [0, 0.4, -0.66],
    turn: [0, 0.16, 0],
    spine: [0, 0.12, 0],
    chest: [0, 0.08 + t * 0.02, 0],
    neck: [0, 0.14, 0],
    head: [0, 0.16, 0.02],
    shoulders: [0.02, 0.02],
    handL: hand([0.13, 0.42, -0.4], [-0.1, -0.35, 0.9], [0, -1, -0.3], [1, 0, -0.4]),
    handR: hand([-0.13, 0.42, -0.4], [0.1, -0.35, 0.9], [0, -1, -0.3], [-1, 0, -0.4]),
    footL: { at: [0.13, 0.09, -0.98], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
    footR: { at: [-0.13, 0.09, -0.98], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
  }),
  /** A hand on each shoulder. `t` is one shake to and fro. */
  shaking: (t: number): Pose => {
    const s = (t - 0.5) * 0.05;
    return {
      hips: [-0.2, 0.45, -0.5],
      turn: [0, 0.5, 0],
      spine: [0, 0.2, 0],
      chest: [0, 0.12, 0],
      neck: [-0.15, -0.05, 0],
      head: [-0.25, 0.0, 0.05],
      shoulders: [0.05, 0.05],
      handL: hand([-0.09, 0.235 + s * 0.4, -0.2 + s], [-0.45, -0.3, 0.9], [-0.1, -1, -0.25], [1, 0.1, -0.2], [0.2, 0.22, 0.24, 0.26, 0.3], 0.4),
      handR: hand([-0.2, 0.25 - s * 0.4, 0.1 + s], [0.3, -0.35, 0.9], [0.05, -1, -0.35], [-1, 0.2, -0.1], [0.2, 0.22, 0.24, 0.26, 0.3], 0.4),
      footL: { at: [-0.07, 0.09, -0.86], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
      footR: { at: [-0.33, 0.09, -0.86], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
    };
  },
  /** One hand on the forehead, two fingers under the chin, the own cheek over the mouth. */
  listening: (t: number): Pose => ({
    hips: [-0.3, 0.44, -0.5],
    turn: [0, 0.78, 0],
    spine: [0, 0.3, 0],
    chest: [0, 0.24, 0],
    neck: [0.25, 0.1, 0.1],
    head: [0.6, 0.12, 0.25 + t * 0.02],
    shoulders: [0.05, 0.05],
    handL: hand([-0.26, 0.2, -0.13], [-0.35, 0.05, 0.9], [-0.6, 0.7, 0.1], [1, 0.1, -0.2], [0.4, 0.1, 0.12, 0.85, 0.9]),
    handR: hand([-0.52, 0.27, -0.12], [0.2, -0.2, 1], [0.1, -1, -0.1], [-1, 0.2, -0.3], [0.1, 0.12, 0.12, 0.14, 0.18], 0.5),
    footL: { at: [-0.17, 0.09, -0.86], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
    footR: { at: [-0.43, 0.09, -0.86], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
  }),

  /** Upright on the knees with the phone in the right hand, a finger of the left one above it. */
  phoning: (t: number): Pose => ({
    hips: [0, 0.47, -0.62],
    turn: [0.05, 0.1, 0],
    spine: [0, 0.1, 0],
    chest: [0, 0.06, 0],
    neck: [0, 0.18, 0],
    head: [0, 0.2, 0],
    shoulders: [0.03, 0.05],
    handR: hand([-0.3, 0.72, -0.16], [0.2, 0.72, 0.5], [0.25, 0.5, -0.8], [-1, -0.8, -0.1], [0.5, 0.42, 0.46, 0.5, 0.56]),
    handL: hand([-0.1, 0.72 - t * 0.012, -0.13 + t * 0.008], [-0.85, 0.35, 0.4], [-0.4, -0.35, 0.85], [1, -0.7, -0.1], [0.6, 0.12, 0.95, 1, 1]),
    footL: { at: [0.13, 0.075, -1.02], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
    footR: { at: [-0.13, 0.075, -1.02], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
  }),
  /** Hands off, palms towards the others: nobody touches him now. */
  clear: (t: number): Pose => ({
    hips: [0, 0.44, -0.72],
    turn: [0, 0.06, 0],
    spine: [0, 0.06, 0],
    chest: [0, 0.04, 0],
    neck: [0, 0.1, 0],
    head: [0, 0.12, 0],
    shoulders: [0.15, 0.15],
    handL: hand([0.36, 0.82 + t * 0.02, -0.22], [0.35, 0.95, 0.1], [0, -0.1, 1], [1, -0.7, -0.3], [0, 0.02, 0.02, 0.04, 0.06], 1),
    handR: hand([-0.36, 0.84 - t * 0.02, -0.22], [-0.35, 0.95, 0.1], [0, -0.1, 1], [-1, -0.7, -0.3], [0, 0.02, 0.02, 0.04, 0.06], 1),
    footL: { at: [0.14, 0.09, -1.04], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
    footR: { at: [-0.14, 0.09, -1.04], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
  }),
  /** Reaching over the chest to press something flat onto it. */
  padding: (t: number): Pose => ({
    hips: [-0.02, 0.46, -0.44],
    turn: [0, 0.5, 0],
    spine: [0, 0.18, 0],
    chest: [0, 0.12, 0],
    neck: [0, -0.05, 0],
    head: [0, 0.02, 0],
    shoulders: [0.06, 0.06],
    handL: hand([0.13, 0.27 - t * 0.012, 0.04], [-0.35, -0.1, 0.95], [0, -1, -0.1], [1, 0.1, -0.2], [0.1, 0.08, 0.08, 0.1, 0.12], 0.5),
    handR: hand([-0.14, 0.3 - t * 0.012, -0.06], [0.1, -0.1, 1], [0, -1, -0.1], [-1, 0.2, -0.2], [0.1, 0.08, 0.08, 0.1, 0.12], 0.5),
    footL: { at: [0.11, 0.075, -0.84], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
    footR: { at: [-0.15, 0.075, -0.84], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
  }),

  /** The same as one does it oneself: beside the head, a hand on the forehead, two fingers under the chin. */
  bowing: (t: number): Pose => ({
    hips: [-0.66, 0.46, -0.6],
    turn: [0.42, 0.42, 0],
    spine: [0.05, 0.14, 0],
    chest: [0.05, 0.1, 0],
    neck: [0, 0, 0],
    head: [0, 0.1, 0],
    shoulders: [0.04, 0.04],
    handR: hand([-0.6, 0.29 + t * 0.004, -0.13], [0.35, -0.25, 1], [0.15, -1, -0.15], [-1, 0.1, -0.3], [0.1, 0.1, 0.1, 0.14, 0.18], 0.6),
    handL: hand([-0.24, 0.17, -0.17], [-0.55, 0.12, 0.85], [-0.5, 0.75, 0.1], [1, 0.1, -0.2], [0.4, 0.08, 0.1, 0.9, 0.95]),
    footL: { at: [-0.62, 0.09, -1.0], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
    footR: { at: [-0.88, 0.09, -0.94], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
  }),

  /* Somebody who chokes stands on the origin and looks to +z; whoever helps stands in the same frame. */

  /** Both hands at the throat: the sign everybody makes without knowing it. */
  clutching: (t: number) =>
    upright({
      hips: [0.01 - t * 0.02, 0.905, -0.02], turn: [t * 0.12 - 0.06, 0.1, 0], spine: [0, 0.08, 0], chest: [0, 0.08, 0], neck: [0, -0.04, 0], head: [0.08 - t * 0.16, -0.02, 0], shoulders: [0.2, 0.2],
      handL: hand([0.075, 1.375, 0.165], [-0.75, 0.6, -0.25], [-0.35, 0.1, -1], [0.6, -1, 0.1], [0.2, 0.34, 0.36, 0.38, 0.42], 0.4),
      handR: hand([-0.075, 1.355, 0.165], [0.75, 0.6, -0.25], [0.35, 0.1, -1], [-0.6, -1, 0.1], [0.2, 0.34, 0.36, 0.38, 0.42], 0.4),
      footL: foot(0.13, 0.05), footR: foot(-0.12, -0.05, 0.3),
    }),
  /** A cough that still gets out: bent forward, the fist before the mouth. */
  coughing: (t: number) =>
    upright({
      hips: [0, 0.89, -0.06], turn: [0, 0.24 + t * 0.2, 0], spine: [0, 0.12 + t * 0.08, 0], chest: [0, 0.1 + t * 0.08, 0], neck: [0, 0.06, 0], head: [0, 0.06 + t * 0.12, 0], shoulders: [0.12 + t * 0.1, 0.12 + t * 0.1],
      handR: hand([-0.05, 1.36 - t * 0.08, 0.3 + t * 0.1], [0.55, 0.7, -0.3], [0.2, 0, -1], [-1, -0.8, 0], FIST),
      handL: hand([0.1, 1.08, 0.24], [-0.8, 0.2, 0.2], [0, 0, -1], [1, -0.6, 0], EASY),
      footL: foot(0.13, 0.05), footR: foot(-0.12, -0.05, 0.3),
    }),
  /** Bent far forward. `t` is the jolt of a blow between the shoulder blades. */
  bent: (t: number) =>
    upright({
      hips: [0, 0.88, -0.1 - t * 0.01], turn: [0, 0.72 + t * 0.07, 0], spine: [0, 0.2 + t * 0.05, 0], chest: [0, 0.16 + t * 0.07, 0], neck: [0, -0.06 - t * 0.12, 0], head: [0, -0.02 - t * 0.14, 0], shoulders: [0.1, 0.1],
      handR: hand([-0.05, 1.06, 0.44], [0.6, 0.55, -0.4], [0.3, 0.3, -1], [-0.9, -0.5, 0.2], [0.2, 0.34, 0.36, 0.38, 0.42], 0.3),
      handL: hand([0.15, 0.66, 0.16], [-0.1, -0.9, 0.35], [-0.1, -0.35, -1], [1, 0.1, -0.2], FLAT, 0.6),
      footL: foot(0.15, 0.06), footR: foot(-0.14, -0.02),
    }),
  /** Upright and held from behind. `t` is the jolt of a pull into the belly. */
  held: (t: number) =>
    upright({
      hips: [0, 0.91 + t * 0.02, 0.03 - t * 0.03], turn: [0, 0.2 + t * 0.1, 0], spine: [0, 0.12 + t * 0.1, 0], chest: [0, 0.06 + t * 0.05, 0], neck: [0, -0.02 - t * 0.14, 0], head: [0, 0.02 - t * 0.14, 0], shoulders: [0.22, 0.22],
      // His own hands hold on to the arms around his belly.
      handL: hand([0.12, 1.1 + t * 0.05, 0.3], [-0.6, -0.5, 0.2], [-0.2, -0.3, -1], [1, -0.5, -0.2], [0.3, 0.4, 0.42, 0.44, 0.48], 0.4),
      handR: hand([-0.12, 1.08 + t * 0.05, 0.3], [0.6, -0.5, 0.2], [0.2, -0.3, -1], [-1, -0.5, -0.2], [0.3, 0.4, 0.42, 0.44, 0.48], 0.4),
      footL: foot(0.13, 0.05), footR: foot(-0.13, 0),
    }),
  /** Beside and a little behind somebody who is bent forward: one hand holds the chest, the other one is raised (0) or lands (1). */
  striking: (t: number): Pose => {
    const u = 1 - t;
    return {
      hips: [0.36 - t * 0.02, 0.92, 0.0],
      turn: [-Q + 0.42 + u * 0.2, 0.14 + t * 0.14, 0],
      spine: [u * 0.1, 0.05 + t * 0.06, 0],
      chest: [u * 0.14, 0.04 + t * 0.06, 0],
      neck: [0, 0.1, 0],
      head: [0, 0.14, 0],
      shoulders: [0.05, 0.06 + u * 0.3],
      handR: hand([0.02 + u * 0.44, 1.27 + u * 0.46, 0.15 - u * 0.4], [-0.1 * u, -0.42 * t + u, 0.9 * t + 0.2 * u], [-0.5 * u, -0.89 * t - 0.3 * u, 0.45 * t + 0.7 * u], [0.9, 0.1 + u * 0.3, -0.8], [0.1, 0.06, 0.06, 0.08, 0.1], 0.4),
      handL: hand([0.1, 1.0, 0.4], [-1, 0.05, 0.05], [0, 0.6, -0.8], [0.5, -1, 0.4], [0.1, 0.12, 0.14, 0.16, 0.2], 0.4),
      footL: { at: [0.36, 0.085, 0.18], toe: [-1, 0, 0.35], sole: [0, -1, 0], knee: [-1, 0, 0.3] },
      footR: { at: [0.44, 0.085, -0.2], toe: [-1, 0, 0.1], sole: [0, -1, 0], knee: [-1, 0, 0.1] },
    };
  },
  /** Behind somebody, both arms around the belly, the fist held by the other hand. `t` is the pull. */
  pulling: (t: number): Pose => ({
    hips: [0, 0.88 - t * 0.01, -0.25 - t * 0.015],
    turn: [0, 0.2 - t * 0.07, 0],
    spine: [0, 0.12 - t * 0.03, 0],
    chest: [0, 0.1, 0],
    neck: [-0.15, 0.05, 0],
    head: [-0.2, 0.1, 0],
    shoulders: [0.04, 0.04],
    handR: hand([-0.07, 1.05 + t * 0.05, 0.19 - t * 0.05], [1, 0.05, 0.1], [0, 0, -1], [-1, -0.55, 0.3], FIST),
    handL: hand([0.075, 1.055 + t * 0.05, 0.215 - t * 0.05], [-1, 0.05, 0.05], [0, 0, -1], [1, -0.55, 0.3], [0.5, 0.72, 0.74, 0.76, 0.8]),
    footL: { at: [0.17, 0.085, -0.22], toe: [0.2, 0, 1], sole: [0, -1, 0], knee: [0.15, 0, 1] },
    footR: { at: [-0.17, 0.085, -0.32], toe: [-0.25, 0, 1], sole: [0, -1, 0], knee: [-0.15, 0, 1] },
  }),
  /** Air again: bent forward, the hands on the knees, breathing hard. */
  relieved: (t: number) =>
    upright({
      hips: [0, 0.84, -0.12], turn: [0, 0.56 - t * 0.06, 0], spine: [0, 0.16, 0], chest: [0, 0.14 - t * 0.08, 0], neck: [0, -0.1, 0], head: [0, -0.06 - t * 0.06, 0], shoulders: [0.08 + t * 0.12, 0.08 + t * 0.12],
      handL: hand([0.15, 0.6, 0.16], [-0.1, -0.9, 0.35], [-0.1, -0.35, -1], [1, 0.1, -0.2], FLAT, 0.6),
      handR: hand([-0.15, 0.6, 0.16], [0.1, -0.9, 0.35], [0.1, -0.35, -1], [-1, 0.1, -0.2], FLAT, 0.6),
      footL: foot(0.15, 0.03), footR: foot(-0.15, 0.03),
    }),

  /* After an accident. The one on the ground lies as always, head towards -x, helper on -z. */

  /** On the back, dazed, the wounded arm lying towards the helper. */
  hurt: (t: number): Pose => ({
    hips: [0.275, 0.12, 0],
    turn: [Q, -Q + 0.04, 0],
    spine: [0, 0.03, 0],
    chest: [0, 0.06 + t * 0.02, 0],
    neck: [0.1, 0.02, 0],
    head: [0.35 - t * 0.25, 0.1 - t * 0.04, 0.05],
    shoulders: [0.12, 0.05],
    handL: { at: [-0.03, 0.05, -0.63], fingers: [0.35, 0, -1], palm: [0, 1, 0], elbow: [0.6, 0.1, -0.4], bend: [0.3, 0.42, 0.48, 0.54, 0.6], spread: 0.2 },
    handR: { at: [0.2, 0.2, 0.16], fingers: [0.3, -0.2, -1], palm: [0, -1, 0], elbow: [-0.3, 0.2, 1], bend: [0.25, 0.28, 0.34, 0.4, 0.46], spread: 0.3 },
    footL: { at: [0.98, 0.1, -0.13], toe: [0.6, 0.7, -0.3], sole: [0.8, -0.6, 0], knee: [0.1, 1, -0.2] },
    footR: { at: [1.1, 0.1, 0.14], toe: [0.3, 0.9, 0.4], sole: [1, -0.25, 0.1], knee: [0, 1, 0.3] },
  }),
  /** Thrown through the air: arms and legs go where they want. */
  flung: (): Pose => ({
    hips: [0.2, 0.62, 0.1],
    turn: [Q - 0.5, -0.9, 0.5],
    spine: [0, 0.2, 0.1],
    chest: [0, 0.16, 0.1],
    neck: [0, 0.2, 0],
    head: [0.1, 0.2, 0.1],
    shoulders: [0.4, 0.4],
    handL: hand([-0.2, 0.75, -0.42], [-0.4, 0.4, -0.9], [0.1, -0.9, 0.2], [0, 0.3, -1], FLAT, 0.9),
    handR: hand([-0.15, 0.95, 0.5], [-0.3, 0.7, 0.8], [0.2, -0.7, 0.2], [0, 0.3, 1], FLAT, 0.9),
    footL: { at: [0.85, 0.72, -0.15], toe: [0.5, 0.8, -0.2], sole: [0.8, -0.5, 0], knee: [0.3, 1, -0.4] },
    footR: { at: [0.8, 0.42, 0.25], toe: [0.7, 0.5, 0.3], sole: [0.6, -0.8, 0], knee: [0.3, 1, 0.5] },
  }),
  /** Sitting on the ground and holding the own ankle, loud and in pain. It stands on the origin and looks to +z. */
  ankle: (t: number): Pose => ({
    hips: [0, 0.13, -0.1],
    turn: [0, 0.16 + t * 0.1, 0],
    spine: [0, 0.24, 0],
    chest: [0, 0.2, 0],
    neck: [0, -0.24 - t * 0.12, 0],
    head: [0.1 - t * 0.2, -0.2, 0],
    shoulders: [0.1, 0.1],
    handL: hand([0.07, 0.32, 0.4], [-0.5, -0.5, 0.7], [-0.6, -0.6, -0.4], [1, 0.1, 0], HOLD),
    handR: hand([-0.05, 0.36, 0.38], [0.6, -0.4, 0.6], [0.5, -0.7, -0.4], [-1, 0.1, 0], HOLD),
    footL: { at: [0.03, 0.16, 0.56], toe: [0, 0.75, 0.6], sole: [0, -0.6, 0.8], knee: [0.3, 1, 0.2] },
    footR: { at: [-0.2, 0.1, 0.78], toe: [-0.2, 0.9, 0.35], sole: [0, -0.3, 1], knee: [-0.3, 1, 0.1] },
  }),
  /** In the middle of the road, one palm against the traffic, the other arm waving it around. */
  stopping: (t: number) =>
    upright({
      hips: [0, 0.9, 0], turn: [0, 0.03, 0], shoulders: [0.25, 0.15],
      handR: hand([-0.24, 1.42, 0.42], [-0.1, 1, 0.1], [0, -0.1, 1], [-1, -0.7, 0], [0, 0.02, 0.02, 0.04, 0.06], 0.6),
      handL: hand([0.42 + t * 0.14, 1.15 + t * 0.16, 0.24], [0.8, 0.3, 0.3], [0, -0.2, 1], [1, -0.5, -0.3], FLAT, 0.4),
      footL: foot(0.18, 0.04), footR: foot(-0.18, -0.02),
    }),

  /** Bent over a head that lies on the ground, holding it from both sides. The head is the origin. */
  cradling: (t: number): Pose => ({
    hips: [0, 0.4, -0.82],
    turn: [0, 0.74 + t * 0.03, 0],
    spine: [0, 0.2, 0],
    chest: [0, 0.14, 0],
    neck: [0, -0.3, 0],
    head: [0, -0.34 - t * 0.05, 0.05],
    shoulders: [0.1, 0.1],
    handL: hand([0.115, 0.17, -0.14], [-0.2, -0.2, 1], [-0.9, -0.2, 0.1], [1, 0.1, -0.3], [0.2, 0.22, 0.24, 0.26, 0.3], 0.4),
    handR: hand([-0.115, 0.17, -0.14], [0.2, -0.2, 1], [0.9, -0.2, 0.1], [-1, 0.1, -0.3], [0.2, 0.22, 0.24, 0.26, 0.3], 0.4),
    footL: { at: [0.13, 0.09, -1.16], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.16, -0.2, 1] },
    footR: { at: [-0.13, 0.09, -1.16], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.16, -0.2, 1] },
  }),
  /** Turned onto the side, towards the one who kneels there: the mouth looks to the ground, the upper leg holds him. */
  side: (): Pose => ({
    hips: [0.275, 0.165, 0.02],
    turn: [Math.PI, 0.06, -Q],
    spine: [0, 0.05, 0],
    chest: [0, 0.06, 0.02],
    neck: [0, -0.12, 0.05],
    head: [0, -0.16, 0.05],
    shoulders: [0.05, 0.1],
    handL: hand([-0.1, 0.05, -0.5], [-0.35, 0, -1], [0, -1, 0], [0.6, -0.1, -0.6], EASY, 0.3),
    handR: hand([-0.42, 0.09, -0.19], [-1, -0.1, -0.15], [0, -1, 0.1], [0.4, 0.3, -1], FLAT, 0.2),
    footL: { at: [1.1, 0.08, 0.08], toe: [0.6, -0.1, -1], sole: [1, 0, 0.3], knee: [0.1, 0, -1] },
    footR: { at: [0.78, 0.1, -0.3], toe: [0.5, -0.1, -1], sole: [1, 0, 0.3], knee: [-0.4, 0.05, -1] },
  }),

  /** The one who needs help, flat on the back, head towards -x. */
  lying: (): Pose => ({
    hips: [0.275, 0.118, 0],
    turn: [Q, -Q, 0],
    spine: [0, 0, 0],
    chest: [0, 0.03, 0],
    neck: [0, -0.1, 0],
    head: [-0.1, -0.12, 0.03],
    shoulders: [0.05, 0.02],
    handL: { at: [0.27, 0.045, -0.36], fingers: [0.9, -0.1, -0.2], palm: [0.1, 1, 0.1], elbow: [0, -0.3, -1], bend: [0.25, 0.3, 0.35, 0.4, 0.45] },
    handR: { at: [0.16, 0.045, 0.42], fingers: [0.75, -0.05, 0.6], palm: [0.05, 1, 0.1], elbow: [-0.4, -0.2, 1], bend: [0.25, 0.28, 0.34, 0.4, 0.46], spread: 0.4 },
    footL: { at: [1.12, 0.1, -0.12], toe: [0.25, 0.9, -0.4], sole: [1, -0.25, 0], knee: [0, 1, -0.2] },
    footR: { at: [1.12, 0.1, 0.13], toe: [0.25, 0.8, 0.6], sole: [1, -0.25, 0.1], knee: [0, 1, 0.3] },
  }),
} satisfies Record<string, (t: number) => Pose>;

export type PoseName = keyof typeof POSES;

const packed = new Map<PoseName, readonly [Stance, Stance]>();
/** Both ends of a pose, ready to be mixed. */
export function ends(name: PoseName) {
  let p = packed.get(name);
  if (!p) packed.set(name, (p = [pack((POSES[name] as (t: number) => Pose)(0)), pack((POSES[name] as (t: number) => Pose)(1))]));
  return p;
}
