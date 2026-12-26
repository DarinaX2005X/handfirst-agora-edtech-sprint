import type { Look, Point, Sight } from "./types";

/** The points of MediaPipe Pose that a look keeps, in this order. The others are never used. */
export const KEPT = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 17, 18, 19, 20] as const;

/** The grid in which the movement of the picture itself is measured. */
export const FLOW = { width: 144, columns: 12, rows: 8, calm: 4 } as const;

export const NOSE = 0;
export const EAR = { left: 1, right: 2 } as const;
export const SHOULDER = { left: 3, right: 4 } as const;
export const ELBOW = { left: 5, right: 6 } as const;
export const WRIST = { left: 7, right: 8 } as const;
export const HIP = { left: 9, right: 10 } as const;
export const KNEE = { left: 11, right: 12 } as const;

/** Roots of the little finger and of the forefinger. */
export const LITTLE = { left: 15, right: 16 } as const;
export const FORE = { left: 17, right: 18 } as const;

export type Side = "left" | "right";
export const SIDES: Side[] = ["left", "right"];

export interface Spot extends Point {
  z: number;
  sure: number;
}

export function spot(look: Look, index: number): Spot | null {
  const p = look.pose;
  const i = index * 4;
  if (!p || i >= p.length) return null;
  return { x: p[i], y: p[i + 1], z: p[i + 2], sure: p[i + 3] };
}

/** The middle of a hand: between the wrist and the roots of the fingers. */
export function palm(look: Look, side: Side): Spot | null {
  const w = spot(look, WRIST[side]);
  const l = spot(look, LITTLE[side]);
  const f = spot(look, FORE[side]);
  if (!w || !l || !f) return null;
  return { x: (w.x + l.x + f.x) / 3, y: (w.y + l.y + f.y) / 3, z: w.z, sure: w.sure };
}

/** Distance as the eye sees it: x is stretched by the shape of the picture. Heights are the unit. */
export function far(a: Point, b: Point, aspect: number): number {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

/** Angle at b in degrees, in the plane of the picture. A straight arm is 180. */
export function angle(a: Point, b: Point, c: Point, aspect: number): number {
  const ux = (a.x - b.x) * aspect;
  const uy = a.y - b.y;
  const vx = (c.x - b.x) * aspect;
  const vy = c.y - b.y;
  const n = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  if (n === 0) return 180;
  return (Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / n))) * 180) / Math.PI;
}

export interface Arm {
  side: Side;
  shoulder: Spot;
  elbow: Spot;
  wrist: Spot;
  /** The least sure of the three points. */
  sure: number;
  /** Shoulder to elbow to wrist, in heights of the picture. */
  length: number;
  bend: number;
}

export function arm(look: Look, side: Side, aspect: number): Arm | null {
  const shoulder = spot(look, SHOULDER[side]);
  const elbow = spot(look, ELBOW[side]);
  const wrist = spot(look, WRIST[side]);
  if (!shoulder || !elbow || !wrist) return null;
  return {
    side,
    shoulder,
    elbow,
    wrist,
    sure: Math.min(shoulder.sure, elbow.sure, wrist.sure),
    length: far(shoulder, elbow, aspect) + far(elbow, wrist, aspect),
    bend: angle(shoulder, elbow, wrist, aspect),
  };
}

export function inside(p: Point, edge = 0): boolean {
  return p.x > edge && p.x < 1 - edge && p.y > edge && p.y < 1 - edge;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** The part of the drawing that is the same in every camera practice. */
export function sightOf(look: Look, aspect: number, fps: number): Sight {
  const arms: Sight["arms"] = [];
  for (const side of SIDES) {
    const a = arm(look, side, aspect);
    if (a) arms.push({ side, points: [a.shoulder, a.elbow, a.wrist].map(({ x, y }) => ({ x, y })) as [Point, Point, Point], sure: a.sure });
  }
  return {
    at: look.t,
    aspect,
    arms,
    hands: look.hands.map((h) => ({ side: h.side, sure: h.sure, points: points(h.p, 3) })),
    thing: look.thing ? points(look.thing.outline, 2) : null,
    places: [],
    push: null,
    cost: { work: look.work ?? 0, fps },
  };
}

export function points(flat: number[], step: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i + 1 < flat.length; i += step) out.push({ x: flat[i], y: flat[i + 1] });
  return out;
}
