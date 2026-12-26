import { abdominalThrusts } from "./abdominal-thrusts";
import { babyChoking } from "./baby-choking";
import { babyCompressions } from "./baby-compressions";
import { backBlows } from "./back-blows";
import { bleeding } from "./bleeding";
import { cardiacArrest } from "./cardiac-arrest";
import { childCompressions } from "./child-compressions";
import { defibrillator } from "./defibrillator";
import { recoveryPosition } from "./recovery-position";
import type { Lesson } from "./types";

/** Every lesson that is written. Whether one can be opened is decided in `src/data/open.ts`. */
export const LESSONS: readonly Lesson[] = [cardiacArrest, defibrillator, childCompressions, babyCompressions, bleeding, backBlows, abdominalThrusts, babyChoking, recoveryPosition];
