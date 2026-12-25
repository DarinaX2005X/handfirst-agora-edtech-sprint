import { writeFileSync } from "node:fs";
import type { Recording } from "../types";
import { computedCompressions } from "./compressions";
import { computedBlows, computedHold, computedRound, computedThrusts } from "./round";

/** npx tsx src/practice/computed/make.ts writes the examples that a screen can play without a camera. */
function write(run: Recording, note: string): void {
  // The screen draws the hands from the pose when there are no finger points, and the file stays small.
  const looks = run.looks!.map((look) => ({ ...look, hands: run.practice === "compressions" ? look.hands : [] }));
  const file = new URL(`../../../public/practice/examples/${run.practice}.json`, import.meta.url);
  writeFileSync(file, JSON.stringify({ ...run, note: `Calculated movement, not a real person: ${note}`, looks }));
}

write(
  computedCompressions([
    { reps: 22, rate: 110 },
    { reps: 14, rate: 136, depth: 0.034 },
    { rest: 4600 },
    { reps: 10, rate: 90, bend: 138 },
    { reps: 18, rate: 112 },
  ]),
  "good, too fast, a pause, too slow with bent arms, good.",
);
write(
  { ...computedCompressions([{ reps: 24, rate: 114 }, { rest: 3500 }, { reps: 20, rate: 108 }], { oneHand: true, seed: 11 }), practice: "child-compressions" },
  "one hand, a pause, one hand again.",
);
write(computedRound({ touch: true }), "thirty compressions, two pads, a hand on the cushion too early, the shock, compressions again.");
write(computedHold({ seconds: 70, lifts: [[24, 1.4]] }), "held for a minute, once let go to look.");
write(computedBlows({ blows: ["swing", "swing", "pat", "swing", "swing"], every: 1500 }), "five blows, the third only a pat.");
write(computedThrusts({ pulls: ["sharp", "sharp", "slow", "sharp", "sharp"], every: 1600 }), "five pulls, the third too slow.");
