import { BONES, PARENTS } from "@/stage/bones";
import type { FootPose, HandPose, Pose } from "@/stage/pose";

/**
 * A whole person as eighty numbers: where hips, hands and feet are, and how the back and the head
 * bend. Two people of numbers can be mixed, recorded and played again without making any objects.
 */
export type Stance = Float32Array;

export const AT = { hips: 0, turn: 3, spine: 6, chest: 9, neck: 12, head: 15, shoulders: 18, handL: 20, handR: 38, footL: 56, footR: 68 } as const;
/** Places of the numbers inside a hand and a foot. */
export const HAND = { at: 0, fingers: 3, palm: 6, elbow: 9, bend: 12, spread: 17 } as const;
export const FOOT = { at: 0, toe: 3, sole: 6, knee: 9 } as const;
export const SIZE = 80;

export const stance = () => new Float32Array(SIZE);

export function pack(p: Pose, out: Stance = stance()): Stance {
  out.set(p.hips, AT.hips);
  out.set(p.turn, AT.turn);
  out.set(p.spine, AT.spine);
  out.set(p.chest, AT.chest);
  out.set(p.neck, AT.neck);
  out.set(p.head, AT.head);
  out.set(p.shoulders, AT.shoulders);
  const hand = (h: HandPose, o: number) => {
    out.set(h.at, o);
    out.set(h.fingers, o + HAND.fingers);
    out.set(h.palm, o + HAND.palm);
    out.set(h.elbow, o + HAND.elbow);
    out.set(h.bend, o + HAND.bend);
    out[o + HAND.spread] = h.spread ?? 0;
  };
  const foot = (f: FootPose, o: number) => {
    out.set(f.at, o);
    out.set(f.toe, o + FOOT.toe);
    out.set(f.sole, o + FOOT.sole);
    out.set(f.knee, o + FOOT.knee);
  };
  hand(p.handL, AT.handL);
  hand(p.handR, AT.handR);
  foot(p.footL, AT.footL);
  foot(p.footR, AT.footR);
  return out;
}

export function mix(a: Stance, b: Stance, t: number, out: Stance, from = 0, to = SIZE) {
  for (let i = from; i < to; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

/* ------------------------------------------------------------------ solver */

const N = BONES.length;
const at = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<string, number>;
const SIDES = (["L", "R"] as const).map((s) => ({
  sign: s === "L" ? 1 : -1,
  clavicle: at[`clavicle${s}`],
  upper: at[`upper${s}`],
  lower: at[`lower${s}`],
  twist: at[`twist${s}`],
  hand: at[`hand${s}`],
  thumb1: at[`thumb1${s}`],
  thumb2: at[`thumb2${s}`],
  fingers: ["index", "middle", "ring", "little"].map((f) => [at[`${f}1${s}`], at[`${f}2${s}`]] as const),
  thigh: at[`thigh${s}`],
  shin: at[`shin${s}`],
  foot: at[`foot${s}`],
  handAt: s === "L" ? AT.handL : AT.handR,
  footAt: s === "L" ? AT.footL : AT.footR,
}));

/** Turns and places of all bones of the person solved last. */
const Q = new Float64Array(N * 4);
const P = new Float64Array(N * 3);
const q = new Float64Array(4);
const M0 = new Float64Array(9);
const M1 = new Float64Array(9);
const elbow = new Float64Array(3);
const end = new Float64Array(3);
const UP = new Float64Array(4);
const LOW = new Float64Array(4);

const mul = (o: Float64Array, oi: number, a: Float64Array, ai: number, b: Float64Array, bi: number) => {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3];
  const bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const axis = (x: number, y: number, z: number, a: number) => {
  const s = Math.sin(a / 2);
  q[0] = x * s;
  q[1] = y * s;
  q[2] = z * s;
  q[3] = Math.cos(a / 2);
};
const euler = (yaw: number, pitch: number, roll: number) => {
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2);
  const cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2);
  const cz = Math.cos(roll / 2), sz = Math.sin(roll / 2);
  q[0] = cy * sx * cz + sy * cx * sz;
  q[1] = sy * cx * cz - cy * sx * sz;
  q[2] = cy * cx * sz - sy * sx * cz;
  q[3] = cy * cx * cz + sy * sx * sz;
};
/** Math.hypot is many times slower, and this runs hundreds of times for every picture. */
const len = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
/** Columns: x, then y as near to the given one as it can be, then z. */
const basis = (m: Float64Array, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number) => {
  let l = 1 / (len(xx, xy, xz) || 1);
  xx *= l; xy *= l; xz *= l;
  let zx = xy * yz - xz * yy;
  let zy = xz * yx - xx * yz;
  let zz = xx * yy - xy * yx;
  l = len(zx, zy, zz);
  if (l < 1e-6) {
    zx = -xz; zy = 0; zz = xx;
    l = len(zx, zy, zz) || 1;
  }
  zx /= l; zy /= l; zz /= l;
  m[0] = xx; m[1] = xy; m[2] = xz;
  m[3] = zy * xz - zz * xy; m[4] = zz * xx - zx * xz; m[5] = zx * xy - zy * xx;
  m[6] = zx; m[7] = zy; m[8] = zz;
};
/** The turn from basis a to basis b. */
const between = (o: Float64Array, oi: number, a: Float64Array, b: Float64Array) => {
  const m00 = b[0] * a[0] + b[3] * a[3] + b[6] * a[6];
  const m01 = b[0] * a[1] + b[3] * a[4] + b[6] * a[7];
  const m02 = b[0] * a[2] + b[3] * a[5] + b[6] * a[8];
  const m10 = b[1] * a[0] + b[4] * a[3] + b[7] * a[6];
  const m11 = b[1] * a[1] + b[4] * a[4] + b[7] * a[7];
  const m12 = b[1] * a[2] + b[4] * a[5] + b[7] * a[8];
  const m20 = b[2] * a[0] + b[5] * a[3] + b[8] * a[6];
  const m21 = b[2] * a[1] + b[5] * a[4] + b[8] * a[7];
  const m22 = b[2] * a[2] + b[5] * a[5] + b[8] * a[8];
  const t = m00 + m11 + m22;
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    o[oi + 3] = 0.25 / s;
    o[oi] = (m21 - m12) * s;
    o[oi + 1] = (m02 - m20) * s;
    o[oi + 2] = (m10 - m01) * s;
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    o[oi + 3] = (m21 - m12) / s;
    o[oi] = 0.25 * s;
    o[oi + 1] = (m01 + m10) / s;
    o[oi + 2] = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    o[oi + 3] = (m02 - m20) / s;
    o[oi] = (m01 + m10) / s;
    o[oi + 1] = 0.25 * s;
    o[oi + 2] = (m12 + m21) / s;
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    o[oi + 3] = (m10 - m01) / s;
    o[oi] = (m02 + m20) / s;
    o[oi + 1] = (m12 + m21) / s;
    o[oi + 2] = 0.25 * s;
  }
};

const place = (rest: Float32Array, i: number, p: number) => {
  const vx = rest[i * 3] - rest[p * 3], vy = rest[i * 3 + 1] - rest[p * 3 + 1], vz = rest[i * 3 + 2] - rest[p * 3 + 2];
  const x = Q[p * 4], y = Q[p * 4 + 1], z = Q[p * 4 + 2], w = Q[p * 4 + 3];
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  P[i * 3] = P[p * 3] + vx + w * tx + y * tz - z * ty;
  P[i * 3 + 1] = P[p * 3 + 1] + vy + w * ty + z * tx - x * tz;
  P[i * 3 + 2] = P[p * 3 + 2] + vz + w * tz + x * ty - y * tx;
};
/** Turns a bone by q against its parent. */
const follow = (rest: Float32Array, i: number) => {
  const p = PARENTS[i];
  mul(Q, i * 4, Q, p * 4, q, 0);
  place(rest, i, p);
};
const distance = (rest: Float32Array, i: number, j: number) =>
  len(rest[i * 3] - rest[j * 3], rest[i * 3 + 1] - rest[j * 3 + 1], rest[i * 3 + 2] - rest[j * 3 + 2]);

/** Two bones that reach for a point, bending towards the given side. */
function limb(root: number, gx: number, gy: number, gz: number, a: number, b: number, sx: number, sy: number, sz: number, dx0: number, dy0: number, dz0: number, flex: number) {
  const rx = P[root * 3], ry = P[root * 3 + 1], rz = P[root * 3 + 2];
  let dx = gx - rx, dy = gy - ry, dz = gz - rz;
  const l = len(dx, dy, dz) || 1e-6;
  const far = Math.max(Math.abs(a - b) * 1.05, Math.min(l, (a + b) * 0.9995));
  dx /= l; dy /= l; dz /= l;
  const along = sx * dx + sy * dy + sz * dz;
  let ox = sx - dx * along, oy = sy - dy * along, oz = sz - dz * along;
  let ol = len(ox, oy, oz);
  if (ol < 1e-4) {
    ox = dy; oy = -dx; oz = 0.01;
    ol = len(ox, oy, oz) || 1;
  }
  ox /= ol; oy /= ol; oz /= ol;
  const cos = Math.min(1, Math.max(-1, (a * a + far * far - b * b) / (2 * a * far)));
  const sin = Math.sqrt(1 - cos * cos);
  elbow[0] = rx + dx * a * cos + ox * a * sin;
  elbow[1] = ry + dy * a * cos + oy * a * sin;
  elbow[2] = rz + dz * a * cos + oz * a * sin;
  end[0] = rx + dx * far;
  end[1] = ry + dy * far;
  end[2] = rz + dz * far;
  basis(M0, dx0, dy0, dz0, 0, 0, flex);
  basis(M1, elbow[0] - rx, elbow[1] - ry, elbow[2] - rz, -ox, -oy, -oz);
  between(UP, 0, M0, M1);
  basis(M1, end[0] - elbow[0], end[1] - elbow[1], end[2] - elbow[2], -ox, -oy, -oz);
  between(LOW, 0, M0, M1);
}

function solve(rest: Float32Array, s: Stance) {
  euler(s[AT.turn], s[AT.turn + 1], s[AT.turn + 2]);
  Q[0] = q[0]; Q[1] = q[1]; Q[2] = q[2]; Q[3] = q[3];
  P[0] = s[0]; P[1] = s[1]; P[2] = s[2];
  euler(s[AT.spine], s[AT.spine + 1], s[AT.spine + 2]);
  follow(rest, 1);
  euler(s[AT.chest], s[AT.chest + 1], s[AT.chest + 2]);
  follow(rest, 2);
  euler(s[AT.neck], s[AT.neck + 1], s[AT.neck + 2]);
  follow(rest, 3);
  euler(s[AT.head], s[AT.head + 1], s[AT.head + 2]);
  follow(rest, 4);

  for (let k = 0; k < 2; k++) {
    const b = SIDES[k];
    const h = b.handAt;
    axis(0, 0, 1, b.sign * s[AT.shoulders + k]);
    follow(rest, b.clavicle);
    axis(0, 0, 1, 0);
    follow(rest, b.upper);
    const lu = distance(rest, b.upper, b.lower);
    const ax = (rest[b.lower * 3] - rest[b.upper * 3]) / lu;
    const ay = (rest[b.lower * 3 + 1] - rest[b.upper * 3 + 1]) / lu;
    const az = (rest[b.lower * 3 + 2] - rest[b.upper * 3 + 2]) / lu;
    limb(b.upper, s[h], s[h + 1], s[h + 2], lu, distance(rest, b.lower, b.hand), s[h + 9], s[h + 10], s[h + 11], ax, ay, az, 1);
    Q.set(UP, b.upper * 4);
    Q.set(LOW, b.lower * 4);
    P.set(elbow, b.lower * 3);
    // Hand: fingers along the arm at rest, the back of the hand up and outwards.
    basis(M0, ax, ay, az, b.sign * Math.SQRT1_2, Math.SQRT1_2, 0);
    basis(M1, s[h + 3], s[h + 4], s[h + 5], -s[h + 6], -s[h + 7], -s[h + 8]);
    between(Q, b.hand * 4, M0, M1);
    P.set(end, b.hand * 3);
    // The forearm turns part of the way with the hand, as two bones crossing do.
    const lx = -LOW[0], ly = -LOW[1], lz = -LOW[2], lw = LOW[3];
    const hx = Q[b.hand * 4], hy = Q[b.hand * 4 + 1], hz = Q[b.hand * 4 + 2], hw = Q[b.hand * 4 + 3];
    const cx = lw * hx + lx * hw + ly * hz - lz * hy;
    const cy = lw * hy - lx * hz + ly * hw + lz * hx;
    const cz = lw * hz + lx * hy - ly * hx + lz * hw;
    const cw = lw * hw - lx * hx - ly * hy - lz * hz;
    let roll = 2 * Math.atan2(cx * ax + cy * ay + cz * az, cw);
    if (roll > Math.PI) roll -= Math.PI * 2;
    if (roll < -Math.PI) roll += Math.PI * 2;
    axis(ax, ay, az, roll * 0.62);
    follow(rest, b.twist);
    const spread = s[h + HAND.spread];
    for (let f = 0; f < 4; f++) {
      const bend = s[h + HAND.bend + 1 + f];
      // First the fan of the fingers, then the curl.
      const open = spread * (1.5 - f) * -0.12 * b.sign;
      const so = Math.sin(open / 2), co = Math.cos(open / 2);
      const a = (-b.sign * bend * 1.45) / 2;
      const sa = Math.sin(a), ca = Math.cos(a);
      const fx = b.sign * Math.SQRT1_2 * so, fy = Math.SQRT1_2 * so;
      q[0] = ca * fx - sa * fy;
      q[1] = ca * fy + sa * fx;
      q[2] = sa * co;
      q[3] = ca * co;
      follow(rest, b.fingers[f][0]);
      axis(0, 0, 1, -b.sign * bend * 1.75);
      follow(rest, b.fingers[f][1]);
    }
    const t = s[h + HAND.bend];
    const tx = ax * b.sign, ty = ay * b.sign, tz = az * b.sign + 0.35;
    const tl = len(tx, ty, tz);
    axis(tx / tl, ty / tl, tz / tl, -t * 0.7 + spread * 0.25);
    follow(rest, b.thumb1);
    axis(0, 0, 1, -b.sign * t * 0.8);
    follow(rest, b.thumb2);

    const o = b.footAt;
    axis(0, 0, 1, 0);
    follow(rest, b.thigh);
    const lt = distance(rest, b.thigh, b.shin);
    limb(
      b.thigh, s[o], s[o + 1], s[o + 2], lt, distance(rest, b.shin, b.foot), s[o + 9], s[o + 10], s[o + 11],
      (rest[b.shin * 3] - rest[b.thigh * 3]) / lt, (rest[b.shin * 3 + 1] - rest[b.thigh * 3 + 1]) / lt, (rest[b.shin * 3 + 2] - rest[b.thigh * 3 + 2]) / lt, -1,
    );
    Q.set(UP, b.thigh * 4);
    Q.set(LOW, b.shin * 4);
    P.set(elbow, b.shin * 3);
    basis(M0, 0, 0, 1, 0, 1, 0);
    basis(M1, s[o + 3], s[o + 4], s[o + 5], -s[o + 6], -s[o + 7], -s[o + 8]);
    between(Q, b.foot * 4, M0, M1);
    P.set(end, b.foot * 3);
  }
}

/** Where a person stands and how big they are. */
export type Root = { x: number; y: number; z: number; yaw: number; size: number; head: number };

const HEAD = at.head;

/** Solves a person and writes three rows for each bone: a point of the resting body goes straight to the world. */
export function writeBones(rest: Float32Array, s: Stance, root: Root, out: Float32Array, o: number) {
  solve(rest, s);
  const c = Math.cos(root.yaw) * root.size;
  const d = Math.sin(root.yaw) * root.size;
  for (let i = 0; i < N; i++) {
    const x = Q[i * 4], y = Q[i * 4 + 1], z = Q[i * 4 + 2], w = Q[i * 4 + 3];
    const k = i === HEAD ? root.head : 1;
    const m00 = (1 - 2 * (y * y + z * z)) * k, m01 = 2 * (x * y - z * w) * k, m02 = 2 * (x * z + y * w) * k;
    const m10 = 2 * (x * y + z * w) * k, m11 = (1 - 2 * (x * x + z * z)) * k, m12 = 2 * (y * z - x * w) * k;
    const m20 = 2 * (x * z - y * w) * k, m21 = 2 * (y * z + x * w) * k, m22 = (1 - 2 * (x * x + y * y)) * k;
    const rx = rest[i * 3], ry = rest[i * 3 + 1], rz = rest[i * 3 + 2];
    const tx = P[i * 3] - (m00 * rx + m01 * ry + m02 * rz);
    const ty = P[i * 3 + 1] - (m10 * rx + m11 * ry + m12 * rz);
    const tz = P[i * 3 + 2] - (m20 * rx + m21 * ry + m22 * rz);
    out[o] = c * m00 + d * m20;
    out[o + 1] = c * m01 + d * m21;
    out[o + 2] = c * m02 + d * m22;
    out[o + 3] = c * tx + d * tz + root.x;
    out[o + 4] = root.size * m10;
    out[o + 5] = root.size * m11;
    out[o + 6] = root.size * m12;
    out[o + 7] = root.size * ty + root.y;
    out[o + 8] = c * m20 - d * m00;
    out[o + 9] = c * m21 - d * m01;
    out[o + 10] = c * m22 - d * m02;
    out[o + 11] = c * tz - d * tx + root.z;
    o += 12;
  }
}

export const BONE = at;
export const BONE_COUNT = N;
