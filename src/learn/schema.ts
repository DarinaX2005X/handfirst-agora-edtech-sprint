// The shape of a skill. A sentence without a source does not compile, and the tests refuse
// a source that does not exist, a missing translation and a step that rests on nothing but us.

import type { ActId, EmergencyId, FactId, SayId, Text } from "@/shared/types";
import type { SignId } from "@/body/types";
import type { Cite } from "./sources";
import type { AdviceId } from "./wrong-advice/ids";

/** One sentence or two in both languages, short enough to be spoken, with where it comes from. */
export interface Said extends Text {
  readonly by: readonly [Cite, ...Cite[]];
}

export const say = (en: string, vi: string, ...by: [Cite, ...Cite[]]): Said => ({ en, vi, by });
/** Names, labels and scene descriptions: words that claim nothing about medicine. */
export const text = (en: string, vi: string): Text => ({ en, vi });

export type SkillId =
  // everybody needs these in any emergency
  | "look-around"
  | "awake-and-breathing"
  | "call-ambulance"
  // practised with the hands
  | "choking-adult"
  | "choking-child"
  | "choking-baby"
  | "chest-compressions"
  | "defibrillator"
  | "severe-bleeding"
  | "recovery-position"
  | "burns"
  | "stroke"
  | "seizure"
  | "fainting"
  | "severe-allergy"
  | "head-and-neck"
  | "heat"
  | "low-sugar"
  | "drowning"
  // short pages
  | "electric-shock"
  | "heart-attack"
  | "asthma"
  | "broken-bones"
  | "poisoning";

/**
 * How far a screen can honestly take somebody.
 * - `practice`: the whole order can be trained here with the hands.
 * - `practice-part`: the order and the decisions can be trained, the hand itself needs a course.
 * - `page`: a short page to read, because the wrong half of this knowledge does harm.
 */
export type Depth = "practice" | "practice-part" | "page";

export type Sense = "see" | "hear" | "touch" | "ask";
export type BodyPart = "face" | "mouth" | "throat" | "chest" | "back" | "belly" | "arm" | "hand" | "leg" | "skin" | "whole" | "around";

/** Something to find while time stands still. */
export interface Sign {
  readonly id: string;
  readonly sense: Sense;
  /** Where to look, so that the scene can place it. */
  readonly on: BodyPart;
  /** The same sign in the model of the body, where it has one. */
  readonly body?: SignId;
  readonly name: Text;
  /** What it looks or sounds like and what it tells you. */
  readonly tells: Said;
  /** `sure` decides, `likely` belongs to the picture, `late` must not be waited for. */
  readonly weight: "sure" | "likely" | "late";
}

/** Something that looks similar and needs something else. */
export interface LooksLike {
  readonly name: Text;
  readonly difference: Said;
  readonly skill?: SkillId;
}

/** How much of a step, in numbers a program can check. */
export interface Dose {
  /** Times in a row. */
  readonly times?: readonly [min: number, max: number];
  /** Seconds to hold on. */
  readonly seconds?: readonly [min: number, max: number];
  readonly perMinute?: readonly [min: number, max: number];
  readonly depthCm?: readonly [min: number, max: number];
  /** Look after each one whether it helped. */
  readonly checkEach?: boolean;
  /** No longer pause than this many seconds. */
  readonly pauseUnder?: number;
}

/** What goes wrong most often, and the word that puts it right. */
export interface Mistake {
  readonly wrong: Said;
  readonly right: Said;
  /** The act that shows the mistake, where a program can see it. */
  readonly act?: ActId;
}

export interface Step {
  readonly id: string;
  /** Exactly one of the two: something done with the hands, or something said. */
  readonly act?: ActId;
  readonly say?: SayId;
  /** The hands go into place for `act`, the act itself is the next step. */
  readonly prepares?: true;
  readonly name: Text;
  /** Each movement on its own, in order. In a lesson time moves on with every one of them. */
  readonly moves: readonly [Said, ...Said[]];
  readonly why: Said;
  /** What the learner sees when looking into the body at this step. */
  readonly inside?: Said;
  /** What has changed in the scene when the step is done. */
  readonly then: Text;
  readonly mistakes: readonly Mistake[];
  readonly dose?: Dose;
  /** The few words a voice says while the hands work. */
  readonly cue: Text;
  /** Left out when somebody is alone, or done only then. */
  readonly only?: "alone" | "with-helper";
}

export interface TurnsInto {
  readonly when: Said;
  readonly to: SkillId;
  readonly act: Said;
}

/** A sentence for the phone, tagged with what the dispatcher learns from it. */
export interface Tell {
  readonly fact: FactId | "when" | "done";
  readonly line: Text;
}

export interface Differs {
  readonly who: "child" | "baby" | "pregnant" | "large" | "older" | "wheelchair" | "alone";
  readonly what: Said;
  readonly skill?: SkillId;
}

/** Where good guidelines do not agree: what was chosen and why. */
export interface Choice {
  readonly question: Text;
  readonly chosen: Said;
  readonly others: Said;
}

/** The last part of a lesson: no help on the screen, the moment changes, the learner acts. */
export interface Alone {
  readonly happens: Text;
  readonly expect: readonly (ActId | SayId)[];
  /** Doing one of these here is a mistake. */
  readonly not?: readonly (ActId | SayId)[];
}

export interface Skill {
  readonly id: SkillId;
  readonly depth: Depth;
  /** Why it is not taught deeper, for everything that is not `practice`. */
  readonly limit?: Said;
  readonly emergency?: EmergencyId;
  readonly name: Text;
  /** "You will be able to ..." in one plain sentence. */
  readonly can: Text;
  /** The moment in which the lesson begins. */
  readonly moment: Text;
  readonly signs: readonly Sign[];
  readonly looksLike: readonly LooksLike[];
  /** Two sentences anybody understands. */
  readonly body: Said;
  readonly steps: readonly Step[];
  readonly wrongAdvice: readonly AdviceId[];
  readonly turnsInto: readonly TurnsInto[];
  readonly stop: readonly Said[];
  readonly tell: readonly Tell[];
  readonly after: readonly Said[];
  readonly differs: readonly Differs[];
  readonly countries: readonly Said[];
  readonly choices: readonly Choice[];
  readonly alone: readonly Alone[];
}
