import type { Topic } from "@/lessons/checks/types";
import type { LessonId } from "@/lessons/types";
import { lessonAt } from "./open";

/** Everything one can learn here, in the order in which one meets it: no breathing, choking, bleeding, breathing but not waking, and then the things around it. */
export const SHELF: readonly LessonId[] = [
  "compressions",
  "defibrillator-round",
  "child-compressions",
  "baby-compressions",
  "back-blows",
  "abdominal-thrusts",
  "baby-choking",
  "wound-pressure",
  "recovery-position",
];

/** Everything the site can ask about again, as its cushions stand. */
export const TOPICS: readonly Topic[] = [...SHELF, "call"];

/** Things to do that are no lesson of their own. */
export type Place = LessonId | "call" | "game" | "together";
/** The lessons in the topics under which somebody looks for them, by what he meets. */
export const GROUPS: readonly { id: "breath" | "choking" | "bleeding" | "waking" | "call" | "all"; places: readonly Place[] }[] = [
  { id: "breath", places: ["compressions", "defibrillator-round", "child-compressions", "baby-compressions"] },
  { id: "choking", places: ["back-blows", "abdominal-thrusts", "baby-choking"] },
  { id: "bleeding", places: ["wound-pressure"] },
  { id: "waking", places: ["recovery-position"] },
  { id: "call", places: ["call"] },
  { id: "all", places: ["game", "together"] },
];

/** The pictures of all cards lie in one file, four in a row, in this order (`scripts/stills.mjs` makes it). */
export const SHEET: readonly Place[] = ["compressions", "defibrillator-round", "child-compressions", "baby-compressions", "back-blows", "abdominal-thrusts", "baby-choking", "wound-pressure", "recovery-position", "call", "game", "together"];
export const SHEET_AT = "/shelf/all.webp";

/** What the page of lessons has to know of a lesson, without its texts: they are many, and nobody reads them there. */
export interface Card {
  id: LessonId;
  href: string;
  minutes: number;
  steps: { id: string; name: { en: string; vi: string }; picture: string }[];
}

/** The page on which something is learned. */
export const pageOf = (topic: Topic): string => (topic === "call" ? "/call" : (lessonAt(topic) ?? "/#skills"));
