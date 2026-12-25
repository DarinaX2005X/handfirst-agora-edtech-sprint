import * as THREE from "three";
import { BONES, PARENTS } from "./bones";
import type { Person } from "./figure";

type V = readonly [number, number, number];

export type HandPose = {
  /** Where the wrist is, in the world. */
  at: V;
  /** Where the fingers point and where the palm looks. */
  fingers: V;
  palm: V;
  /** The side the elbow turns to. */
  elbow: V;
  /** How far each finger is bent, from straight 0 to a fist 1: thumb, index, middle, ring, little. */
  bend: readonly [number, number, number, number, number];
  spread?: number;
};

export type FootPose = { at: V; toe: V; sole: V; knee: V };

/** A whole person, described the way one would describe it aloud: where the hips, hands and feet are. */
export type Pose = {
  hips: V;
  /** Turn of the hips: about the upright axis, then forward lean, then sideways lean. */
  turn: V;
  spine: V;
  chest: V;
  neck: V;
  head: V;
  shoulders: readonly [number, number];
  handL: HandPose;
  handR: HandPose;
  footL: FootPose;
  footR: FootPose;
};

const index = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<string, number>;
const FINGERS = ["index", "middle", "ring", "little"];

const v = (a: V) => new THREE.Vector3(a[0], a[1], a[2]);
const basis = (x: THREE.Vector3, y: THREE.Vector3) => {
  const X = x.clone().normalize();
  const Z = X.clone().cross(y).normalize();
  const Y = Z.clone().cross(X);
  return new THREE.Matrix4().makeBasis(X, Y, Z);
};

/** The turn that carries one pair of directions onto another. */
const carry = (x0: THREE.Vector3, y0: THREE.Vector3, x1: THREE.Vector3, y1: THREE.Vector3) =>
  new THREE.Quaternion().setFromRotationMatrix(basis(x1, y1).multiply(basis(x0, y0).transpose()));

/** Works out every joint for a pose. All results are turns in the world. */
export function solve(person: Person, pose: Pose) {
  const { rest } = person;
  const world: THREE.Quaternion[] = BONES.map(() => new THREE.Quaternion());
  const place: THREE.Vector3[] = BONES.map(() => new THREE.Vector3());
  const q = (r: V) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[1], r[0], r[2], "YXZ"));

  const follow = (name: string, own: THREE.Quaternion) => {
    const i = index[name];
    const p = PARENTS[i];
    world[i].copy(world[p]).multiply(own);
    place[i].copy(rest[i]).sub(rest[p]).applyQuaternion(world[p]).add(place[p]);
  };

  world[0].copy(q(pose.turn));
  place[0].copy(v(pose.hips));
  follow("spine", q(pose.spine));
  follow("chest", q(pose.chest));
  follow("neck", q(pose.neck));
  follow("head", q(pose.head));

  for (const s of ["L", "R"] as const) {
    const sign = s === "L" ? 1 : -1;
    const hand = s === "L" ? pose.handL : pose.handR;
    const lift = pose.shoulders[s === "L" ? 0 : 1];
    follow(`clavicle${s}`, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sign * lift));
    follow(`upper${s}`, new THREE.Quaternion());

    const iU = index[`upper${s}`];
    const iL = index[`lower${s}`];
    const iT = index[`twist${s}`];
    const iH = index[`hand${s}`];
    const arm0 = rest[iL].clone().sub(rest[iU]).normalize();
    const flex0 = new THREE.Vector3(0, 0, 1);
    const { upper, lower, elbow, end } = limb(
      place[iU],
      v(hand.at),
      rest[iU].distanceTo(rest[iL]),
      rest[iL].distanceTo(rest[iH]),
      v(hand.elbow),
      arm0,
      flex0,
    );
    world[iU].copy(upper);
    world[iL].copy(lower);
    place[iL].copy(elbow);
    // Hand: fingers along the arm at rest, back of the hand up and outwards.
    const back0 = new THREE.Vector3(sign * Math.SQRT1_2, Math.SQRT1_2, 0);
    const wanted = carry(arm0, back0, v(hand.fingers), v(hand.palm).negate());
    world[iH].copy(wanted);
    place[iH].copy(end);
    // The forearm turns half of the way with the hand, as two bones crossing do.
    const local = lower.clone().invert().multiply(wanted);
    const along = arm0;
    const twist = new THREE.Quaternion(
      along.x * dotAxis(local, along),
      along.y * dotAxis(local, along),
      along.z * dotAxis(local, along),
      local.w,
    ).normalize();
    if (twist.w < 0) twist.set(-twist.x, -twist.y, -twist.z, -twist.w);
    world[iT].copy(lower).multiply(new THREE.Quaternion().slerp(twist, 0.62));
    place[iT].copy(rest[iT]).sub(rest[iL]).applyQuaternion(lower).add(elbow);

    const curl = new THREE.Vector3(0, 0, 1);
    const fan = back0;
    FINGERS.forEach((f, k) => {
      const b = hand.bend[k + 1];
      const open = (hand.spread ?? 0) * (1.5 - k) * -0.12 * sign;
      const a = new THREE.Quaternion()
        .setFromAxisAngle(curl, -sign * b * 1.45)
        .multiply(new THREE.Quaternion().setFromAxisAngle(fan, open));
      follow(`${f}1${s}`, a);
      follow(`${f}2${s}`, new THREE.Quaternion().setFromAxisAngle(curl, -sign * b * 1.75));
    });
    const t = hand.bend[0];
    const thumbAxis = arm0.clone().multiplyScalar(sign).add(new THREE.Vector3(0, 0, 0.35)).normalize();
    follow(`thumb1${s}`, new THREE.Quaternion().setFromAxisAngle(thumbAxis, -t * 0.7 + (hand.spread ?? 0) * 0.25));
    follow(`thumb2${s}`, new THREE.Quaternion().setFromAxisAngle(curl, -sign * t * 0.8));

    const foot = s === "L" ? pose.footL : pose.footR;
    follow(`thigh${s}`, new THREE.Quaternion());
    const iA = index[`thigh${s}`];
    const iB = index[`shin${s}`];
    const iC = index[`foot${s}`];
    const leg0 = rest[iB].clone().sub(rest[iA]).normalize();
    const leg = limb(
      place[iA],
      v(foot.at),
      rest[iA].distanceTo(rest[iB]),
      rest[iB].distanceTo(rest[iC]),
      v(foot.knee),
      leg0,
      new THREE.Vector3(0, 0, -1),
    );
    world[iA].copy(leg.upper);
    world[iB].copy(leg.lower);
    place[iB].copy(leg.elbow);
    world[iC].copy(carry(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), v(foot.toe), v(foot.sole).negate()));
    place[iC].copy(leg.end);
  }
  return { world, place };
}

const dotAxis = (q: THREE.Quaternion, a: THREE.Vector3) => q.x * a.x + q.y * a.y + q.z * a.z;

/** Two bones that reach for a point, bending towards the given side. */
function limb(
  root: THREE.Vector3,
  goal: THREE.Vector3,
  a: number,
  b: number,
  side: THREE.Vector3,
  dir0: THREE.Vector3,
  flex0: THREE.Vector3,
) {
  const to = goal.clone().sub(root);
  const far = Math.min(to.length(), (a + b) * 0.9995);
  const d = to.normalize();
  const out = side.clone().addScaledVector(d, -side.dot(d));
  if (out.lengthSq() < 1e-8) out.set(d.y, -d.x, 0.01);
  out.normalize();
  const cos = Math.min(1, Math.max(-1, (a * a + far * far - b * b) / (2 * a * far)));
  const sin = Math.sqrt(1 - cos * cos);
  const elbow = root.clone().addScaledVector(d, a * cos).addScaledVector(out, a * sin);
  const end = root.clone().addScaledVector(d, far);
  const u = elbow.clone().sub(root).normalize();
  const w = end.clone().sub(elbow).normalize();
  // The limb closes on the side away from the elbow.
  const inward = out.clone().negate();
  const flat = (x: THREE.Vector3) => inward.clone().addScaledVector(x, -inward.dot(x)).normalize();
  return { upper: carry(dir0, flex0, u, flat(u)), lower: carry(dir0, flex0, w, flat(w)), elbow, end };
}

/** Puts a solved pose, or a point between two of them, onto the bones. */
export function wear(
  person: Person,
  from: ReturnType<typeof solve>,
  to: ReturnType<typeof solve> = from,
  t = 0,
) {
  const world: THREE.Quaternion[] = [];
  person.bones.forEach((b, i) => {
    const w = from.world[i].clone();
    if (t > 0) w.slerp(to.world[i], t);
    world.push(w);
    const p = PARENTS[i];
    b.quaternion.copy(p < 0 ? w : world[p].clone().invert().multiply(w));
    if (p < 0) b.position.copy(from.place[0]).lerp(to.place[0], t);
  });
}

const mixV = (a: V, b: V, t: number): V => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const mixHand = (a: HandPose, b: HandPose, t: number): HandPose => ({
  at: mixV(a.at, b.at, t),
  fingers: mixV(a.fingers, b.fingers, t),
  palm: mixV(a.palm, b.palm, t),
  elbow: mixV(a.elbow, b.elbow, t),
  bend: a.bend.map((x, i) => x + (b.bend[i] - x) * t) as unknown as HandPose["bend"],
  spread: (a.spread ?? 0) + ((b.spread ?? 0) - (a.spread ?? 0)) * t,
});
const mixFoot = (a: FootPose, b: FootPose, t: number): FootPose => ({
  at: mixV(a.at, b.at, t),
  toe: mixV(a.toe, b.toe, t),
  sole: mixV(a.sole, b.sole, t),
  knee: mixV(a.knee, b.knee, t),
});

/** A pose part of the way from one to another, still with hands and feet where they should be. */
export function between(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    hips: mixV(a.hips, b.hips, t),
    turn: mixV(a.turn, b.turn, t),
    spine: mixV(a.spine, b.spine, t),
    chest: mixV(a.chest, b.chest, t),
    neck: mixV(a.neck, b.neck, t),
    head: mixV(a.head, b.head, t),
    shoulders: [
      a.shoulders[0] + (b.shoulders[0] - a.shoulders[0]) * t,
      a.shoulders[1] + (b.shoulders[1] - a.shoulders[1]) * t,
    ],
    handL: mixHand(a.handL, b.handL, t),
    handR: mixHand(a.handR, b.handR, t),
    footL: mixFoot(a.footL, b.footL, t),
    footR: mixFoot(a.footR, b.footR, t),
  };
}

/** Where a point of the resting body is once the pose is worn. */
export function pointOn(person: Person, solved: ReturnType<typeof solve>, bone: string, rest: V): V {
  const i = index[bone];
  const p = v(rest).sub(person.rest[i]).applyQuaternion(solved.world[i]).add(solved.place[i]);
  return [p.x, p.y, p.z];
}

/** Which way a direction of the resting body looks once the pose is worn. */
export function wayOn(solved: ReturnType<typeof solve>, bone: string, rest: V): V {
  const p = v(rest).applyQuaternion(solved.world[index[bone]]);
  return [p.x, p.y, p.z];
}
