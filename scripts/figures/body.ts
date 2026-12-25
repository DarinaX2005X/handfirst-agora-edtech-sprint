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
} from "./sdf";

export type Build = {
  name: string;
  shoulder: number;
  chest: number;
  waist: number;
  hip: number;
  limb: number;
  jaw: number;
  bust: boolean;
  hair: "bun" | "short" | "bob" | "grey";
  eyes: "open" | "closed";
  mouth: number;
  sleeve: number;
  /** The chest is uncovered, as it has to be for the pads of a defibrillator. */
  bare?: boolean;
};

/** One piece of surface with its own material and fineness. */
export type Part = {
  field: Field;
  prims: Prim[];
  box: Box;
  step: number;
  /** Share of triangles that is kept. */
  keep: number;
  material: Material;
  /** How softly neighbouring bones share the surface, in metres. */
  soft: number;
  /** From the frame the piece is described in to the resting body. */
  place?: (p: V3) => V3;
  unplace?: (p: V3) => V3;
};

const S = Math.SQRT1_2;
const HAND = 1.14;
const UPPER = 0.265;
const FORE = 0.24;

export function figure(b: Build) {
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

  // The arm is described lying along x, thumb towards +z, back of the hand towards +y.
  const placeArm = (p: V3): V3 => [
    shoulder[0] + S * p[0] + S * p[1],
    shoulder[1] - S * p[0] + S * p[1],
    shoulder[2] + p[2],
  ];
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
    const base = h(x0, 0.001, f.z);
    const mid = h(x0 + f.len * 0.5, 0.0005, f.z + f.fan * f.len * 0.5);
    const tip = h(x0 + f.len, -0.003, f.z + f.fan * f.len);
    return { ...f, base, mid, tip };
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
    { f: cone([UPPER * 0.25, 0, 0], [UPPER, 0, 0], 0.044 * L, 0.037 * L), bone: bone("upperL") },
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
  if (b.bare) armPrims.unshift({ f: cone([0, 0, 0], [UPPER * 0.4, 0, 0], 0.052 * L, 0.044 * L), bone: bone("upperL") });
  const lead = b.bare ? 1 : 0;
  for (const f of fingers) {
    armPrims.push({ f: cone(f.base, f.mid, f.r * 1.12 * HAND, f.r * 1.0 * HAND), bone: bone(`${f.name}1L`) });
    armPrims.push({ f: cone(f.mid, f.tip, f.r * 1.0 * HAND, f.r * 0.8 * HAND), bone: bone(`${f.name}2L`) });
    armPrims.push({ f: sphere(add(f.base, [0, 0.0035, 0]), f.r * 1.16 * HAND), bone: bone("handL") });
  }
  const softness = (n: number) => {
    const i = n - lead;
    return i < 6 ? 0.028 : i < 9 ? 0.014 : i < 11 ? 0.008 : 0.0045;
  };
  const arm: Field = (x, y, z) => {
    let d = 1e3;
    armPrims.forEach((p, i) => (d = smin(d, p.f(x, y, z), softness(i))));
    // Creases where the fingers bend, on the palm side only.
    return d;
  };
  parts.push({
    field: arm,
    prims: armPrims,
    box: { min: [b.bare ? -0.06 : UPPER * 0.46, -0.066, -0.066], max: [wrist + 0.2 * HAND, 0.066, 0.1] },
    step: 0.0026,
    keep: 0.3,
    material: "skin",
    soft: 0.006,
    place: placeArm,
    unplace: unplaceArm,
  });

  // Torso, sleeves and trousers ------------------------------------------------
  const sx = b.shoulder;
  const both = (f: (s: number) => Prim) => [f(1), f(-1)];
  const suffix = (s: number) => (s > 0 ? "L" : "R");
  const torso: Prim[] = [
    { f: ellipsoid([0, 1.215, -0.008], [0.142 * b.chest, 0.185, 0.104 * b.chest]), bone: bone("chest") },
    { f: cone([-sx * 0.62, 1.335, -0.02], [sx * 0.62, 1.335, -0.02], 0.06, 0.06), bone: bone("chest") },
    { f: ellipsoid([0, 1.04, 0.0], [0.126 * b.waist, 0.15, 0.094 * b.waist]), bone: bone("spine") },
    { f: ellipsoid([0, 0.915, -0.004], [0.152 * b.hip, 0.1, 0.112 * b.hip]), bone: bone("hips") },
    ...both((s) => ({ f: cone([s * sx * 0.55, 1.352, -0.015], [s * sx, 1.345, -0.012], 0.056, 0.054 * L), bone: bone(`clavicle${suffix(s)}`) })),
    ...both((s) => ({ f: ellipsoid([s * 0.074, 1.255, -0.088], [0.05, 0.075, 0.028]), bone: bone("chest") })),
    ...both((s) => ({
      f: b.bust
        ? ellipsoid([s * 0.06, 1.225, 0.074], [0.056, 0.06, 0.05])
        : ellipsoid([s * 0.064, 1.255, 0.068], [0.076, 0.056, 0.036]),
      bone: bone("chest"),
    })),
  ];
  const sleeveEnd = UPPER * b.sleeve;
  const sleeves: Prim[] = both((s) => {
    const f = cone([0, 0, 0], [sleeveEnd + 0.03, 0, 0], 0.052 * L, 0.052 * L + 0.008);
    return {
      f: (x, y, z) => {
        const p = unplaceArm([x * s, y, z]);
        return smax(f(p[0], p[1], p[2]), p[0] - sleeveEnd, 0.006);
      },
      bone: bone(`upper${suffix(s)}`),
    };
  });
  const topPrims = b.bare ? torso : [...torso, ...sleeves];
  const neckHole: Field = ellipsoid([0, 1.435, 0.012], [0.066, 0.055, 0.07], [0.35, 0, 0]);
  const folds: Field = (x, y, z) => {
    const side = Math.abs(x);
    const waist = smooth(1.22, 1.06, y) * smooth(0.84, 0.95, y);
    const pit = smooth(0.09, 0.02, Math.hypot(side - sx * 0.86, y - 1.255, z * 0.6));
    const turn = Math.atan2(z, x);
    return (
      waist * 0.0036 * Math.sin(y * 74 + turn * 3 + Math.sin(x * 21) * 1.2) +
      waist * 0.0034 * Math.sin(y * 41 - turn * 4 + x * 18) +
      pit * 0.004 * Math.sin((side - y) * 150 + z * 40)
    );
  };
  const topBody: Field = (x, y, z) => {
    let d = 1e3;
    torso.forEach((p, i) => (d = smin(d, p.f(x, y, z), i > 5 ? 0.03 : 0.07)));
    if (b.bare) return smax(d - 0.004, 0.862 - y, 0.012);
    for (const p of sleeves) d = smin(d, p.f(x, y, z), 0.05);
    const flare = 0.01 + 0.014 * smooth(1.0, 0.86, y);
    d -= flare + folds(x, y, z);
    d = smax(d, 0.862 - y, 0.012);
    return smax(d, -neckHole(x, y, z), 0.008);
  };
  parts.push({
    field: topBody,
    prims: topPrims,
    box: { min: [-0.42, 0.84, -0.17], max: [0.42, 1.45, 0.17] },
    step: 0.0052,
    keep: 0.34,
    material: b.bare ? "skin" : "top",
    soft: 0.022,
  });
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
  if (!b.bare) parts.push({
    field: collar,
    prims: [{ f: collar, bone: bone("chest") }],
    box: { min: [-0.09, 1.36, -0.09], max: [0.09, 1.46, 0.09] },
    step: 0.0035,
    keep: 0.5,
    material: "trim",
    soft: 0.02,
  });

  const legs: Prim[] = [
    { f: ellipsoid([0, 0.905, -0.006], [0.148 * b.hip, 0.092, 0.11 * b.hip]), bone: bone("hips") },
    ...both((s) => {
      const k = `${suffix(s)}`;
      const a = joint[`thigh${k}`];
      return { f: cone([a[0], 0.86, -0.004], lerp3(a, joint[`shin${k}`], 0.96), 0.09 * L, 0.064 * L), bone: bone(`thigh${k}`) };
    }),
    ...both((s) => {
      const k = `${suffix(s)}`;
      return { f: cone(joint[`shin${k}`], add(joint[`foot${k}`], [0, 0.03, 0]), 0.063 * L, 0.054 * L), bone: bone(`shin${k}`) };
    }),
    ...both((s) => {
      const k = `${suffix(s)}`;
      return { f: ellipsoid(add(joint[`shin${k}`], [0, -0.1, -0.022]), [0.054 * L, 0.11, 0.058 * L]), bone: bone(`shin${k}`) };
    }),
  ];
  const trousers: Field = (x, y, z) => {
    let d = 1e3;
    for (const p of legs) d = smin(d, p.f(x, y, z), 0.04);
    const s = Math.sign(x) || 1;
    const a = Math.atan2(z, x - s * 0.094 * b.hip);
    const knee = Math.exp(-(((y - 0.47) / 0.07) ** 2));
    const ankle = smooth(0.26, 0.12, y);
    const crotch = Math.exp(-(((y - 0.84) / 0.06) ** 2));
    d -=
      knee * 0.0042 * Math.sin(y * 96 + Math.sin(a) * 2) +
      ankle * 0.005 * Math.sin(y * 96 + Math.sin(a) * 1.6 + Math.sin(a * 2)) +
      crotch * 0.004 * Math.sin(y * 90 + Math.abs(x) * 120);
    // Legs stay apart below the seat.
    d = smax(d, 0.006 - Math.abs(x) - smooth(0.78, 0.86, y) * 0.03, 0.01);
    return smax(d, 0.108 - y, 0.008);
  };
  parts.push({
    field: trousers,
    prims: legs,
    box: { min: [-0.24, 0.09, -0.16], max: [0.24, 1.0, 0.16] },
    step: 0.0056,
    keep: 0.32,
    material: "trousers",
    soft: 0.022,
  });

  // Shoes ----------------------------------------------------------------------
  const foot = joint.footL;
  const ankleSkin = cone(add(foot, [0, 0.06, 0]), add(foot, [0, -0.01, 0.0]), 0.034, 0.034);
  const upper: Field = (x, y, z) => {
    let d = cone(add(foot, [0, -0.03, -0.02]), add(foot, [0.004, -0.042, 0.13]), 0.04, 0.034)(x, y, z);
    d = smin(d, cone(add(foot, [0, 0.0, -0.012]), add(foot, [0, -0.02, 0.06]), 0.04, 0.034)(x, y, z), 0.03);
    return smax(d, 0.02 - y, 0.006);
  };
  const sole: Field = (x, y, z) => {
    const q = cone(add(foot, [0, -0.07, -0.022]), add(foot, [0.004, -0.07, 0.135]), 0.045, 0.041)(x, y * 0 + foot[1] - 0.07, z);
    return smax(q, Math.abs(y - 0.0125) - 0.0125, 0.008);
  };
  for (const [field, material] of [
    [upper, "shoe"],
    [sole, "sole"],
    [ankleSkin, "skin"],
  ] as const)
    parts.push({
      field,
      prims: [{ f: field, bone: bone("footL") }],
      box: { min: [foot[0] - 0.07, -0.01, -0.1], max: [foot[0] + 0.07, 0.2, 0.2] },
      step: 0.0046,
      keep: 0.35,
      material,
      soft: 0.02,
    });

  // Head -----------------------------------------------------------------------
  const HS = 1.13;
  const c: V3 = [0, 1.58, 0.012];
  const at = (x: number, y: number, z: number): V3 => add(c, mul([x, y, z], HS));
  const r = (x: number, y: number, z: number): V3 => mul([x, y, z], HS);
  const j = b.jaw;
  const open = b.mouth;
  const face: [Field, number][] = [
    [ellipsoid(at(0, 0.02, -0.012), r(0.077, 0.09, 0.095)), 0.03],
    [ellipsoid(at(0, -0.03, 0.022), r(0.061 * j, 0.074, 0.066)), 0.03],
    [cone(at(-0.034 * j, -0.068 - open * 0.012, 0.018), at(0.034 * j, -0.068 - open * 0.012, 0.018), 0.024 * HS, 0.024 * HS), 0.03],
    [ellipsoid(at(0, -0.09 - open * 0.016, 0.05), r(0.024 * j, 0.017, 0.02)), 0.025],
    [ellipsoid(at(0.037, -0.028, 0.052), r(0.026, 0.026, 0.024)), 0.02],
    [ellipsoid(at(-0.037, -0.028, 0.052), r(0.026, 0.026, 0.024)), 0.02],
    [cone(at(-0.032, 0.014, 0.071), at(0.032, 0.014, 0.071), 0.014 * HS, 0.014 * HS), 0.02],
  ];
  const noseBridge = cone(at(0, 0.006, 0.081), at(0, -0.03, 0.1), 0.0085 * HS, 0.0112 * HS);
  const wings = [1, -1].map((s) => ellipsoid(at(s * 0.0115, -0.0355, 0.0885), r(0.0088, 0.0074, 0.0105)));
  const sockets = [1, -1].map((s) => ellipsoid(at(s * 0.031, -0.004, 0.098), r(0.021, 0.0135, 0.017)));
  const eyeball = [1, -1].map((s) => ellipsoid(at(s * 0.0305, -0.0045, 0.0685), r(0.0165, 0.0135, 0.0155)));
  const lidded = [1, -1].map((s) => ellipsoid(at(s * 0.0305, -0.0045, 0.0688), r(0.0178, 0.0142, 0.0165)));
  const mouthY = -0.063;
  const cavity = ellipsoid(at(0, mouthY - 0.004 * open, 0.092), r(0.017, 0.0025 + 0.0135 * open, 0.024));
  const muzzle = ellipsoid(at(0, mouthY - open * 0.004, 0.066), r(0.03, 0.024, 0.021));
  const ears = [1, -1].map((s) =>
    cut(
      ellipsoid(at(s * 0.0785, -0.012, -0.01), r(0.0095, 0.028, 0.0175), [0.18, s * 0.45, s * -0.1]),
      ellipsoid(at(s * 0.0865, -0.011, -0.004), r(0.007, 0.018, 0.009), [0.18, s * 0.45, 0]),
      0.004,
    ),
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
    if (b.eyes === "closed") for (const f of lidded) d = smin(d, f(x, y, z), 0.005);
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
    keep: 0.3,
    material: "skin",
    soft: 0.014,
  });
  const onHead = (field: Field, material: Material, min: V3, max: V3, step: number, keep = 0.5) =>
    parts.push({
      field,
      prims: [{ f: field, bone: bone("head") }],
      box: { min: at(...min), max: at(...max) },
      step,
      keep,
      material,
      soft: 0.02,
    });

  for (const [i, s] of [1, -1].entries()) {
    const lo = (x: number) => (s > 0 ? x : -x - 0.05);
    if (b.eyes === "open") {
      onHead(eyeball[i], "eye", [lo(0.005), -0.03, 0.04], [lo(0.005) + 0.05, 0.02, 0.1], 0.0016, 0.35);
      const iris = ellipsoid(at(s * 0.0305, -0.0045, 0.0687), r(0.0165, 0.0135, 0.0157));
      const disc = (x: number, y: number) =>
        Math.hypot(x - at(s * 0.0295, 0, 0)[0], y - at(0, -0.0065, 0)[1]) - 0.0082 * HS;
      onHead((x, y, z) => Math.max(iris(x, y, z), disc(x, y)), "iris", [lo(0.005), -0.03, 0.06], [lo(0.005) + 0.05, 0.02, 0.1], 0.0011, 0.35);
    }
    const lashY = b.eyes === "open" ? 0.0085 : -0.009;
    const bow = b.eyes === "open" ? 1 : -0.35;
    const lash = chain(
      [
        at(s * 0.0125, -0.006 + (b.eyes === "open" ? 0.002 : -0.001), 0.0775),
        at(s * 0.022, lashY - 0.002 * bow, 0.0845),
        at(s * 0.033, lashY - 0.001 * bow, 0.0835),
        at(s * 0.046, -0.004, 0.0725),
      ],
      [0.0012 * HS, 0.0024 * HS, 0.0027 * HS, 0.0014 * HS],
      0.004,
    );
    onHead(lash, "hair", [lo(0.005), -0.03, 0.05], [lo(0.005) + 0.05, 0.02, 0.1], 0.0013, 0.4);
    const brow = chain(
      [at(s * 0.0125, 0.0262, 0.0862), at(s * 0.029, 0.0278, 0.0852), at(s * 0.0485, 0.0195, 0.0712)],
      [0.0031 * HS, 0.0036 * HS, 0.0016 * HS],
      0.006,
    );
    onHead(brow, "hair", [lo(0.003), 0.005, 0.05], [lo(0.003) + 0.055, 0.04, 0.11], 0.0016, 0.4);
  }

  const lipUp = chain([at(-0.021, mouthY + 0.001, 0.079), at(-0.006, mouthY + 0.0055 + open * 0.006, 0.0885), at(0, mouthY + 0.0045 + open * 0.006, 0.0895), at(0.006, mouthY + 0.0055 + open * 0.006, 0.0885), at(0.021, mouthY + 0.001, 0.079)], [0.0015, 0.0042, 0.004, 0.0042, 0.0015], 0.004);
  const lipLow = chain([at(-0.02, mouthY, 0.0785), at(-0.007, mouthY - 0.006 - open * 0.017, 0.0868), at(0.007, mouthY - 0.006 - open * 0.017, 0.0868), at(0.02, mouthY, 0.0785)], [0.0015, 0.0052, 0.0052, 0.0015], 0.004);
  onHead((x, y, z) => Math.min(lipUp(x, y, z), lipLow(x, y, z)), "lips", [-0.032, -0.105, 0.05], [0.032, -0.04, 0.11], 0.0016, 0.4);
  if (open > 0.05) onHead((x, y, z) => cavity(x, y, z) + 0.0006 * 0 + 0.0008, "mouth", [-0.03, -0.1, 0.05], [0.03, -0.04, 0.089], 0.002, 0.4);

  // Hair -----------------------------------------------------------------------
  const strands = (x: number, y: number, z: number, amp: number, n: number) => {
    const u = Math.atan2(x, z - c[2] + 0.02);
    return amp * Math.sin(u * n + Math.sin((y - c[1]) * 24) * 1.1) + amp * 0.5 * Math.sin(u * (n / 2 + 3) + 1.3);
  };
  let hair: Field;
  const cap = ellipsoid(at(0, 0.028, -0.02), r(0.088, 0.093, 0.104));
  const faceCut = (hairline: number, side: number): Field => {
    const f = ellipsoid(at(0, -0.045, 0.092), r(side, hairline, 0.085));
    return f;
  };
  if (b.hair === "bun") {
    const bun = ellipsoid(at(0, 0.0, -0.132), r(0.044, 0.04, 0.036));
    const nape = ellipsoid(at(0, -0.035, -0.05), r(0.066, 0.05, 0.05));
    const lockL = chain([at(0.068, 0.03, 0.045), at(0.082, -0.01, 0.034), at(0.078, -0.055, 0.03)], [0.012, 0.008, 0.003]);
    const lockR = chain([at(-0.068, 0.03, 0.045), at(-0.082, -0.01, 0.034), at(-0.078, -0.055, 0.03)], [0.012, 0.008, 0.003]);
    const front = faceCut(0.104, 0.072);
    hair = (x, y, z) => {
      let d = smin(cap(x, y, z), nape(x, y, z), 0.03);
      const part = Math.exp(-(((x - at(0.018, 0, 0)[0]) / 0.004) ** 2)) * smooth(at(0, 0.05, 0)[1], at(0, 0.1, 0)[1], y) * smooth(-0.06, 0.02, z);
      d += part * 0.004 - strands(x, y, z, 0.0016, 16);
      d = smax(d, -front(x, y, z), 0.008);
      d = smin(d, bun(x, y, z) - 0.0022 * Math.sin(Math.atan2(y - at(0, 0, 0)[1], x) * 3 + Math.hypot(x, y - at(0, 0, 0)[1]) * 220), 0.01);
      d = smin(d, lockL(x, y, z), 0.008);
      return smin(d, lockR(x, y, z), 0.008);
    };
  } else if (b.hair === "bob") {
    const bell = ellipsoid(at(0, -0.02, -0.018), r(0.098, 0.115, 0.1));
    const front = faceCut(0.092, 0.064);
    const under: Field = (x, y) => at(0, -0.078, 0)[1] - y;
    hair = (x, y, z) => {
      let d = smin(cap(x, y, z), bell(x, y, z), 0.04) - strands(x, y, z, 0.002, 16);
      d = smax(d, under(x, y, z), 0.012);
      return smax(d, -front(x, y, z), 0.01);
    };
  } else {
    const volume = ellipsoid(at(0.012, 0.075, 0.012), r(0.07, 0.044, 0.086), [0.22, 0, -0.12]);
    const front = faceCut(b.hair === "grey" ? 0.118 : 0.108, 0.074);
    const sides: Field = (x, y) => at(0, -0.045, 0)[1] - y;
    const earGap = [1, -1].map((s) => ellipsoid(at(s * 0.09, -0.02, 0.002), r(0.03, 0.036, 0.03)));
    hair = (x, y, z) => {
      let d = shift(cap, -0.004 * smooth(at(0, 0.04, 0)[1], at(0, -0.03, 0)[1], y))(x, y, z);
      d = smin(d, volume(x, y, z), 0.03);
      const sweep = Math.sin((x * 0.9 + z * 0.35) * 130 + Math.sin(z * 40) * 1.1);
      d -= 0.002 * sweep * smooth(at(0, 0.03, 0)[1], at(0, 0.08, 0)[1], y);
      d = smax(d, -front(x, y, z), 0.007);
      d = smax(d, sides(x, y, z), 0.01);
      for (const f of earGap) d = smax(d, -f(x, y, z), 0.006);
      return d;
    };
  }
  onHead(hair, "hair", [-0.12, -0.1, -0.19], [0.12, 0.14, 0.12], 0.0036, 0.34);

  return { joint, parts };
}
