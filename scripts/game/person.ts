import { bone, BONES, type Material } from "../../src/stage/bones";
import {
  add,
  chain,
  cone,
  cut,
  ellipsoid,
  lerp3,
  mul,
  roundBox,
  shift,
  smax,
  smin,
  smooth,
  sphere,
  type Box,
  type Field,
  type Prim,
  type V3,
} from "../figures/sdf";

/** What makes one body different from another. Heights and the size of the head are set on stage. */
export type Spec = {
  name: string;
  shoulder: number;
  chest: number;
  waist: number;
  /** A round belly, 0 to 1. */
  belly?: number;
  hip: number;
  limb: number;
  jaw: number;
  bust?: boolean;
  hair: "bun" | "short" | "bob" | "swept" | "long" | "tail" | "crop" | "bald" | "low-bun" | "bowl" | "none";
  moustache?: boolean;
  nose?: number;
  cheek?: number;
  /** How far the chin reaches down, 1 as usual. */
  chin?: number;
  lips?: number;
  brow?: number;
  /** Where the sleeve ends: 0 at the shoulder, 1 at the elbow, 1.85 at the wrist. */
  sleeve: number;
  legs: "trousers" | "wide" | "shorts" | "skirt";
  shoes: "sneaker" | "sandal";
  collar?: "tee" | "shirt";
  apron?: boolean;
  /** Opened over the chest, as it has to be for the pads of a defibrillator. */
  bare?: boolean;
  /** No head, for the body one looks out of. */
  headless?: boolean;
};

export type Part = {
  field: Field;
  prims: Prim[];
  box: Box;
  step: number;
  keep: number;
  material: Material;
  soft: number;
  /** How far the normals of a face lean towards a plain round form, which keeps its shadows clean. */
  round?: { at: V3; share: number };
  place?: (p: V3) => V3;
  unplace?: (p: V3) => V3;
};

const S = Math.SQRT1_2;
const HAND = 1.14;
const UPPER = 0.265;
const FORE = 0.24;
/** The middle of the head and its size: the face is moved on stage around these numbers. */
const C: V3 = [0, 1.58, 0.012];
const HS = 1.13;

export function person(b: Spec) {
  const joint: Record<string, V3> = {
    hips: [0, 0.92, 0],
    spine: [0, 1.02, -0.005],
    chest: [0, 1.16, -0.01],
    neck: [0, 1.39, -0.012],
    head: [0, 1.465, 0],
  };
  const shoulder: V3 = [b.shoulder, 1.345, -0.012];
  const along = (t: number): V3 => add(shoulder, [S * t, -S * t, 0]);
  joint.clavicleL = [0.035, 1.35, -0.005];
  joint.upperL = shoulder;
  joint.lowerL = along(UPPER);
  joint.twistL = along(UPPER + FORE * 0.5);
  joint.handL = along(UPPER + FORE);

  const placeArm = (p: V3): V3 => [shoulder[0] + S * p[0] + S * p[1], shoulder[1] - S * p[0] + S * p[1], shoulder[2] + p[2]];
  const unplaceArm = (p: V3): V3 => {
    const x = p[0] - shoulder[0];
    const y = p[1] - shoulder[1];
    return [S * x - S * y, S * x + S * y, p[2] - shoulder[2]];
  };
  const wrist = UPPER + FORE;
  const h = (x: number, y: number, z: number): V3 => [wrist + x * HAND, y * HAND, z * HAND];

  const fingers = [
    { name: "index", z: 0.029, len: 0.074, r: 0.0098, fan: 0.1 },
    { name: "middle", z: 0.0095, len: 0.081, r: 0.01, fan: 0.02 },
    { name: "ring", z: -0.0105, len: 0.075, r: 0.0096, fan: -0.07 },
    { name: "little", z: -0.0295, len: 0.06, r: 0.0085, fan: -0.17 },
  ].map((f) => {
    const x0 = f.name === "little" ? 0.082 : f.name === "index" ? 0.09 : 0.093;
    return {
      ...f,
      base: h(x0, 0.001, f.z),
      mid: h(x0 + f.len * 0.5, 0.0005, f.z + f.fan * f.len * 0.5),
      tip: h(x0 + f.len, -0.003, f.z + f.fan * f.len),
    };
  });
  for (const f of fingers) {
    joint[`${f.name}1L`] = placeArm(f.base);
    joint[`${f.name}2L`] = placeArm(f.mid);
  }
  const thumb = { a: h(0.018, -0.006, 0.026), b: h(0.052, -0.012, 0.056), c: h(0.088, -0.012, 0.073) };
  joint.thumb1L = placeArm(thumb.a);
  joint.thumb2L = placeArm(thumb.b);

  joint.thighL = [0.088 * b.hip, 0.885, 0];
  joint.shinL = [0.094 * b.hip, 0.475, 0.012];
  joint.footL = [0.094 * b.hip, 0.085, -0.012];
  for (const name of BONES)
    if (name.endsWith("R")) {
      const [x, y, z] = joint[`${name.slice(0, -1)}L`];
      joint[name] = [-x, y, z];
    }

  const L = b.limb;
  const parts: Part[] = [];

  // Arm and hand -------------------------------------------------------------
  const g = L * 0.5 + 0.5;
  const armPrims: Prim[] = [
    { f: cone([UPPER * 0.1, 0, 0], [UPPER, 0, 0], 0.045 * L, 0.037 * L), bone: bone("upperL") },
    { f: ellipsoid([UPPER * 0.6, -0.004, 0.012], [0.09, 0.036 * L, 0.036 * L]), bone: bone("upperL") },
    { f: cone([UPPER, 0, 0], [UPPER + FORE * 0.45, 0, 0], 0.036 * L, 0.035 * L), bone: bone("lowerL") },
    { f: ellipsoid([UPPER + FORE * 0.28, 0.003, 0.004], [0.085, 0.037 * L, 0.041 * L]), bone: bone("lowerL") },
    { f: cone([UPPER + FORE * 0.45, 0, 0], [wrist, 0, 0], 0.034 * L, 0.0225 * g), bone: bone("twistL") },
    { f: ellipsoid([wrist - 0.012, 0, 0], [0.03, 0.0205 * g, 0.0285 * g]), bone: bone("twistL") },
    { f: roundBox(h(0.05, 0.001, 0), [0.049 * HAND, 0.0125 * HAND, 0.037 * HAND], 0.0125 * HAND), bone: bone("handL") },
    { f: ellipsoid(h(0.03, -0.008, 0.02), [0.036 * HAND, 0.0155 * HAND, 0.02 * HAND], [0, -0.55, 0]), bone: bone("handL") },
    { f: ellipsoid(h(0.036, -0.007, -0.024), [0.036 * HAND, 0.014 * HAND, 0.015 * HAND]), bone: bone("handL") },
    { f: cone(thumb.a, thumb.b, 0.0145 * HAND, 0.0122 * HAND), bone: bone("thumb1L") },
    { f: cone(thumb.b, thumb.c, 0.0118 * HAND, 0.0098 * HAND), bone: bone("thumb2L") },
  ];
  for (const f of fingers) {
    armPrims.push({ f: cone(f.base, f.mid, f.r * 1.12 * HAND, f.r * 1.0 * HAND), bone: bone(`${f.name}1L`) });
    armPrims.push({ f: cone(f.mid, f.tip, f.r * 1.0 * HAND, f.r * 0.8 * HAND), bone: bone(`${f.name}2L`) });
    armPrims.push({ f: sphere(add(f.base, [0, 0.0035, 0]), f.r * 1.16 * HAND), bone: bone("handL") });
  }
  if (b.bare || b.sleeve < 0.3) armPrims.unshift({ f: cone([-0.01, 0.002, 0], [UPPER * 0.42, 0, 0], 0.053 * L, 0.044 * L), bone: bone("upperL") });
  const lead = b.bare || b.sleeve < 0.3 ? 1 : 0;
  const softness = (n: number, i = n - lead) => (i < 6 ? 0.028 : i < 9 ? 0.014 : i < 11 ? 0.008 : 0.0045);
  const arm: Field = (x, y, z) => {
    let d = 1e3;
    armPrims.forEach((p, i) => (d = smin(d, p.f(x, y, z), softness(i))));
    return d;
  };
  const longSleeve = b.sleeve > 1.2;
  parts.push({
    field: arm,
    prims: armPrims,
    box: { min: [b.bare || b.sleeve < 0.3 ? -0.07 : Math.min(b.sleeve, 1.75) * UPPER - 0.03, -0.066, -0.066], max: [wrist + 0.2 * HAND, 0.066, 0.1] },
    step: 0.0026,
    keep: 1,
    material: "skin",
    soft: 0.006,
    place: placeArm,
    unplace: unplaceArm,
  });

  // Torso, sleeves and trousers ------------------------------------------------
  const sx = b.shoulder;
  const belly = b.belly ?? 0;
  const both = (f: (s: number) => Prim) => [f(1), f(-1)];
  const suffix = (s: number) => (s > 0 ? "L" : "R");
  const torso: Prim[] = [
    { f: ellipsoid([0, 1.215, -0.008], [0.142 * b.chest, 0.185, 0.104 * b.chest]), bone: bone("chest") },
    { f: cone([-sx * 0.62, 1.335, -0.02], [sx * 0.62, 1.335, -0.02], 0.06, 0.06), bone: bone("chest") },
    { f: ellipsoid([0, 1.04, belly * 0.03], [0.126 * b.waist * (1 + belly * 0.2), 0.15, 0.094 * b.waist * (1 + belly * 0.42)]), bone: bone("spine") },
    { f: ellipsoid([0, 0.915, -0.004 + belly * 0.012], [0.152 * b.hip, 0.1, 0.112 * b.hip * (1 + belly * 0.16)]), bone: bone("hips") },
    ...both((s) => ({ f: cone([s * sx * 0.55, 1.352, -0.015], [s * sx, 1.345, -0.012], 0.056, 0.054 * L), bone: bone(`clavicle${suffix(s)}`) })),
    ...both((s) => ({ f: ellipsoid([s * 0.074, 1.255, -0.088], [0.05, 0.075, 0.028]), bone: bone("chest") })),
    ...both((s) => ({
      f: b.bust ? ellipsoid([s * 0.06, 1.225, 0.074], [0.056, 0.06, 0.05]) : ellipsoid([s * 0.064, 1.255, 0.068], [0.076, 0.056, 0.036]),
      bone: bone("chest"),
    })),
  ];
  // A sleeve in pieces, so that a long one bends at the elbow.
  const sleeveEnd = UPPER * b.sleeve;
  const sleeveLocal = (p: V3): number => {
    const wide = longSleeve ? 0.007 : 0.012;
    let d = cone([0, 0, 0], [Math.min(sleeveEnd + 0.03, UPPER), 0, 0], 0.052 * L, 0.044 * L + wide)(...p);
    if (longSleeve) d = smin(d, cone([UPPER, 0, 0], [sleeveEnd + 0.03, 0, 0], 0.044 * L + wide, 0.03 * L + wide)(...p), 0.02);
    const fold = 0.0022 * Math.sin(p[0] * 120 + Math.atan2(p[2], p[1]) * 2) * smooth(0.3, 0.9, p[0] / Math.max(0.05, sleeveEnd));
    return smax(d - fold, p[0] - sleeveEnd, 0.006);
  };
  const sleeves: Prim[] =
    b.sleeve < 0.3
      ? []
      : both((s) => ({
          f: (x, y, z) => {
            const p = unplaceArm([x * s, y, z]);
            return Math.max(sleeveLocal(p), p[0] - UPPER);
          },
          bone: bone(`upper${suffix(s)}`),
        })).concat(
          longSleeve
            ? both((s) => ({
                f: (x, y, z) => {
                  const p = unplaceArm([x * s, y, z]);
                  return Math.max(sleeveLocal(p), UPPER - p[0], p[0] - UPPER - FORE * 0.5);
                },
                bone: bone(`lower${suffix(s)}`),
              })).concat(
                both((s) => ({
                  f: (x, y, z) => {
                    const p = unplaceArm([x * s, y, z]);
                    return Math.max(sleeveLocal(p), UPPER + FORE * 0.5 - p[0]);
                  },
                  bone: bone(`twist${suffix(s)}`),
                })),
              )
            : [],
        );
  const sleeveFields: Field[] =
    b.sleeve < 0.3 ? [] : [1, -1].map((s) => (x: number, y: number, z: number) => sleeveLocal(unplaceArm([x * s, y, z])));
  const topPrims = b.bare ? torso : [...torso, ...sleeves];
  const neckHole: Field = ellipsoid([0, 1.435, 0.012], [0.066, 0.055, 0.07], [0.35, 0, 0]);
  const folds: Field = (x, y, z) => {
    const side = Math.abs(x);
    const waist = smooth(1.2, 1.04, y) * smooth(0.84, 0.95, y);
    const pit = smooth(0.09, 0.02, Math.hypot(side - sx * 0.86, y - 1.255, z * 0.6));
    const turn = Math.atan2(z, x);
    return (
      waist * 0.0042 * Math.sin(y * 52 + turn * 2.4 + Math.sin(x * 15) * 1.3) +
      waist * 0.0028 * Math.sin(y * 33 - turn * 3 + x * 14) +
      pit * 0.0045 * Math.sin((side - y) * 120 + z * 30)
    );
  };
  const tucked = b.legs === "skirt";
  const hem = tucked ? 0.955 : 0.862;
  const topBody: Field = (x, y, z) => {
    let d = 1e3;
    torso.forEach((p, i) => (d = smin(d, p.f(x, y, z), i > 5 ? 0.03 : 0.07)));
    if (b.bare) return smax(d - 0.004, hem - y, 0.012);
    for (const f of sleeveFields) d = smin(d, f(x, y, z), 0.05);
    const flare = tucked ? 0.007 : 0.01 + 0.016 * smooth(1.0, 0.86, y);
    d -= flare + folds(x, y, z);
    d = smax(d, hem - y, 0.01);
    if (b.sleeve < 0.3) d = smax(d, Math.abs(x) - (0.098 + 0.055 * smooth(1.3, 1.17, y) + 0.05 * smooth(1.17, 1.1, y)), 0.008);
    return smax(d, -neckHole(x, y, z), 0.008);
  };
  parts.push({
    field: topBody,
    prims: topPrims,
    box: longSleeve ? { min: [-0.58, 0.84, -0.17], max: [0.58, 1.45, 0.2] } : { min: [-0.42, 0.84, -0.17], max: [0.42, 1.45, 0.2] },
    step: 0.0052,
    keep: 1,
    material: b.bare ? "skin" : "top",
    soft: 0.022,
  });
  if (b.sleeve < 0.3 && !b.bare) {
    // The shoulder that a sleeveless top leaves free.
    const cap: Prim[] = [
      { f: cone([sx * 0.4, 1.35, -0.015], [sx, 1.342, -0.012], 0.052, 0.052 * L), bone: bone("clavicleL") },
      { f: cone([sx, 1.342, -0.012], along(0.06), 0.052 * L, 0.047 * L), bone: bone("upperL") },
      { f: ellipsoid([sx * 0.62, 1.25, -0.005], [0.075, 0.11, 0.085]), bone: bone("chest") },
    ];
    parts.push({
      field: (x, y, z) => cap.reduce((d, p) => smin(d, p.f(x, y, z), 0.035), 1e3),
      prims: cap,
      box: { min: [0.02, 1.12, -0.11], max: [sx + 0.13, 1.42, 0.1] },
      step: 0.0046,
      keep: 0.8,
      material: "skin",
      soft: 0.02,
    });
  }
  if (!b.bare) {
    if (b.collar === "shirt") {
      // A band around the neck that folds over and ends in two points.
      const band: Field = (x, y, z) => {
        const a = Math.abs(Math.atan2(x, z - 0.004));
        const top = 1.437 - 0.05 * smooth(1.5, 0.25, a);
        const long = 0.03 + 0.032 * smooth(1.0, 0.3, a);
        const t = Math.min(1, Math.max(0, (top - y) / long));
        const r = 0.066 + 0.044 * t * t + 0.006 * smooth(1.2, 2.6, a);
        const shell = Math.abs(Math.hypot(x, (z - 0.004) * 0.96) - r) - 0.0052;
        const open = 0.3 - 0.12 * t;
        return smax(smax(smax(shell, y - top, 0.005), top - long - y, 0.005), (open - a) * 0.07, 0.004);
      };
      parts.push({ field: band, prims: [{ f: band, bone: bone("chest") }], box: { min: [-0.12, 1.3, -0.12], max: [0.12, 1.46, 0.12] }, step: 0.0028, keep: 1.6, material: "trim", soft: 0.02 });
    } else {
      const collar: Field = (x, y, z) => {
        const c = Math.cos(0.35);
        const s0 = Math.sin(0.35);
        const py = y - 1.412;
        const pz = z - 0.004;
        const v = py * c + pz * s0;
        const w = -py * s0 + pz * c;
        const q = Math.hypot(x / 0.064, w / 0.066) - 1;
        return Math.hypot(q * 0.065, v) - 0.0075;
      };
      parts.push({ field: collar, prims: [{ f: collar, bone: bone("chest") }], box: { min: [-0.09, 1.36, -0.09], max: [0.09, 1.46, 0.09] }, step: 0.0035, keep: 0.8, material: "trim", soft: 0.02 });
    }
  }
  if (b.apron) {
    const shell: Field = (x, y, z) => {
      const d = Math.abs(topBody(x, y, z) - 0.009) - 0.004;
      const half = y > 1.08 ? 0.085 + 0.05 * smooth(1.16, 1.06, y) : 0.15;
      return smax(smax(smax(d, Math.abs(x) - half, 0.006), 0.02 - z, 0.006), Math.max(y - 1.29, 0.872 - y), 0.006);
    };
    const skirt: Field = (x, y, z) => {
      const cz = 0.135 * b.hip * (1 + belly * 0.2);
      const d = Math.abs(Math.hypot(x * 0.72, z + 0.02) - cz - 0.02 * smooth(0.88, 0.6, y)) - 0.004;
      return smax(smax(smax(d, Math.abs(x) - 0.165, 0.006), 0.03 - z, 0.006), Math.max(y - 0.9, 0.58 - y), 0.006);
    };
    parts.push({ field: shell, prims: torso.slice(0, 4), box: { min: [-0.19, 0.85, 0], max: [0.19, 1.31, 0.22] }, step: 0.005, keep: 0.8, material: "trim", soft: 0.03 });
    parts.push({
      field: skirt,
      prims: [
        { f: ellipsoid([0, 0.93, 0.1], [0.2, 0.1, 0.1]), bone: bone("hips") },
        { f: ellipsoid([0.1, 0.68, 0.1], [0.08, 0.2, 0.1]), bone: bone("thighL") },
        { f: ellipsoid([-0.1, 0.68, 0.1], [0.08, 0.2, 0.1]), bone: bone("thighR") },
      ],
      box: { min: [-0.19, 0.56, 0], max: [0.19, 0.92, 0.24] },
      step: 0.0056,
      keep: 0.8,
      material: "trim",
      soft: 0.05,
    });
  }

  const wide = b.legs === "wide" ? 1.24 : 1;
  const legs: Prim[] = [
    { f: ellipsoid([0, 0.905, -0.006], [0.148 * b.hip, 0.092, 0.11 * b.hip]), bone: bone("hips") },
    ...both((s) => {
      const a = joint[`thigh${suffix(s)}`];
      return { f: cone([a[0], 0.86, -0.004], lerp3(a, joint[`shin${suffix(s)}`], 0.96), 0.09 * L, 0.064 * L * wide), bone: bone(`thigh${suffix(s)}`) };
    }),
    ...both((s) => {
      const k = suffix(s);
      return { f: cone(joint[`shin${k}`], add(joint[`foot${k}`], [0, 0.03, 0]), 0.063 * L * wide, 0.054 * L * wide * (wide > 1 ? 1.12 : 1)), bone: bone(`shin${k}`) };
    }),
    ...both((s) => {
      const k = suffix(s);
      return { f: ellipsoid(add(joint[`shin${k}`], [0, -0.1, -0.022]), [0.054 * L, 0.11, 0.058 * L]), bone: bone(`shin${k}`) };
    }),
  ];
  const legBottom = b.legs === "shorts" ? 0.5 : b.legs === "wide" ? 0.12 : 0.108;
  const trousers: Field = (x, y, z) => {
    let d = 1e3;
    for (const p of legs) d = smin(d, p.f(x, y, z), 0.04);
    const s = Math.sign(x) || 1;
    const a = Math.atan2(z, x - s * 0.094 * b.hip);
    const knee = Math.exp(-(((y - 0.47) / 0.07) ** 2));
    const ankle = smooth(0.26, 0.12, y);
    const crotch = Math.exp(-(((y - 0.84) / 0.06) ** 2));
    d -= knee * 0.0042 * Math.sin(y * 82 + Math.sin(a) * 2) + ankle * 0.005 * Math.sin(y * 84 + Math.sin(a) * 1.6 + Math.sin(a * 2)) + crotch * 0.004 * Math.sin(y * 90 + Math.abs(x) * 120);
    if (b.legs === "shorts") d -= 0.012 * smooth(0.75, 0.5, y);
    d = smax(d, 0.006 - Math.abs(x) - smooth(0.78, 0.86, y) * 0.03, 0.01);
    return smax(d, legBottom - y, 0.008);
  };
  if (b.legs === "skirt") {
    const skirt: Field = (x, y, z) => {
      const r = 0.124 * b.hip + 0.012 * smooth(1.0, 0.9, y) + 0.085 * smooth(0.95, 0.5, y);
      const pleat = 0.006 * smooth(0.85, 0.5, y) * Math.sin(Math.atan2(z, x) * 11);
      return smax(smax((Math.hypot(x * 0.8, z * 1.02) - r - pleat) * 0.8, y - 0.995, 0.01), 0.5 - y, 0.01);
    };
    parts.push({
      field: skirt,
      prims: [
        { f: ellipsoid([0, 0.93, 0], [0.16, 0.09, 0.12]), bone: bone("hips") },
        { f: ellipsoid([0.11, 0.66, 0], [0.09, 0.22, 0.14]), bone: bone("thighL") },
        { f: ellipsoid([-0.11, 0.66, 0], [0.09, 0.22, 0.14]), bone: bone("thighR") },
      ],
      box: { min: [-0.3, 0.48, -0.26], max: [0.3, 1.0, 0.26] },
      step: 0.0065,
      keep: 0.9,
      material: "trousers",
      soft: 0.06,
    });
  } else
    parts.push({ field: trousers, prims: legs, box: { min: [-0.26, legBottom - 0.02, -0.18], max: [0.26, 1.0, 0.18] }, step: 0.0056, keep: 1, material: "trousers", soft: 0.022 });

  // Feet ------------------------------------------------------------------------
  const foot = joint.footL;
  if (b.legs === "shorts" || b.legs === "skirt") {
    const knee = joint.shinL;
    const leg: Prim[] = [
      { f: cone(lerp3(joint.thighL, knee, 0.55), knee, 0.066 * L, 0.05 * L), bone: bone("thighL") },
      { f: cone(knee, add(foot, [0, 0.02, 0]), 0.05 * L, 0.034 * L), bone: bone("shinL") },
      { f: ellipsoid(add(knee, [0, -0.11, -0.022]), [0.046 * L, 0.11, 0.05 * L]), bone: bone("shinL") },
    ];
    parts.push({
      field: (x, y, z) => leg.reduce((d, p) => smin(d, p.f(x, y, z), 0.03), 1e3),
      prims: leg,
      box: { min: [foot[0] - 0.09, 0.06, -0.12], max: [foot[0] + 0.09, 0.66, 0.1] },
      step: 0.0052,
      keep: 0.8,
      material: "skin",
      soft: 0.02,
    });
  }
  const sole: Field = (x, _y, z) => {
    const y = _y;
    const q = cone(add(foot, [0, -0.07, -0.022]), add(foot, [0.004, -0.07, 0.135]), 0.045, 0.041)(x, foot[1] - 0.07, z);
    return smax(q, Math.abs(y - 0.0125) - 0.0125, 0.008);
  };
  const shoeParts: [Field, Material, number][] = [[sole, "sole", 0.6]];
  if (b.shoes === "sneaker") {
    const upper: Field = (x, y, z) => {
      let d = cone(add(foot, [0, -0.03, -0.02]), add(foot, [0.004, -0.042, 0.13]), 0.04, 0.034)(x, y, z);
      d = smin(d, cone(add(foot, [0, 0.0, -0.012]), add(foot, [0, -0.02, 0.06]), 0.04, 0.034)(x, y, z), 0.03);
      return smax(d, 0.02 - y, 0.006);
    };
    shoeParts.push([upper, "shoe", 0.8], [cone(add(foot, [0, 0.06, 0]), add(foot, [0, -0.01, 0.0]), 0.034, 0.034), "skin", 0.5]);
  } else {
    const skin: Field = (x, y, z) => {
      let d = cone(add(foot, [0, -0.045, -0.018]), add(foot, [0.002, -0.05, 0.1]), 0.03, 0.026)(x, y, z);
      d = smin(d, cone(add(foot, [0, 0.05, -0.006]), add(foot, [0, -0.03, 0.0]), 0.033, 0.034)(x, y, z), 0.03);
      d = smin(d, cone(add(foot, [0, -0.01, 0.0]), add(foot, [0.002, -0.045, 0.08]), 0.03, 0.024)(x, y, z), 0.03);
      for (let i = 0; i < 5; i++) {
        const t = i / 4 - 0.5;
        d = smin(d, cone(add(foot, [0.004 - t * 0.05, -0.052, 0.1]), add(foot, [0.004 - t * 0.058, -0.056, 0.138 - Math.abs(t + 0.35) * 0.03]), 0.0105, 0.0088)(x, y, z), 0.008);
      }
      return smax(d, 0.024 - y, 0.004);
    };
    const strap: Field = (x, y, z) => {
      const d = Math.abs(skin(x, y, z) - 0.004) - 0.004;
      return smax(smax(d, Math.abs(z - foot[2] - 0.062 - (y - 0.05) * 0.4) - 0.02, 0.004), 0.018 - y, 0.004);
    };
    shoeParts.push([skin, "skin", 0.8], [strap, "shoe", 0.7]);
  }
  for (const [field, material, keep] of shoeParts)
    parts.push({ field, prims: [{ f: field, bone: bone("footL") }], box: { min: [foot[0] - 0.07, -0.01, -0.1], max: [foot[0] + 0.07, 0.2, 0.2] }, step: 0.0046, keep, material, soft: 0.02 });

  if (b.headless) {
    const neck: Prim[] = [{ f: cone([0, 1.33, -0.02], [0, 1.4, -0.014], 0.056, 0.05), bone: bone("chest") }];
    parts.push({ field: (x, y, z) => smax(neck[0].f(x, y, z), y - 1.41, 0.01), prims: neck, box: { min: [-0.08, 1.26, -0.09], max: [0.08, 1.44, 0.07] }, step: 0.005, keep: 0.5, material: "skin", soft: 0.02 });
    return { joint, parts };
  }

  // Head -----------------------------------------------------------------------
  const at = (x: number, y: number, z: number): V3 => add(C, mul([x, y, z], HS));
  const r = (x: number, y: number, z: number): V3 => mul([x, y, z], HS);
  const j = b.jaw;
  const nose = b.nose ?? 1;
  const cheek = b.cheek ?? 1;
  const chin = b.chin ?? 1;
  const lip = b.lips ?? 1;
  const open = 0.42;
  const face: [Field, number][] = [
    [ellipsoid(at(0, 0.02, -0.012), r(0.077, 0.09, 0.095)), 0.03],
    [ellipsoid(at(0, -0.03, 0.022), r(0.061 * j, 0.074, 0.066)), 0.03],
    [cone(at(-0.034 * j, -0.068, 0.018), at(0.034 * j, -0.068, 0.018), 0.024 * HS, 0.024 * HS), 0.03],
    [ellipsoid(at(0, -0.096 - (chin - 1) * 0.05, 0.05), r(0.024 * j, 0.017, 0.02)), 0.025],
    [ellipsoid(at(0.037, -0.028, 0.052), r(0.026 * cheek, 0.026 * cheek, 0.024 * cheek)), 0.02],
    [ellipsoid(at(-0.037, -0.028, 0.052), r(0.026 * cheek, 0.026 * cheek, 0.024 * cheek)), 0.02],
    [cone(at(-0.032, 0.014, 0.071), at(0.032, 0.014, 0.071), 0.014 * HS, 0.014 * HS), 0.02],
  ];
  const noseBridge = cone(at(0, 0.006, 0.081), at(0, -0.03, 0.1), 0.0085 * HS, 0.0112 * HS * nose);
  const wings = [1, -1].map((s) => ellipsoid(at(s * 0.0115 * nose, -0.0355, 0.0885), r(0.0088 * nose, 0.0074, 0.0105)));
  const sockets = [1, -1].map((s) => ellipsoid(at(s * 0.031, -0.004, 0.098), r(0.021, 0.0135, 0.017)));
  const eyeball = [1, -1].map((s) => ellipsoid(at(s * 0.0305, -0.0045, 0.0685), r(0.0165, 0.0135, 0.0155)));
  const mouthY = -0.063;
  const cavity = ellipsoid(at(0, mouthY - 0.004 * open, 0.092), r(0.018, 0.0025 + 0.0135 * open, 0.024));
  const muzzle = ellipsoid(at(0, mouthY - open * 0.004, 0.066), r(0.03, 0.024, 0.021));
  const ears = [1, -1].map((s) =>
    cut(ellipsoid(at(s * 0.0785, -0.012, -0.01), r(0.0095, 0.028, 0.0175), [0.18, s * 0.45, s * -0.1]), ellipsoid(at(s * 0.0865, -0.011, -0.004), r(0.007, 0.018, 0.009), [0.18, s * 0.45, 0]), 0.004),
  );
  const neckPrims: Prim[] = [
    { f: cone([0, 1.35, -0.02], [0, 1.41, -0.014], 0.056 * j, 0.05 * j), bone: bone("neck") },
    { f: cone([0, 1.41, -0.014], [0, 1.53, 0.0], 0.05 * j, 0.047 * j), bone: bone("neck") },
    { f: cone([-0.1, 1.365, -0.018], [0.1, 1.365, -0.018], 0.03, 0.03), bone: bone("chest") },
  ];
  const headOnly: Field = (x, y, z) => {
    let d = 1e3;
    for (const [f, k] of face) d = smin(d, f(x, y, z), k);
    d = smin(d, muzzle(x, y, z), 0.022);
    for (const f of sockets) d = smax(d, -f(x, y, z), 0.016);
    d = smin(d, noseBridge(x, y, z), 0.011);
    for (const f of wings) d = smin(d, f(x, y, z), 0.006);
    d = smax(d, -cavity(x, y, z), 0.004);
    for (const f of ears) d = smin(d, f(x, y, z), 0.007);
    return d;
  };
  const headField: Field = (x, y, z) => {
    let d = headOnly(x, y, z);
    for (const p of neckPrims) d = smin(d, p.f(x, y, z), 0.022);
    return d;
  };
  parts.push({
    field: headField,
    prims: [{ f: headOnly, bone: bone("head") }, ...neckPrims],
    box: { min: [-0.15, 1.31, -0.13], max: [0.15, 1.72, 0.16] },
    step: 0.0027,
    keep: 1.5,
    material: "skin",
    soft: 0.014,
    round: { at: at(0, -0.02, -0.02), share: 0.6 },
  });
  const onHead = (field: Field, material: Material, min: V3, max: V3, step: number, keep = 0.8, prims?: Prim[]) =>
    parts.push({ field, prims: prims ?? [{ f: field, bone: bone("head") }], box: { min: at(...min), max: at(...max) }, step, keep, material, soft: 0.02 });

  for (const [i, s] of [1, -1].entries()) {
    const lo = (x: number) => (s > 0 ? x : -x - 0.05);
    onHead(eyeball[i], "eye", [lo(0.005), -0.03, 0.04], [lo(0.005) + 0.05, 0.02, 0.1], 0.0016, 0.5);
    const iris = ellipsoid(at(s * 0.0305, -0.0045, 0.0687), r(0.0165, 0.0135, 0.0157));
    const disc = (x: number, y: number) => Math.hypot(x - at(s * 0.0295, 0, 0)[0], y - at(0, -0.0055, 0)[1]) - 0.0082 * HS;
    onHead((x, y, z) => Math.max(iris(x, y, z), disc(x, y)), "iris", [lo(0.005), -0.03, 0.06], [lo(0.005) + 0.05, 0.02, 0.1], 0.0011, 0.5);
    const lash = chain(
      [at(s * 0.0125, -0.004, 0.0775), at(s * 0.022, 0.0065, 0.0845), at(s * 0.033, 0.0075, 0.0835), at(s * 0.046, -0.004, 0.0725)],
      [0.0012 * HS, 0.0024 * HS, 0.0027 * HS, 0.0014 * HS],
      0.004,
    );
    onHead(lash, "hair", [lo(0.005), -0.03, 0.05], [lo(0.005) + 0.05, 0.016, 0.1], 0.0013, 0.6);
    const thick = b.brow ?? 1;
    const brow = chain([at(s * 0.0125, 0.0262, 0.0862), at(s * 0.029, 0.0278, 0.0852), at(s * 0.0485, 0.0195, 0.0712)], [0.0031 * HS * thick, 0.0036 * HS * thick, 0.0016 * HS], 0.006);
    onHead(brow, "hair", [lo(0.003), 0.005, 0.05], [lo(0.003) + 0.055, 0.04, 0.11], 0.0016, 0.6);
  }

  const lipUp = chain([at(-0.021, mouthY + 0.001, 0.079), at(-0.006, mouthY + 0.0055 + open * 0.006, 0.0885), at(0, mouthY + 0.0045 + open * 0.006, 0.0895), at(0.006, mouthY + 0.0055 + open * 0.006, 0.0885), at(0.021, mouthY + 0.001, 0.079)], [0.0015, 0.0042 * lip, 0.004 * lip, 0.0042 * lip, 0.0015], 0.004);
  const lipLow = chain([at(-0.02, mouthY, 0.0785), at(-0.007, mouthY - 0.006 - open * 0.017, 0.0868), at(0.007, mouthY - 0.006 - open * 0.017, 0.0868), at(0.02, mouthY, 0.0785)], [0.0015, 0.0052 * lip, 0.0052 * lip, 0.0015], 0.004);
  onHead(lipUp, "lips", [-0.032, -0.072, 0.05], [0.032, -0.04, 0.11], 0.0015, 0.6);
  onHead(lipLow, "lips", [-0.032, -0.105, 0.05], [0.032, -0.052, 0.11], 0.0015, 0.6);
  onHead((x, y, z) => cavity(x, y, z) + 0.0008, "mouth", [-0.03, -0.1, 0.05], [0.03, -0.04, 0.089], 0.002, 0.5);
  const teeth: Field = (x, y, z) => {
    const p = [(x - C[0]) / HS, (y - C[1]) / HS, (z - C[2]) / HS];
    return HS * Math.max(Math.abs(Math.hypot(p[0], (p[2] - 0.062) * 0.8) - 0.0165) - 0.002, Math.abs(p[1] - (mouthY + 0.0045)) - 0.0042, Math.abs(p[0]) - 0.0142, 0.066 - p[2]);
  };
  onHead(teeth, "eye", [-0.022, -0.07, 0.06], [0.022, -0.05, 0.095], 0.0016, 0.5);
  if (b.moustache) {
    const tache = chain([at(-0.024, mouthY + 0.004, 0.081), at(-0.009, mouthY + 0.0135, 0.0915), at(0.009, mouthY + 0.0135, 0.0915), at(0.024, mouthY + 0.004, 0.081)], [0.002, 0.0056, 0.0056, 0.002], 0.004);
    onHead(tache, "hair", [-0.035, -0.07, 0.06], [0.035, -0.036, 0.11], 0.0017, 0.6);
  }

  // Hair -----------------------------------------------------------------------
  const strands = (x: number, y: number, z: number, amp: number, n: number) => {
    const u = Math.atan2(x, z - C[2] + 0.02);
    return amp * Math.sin(u * n + Math.sin((y - C[1]) * 24) * 1.1) + amp * 0.5 * Math.sin(u * (n / 2 + 3) + 1.3);
  };
  const cap = ellipsoid(at(0, 0.028, -0.02), r(0.088, 0.093, 0.104));
  const faceCut = (hairline: number, side: number): Field => ellipsoid(at(0, -0.045, 0.092), r(side, hairline, 0.085));
  /** Locks of hair, each from a root to a tip; they give the outline something to catch. */
  type Lock = { root: V3; middle: V3; tip: V3; wide: number };
  const locks = (list: Lock[]): Field => {
    const all = list.map((l) => chain([at(...l.root), at(...l.middle), at(...l.tip)], [l.wide * HS, l.wide * 0.8 * HS, l.wide * 0.12 * HS], 0.008));
    return (x, y, z) => all.reduce((d, f) => smin(d, f(x, y, z), 0.004), 1e3);
  };
  const lock = (root: V3, middle: V3, tip: V3, wide: number): Lock => ({ root, middle, tip, wide });
  const other = ([x, y, z]: V3): V3 => [-x, y, z];
  const pair = (list: Lock[]) => list.flatMap((l) => [l, lock(other(l.root), other(l.middle), other(l.tip), l.wide)]);
  let hair: Field | null = null;
  let hairPrims: Prim[] | undefined;
  let low = -0.1;
  let deep = -0.19;
  if (b.hair === "bun" || b.hair === "low-bun" || b.hair === "tail") {
    const isLow = b.hair === "low-bun";
    const bunAt = isLow ? at(0, -0.045, -0.115) : at(0, 0.052, -0.118);
    const bun = ellipsoid(bunAt, isLow ? r(0.037, 0.032, 0.03) : r(0.044, 0.042, 0.038));
    const nape = ellipsoid(at(0, -0.035, -0.05), r(0.066, 0.05, 0.05));
    const loose = locks(
      b.hair === "tail"
        ? [
            lock([0.03, 0.098, 0.05], [-0.012, 0.085, 0.086], [-0.052, 0.036, 0.083], 0.014),
            lock([0.034, 0.096, 0.046], [0.012, 0.09, 0.084], [-0.03, 0.044, 0.092], 0.012),
            lock([0.04, 0.09, 0.05], [0.058, 0.06, 0.072], [0.068, 0.01, 0.064], 0.012),
            lock([-0.05, 0.075, 0.05], [-0.074, 0.035, 0.058], [-0.076, -0.03, 0.046], 0.011),
            lock([0.06, 0.05, 0.05], [0.078, 0.01, 0.045], [0.076, -0.05, 0.036], 0.009),
          ]
        : pair([
            lock([0.022, 0.1, 0.05], [0.05, 0.072, 0.075], [0.072, 0.024, 0.058], isLow ? 0.011 : 0.013),
            lock([0.066, 0.04, 0.045], [0.08, 0, 0.038], [isLow ? 0.07 : 0.078, -0.055, 0.03], isLow ? 0.007 : 0.009),
          ]),
    );
    const front = faceCut(0.108, 0.073);
    const tail = chain([at(0, 0.055, -0.1), at(0, 0.062, -0.145), at(0, -0.01, -0.175), at(0.008, -0.1, -0.16), at(0.014, -0.18, -0.135)], [0.018, 0.028, 0.032, 0.025, 0.006], 0.02);
    hair = (x, y, z) => {
      let d = smin(cap(x, y, z), nape(x, y, z), 0.03);
      d -= strands(x, y, z, 0.0016, 16);
      d = smax(d, -front(x, y, z), 0.008);
      if (b.hair === "tail") d = smin(d, tail(x, y, z) - strands(x, y, z, 0.002, 14), 0.012);
      else d = smin(d, bun(x, y, z) - 0.0022 * Math.sin(Math.atan2(y - bunAt[1], x) * 3 + Math.hypot(x, y - bunAt[1]) * 220), 0.01);
      return smin(d, loose(x, y, z), 0.007);
    };
    if (b.hair === "tail") {
      low = -0.2;
      deep = -0.22;
    }
  } else if (b.hair === "bob" || b.hair === "long" || b.hair === "bowl") {
    const bell = ellipsoid(at(0, -0.02, -0.018), r(0.098, 0.115, 0.1));
    const front = faceCut(b.hair === "bowl" ? 0.088 : b.hair === "bob" ? 0.094 : 0.112, b.hair === "long" ? 0.068 : 0.064);
    const end = b.hair === "bowl" ? 0.0 : -0.078;
    const fringe = locks(
      b.hair === "long"
        ? pair([lock([0.006, 0.112, 0.05], [0.04, 0.084, 0.082], [0.07, 0.012, 0.07], 0.014), lock([0.05, 0.08, 0.06], [0.078, 0.01, 0.058], [0.078, -0.085, 0.046], 0.014)])
        : [-0.054, -0.036, -0.018, 0, 0.018, 0.036, 0.054].map((x, i) =>
            lock(
              [x * 0.6, 0.106, 0.05],
              [x * 0.95, 0.082, 0.09 - Math.abs(x) * 0.3],
              [x * 1.12 + (i % 2 ? 0.004 : -0.004), (b.hair === "bowl" ? 0.034 : 0.04) - (i % 3) * 0.004, 0.0985 - Math.abs(x) * 0.42],
              0.0125,
            ),
          ),
    );
    const fall = chain([at(0, -0.02, -0.06), at(0, -0.12, -0.068), at(0, -0.22, -0.072), at(0, -0.31, -0.07)], [0.088, 0.082, 0.078, 0.05], 0.03);
    const flat: Field = (x, y, z) => smax(fall(x, y, z), z - at(0, 0, -0.02)[2], 0.02);
    hair = (x, y, z) => {
      let d = smin(cap(x, y, z), bell(x, y, z), 0.04) - strands(x, y, z, 0.002, 16);
      d = smax(d, at(0, end + 0.006 * Math.sin(Math.atan2(x, z) * 9), 0)[1] - y, 0.01);
      if (b.hair === "long") d = smin(d, flat(x, y, z) - strands(x, y, z, 0.003, 20), 0.03);
      d = smax(d, -front(x, y, z), 0.01);
      return smin(d, fringe(x, y, z), 0.006);
    };
    if (b.hair === "long") {
      low = -0.38;
      hairPrims = [
        { f: ellipsoid(at(0, 0, 0), r(0.1, 0.12, 0.12)), bone: bone("head") },
        { f: ellipsoid(at(0, -0.27, -0.07), r(0.1, 0.1, 0.05)), bone: bone("chest") },
      ];
    }
  } else if (b.hair !== "none") {
    const thin = b.hair === "crop" || b.hair === "bald";
    const front = faceCut(b.hair === "swept" ? 0.118 : b.hair === "bald" ? 0.165 : 0.11, b.hair === "bald" ? 0.092 : 0.074);
    const crown = ellipsoid(at(0, 0.09, 0.01), r(0.07, 0.06, 0.1));
    const earGap = [1, -1].map((s) => ellipsoid(at(s * 0.09, -0.02, 0.002), r(0.03, 0.036, 0.03)));
    // Hair on the top falls to one side in thick locks.
    const top = locks(
      thin
        ? []
        : b.hair === "swept"
          ? [-0.05, -0.028, -0.006, 0.016, 0.038].map((x, i) => lock([x * 0.8 + 0.016, 0.102, 0.05 - i * 0.006], [x, 0.122, 0.03], [x * 1.1 - 0.02, 0.1, -0.06], 0.019))
          : [-0.052, -0.032, -0.012, 0.008, 0.028, 0.05].map((x, i) =>
              lock([x * 0.8 + 0.03, 0.1, -0.01 - (i % 2) * 0.02], [x + 0.012, 0.116 - Math.abs(x) * 0.22, 0.055], [x - 0.018, 0.074 - Math.abs(x) * 0.26 - (i % 2) * 0.008, 0.096 - Math.abs(x) * 0.32], 0.0175),
            ),
    );
    hair = (x, y, z) => {
      let d = shift(cap, -0.004 * smooth(at(0, 0.04, 0)[1], at(0, -0.03, 0)[1], y) - (thin ? 0.0045 : 0))(x, y, z);
      d = smax(d, -front(x, y, z), 0.007);
      if (b.hair === "bald") d = smax(d, -crown(x, y, z), 0.012);
      d = smax(d, at(0, -0.045, 0)[1] - y, 0.01);
      for (const f of earGap) d = smax(d, -f(x, y, z), 0.006);
      return thin ? d : smin(d, top(x, y, z), 0.01);
    };
  }
  if (hair) onHead(hair, "hair", [-0.12, low, deep], [0.12, 0.16, 0.12], 0.0034, 1.8, hairPrims);

  return { joint, parts };
}
