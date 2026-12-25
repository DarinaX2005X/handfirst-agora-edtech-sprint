import type { FactId, Lang, Level, PlaceId, SayId } from "@/shared/types";
import type { PlaceSlot } from "./places";

/** Who the player is talking to. The same words mean different things to different people. */
export type Listener = "dispatcher" | "crowd" | "patient" | "doctor";

/** Questions somebody may have just asked the player. A short answer is understood through them. */
export type QuestionId =
  | "place"
  | "what-happened"
  | "how-many"
  | "age"
  | "awake"
  | "answers"
  | "breathing"
  | "bleeding"
  | "danger"
  | "phone"
  | "since"
  | "aed"
  | "helper"
  | "ready";

export interface Situation {
  readonly listener: Listener;
  readonly place: PlaceId;
  readonly asked?: QuestionId | null;
  /** What was spoken about last, so that "no wait, he is" can find its meaning. */
  readonly last?: FactKey | null;
}

/** What a sentence can tell, finer than the nine things the ambulance service needs. */
export type FactKey =
  | "place"
  | "what"
  | "people"
  | "age"
  | "sex"
  | "awake"
  | "answers"
  | "breathing"
  | "pulse"
  | "moving"
  | "bleeding"
  | "where"
  | "danger"
  | "since"
  | "doing"
  | "history"
  | "phone"
  | "helper"
  | "aed";

export type What =
  | "choking" | "collapse" | "faint" | "heart" | "crash" | "fall" | "burn" | "stroke"
  | "face" | "arm" | "speech" | "seizure" | "allergy" | "sting" | "swelling" | "rash"
  | "heat" | "sugar" | "chest-pain" | "head" | "neck" | "numb" | "vomit" | "pale" | "blue"
  | "confused" | "dizzy" | "sweating" | "weak" | "broken" | "pain";

export type BodyPart = "head" | "face" | "neck" | "arm" | "hand" | "chest" | "belly" | "back" | "leg" | "foot";

export interface FactValues {
  place: PlaceSlot | "other";
  what: What;
  people: number | "many";
  age: number | "baby" | "child" | "teen" | "young" | "middle" | "old";
  sex: "m" | "f";
  awake: "yes" | "no" | "half";
  answers: "yes" | "no";
  breathing: "yes" | "no" | "gasps" | "hard" | "unsure";
  pulse: "yes" | "no";
  moving: "yes" | "no";
  bleeding: "yes" | "heavy" | "no" | "less";
  where: BodyPart;
  danger: "traffic" | "fire" | "electric" | "train" | "fuel" | "no";
  since: number;
  doing: "cpr" | "press" | "cool" | "side" | "aed" | "pen" | "sugar" | "blows" | "thrusts" | "head-still";
  history: "diabetic" | "epileptic" | "allergic" | "heart" | "pregnant" | "thinner";
  phone: "yes";
  helper: "doctor" | "nurse" | "alone";
  aed: "here" | "none" | "coming";
}

export type Fact = {
  [K in FactKey]: {
    readonly key: K;
    readonly value: FactValues[K];
    /** 0 to 1: how well the words were heard and how surely they mean this. */
    readonly confidence: number;
    /** False when the speaker doubts it: "I think", "maybe". */
    readonly sure: boolean;
  };
}[FactKey];

export type IntentId =
  | "ambulance" | "hurry" | "doctor" | "aed" | "help" | "what-happened" | "clear" | "calm"
  | "hear-me" | "choking" | "cough" | "name" | "smile" | "arms" | "repeat-sentence" | "where-hurts"
  | "allergy" | "pen" | "diabetic" | "medicine" | "still" | "permission"
  | "yes" | "no" | "dont-know" | "repeat" | "wait" | "what-now" | "cannot" | "done"
  | "how-long" | "count" | "hello" | "thanks" | "hangup";

export interface Intent {
  readonly id: IntentId;
  readonly confidence: number;
}

export interface Understanding {
  readonly text: string;
  readonly lang: Lang;
  readonly facts: readonly Fact[];
  readonly intents: readonly Intent[];
  /** Which of the nine things the ambulance service needs were touched on. */
  readonly tells: readonly FactId[];
  /** Which things from the shared list of things to say this was. */
  readonly says: readonly SayId[];
  /** The speaker chose one person ("you in the yellow jacket") instead of calling into the crowd. */
  readonly directed: boolean;
  /** 0 to 1: how much of the sentence is only shouting and pleading. */
  readonly panic: number;
  /** 0 to 1: the share of words that carried a meaning. */
  readonly heard: number;
}

export type { Lang, Level };
