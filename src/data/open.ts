import type { LessonId } from "@/lessons/types";
import { LESSON } from "@/ui/links";

/** The lessons one can open today. Everything that leads to a lesson asks here, so nothing leads to a page that is missing. */
const OPEN: Partial<Record<LessonId, string>> = {
  compressions: LESSON,
  "defibrillator-round": "/lessons/defibrillator",
  "wound-pressure": "/lessons/bleeding",
  "back-blows": "/lessons/back-blows",
  "abdominal-thrusts": "/lessons/abdominal-thrusts",
};

/** The address of a lesson, or null as long as it has none. */
export const lessonAt = (id: LessonId): string | null => OPEN[id] ?? null;
