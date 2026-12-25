// Small shapes used all over the model. No state, no surprises.

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number): number => clamp(v, 0, 1);

/** Where v sits between lo and hi, 0 to 1. */
export const ramp = (v: number, lo: number, hi: number): number => (hi === lo ? (v >= hi ? 1 : 0) : clamp01((v - lo) / (hi - lo)));

/** A value that rises to 1 between a and b, stays there to c, and falls to the floor by d. */
export function plateau(v: number, a: number, b: number, c: number, d: number, floor = 0): number {
  if (v <= a) return floor;
  if (v < b) return floor + (1 - floor) * ((v - a) / (b - a));
  if (v <= c) return 1;
  if (v < d) return floor + (1 - floor) * (1 - (v - c) / (d - c));
  return floor;
}

/** Move x towards target as if it had a time constant of tau seconds. */
export function approach(x: number, target: number, tau: number, dt: number): number {
  if (tau <= 0) return target;
  const k = 1 - Math.exp(-dt / tau);
  return x + (target - x) * k;
}

/** Only ever used to keep a number sane after arithmetic with player input. */
export const finite = (v: number | undefined, fallback = 0): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

/**
 * Oxygen on the haemoglobin for a given pressure of oxygen in the air sacs, in mmHg.
 * Severinghaus 1979: S = 1 / (23400 / (p^3 + 150 p) + 1). Published as a fit to the
 * standard curve at pH 7.4 and 37 degrees; this model does not shift it for pH or heat.
 */
export function saturationAt(pO2: number): number {
  const p = Math.max(1, pO2);
  return clamp01(1 / (23400 / (p * p * p + 150 * p) + 1));
}

/** Pressure of oxygen in the air sacs for a given share of oxygen in that air. */
export const alveolarPO2 = (fractionO2: number): number => clamp01(fractionO2) * (760 - 47);

/** The middle value of a list, without changing the list. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** How many of the values fall inside the range, as a share of all of them. */
export function shareInRange(values: readonly number[], lo: number, hi: number): number {
  if (values.length === 0) return 0;
  let n = 0;
  for (const v of values) if (v >= lo && v <= hi) n += 1;
  return n / values.length;
}
