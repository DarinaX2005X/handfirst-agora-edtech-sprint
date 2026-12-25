import type { PracticeId } from "@/practice/types";
import { LESSON } from "@/ui/links";
import type { SourceId } from "./sources";

/** The skills that hands have to train, in the order in which they are offered. */
export const SKILLS: { id: PracticeId; sources: SourceId[]; lesson?: string }[] = [
  { id: "compressions", sources: ["rcuk-bls"], lesson: LESSON },
  { id: "defibrillator-round", sources: ["rcuk-bls"] },
  { id: "child-compressions", sources: ["rcuk-children"] },
  { id: "baby-compressions", sources: ["rcuk-children"] },
  { id: "wound-pressure", sources: ["rcuk-first-aid"] },
  { id: "back-blows", sources: ["rcuk-first-aid", "brc-choking"] },
  { id: "abdominal-thrusts", sources: ["rcuk-first-aid", "brc-choking"] },
];
