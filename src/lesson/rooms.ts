import type { LessonId } from "@/lessons/types";
import type { LessonScene } from "@/stage/scenes/room";

import type { FigureName } from "@/stage/early";

/** The people of each lesson, to be asked for together with the page. */
export const CAST: Partial<Record<LessonId, FigureName[]>> = {
  compressions: ["lan", "minh", "nam", "heart", "brain"],
  "defibrillator-round": ["lan", "mai", "minh", "minh-bare"],
  "wound-pressure": ["lan", "mai", "minh"],
  "back-blows": ["lan", "mai", "nam", "minh"],
  "abdominal-thrusts": ["lan", "nam", "mai", "minh"],
  "child-compressions": ["lan", "mai"],
  "baby-compressions": ["lan", "minh"],
  "baby-choking": ["lan", "nam", "minh"],
  "recovery-position": ["lan", "minh"],
};

/** What stands beside the practice at the end: the hold that is practised, and never whatever step came before. */
export const HOLD: Partial<Record<LessonId, string>> = {
  compressions: "speed",
  "defibrillator-round": "aed-clear",
  "child-compressions": "child-speed",
  "baby-compressions": "baby-home",
  "wound-pressure": "wound-press",
  "back-blows": "choking-blows",
  "abdominal-thrusts": "thrust-pull",
  "baby-choking": "baby-blows",
  "recovery-position": "side-watch",
};

/** The picture in which a lesson takes place. Each one is loaded only with its own lesson. */
export const ROOMS: Partial<Record<LessonId, () => Promise<LessonScene>>> = {
  compressions: async () => new (await import("@/stage/scenes/lesson")).LessonRoom(),
  "defibrillator-round": async () => new (await import("@/stage/scenes/defibrillator")).DefibrillatorRoom(),
  "wound-pressure": async () => new (await import("@/stage/scenes/bleeding")).BleedingRoom(),
  "back-blows": async () => new (await import("@/stage/scenes/choking")).ChokingRoom(),
  "abdominal-thrusts": async () => new (await import("@/stage/scenes/thrusts")).ThrustRoom(),
  "child-compressions": async () => new (await import("@/stage/scenes/small")).SmallRoom("child"),
  "baby-compressions": async () => new (await import("@/stage/scenes/small")).SmallRoom("baby"),
  "baby-choking": async () => new (await import("@/stage/scenes/choking-baby")).ChokingBabyRoom(),
  "recovery-position": async () => new (await import("@/stage/scenes/side")).SideRoom(),
};
