// The names of the wrong advice people around give. The words, the truth and the sources
// are in index.ts, which has to have an entry for every name here.

export const ADVICE_IDS = [
  // choking
  "water-washes-it-down",
  "finger-in-the-throat",
  "swallow-a-ball-of-rice",
  "stroke-the-chest-down",
  "hang-the-child-by-the-feet",
] as const;

export type AdviceId = (typeof ADVICE_IDS)[number];
