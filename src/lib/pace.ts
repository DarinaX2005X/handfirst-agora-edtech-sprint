/** The speed of the last few pushes, in pushes a minute, or null while there are too few of them. */
export function pace(times: number[], now: number): number | null {
  const recent = times.filter((t) => now - t < 6000).slice(-6);
  if (recent.length < 3) return null;
  if (now - recent[recent.length - 1] > 1500) return null;
  return Math.round((60000 * (recent.length - 1)) / (recent[recent.length - 1] - recent[0]));
}

export type Stand = "below" | "inside" | "above";

/** 100 to 120 a minute: Resuscitation Council UK, Adult basic life support guidelines 2025. */
export const RATE = { min: 100, max: 120 } as const;

export const stand = (rate: number): Stand => (rate < RATE.min ? "below" : rate > RATE.max ? "above" : "inside");
