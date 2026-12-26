import type { LessonId } from "@/lessons/types";
import type { LessonScene } from "@/stage/scenes/room";

/** The picture in which a lesson takes place. Each one is loaded only with its own lesson. */
export const ROOMS: Partial<Record<LessonId, () => Promise<LessonScene>>> = {
  compressions: async () => new (await import("@/stage/scenes/lesson")).LessonRoom(),
  "defibrillator-round": async () => new (await import("@/stage/scenes/defibrillator")).DefibrillatorRoom(),
  "wound-pressure": async () => new (await import("@/stage/scenes/bleeding")).BleedingRoom(),
  "back-blows": async () => new (await import("@/stage/scenes/choking")).ChokingRoom(),
  "abdominal-thrusts": async () => new (await import("@/stage/scenes/thrusts")).ThrustRoom(),
};
