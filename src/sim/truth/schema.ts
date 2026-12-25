// What a careful examiner looks for in a run, as data a program can judge.
//
// A run is a line of states of the person (coughing, blocked, not breathing normally ...) and a
// line of things the player did and said. For every state the truth says which duties are due,
// how soon, how long and in which order, and which acts are useless, harmful or forbidden there.
// Every sentence in here can be shown or spoken to the player afterwards.

import type { AedState, HarmId, SignId, Consciousness, BreathingKind, Speech } from "@/body/types";
import type { ActId, EmergencyId, FactId, SayId, Text } from "@/shared/types";
import type { Dose, Said, SkillId } from "@/learn/schema";

export type Deed = ActId | SayId;

/** What state somebody is in, as far as a helper has to tell the difference. */
export type StateId =
  // shared by all emergencies
  | "arrest" // no answer and no normal breathing
  | "out-breathing" // no answer, breathing normally
  | "recovered" // awake again, talking, breathing
  // choking
  | "coughing" // air still gets through
  | "blocked" // no air, still awake
  // bleeding
  | "bleeding" // blood pours, awake
  | "bleeding-shock" // pale, cold, confused from blood loss
  | "bleeding-held" // pressure or dressing holds it
  // burn
  | "burn-hot" // not cooled yet
  | "burn-cooling" // water is running over it
  | "burn-cooled" // twenty minutes are done
  // stroke
  | "stroke-signs"
  // seizure
  | "fitting"
  | "after-fit" // jerking has stopped, drowsy, breathing normally
  // fainting
  | "faint-coming" // pale, dizzy, still upright
  | "fainted" // down, breathing normally, for a short time
  // allergy
  | "reaction" // swelling, rash, hard to breathe, awake
  | "reaction-pen" // the pen has been given, still under watch
  // injury
  | "hurt-awake"
  | "hurt-out" // no answer, breathing normally, after a crash or fall
  // heat
  | "heat-tired" // sweating, dizzy, clear head
  | "heat-stroke" // hot and confused, or out
  // sugar
  | "sugar-awake" // shaky, strange, can swallow
  | "sugar-out"; // cannot swallow safely or does not answer

/** How a program recognises a state from what can be seen from outside. All given parts have to fit. */
export interface StateRule {
  readonly state: StateId;
  readonly consciousness?: readonly Consciousness[];
  readonly normalBreathing?: boolean;
  readonly breathing?: readonly BreathingKind[];
  readonly speech?: readonly Speech[];
  readonly anySign?: readonly SignId[];
  readonly noSign?: readonly SignId[];
}

export interface PersonState {
  readonly id: StateId;
  readonly name: Text;
  /** What a helper sees, hears or feels in this state. */
  readonly shows: Said;
}

/** Circumstances around the person that change what is right. */
export interface Around {
  readonly aed?: readonly AedState[] | "none" | "far";
  /** Nobody else is there to send. */
  readonly alone?: boolean;
  readonly danger?: boolean;
  /** A doctor or nurse has stepped in. */
  readonly doctor?: boolean;
  /** The ambulance crew is there. */
  readonly crew?: boolean;
}

export type Basis = "guideline" | "ours";

/**
 * Seconds, counted from the moment the state began, from the moment the circumstances in
 * `around` came true (the defibrillator is there), or from another duty.
 */
export interface Within {
  readonly from: "state" | "around" | { readonly duty: string };
  /** Up to here there is nothing to say about the time. */
  readonly good: number;
  /** From here on it counts as too late. */
  readonly late: number;
  /** Whether the numbers stand in a guideline or are our own yardstick for a run. */
  readonly basis: Basis;
}

/** 3: life hangs on it. 2: a careful helper does it. 1: good to see. */
export type Weight = 1 | 2 | 3;

export interface Duty {
  readonly id: string;
  /** The states in which it is due. */
  readonly when: readonly [StateId, ...StateId[]];
  readonly around?: Around;
  /** Any one of these fulfils it, or all of them when `all` is set. */
  readonly do: readonly [Deed, ...Deed[]];
  readonly all?: true;
  /** Duties that have to come before this one. */
  readonly after?: readonly string[];
  readonly within?: Within;
  readonly dose?: Dose;
  /** Has to be repeated after this many seconds. */
  readonly every?: number;
  readonly weight: Weight;
  /** The one sentence worth saying when it was left out. */
  readonly missing: Said;
  /** The one sentence worth saying when it came late, in the wrong order or in the wrong measure. */
  readonly badly?: Said;
}

/** `useless` costs time, `harmful` makes it worse, `never` must not be done in any run. */
export type Judgement = "useless" | "harmful" | "never";

export interface Verdict {
  readonly do: Deed;
  readonly when: readonly StateId[] | "any";
  readonly is: Judgement;
  /** Right after all if this is the case. */
  readonly unless?: Around;
  readonly harm?: HarmId;
  readonly because: Said;
}

/** Right and good to do, but nobody is blamed for leaving it out. */
export interface Welcome {
  readonly do: Deed;
  readonly when: readonly StateId[] | "any";
  readonly because: Said;
}

/** At the hard level one thing becomes another. */
export interface Turn {
  readonly from: StateId;
  readonly to: StateId;
  /** What happens, for the scene. */
  readonly happens: Text;
  /** How a careful helper notices it. */
  readonly noticed: Said;
  /** The mistake nearly everybody makes here. */
  readonly trap: Said;
  /** The duties that are due at once. */
  readonly now: readonly Deed[];
}

/** When a doctor or nurse steps in. */
export interface WithDoctor {
  /** What they may take out of the player's hands. */
  readonly takes: readonly ActId[];
  /** What the player goes on doing. */
  readonly youKeep: readonly Deed[];
  readonly how: Said;
}

export type HandLine = "who" | "what-happened" | "when" | "found" | "done" | "changed" | "knows";

export interface HandOver {
  /** The order in which it is said. */
  readonly order: readonly HandLine[];
  /** A good example in one breath each. */
  readonly example: readonly { readonly line: HandLine; readonly text: Text }[];
}

export interface Defibrillator {
  readonly atHand: Said;
  readonly farWithHelper: Said;
  readonly farAlone: Said;
  readonly none: Said;
}

/** One right run, used to prove that the data can judge and to show how it is meant. */
export interface ModelRun {
  readonly states: readonly { readonly t: number; readonly state: StateId }[];
  readonly around?: Around;
  readonly deeds: readonly {
    readonly t: number;
    readonly do: Deed;
    /** For acts that are held. */
    readonly seconds?: number;
    /** For acts that are repeated in one go. */
    readonly times?: number;
    readonly facts?: readonly FactId[];
  }[];
}

export interface Truth {
  readonly id: EmergencyId;
  readonly skill: SkillId;
  /** One sentence: what this run is about. */
  readonly about: Said;
  readonly rules: readonly StateRule[];
  readonly duties: readonly Duty[];
  readonly verdicts: readonly Verdict[];
  readonly welcome: readonly Welcome[];
  readonly hard: readonly Turn[];
  readonly doctor: WithDoctor;
  readonly handOver: HandOver;
  readonly defibrillator?: Defibrillator;
  /** Facts the dispatcher needs here, most urgent first. */
  readonly tell: readonly FactId[];
  readonly model: ModelRun;
}
