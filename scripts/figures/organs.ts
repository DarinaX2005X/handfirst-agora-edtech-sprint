import { chain, ellipsoid, smax, smin, smooth, type Field, type Prim } from "./sdf";
import type { Part } from "./body";

/** Organs lie in their own frame: x towards the feet, y towards the breastbone, z towards the left side of the body. */
const part = (field: Field, size: [number, number, number], step: number, keep: number, material: Part["material"]): Part => ({
  field,
  prims: [{ f: field, bone: 0 } as Prim],
  box: { min: [-size[0], -size[1], -size[2]], max: size },
  step,
  keep,
  material,
  soft: 0.02,
});

const ventricles = ellipsoid([0.012, -0.002, 0.006], [0.056, 0.04, 0.043], [0, -0.42, -0.12]);
const tip = ellipsoid([0.046, -0.004, 0.024], [0.03, 0.022, 0.022], [0, -0.42, 0]);
const right = ellipsoid([-0.028, 0.004, -0.024], [0.03, 0.028, 0.026]);
const left = ellipsoid([-0.034, 0.002, 0.018], [0.025, 0.026, 0.024]);
const aorta = chain([[-0.022, 0.008, 0.0], [-0.052, 0.022, 0.0], [-0.07, 0.016, 0.008]], [0.014, 0.0135, 0.012], 0.01);
const lung = chain([[-0.012, 0.028, 0.008], [-0.036, 0.034, 0.018], [-0.056, 0.026, 0.032]], [0.012, 0.0115, 0.009], 0.01);

const heart: Field = (x, y, z) => {
  let d = smin(ventricles(x, y, z), tip(x, y, z), 0.03);
  const seam = Math.exp(-(((z + 0.012 - x * 0.55) / 0.0042) ** 2)) * smooth(-0.02, 0.0, x) * smooth(-0.012, 0.012, y);
  d += seam * 0.0032;
  const branch = Math.exp(-(((x - 0.012 - Math.abs(z - 0.014) * 0.8) / 0.003) ** 2)) * smooth(0.0, 0.02, y) * smooth(-0.004, 0.006, z);
  d += branch * 0.002;
  d = smin(d, right(x, y, z), 0.009);
  d = smin(d, left(x, y, z), 0.009);
  d = smin(d, aorta(x, y, z), 0.005);
  return smin(d, lung(x, y, z), 0.005);
};

const brain: Field = (x, y, z) => {
  const side = Math.abs(z);
  let d = ellipsoid([0, 0, 0.028], [0.074, 0.082, 0.04])(x, y, side);
  const w = Math.sin(x * 118 + Math.sin(y * 74 + 1) * 2.1 + z * 30) * Math.cos(y * 104 + Math.sin(x * 66) * 2.2);
  d += 0.0042 * Math.exp(-((w / 0.32) ** 2));
  d = smin(d, ellipsoid([0.052, -0.042, 0.018], [0.028, 0.026, 0.028])(x, y, side) + 0.0016 * Math.abs(Math.sin(y * 420)), 0.004);
  d = smin(d, chain([[0.03, -0.02, 0], [0.085, -0.034, 0]], [0.014, 0.0095])(x, y, z), 0.008);
  return smax(d, 0.0022 - side + smooth(0.03, 0.06, x) * 0.01, 0.003);
};

export const ORGANS: Record<string, Part[]> = {
  heart: [part(heart, [0.1, 0.075, 0.08], 0.0018, 0.4, "top")],
  brain: [part(brain, [0.11, 0.1, 0.09], 0.0021, 0.45, "skin")],
};
