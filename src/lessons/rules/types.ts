import type { LessonId, Said } from "../types";

/** Rules of right and wrong for the game. Plain data and pure functions: no React, no three.js. */

export type EmergencyId = "cardiac-arrest" | "choking" | "bleeding";

/** Named by what a person can see or find out. */
export type StateId =
  /** Awake, pale, a hand on the chest: before the collapse. */
  | "awake-unwell"
  /** Has collapsed. Nobody has asked him or looked at the breathing yet. */
  | "unresponsive-unchecked"
  | "unresponsive-gasping"
  | "unresponsive-not-breathing"
  | "unresponsive-breathing"
  /** Moves, opens the eyes, breathes normally again. */
  | "answers-again"
  | "awake-coughing"
  /** No voice, no sound when coughing. */
  | "awake-cannot-cough"
  | "choking-cleared"
  | "awake-bleeding"
  /** Pressure alone does not hold it. */
  | "awake-bleeding-through"
  /** Has lost much blood. */
  | "awake-pale-confused"
  /** Pressure, a bandage or a tourniquet holds it. */
  | "bleeding-held";

export const ACTS = [
  "check-safety", "shake-and-shout", "check-breathing", "check-pulse",
  "call-ambulance", "speaker-on", "send-someone-to-call", "ask-for-doctor", "send-for-aed", "fetch-aed", "clear-space", "send-someone-to-meet-ambulance",
  "bare-chest", "place-pads", "stand-clear", "shock", "resume-compressions", "compress", "rescue-breaths", "swap",
  "back-blows", "abdominal-thrusts", "chest-thrusts", "encourage-cough", "ask-choking", "look-in-mouth", "blind-finger-sweep",
  "press-wound", "pack-wound", "dress-wound", "tourniquet", "loosen-tourniquet", "lift-limb", "remove-object", "rinse-wound", "put-something-on-wound",
  "recovery-position", "raise-legs", "lay-down", "sit-up", "keep-warm", "reassure",
  "give-water", "slap-face", "splash-water", "move-person", "ride-to-hospital-on-motorbike", "prick-fingers", "rub-oil", "coin-rubbing", "put-something-between-teeth",
  "leave", "hand-over",
] as const;
export type ActId = (typeof ACTS)[number];

export type Verdict = "right" | "too-late" | "too-early" | "useless" | "harmful";

/** What the simulation knows. Leave out what it does not know: the rule then takes the ordinary case. */
export interface Facts {
  /** Acts of this emergency so far. For a second shock give only the acts since the last one. */
  done?: readonly ActId[];
  /** Seconds since the present state began. */
  seconds?: number;
  aed?: "none" | "here" | "pads-on" | "analysing" | "shock-advised" | "no-shock";
  /** How many bystanders can be asked to do something. */
  helpers?: number;
  /** Who is pushing on the chest at this moment. */
  pushing?: "player" | "other" | "nobody";
  who?: "adult" | "pregnant" | "child" | "baby";
  /** The wound is on an arm or a leg. */
  limb?: boolean;
  /** Something sticks in the wound. */
  object?: boolean;
  /** Fell from a height or was hit by a vehicle. */
  fell?: boolean;
  /** Traffic, fire, water or electricity at this place. */
  danger?: boolean;
  /** The ambulance crew stands beside the patient. */
  crew?: boolean;
}

/** All conditions have to be true. The first rule that fits is the one that counts. */
export interface Rule {
  /** Stable name of the sentence, for a text key or a log. */
  key: string;
  acts: readonly ActId[];
  states: readonly StateId[];
  emergency?: readonly EmergencyId[];
  /** All of these have been done. */
  after?: readonly ActId[];
  /** None of these has been done. */
  without?: readonly ActId[];
  aed?: readonly NonNullable<Facts["aed"]>[];
  helpers?: "some" | "nobody";
  pushing?: readonly NonNullable<Facts["pushing"]>[];
  who?: readonly NonNullable<Facts["who"]>[];
  limb?: boolean;
  object?: boolean;
  fell?: boolean;
  danger?: boolean;
  crew?: boolean;
  verdict: Verdict;
  why: Said;
  /** For a right act: after so many seconds in this state it is "too-late", which means right but late. */
  within?: Limit;
  /** Which lesson teaches it. */
  skill: LessonId;
}

/** A number says where it comes from: from medicine with a source, or chosen so that the game can be played. */
export type Limit = { seconds: number } & ({ basis: "source"; why: Said } | { basis: "game" });

export interface Judgement {
  verdict: Verdict;
  why: Said;
  whyKey: string;
  skill: LessonId;
}
