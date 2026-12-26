import type { LessonId } from "@/lessons/types";
import { LESSON } from "@/ui/links";

/** The lessons one can open today. Everything that leads to a lesson asks here, so nothing leads to a page that is missing. */
const OPEN: Partial<Record<LessonId, string>> = {
  compressions: LESSON,
  "defibrillator-round": "/lessons/defibrillator",
  "wound-pressure": "/lessons/bleeding",
  "back-blows": "/lessons/back-blows",
  "abdominal-thrusts": "/lessons/abdominal-thrusts",
  "child-compressions": "/lessons/child-compressions",
  "baby-compressions": "/lessons/baby-compressions",
  "baby-choking": "/lessons/choking-baby",
  "recovery-position": "/lessons/onto-the-side",
};

/** The address of a lesson, or null as long as it has none. */
export const lessonAt = (id: LessonId): string | null => OPEN[id] ?? null;

/** The pages for classes, trainers and groups. As long as this is false, nothing on the site leads to them. */
export const CLASSES_OPEN: boolean = false;
