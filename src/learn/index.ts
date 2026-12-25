import type { Skill, SkillId } from "./schema";
import { chokingAdult } from "./skills/choking-adult";

/** Every skill that is written so far, in the order in which it is best learned. */
export const SKILLS: readonly Skill[] = [chokingAdult];

export const skill = (id: SkillId): Skill | undefined => SKILLS.find((s) => s.id === id);

export * from "./schema";
export * from "./sources";
export { WRONG_ADVICE, type WrongAdvice } from "./wrong-advice";
export type { AdviceId } from "./wrong-advice/ids";
