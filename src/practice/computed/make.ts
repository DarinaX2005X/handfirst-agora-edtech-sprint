import { writeFileSync } from "node:fs";
import { computedCompressions } from "./compressions";

/** npx tsx src/practice/computed/make.ts */
const example = computedCompressions([
  { reps: 22, rate: 110 },
  { reps: 14, rate: 136, depth: 0.034 },
  { rest: 4600 },
  { reps: 10, rate: 90, bend: 138 },
  { reps: 18, rate: 112 },
]);
example.note = "Calculated movement, not a real person: good, too fast, a pause, too slow with bent arms, good.";
writeFileSync(new URL("../../../public/practice/examples/compressions.json", import.meta.url), JSON.stringify(example));
