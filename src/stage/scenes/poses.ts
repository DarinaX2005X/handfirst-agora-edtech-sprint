import type { HandPose, Pose } from "../pose";

const Q = Math.PI / 2;

/**
 * Two hands on top of one another in one direction. Only the heel of the lower one touches the breastbone: its
 * fingers are lifted off the ribs, and the fingers of the upper one close between them and hold them up.
 */
const below: Pick<HandPose, "bend" | "spread"> = { bend: [0.1, -0.05, -0.05, -0.05, -0.05], spread: 1.1 };
const above: Pick<HandPose, "bend" | "spread"> = { bend: [0.25, 0.26, 0.28, 0.28, 0.26], spread: 1.1 };

/**
 * Kneeling behind somebody who lies across the picture, arms straight, shoulders above the hands.
 * `down` runs from 0, the chest at rest, to 1, the deepest point.
 */
export function pressing(down: number, top = 0.25, glance = 0): Pose {
  const y = top - down * 0.055;
  const dip = down * 0.05;
  // Straight arms are as long as they are: for something low she comes down and leans further over it.
  const low = Math.min(1.3, Math.max(-1.3, (0.25 - top) / 0.114));
  return {
    hips: [0, 0.459 - low * 0.041 - down * (0.0105 - low * 0.0045), -0.331 - low * 0.052 - down * 0.012],
    // The left hand lies on top, so the left shoulder is a little higher; that keeps both elbows straight.
    turn: [0, 0.706 + low * 0.207 + down * 0.06, 0.035],
    spine: [0, 0.16 + down * 0.05, 0],
    chest: [0, 0.1 + down * 0.05, 0],
    neck: [glance * 0.25, -0.2 - down * 0.04, 0],
    head: [glance * 0.45, -0.22 - down * 0.03, glance * -0.05],
    shoulders: [0.16 - dip, 0.08 - dip],
    handL: {
      at: [-0.022, y + 0.028, -0.034],
      fingers: [0.34, 0.06, 0.94],
      palm: [0.02, -1, 0.06],
      elbow: [1, 0, -0.35],
      ...above,
    },
    handR: {
      at: [-0.036, y - 0.002, -0.026],
      fingers: [0.34, 0.08, 0.94],
      palm: [0.03, -1, 0.09],
      elbow: [-1, 0, -0.35],
      ...below,
    },
    footL: { at: [0.13, 0.075, -0.76], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
    footR: { at: [-0.13, 0.075, -0.76], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
  };
}

/** Flat on the back, head to the left of the picture. The breastbone lies at x = 0. */
export const lying: Pose = {
  hips: [0.275, 0.118, 0],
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

const FIST = [0.75, 1, 1, 1, 1] as const;
const EASY = [0.3, 0.3, 0.36, 0.42, 0.48] as const;
const stand = (x: number, z: number, wide = 0.1, toe: readonly [number, number, number] = [-1, 0, 0]): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [x, 0.085, z + wide], toe: [toe[0], 0, toe[2] + 0.18], sole: [0, -1, 0], knee: [toe[0], 0, 0.1] },
  footR: { at: [x + 0.03, 0.085, z - wide], toe: [toe[0], 0, toe[2] - 0.18], sole: [0, -1, 0], knee: [toe[0], 0, -0.1] },
});

/** One hand on the chest of a child, the other one on the forehead or on the own knee. */
export function pressingWithOne(down: number, top: number, other: "forehead" | "knee"): Pose {
  const p = pressing(down, top);
  const y = top - down * 0.05;
  return {
    ...p,
    // The one shoulder comes above the one hand, so that this arm is straight as well.
    hips: [p.hips[0] - 0.07, p.hips[1] - 0.004, p.hips[2]],
    turn: [0.1, p.turn[1], 0],
    shoulders: [0.06, 0.1],
    handL: { at: [-0.024, y, -0.03], fingers: [0.1, 0.08, 0.99], palm: [0, -1, 0.09], elbow: [1, 0, -0.35], ...below, spread: 0.5 },
    handR:
      other === "forehead"
        ? { at: [-0.37, 0.175, -0.057], fingers: [0, -0.17, 0.985], palm: [0.118, -0.978, -0.17], elbow: [-1, 0.2, -0.3], bend: [0, 0.12, 0.28, 0.29, 0.29], spread: 0.5 }
        : { at: [-0.17, 0.42, -0.3], fingers: [0.1, -0.75, 0.6], palm: [0.2, -0.5, -0.8], elbow: [-1, 0.1, -0.2], bend: EASY },
  };
}

/** Both hands around something small, the two thumbs on top. */
export function pressingWithThumbs(down: number, top: number): Pose {
  const y = top - down * 0.022;
  return {
    hips: [0, 0.36, -0.52],
    turn: [0, 0.78, 0],
    spine: [0, 0.28, 0],
    chest: [0, 0.2, 0],
    neck: [0, -0.05, 0],
    head: [0, 0.0, 0],
    shoulders: [0.05, 0.05],
    handL: { at: [0.135, y + 0.02, -0.105], fingers: [-0.62, -0.38, 0.75], palm: [-0.75, -0.35, -0.62], elbow: [1, 0.35, -0.4], bend: [0.1, 0.42, 0.46, 0.5, 0.52] },
    handR: { at: [-0.135, y + 0.02, -0.105], fingers: [0.62, -0.38, 0.75], palm: [0.75, -0.35, -0.62], elbow: [-1, 0.35, -0.4], bend: [0.1, 0.42, 0.46, 0.5, 0.52] },
    footL: { at: [0.14, 0.09, -0.7], toe: [0.05, -0.55, -0.8], sole: [0, 0.8, -0.6], knee: [0.3, 0.1, 1] },
    footR: { at: [-0.14, 0.09, -0.7], toe: [-0.05, -0.55, -0.8], sole: [0, 0.8, -0.6], knee: [-0.3, 0.1, 1] },
  };
}

/** Hands away: one finger on the lit button, the other hand keeps everybody back. */
export function standingClear(pushed: number, button: readonly [number, number, number]): Pose {
  return {
    hips: [0.02, 0.475, -0.45],
    turn: [0.28, 0.2, -0.05],
    spine: [0.12, 0.14, 0],
    chest: [0.1, 0.1, 0],
    neck: [-0.25, 0, 0],
    head: [-0.35, 0.05, 0],
    shoulders: [0, 0.12],
    handL: { at: [button[0] - 0.035, button[1] + 0.15 - pushed * 0.035, button[2] - 0.08], fingers: [0.18, -0.75, 0.5], palm: [-0.1, -0.6, -0.8], elbow: [1, 0.4, -0.5], bend: [0.5, 0, 0.9, 0.95, 1] },
    handR: { at: [-0.34, 0.86, 0.02], fingers: [-0.12, 1, 0.1], palm: [-0.35, 0.05, 1], elbow: [-1, -0.8, 0], bend: [0, 0, 0, 0, 0], spread: 1 },
    footL: { at: [0.13, 0.075, -0.86], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
    footR: { at: [-0.13, 0.075, -0.86], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
  };
}

/** Bent forward, both hands at the throat, facing left. `jolt` is the moment a blow lands. */
export function choking(jolt: number, throat: readonly [number, number, number]): Pose {
  return {
    hips: [-0.02 - jolt * 0.015, 0.9, 0],
    turn: [-Q, 0.52 + jolt * 0.03, 0],
    spine: [0, 0.2 + jolt * 0.05, 0],
    chest: [0, 0.16 + jolt * 0.05, 0],
    neck: [0, -0.12 - jolt * 0.06, 0],
    head: [0, -0.1 - jolt * 0.08, 0],
    shoulders: [0.12, 0.12],
    handL: { at: throat, fingers: [0.05, 0.5, -1], palm: [1, 0.35, 0.1], elbow: [-0.1, -0.7, 1], bend: [0.2, 0.32, 0.34, 0.36, 0.4] },
    handR: { at: [-0.2, 0.62, -0.13], fingers: [-0.3, -0.9, 0.1], palm: [0.7, -0.3, 0.2], elbow: [-0.4, 0.1, -1], bend: EASY },
    ...stand(0.02, 0, 0.1),
  };
}

/** Where she stands and how she holds, once beside an upright back and once beside one that is bent far forward. */
const BESIDE = {
  up: { hips: [0.354, 0.866, -0.163], turn: [-1.139, 0.054], spine: [0, 0.121], chest: [0, 0.112], neck: [0, 0.137], head: [0, 0.34], hold: [0.012, -0.01, -0.063], fingers: [-0.483, 0.223, 0.847], palm: [0.869, 0.235, 0.435] },
  bent: { hips: [0.564, 0.89, -0.218], turn: [-1.302, 0.275], spine: [0.065, 0.35], chest: [0.04, 0.096], neck: [0, -0.1], head: [0, 0.2], hold: [0.025, -0.044, -0.039], fingers: [-0.741, 0.318, 0.592], palm: [0.435, 0.898, 0.061] },
} as const;

/**
 * Beside and a little behind somebody. One hand holds the chest, the heel of the other one is raised, 0, or lands
 * between the shoulder blades, 1. `target` is that place, `into` leads into the back and `along` up to the neck.
 */
const SLANT = { cos: Math.cos(1), sin: Math.sin(1) };
export function striking(
  land: number,
  target: readonly [number, number, number],
  into: readonly [number, number, number],
  along: readonly [number, number, number],
  hold: { at: readonly [number, number, number]; palm?: readonly [number, number, number] },
  /** Where the hips are, when it is a cushion on a chair and nobody's back. */
  stands?: readonly [number, number, number],
): Pose {
  const u = 1 - land;
  const k = Math.min(1, Math.max(0, (along[1] - 0.235) / 0.754));
  const mix = (name: keyof typeof BESIDE.up, i: number) => BESIDE.bent[name][i]! + (BESIDE.up[name][i]! - BESIDE.bent[name][i]!) * k;
  const lift = [0.24, 0.44, 0.05];
  const x = stands ? stands[0] : target[0] + mix("hips", 0);
  const z = stands ? stands[2] : mix("hips", 2);
  // The hand lies slantwise over the back. Along the spine its fingers would reach the neck.
  const over = [along[1] * into[2] - along[2] * into[1], along[2] * into[0] - along[0] * into[2], along[0] * into[1] - along[1] * into[0]];
  const f = [0, 1, 2].map((i) => along[i] * SLANT.cos - over[i] * SLANT.sin);
  const wrist = (i: 0 | 1 | 2) => target[i] - into[i] * 0.02 - f[i] * 0.028 + lift[i] * u;
  return {
    hips: [x + u * 0.02, stands ? stands[1] : mix("hips", 1), z],
    turn: [mix("turn", 0) + u * 0.3, mix("turn", 1) - u * 0.08, 0],
    spine: [mix("spine", 0) + u * 0.12, mix("spine", 1) - u * 0.06, 0],
    chest: [mix("chest", 0) + u * 0.14, mix("chest", 1) - u * 0.05, 0],
    neck: [mix("neck", 0) - u * 0.1, mix("neck", 1), 0],
    head: [mix("head", 0) - u * 0.12, mix("head", 1), 0],
    shoulders: [0.05 + u * 0.35, 0.05],
    handL: {
      at: [wrist(0), wrist(1), wrist(2)],
      fingers: [f[0] * land - 0.25 * u, f[1] * land + 1 * u, f[2]],
      palm: [into[0] * land - 1 * u, into[1] * land - 0.2 * u, into[2]],
      elbow: [0.9, -0.15 + u * 0.2, 0.7],
      bend: [0.1, 0.06, 0.06, 0.08, 0.1],
      spread: 0.4,
    },
    handR: {
      at: hold.palm ? hold.at : [hold.at[0] + mix("hold", 0), hold.at[1] + mix("hold", 1), hold.at[2] + mix("hold", 2)],
      // Around the ribs to the side of the reader: along the breastbone nobody would see that a hand holds her there.
      fingers: hold.palm ? [-0.75, 0.05, 0.6] : [along[0] * 0.25, along[1] * 0.25 + 0.12, 1],
      palm: hold.palm ?? [-into[0], -into[1], -into[2] - 0.25],
      elbow: [0.2, -1, -0.5],
      bend: hold.palm ? [0.1, 0.12, 0.14, 0.16, 0.2] : [0.1, 0.24, 0.26, 0.28, 0.32],
      spread: 0.4,
    },
    ...stand(x + 0.03, z, 0.13),
  };
}

/** Upright, held from behind, facing left. */
export function heldAround(jolt: number): Pose {
  return {
    hips: [-0.04 + jolt * 0.01, 0.915 + jolt * 0.012, 0],
    turn: [-Q, 0.2 + jolt * 0.05, 0],
    spine: [0, 0.12 + jolt * 0.06, 0],
    chest: [0, 0.08 + jolt * 0.04, 0],
    neck: [0, 0.02 - jolt * 0.1, 0],
    head: [0, 0.02 - jolt * 0.12, 0],
    shoulders: [0.25, 0.25],
    // His arms are up and out of the way, so that one sees the hands around his belly.
    handL: { at: [-0.4 - jolt * 0.03, 1.38 + jolt * 0.04, 0.3], fingers: [-0.8, 0.35, 0.2], palm: [-0.1, -1, -0.1], elbow: [0.3, -0.1, 1], bend: EASY, spread: 0.9 },
    handR: { at: [-0.4 - jolt * 0.03, 1.38 + jolt * 0.04, -0.3], fingers: [-0.8, 0.35, -0.2], palm: [-0.1, -1, 0.1], elbow: [0.3, -0.1, -1], bend: EASY, spread: 0.9 },
    ...stand(-0.02, 0, 0.11),
  };
}

/** Behind somebody or behind a cushion, both arms around it, a fist held by the other hand. */
export function pulling(pull: number, belly: readonly [number, number, number], hipsX = 0.27, wraps = 1): Pose {
  const x = belly[0] + pull * 0.05;
  const y = belly[1] + pull * 0.055;
  return {
    hips: [hipsX + pull * 0.015, 0.89, 0],
    turn: [-Q, 0.16 - pull * 0.06, 0],
    spine: [0, 0.12 - pull * 0.02, 0],
    chest: [0, 0.1, 0],
    neck: [0.12, 0.02, 0],
    head: [0.3, 0.02, 0.06],
    shoulders: [0.02, 0.02],
    // The other hand closes around the fist. `wraps` 0: it is still open beside it, so that the fist can be seen.
    handL: {
      at: [x - 0.098 - (1 - wraps) * 0.05, y - (1 - wraps) * 0.05, 0.08 + (1 - wraps) * 0.14],
      fingers: [0.05 - (1 - wraps) * 0.2, 0.05, -1],
      palm: [1, 0, 0],
      elbow: [0.5, -0.55, 1],
      bend: [0.3 + wraps * 0.15, 0.2 + wraps * 0.42, 0.22 + wraps * 0.44, 0.24 + wraps * 0.46, 0.28 + wraps * 0.48],
    },
    // The palm looks down, so that thumb and forefinger lie against the belly.
    handR: { at: [x - 0.05, y - 0.002, -0.082], fingers: [0.08, 0, 1], palm: [0.05, -1, 0], elbow: [0.5, -0.4, -1], bend: FIST },
    ...stand(hipsX + 0.03, 0, 0.14),
  };
}

/** People who stand around, described as if they looked at the reader. `t` is a small movement, 0 to 1. */
const upright = (x = 0, wide = 0.12): Pick<Pose, "hips" | "turn" | "spine" | "chest" | "footL" | "footR"> => ({
  hips: [x, 0.915, 0],
  turn: [0, 0.04, 0],
  spine: [0, 0.04, 0],
  chest: [0, 0.03, 0],
  footL: { at: [wide, 0.085, 0.02], toe: [0.25, 0, 1], sole: [0, -1, 0], knee: [0.1, 0, 1] },
  footR: { at: [-wide, 0.085, -0.02], toe: [-0.25, 0, 1], sole: [0, -1, 0], knee: [-0.1, 0, 1] },
});

export const BYSTANDERS: Record<"afraid" | "calling" | "waving" | "stepping" | "asking", (t: number) => Pose> = {
  /** Both hands before the mouth. */
  afraid: (t) => ({
    ...upright(0.01 - t * 0.02, 0.09),
    neck: [0, 0.2, 0],
    head: [0.06 - t * 0.12, 0.2, 0.05],
    shoulders: [0.16 + t * 0.05, 0.16 + t * 0.05],
    handL: { at: [0.1, 1.375, 0.245], fingers: [-0.62, 1, -0.05], palm: [-0.35, 0.1, -1], elbow: [0.5, -1, 0.2], bend: [0.2, 0.14, 0.16, 0.2, 0.25] },
    handR: { at: [-0.1, 1.375, 0.245], fingers: [0.62, 1, -0.05], palm: [0.35, 0.1, -1], elbow: [-0.5, -1, 0.2], bend: [0.2, 0.14, 0.16, 0.2, 0.25] },
  }),
  /** A phone at the ear, the free hand showing the way. */
  calling: (t) => ({
    ...upright(0.02),
    turn: [0.25, 0.03, 0],
    neck: [0.2, 0.06, -0.05],
    head: [0.25 + t * 0.15, 0.08, -0.1],
    shoulders: [0.05, 0.12],
    handL: { at: [0.42, 1.02 + t * 0.06, 0.3], fingers: [0.75, 0.1, 0.6], palm: [-0.2, 0.9, 0.3], elbow: [1, -0.6, -0.2], bend: EASY, spread: 0.8 },
    handR: { at: [-0.155, 1.5, 0.075], fingers: [0.3, 0.9, -0.1], palm: [1, -0.2, -0.15], elbow: [-1, -0.8, 0.2], bend: [0.2, 0.55, 0.6, 0.62, 0.66] },
  }),
  /** One arm high up, so that the ambulance finds the place. */
  waving: (t) => ({
    ...upright(-0.02, 0.15),
    turn: [-0.5, 0, 0.03],
    neck: [-0.35, -0.08, 0],
    head: [-0.45, -0.06, 0],
    shoulders: [0.55, 0.02],
    handL: { at: [0.18 + t * 0.26, 1.83 - t * 0.05, 0.05], fingers: [0.15 + t * 0.5, 1, 0], palm: [-0.2, 0, 1], elbow: [1, 0.2, -0.3], bend: [0, 0, 0, 0, 0], spread: 1 },
    handR: { at: [-0.27, 0.88, 0.1], fingers: [-0.1, -1, 0.2], palm: [0.9, 0, 0.2], elbow: [-1, 0, -0.6], bend: EASY },
  }),
  /** Half a step back with both palms out. */
  stepping: (t) => ({
    ...upright(0, 0.14),
    hips: [0.02, 0.9, -0.04 - t * 0.02],
    turn: [-0.15, -0.06, 0],
    neck: [0, 0.2, 0],
    head: [0.1, 0.22, 0],
    shoulders: [0.2, 0.2],
    handL: { at: [0.27, 1.12 + t * 0.03, 0.34], fingers: [0.2, 1, 0.15], palm: [-0.1, -0.15, 1], elbow: [1, -0.8, -0.2], bend: [0.05, 0.1, 0.12, 0.15, 0.2], spread: 0.9 },
    handR: { at: [-0.27, 1.16 - t * 0.03, 0.32], fingers: [-0.2, 1, 0.15], palm: [0.1, -0.15, 1], elbow: [-1, -0.8, -0.2], bend: [0.05, 0.1, 0.12, 0.15, 0.2], spread: 0.9 },
  }),
  /** Leaning in, one hand on the own chest: may I help? */
  asking: (t) => ({
    ...upright(0, 0.13),
    turn: [0.1, 0.28 + t * 0.04, 0],
    neck: [0, 0.02, 0],
    head: [0, 0.05, 0.05],
    shoulders: [0.05, 0.05],
    handL: { at: [0.3, 0.86, 0.5], fingers: [0.1, -0.25, 1], palm: [-0.1, 1, 0.2], elbow: [1, -0.4, -0.4], bend: EASY, spread: 0.6 },
    handR: { at: [-0.12, 1.13, 0.27], fingers: [1, 0.35, 0.05], palm: [0.1, 0, -1], elbow: [-1, -0.6, 0.1], bend: [0.2, 0.1, 0.1, 0.12, 0.14], spread: 0.5 },
  }),
};

/** Pressing somewhere else than in the middle: the hands follow, and the body goes with them a little. */
export function pressingAt(x: number, z: number, down = 0): Pose {
  const p = pressing(down);
  const move = (h: HandPose): HandPose => ({ ...h, at: [h.at[0] + x, h.at[1], h.at[2] + z] });
  return { ...p, hips: [p.hips[0] + x * 0.8, p.hips[1], p.hips[2] + z * 0.35], handL: move(p.handL), handR: move(p.handR) };
}

/** Kneeling beside the head, a hand on each shoulder, the throat and the chest free. `shake` runs from -1 to 1. */
export function shaking(shake: number): Pose {
  const s = shake * 0.022;
  return {
    hips: [-0.135, 0.45, -0.461],
    turn: [-0.15, 0.895, 0],
    spine: [0, 0.298, 0],
    chest: [0, 0.192, 0],
    neck: [-0.106, 0.134, 0],
    head: [-0.273, 0.26, 0.05],
    shoulders: [0.05, 0.05],
    handL: { at: [-0.171, 0.104 + s * 0.4, 0.178 + s], fingers: [-0.1, 0.12, 0.99], palm: [0.26, -0.96, 0.14], elbow: [1, 0.1, -0.2], bend: [0.35, 0.3, 0.36, 0.38, 0.4], spread: 0.4 },
    handR: { at: [-0.191, 0.201 - s * 0.4, -0.228 + s], fingers: [0.74, -0.66, -0.11], palm: [-0.4, -0.57, 0.72], elbow: [-1, 0.2, -0.1], bend: [0, 0.12, 0.34, 0.4, 0.4], spread: 0.4 },
    footL: { at: [-0.005, 0.09, -0.8], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
    footR: { at: [-0.265, 0.09, -0.8], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
  };
}

/** One hand on the forehead, two fingers of the other one under the bone of the chin, the eyes on the chest. */
export const tilting: Pose = {
  hips: [-0.287, 0.414, -0.541],
  turn: [-0.339, 1.2, 0.046],
  spine: [0.055, 0.27, 0],
  chest: [0.178, 0.31, 0],
  neck: [0.6, -0.123, 0.187],
  head: [0.103, 0.264, 0],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.168, 0.141, -0.142], fingers: [-0.618, -0.048, 0.785], palm: [-0.604, -0.611, -0.512], elbow: [1, 0.1, -0.2], bend: [0, 0.03, 0, 0.9, 0.9], spread: 0.4 },
  handR: { at: [-0.453, 0.108, 0.017], fingers: [-0.775, -0.63, -0.055], palm: [0.62, -0.74, -0.26], elbow: [-1, 0.2, -0.1], bend: [0, 0.4, 0.38, 0.22, 0.22], spread: 0.4 },
  footL: { at: [-0.157, 0.09, -0.86], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
  footR: { at: [-0.417, 0.09, -0.86], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
};

/** Coming from the side in a hurry, half bent already. */
export const hurrying: Pose = {
  hips: [-1.7, 0.86, -0.5],
  turn: [Q, 0.28, 0],
  spine: [0, 0.1, 0],
  chest: [0, 0.08, 0],
  neck: [0, 0.1, 0],
  head: [0, 0.14, 0],
  shoulders: [0.05, 0.05],
  handL: { at: [-1.42, 1.02, -0.68], fingers: [0.8, 0.4, 0.1], palm: [0.1, -0.7, 0.6], elbow: [-0.6, -0.8, -0.4], bend: EASY },
  handR: { at: [-1.9, 0.92, -0.26], fingers: [0.5, -0.8, 0], palm: [0.4, 0, -0.9], elbow: [-1, 0, 0.4], bend: EASY },
  footL: { at: [-1.38, 0.085, -0.6], toe: [1, 0.1, 0], sole: [0, -1, 0], knee: [1, 0, 0] },
  footR: { at: [-2.05, 0.12, -0.42], toe: [1, -0.5, 0], sole: [-0.5, -1, 0], knee: [1, 0, 0] },
};

/** Kneeling upright with the phone in the left hand, a finger of the right hand above it. */
export function dialling(tap: number): Pose {
  return {
    hips: [0, 0.475, -0.42],
    turn: [-0.1, 0.1, 0],
    spine: [0, 0.1, 0],
    chest: [0, 0.08, 0],
    neck: [0, 0.18, 0],
    head: [0.02, 0.22, 0],
    shoulders: [0.03, 0.03],
    handL: { at: [0.1, 0.735, -0.07], fingers: [-0.35, 0.75, 0.55], palm: [-0.35, 0.5, -0.8], elbow: [1, -0.7, -0.2], bend: [0.35, 0.3, 0.3, 0.34, 0.4] },
    handR: { at: [-0.065, 0.76 - tap * 0.008, -0.11 + tap * 0.012], fingers: [0.75, 0.42, 0.5], palm: [0.4, -0.3, 0.85], elbow: [-1, -0.6, -0.1], bend: [0.6, 0.12, 0.95, 1, 1] },
    footL: { at: [0.13, 0.075, -0.84], toe: [0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [0.12, -0.3, 1] },
    footR: { at: [-0.13, 0.075, -0.84], toe: [-0.05, -0.75, -0.6], sole: [0, 0.6, -0.8], knee: [-0.12, -0.3, 1] },
  };
}

/** Kneeling back with the hands on the own thighs, watching. */
export const watching: Pose = {
  hips: [0.1, 0.42, -0.62],
  turn: [-0.2, 0.22, 0],
  spine: [-0.05, 0.12, 0],
  chest: [-0.05, 0.1, 0],
  neck: [-0.15, 0.12, 0],
  head: [-0.2, 0.16, 0.04],
  shoulders: [0.02, 0.02],
  handL: { at: [0.23, 0.4, -0.36], fingers: [-0.1, -0.35, 0.9], palm: [0, -1, -0.3], elbow: [1, 0, -0.4], bend: EASY },
  handR: { at: [-0.01, 0.4, -0.34], fingers: [0.15, -0.35, 0.9], palm: [0, -1, -0.3], elbow: [-1, 0, -0.4], bend: EASY },
  footL: { at: [0.23, 0.09, -0.95], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
  footR: { at: [-0.03, 0.09, -0.95], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
};
