/** Loudness of a line, 30 values a second, one character each: "0" is silence, "z" is as loud as the line gets. */
export const CURVE_RATE = 30;
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

export function curveAt(curve: string, seconds: number): number {
  if (seconds < 0 || !curve) return 0;
  const at = seconds * CURVE_RATE;
  const index = Math.floor(at);
  if (index >= curve.length) return 0;
  const here = DIGITS.indexOf(curve[index]!);
  const next = index + 1 < curve.length ? DIGITS.indexOf(curve[index + 1]!) : 0;
  return (here + (next - here) * (at - index)) / (DIGITS.length - 1);
}

export function toCurve(levels: readonly number[]): string {
  return levels.map((level) => DIGITS[Math.round(Math.min(1, Math.max(0, level)) * (DIGITS.length - 1))]).join("");
}
