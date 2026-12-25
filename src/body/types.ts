// The living body: everything the rest of the app may read from it or send to it.
// Nothing here draws, speaks or stores anything. Words belong to other folders;
// this one answers with ids and numbers.

import type { ActId, EmergencyId, FactId, Level, PlaceId, SayId } from "@/shared/types";

export type Side = "left" | "right";
export type Sex = "female" | "male";
export type Build = "slight" | "average" | "heavy";

/** What the person already lived with before today. */
export type IllnessId =
  | "asthma"
  | "heart-disease"
  | "high-blood-pressure"
  | "diabetes"
  | "epilepsy"
  | "known-allergy"
  | "blood-thinner"
  | "copd";

export type WoundSite = "arm" | "leg" | "neck" | "chest" | "belly" | "head" | "hand";
export type BurnDepth = "surface" | "part" | "deep";

export interface Person {
  readonly id: string;
  readonly ageYears: number;
  readonly sex: Sex;
  readonly weightKg: number;
  readonly build: Build;
  /** Weeks of pregnancy, 0 or left out if none. From 20 weeks the womb changes what helps. */
  readonly pregnantWeeks?: number;
  readonly illnesses?: readonly IllnessId[];
}

/** One emergency inside one person. Several may run at once. */
export interface EmergencySpec {
  readonly id: EmergencyId;
  /** 0 is the mildest version that still counts, 1 the worst. */
  readonly severity: number;
  /** Seconds from the start of the run. Negative means it began before the player arrived. */
  readonly onset: number;
  readonly site?: WoundSite;
  readonly side?: Side;
  /** Burn: how much of the skin, in percent of the body. */
  readonly areaPercent?: number;
  readonly depth?: BurnDepth;
  /** Choking: true when nothing at all gets through. */
  readonly complete?: boolean;
}

export interface CasualtySpec {
  readonly person: Person;
  readonly emergencies: readonly EmergencySpec[];
}

export interface Scenario {
  readonly id: string;
  readonly place: PlaceId;
  readonly level: Level;
  /** Same seed, same run, down to the last number. */
  readonly seed: number;
  readonly casualties: readonly CasualtySpec[];
  /** Seconds from the call until the crew take over. */
  readonly ambulanceSeconds: number;
  /** Seconds until somebody can put a defibrillator in your hands, after you ask. Left out: there is none. */
  readonly aedSeconds?: number;
  /** Seconds until a doctor or nurse steps in, after you ask. Left out: nobody there can. */
  readonly doctorSeconds?: number;
  /** The run stops here even if nobody called. */
  readonly runSeconds: number;
  /** The place itself can hurt somebody until `make-safe` is done (traffic, fire, live wire). */
  readonly danger?: boolean;
}

// ---------------------------------------------------------------------------
// What the player sends in

export type HoldPhase = "start" | "hold" | "stop";

/** One act. Several may arrive in the same frame, late, repeated or senseless. */
export interface ActInput {
  readonly kind: "act";
  /** Seconds since the run began. */
  readonly t: number;
  readonly act: ActId;
  /** Which casualty, 0 by default. */
  readonly who?: number;
  /** Acts that last: start them, keep them alive with `hold`, end them with `stop`. */
  readonly phase?: HoldPhase;
  /** One compression: how deep in centimetres. */
  readonly depth?: number;
  /** One compression: how fully the chest was let up again, 0 (leaning) to 1. */
  readonly release?: number;
  /** Compressions a minute, if the player's own device counted them. The model
   *  measures the gap between two compressions itself and trusts that first. */
  readonly rate?: number;
  /** How hard, 0 to 1: a blow on the back, a thrust, pressure on a wound. */
  readonly strength?: number;
  /** How much the hand slides about on the wound, 0 (still) to 1. */
  readonly movement?: number;
  /** How far the head is tilted back, 0 to 1. */
  readonly tilt?: number;
  /** How long breathing was watched, in seconds. */
  readonly seconds?: number;
}

/** One thing said or asked. */
export interface SayInput {
  readonly kind: "say";
  readonly t: number;
  readonly say: SayId;
  readonly who?: number;
  /** For the call: what was actually told to the dispatcher. */
  readonly facts?: readonly FactId[];
}

export type Input = ActInput | SayInput;

// ---------------------------------------------------------------------------
// What comes out

export type Consciousness = "awake" | "confused" | "drowsy" | "unresponsive";
export type Speech = "sentences" | "words" | "sounds" | "none";
export type BreathingKind = "normal" | "fast" | "shallow" | "noisy" | "gasping" | "none";
export type PulseStrength = "none" | "weak" | "normal" | "strong";
export type SkinColour = "normal" | "pale" | "grey" | "blue" | "flushed" | "yellow";
export type LipColour = "normal" | "pale" | "blue";
export type Posture =
  | "standing"
  | "bent-forward"
  | "sitting"
  | "sinking"
  | "fallen"
  | "lying-back"
  | "lying-side"
  | "legs-raised";
export type Tone = "normal" | "tense" | "weak" | "limp" | "stiff" | "jerking";

/** The heart's own rhythm, in the four kinds a defibrillator and a helper care about. */
export type Rhythm = "sinus" | "fast" | "shockable" | "nonshockable";

/** Something an onlooker could notice without touching anybody. */
export type SignId =
  | "no-answer"
  | "answers-slowly"
  | "confused-words"
  | "cannot-speak"
  | "holds-throat"
  | "silent-cough"
  | "noisy-breathing"
  | "wheeze"
  | "gasping"
  | "no-breathing"
  | "chest-not-moving"
  | "fast-breathing"
  | "shallow-breathing"
  | "blue-lips"
  | "pale-skin"
  | "grey-skin"
  | "flushed-skin"
  | "cold-sweat"
  | "heavy-sweat"
  | "hot-dry-skin"
  | "shivering"
  | "trembling"
  | "blood-pooling"
  | "blood-spurting"
  | "soaked-cloth"
  | "swollen-lips"
  | "hives"
  | "face-droop"
  | "arm-drift"
  | "slurred-speech"
  | "stiff-body"
  | "jerking"
  | "froth-at-mouth"
  | "wet-clothes"
  | "limp-body"
  | "eyes-closed"
  | "eyes-blank"
  | "vomit"
  | "red-skin-burn"
  | "blisters"
  | "white-leather-skin"
  | "helmet-on"
  | "bleeding-from-head"
  | "cannot-stand";

export interface Sign {
  readonly id: SignId;
  /** 0 to 1: how plainly it shows. */
  readonly strength: number;
}

/** What the person is able to tell you about, if they can speak at all. */
export type ComplaintId =
  | "cannot-breathe"
  | "something-stuck"
  | "chest-pain"
  | "my-arm"
  | "my-head"
  | "cannot-see"
  | "feel-faint"
  | "feel-sick"
  | "it-burns"
  | "throat-closing"
  | "itching"
  | "thirsty"
  | "hungry"
  | "cold"
  | "hot"
  | "frightened"
  | "pain-here";

export interface BreathingOut {
  /** Breaths a minute. */
  readonly rate: number;
  /** How much air moves, 1 being this person's ordinary breath. */
  readonly depth: number;
  readonly kind: BreathingKind;
  /** True only when a trained helper would call it normal breathing. */
  readonly normal: boolean;
  /** 0 to 1 through one breath: 0 the start of breathing in, 0.4 the top. */
  readonly phase: number;
  /** How far the chest stands out right now, 0 to 1, for the picture. */
  readonly chest: number;
}

export interface BleedingOut {
  readonly site?: WoundSite;
  readonly mlPerMin: number;
  readonly totalMl: number;
  /** How wide the pool on the ground has grown, 0 to 1. */
  readonly pool: number;
  readonly pressureOn: boolean;
  readonly dressed: boolean;
}

export interface BurnOut {
  readonly areaPercent: number;
  readonly depth: BurnDepth;
  readonly skinTempC: number;
  readonly cooledSeconds: number;
  readonly covered: boolean;
  /** How much deeper the burn has gone since it happened, 0 to 1. */
  readonly deepened: number;
}

export interface FocalOut {
  readonly side: Side;
  /** 0 to 1 for each: how much of that side has gone. */
  readonly face: number;
  readonly arm: number;
  readonly speech: number;
}

/** Everything a person in the street could see or hear. */
export interface Outside {
  readonly consciousness: Consciousness;
  readonly answers: boolean;
  readonly understands: boolean;
  readonly speech: Speech;
  readonly breathing: BreathingOut;
  readonly pulse: { readonly present: boolean; readonly rate: number; readonly strength: PulseStrength };
  readonly skin: {
    readonly colour: SkinColour;
    readonly lips: LipColour;
    readonly sweat: number;
    readonly feelsC: number;
  };
  readonly pain: number;
  readonly posture: Posture;
  readonly tone: Tone;
  readonly bleeding: BleedingOut;
  readonly burn?: BurnOut;
  readonly focal?: FocalOut;
  readonly says: readonly ComplaintId[];
  readonly signs: readonly Sign[];
}

/** What only the model knows. For teaching after the run, and for the curves. */
export interface Inside {
  /** Oxygen in the arteries, 0 to 1. */
  readonly oxygen: number;
  /** Oxygen left in the brain's own store, 0 to 1. */
  readonly brainOxygen: number;
  readonly bloodMl: number;
  readonly bloodFraction: number;
  readonly mapMmHg: number;
  readonly systolic: number;
  readonly diastolic: number;
  readonly rhythm: Rhythm;
  readonly heartRate: number;
  /** Blood through the brain as a share of this person's ordinary flow. */
  readonly brainFlow: number;
  /** Seconds the brain has spent taking in less oxygen than it burns. */
  readonly brainWithoutOxygenSeconds: number;
  /** The same for sugar, which is a different kind of starving. */
  readonly brainWithoutFuelSeconds: number;
  readonly coreTempC: number;
  readonly glucoseMmol: number;
  /** 1 wide open, 0 shut. */
  readonly airwayOpen: number;
  readonly adrenalineGiven: number;
}

export type ChangeWhat =
  | "consciousness"
  | "breathing"
  | "pulse"
  | "rhythm"
  | "posture"
  | "tone"
  | "skin"
  | "sign-came"
  | "sign-went";

export interface Change {
  readonly t: number;
  readonly who: number;
  readonly what: ChangeWhat;
  readonly from: string;
  readonly to: string;
}

export interface BodyFrame {
  readonly who: number;
  readonly id: string;
  readonly t: number;
  readonly outside: Outside;
  readonly inside: Inside;
}

export type AedState = "absent" | "here" | "on" | "pads" | "analysing" | "shock-advised" | "no-shock" | "charging";

export interface HelpOut {
  readonly calledAt?: number;
  readonly crewArrivesAt?: number;
  readonly crewHere: boolean;
  readonly aedAskedAt?: number;
  readonly aedArrivesAt?: number;
  readonly aed: AedState;
  readonly aedShocks: number;
  readonly doctorAskedAt?: number;
  readonly doctorHere: boolean;
  readonly doctorTookOverAt?: number;
  readonly madeSafeAt?: number;
  readonly sceneDangerous: boolean;
}

export interface SceneFrame {
  readonly t: number;
  readonly bodies: readonly BodyFrame[];
  readonly help: HelpOut;
  /** Everything that changed since the frame before this one. */
  readonly changes: readonly Change[];
  readonly over: boolean;
}

// ---------------------------------------------------------------------------
// The state a run is handed over in. Never a chance of living, never a death.

export type HandoverId =
  | "awake-and-talking"
  | "awake-but-unwell"
  | "breathing-not-awake"
  | "airway-at-risk"
  | "circulation-back"
  | "still-in-arrest"
  | "bleeding-stopped"
  | "bleeding-not-stopped";

export interface Handover {
  readonly who: number;
  readonly state: readonly HandoverId[];
  readonly brainWithoutOxygenSeconds: number;
  readonly bloodLostMl: number;
  readonly bloodFraction: number;
  readonly rhythm: Rhythm;
  readonly oxygen: number;
  readonly coreTempC: number;
  readonly burnCooledSeconds: number;
  readonly harm: readonly { readonly id: HarmId; readonly count: number }[];
}

/** Damage that the helper added, told apart from the damage of the emergency itself. */
export type HarmId =
  | "pushed-object-deeper"
  | "teeth-or-mouth"
  | "held-down"
  | "moved-a-hurt-neck"
  | "helmet-off"
  | "object-pulled-out"
  | "cold-injury"
  | "chilled-whole-body"
  | "dirt-in-burn"
  | "breathed-in-drink"
  | "breathed-in-food"
  | "stood-up-in-shock"
  | "pressure-let-go"
  | "ribs";

// ---------------------------------------------------------------------------
// Recording and looking back

export interface Recording {
  /** Bumped whenever the model changes enough to make old runs play differently. */
  readonly engine: number;
  readonly scenario: Scenario;
  readonly inputs: readonly Input[];
  /** Where the run actually stopped. */
  readonly endedAt: number;
}

export type FindingKind = "helped" | "missed" | "cost" | "fact";

export type FindingId =
  | "called"
  | "never-called"
  | "call-told"
  | "call-missed-facts"
  | "asked-for-doctor"
  | "asked-for-aed"
  | "made-safe"
  | "never-made-safe"
  | "checked-response"
  | "checked-breathing"
  | "breathing-check-too-short"
  | "first-compression"
  | "no-compressions"
  | "compressions"
  | "compression-rate"
  | "compression-depth"
  | "compression-release"
  | "longest-pause"
  | "hands-off"
  | "brain-without-oxygen"
  | "brain-starved-before-first-push"
  | "shock"
  | "shock-refused"
  | "airway-shut"
  | "head-not-tilted"
  | "rolled-on-side"
  | "left-on-back"
  | "back-blows"
  | "belly-thrusts"
  | "choking-cleared"
  | "choking-not-cleared"
  | "pressure-on-wound"
  | "pressure-late"
  | "pressure-let-go"
  | "blood-lost"
  | "burn-cooled"
  | "burn-cooling-short"
  | "burn-not-cooled"
  | "pen-used"
  | "sugar-given"
  | "sugar-while-asleep"
  | "body-cooled"
  | "fast-test"
  | "onset-time-noted"
  | "harmful-act"
  | "second-person-left"
  | "doctor-took-over"
  | "crew-arrived"
  | "handed-over";

/** One thing worth saying about the run, as numbers. The words are written elsewhere. */
export interface Finding {
  readonly id: FindingId;
  readonly kind: FindingKind;
  readonly who?: number;
  readonly t?: number;
  readonly seconds?: number;
  readonly count?: number;
  readonly ml?: number;
  readonly value?: number;
  readonly share?: number;
  readonly act?: ActId;
  readonly harm?: HarmId;
  readonly ok?: boolean;
  /** Ids this finding is about: facts of the call, states of the handover. */
  readonly ids?: readonly string[];
}

/** The same run with one thing put right, so the cost of that one thing can be weighed. */
export type WhatIfId =
  | "called-at-once"
  | "pushed-from-the-start"
  | "no-pauses"
  | "shocked-as-soon-as-it-arrived"
  | "pressure-never-let-go"
  | "pressure-from-the-start"
  | "airway-opened-at-once"
  | "cooled-the-whole-twenty-minutes"
  | "pen-at-once";

export interface WhatIf {
  readonly id: WhatIfId;
  readonly who: number;
  /** Seconds of brain starving saved by that one change. Positive means the real run cost that much. */
  readonly brainSecondsSaved: number;
  readonly bloodMlSaved: number;
  readonly airwaySecondsSaved: number;
  /** True when that change would have brought the heart back. */
  readonly circulationBack?: boolean;
}

export interface RunMetrics {
  readonly who: number;
  readonly compressions: number;
  readonly compressionRateMedian: number;
  readonly compressionDepthMedian: number;
  readonly depthInRange: number;
  readonly rateInRange: number;
  readonly releaseGood: number;
  readonly longestPauseSeconds: number;
  readonly longestPauseAt: number;
  readonly handsOffShare: number;
  readonly firstCompressionAt?: number;
  readonly arrestAt?: number;
  readonly brainWithoutOxygenSeconds: number;
  readonly brainWithoutFuelSeconds: number;
  readonly bloodLostMl: number;
  readonly airwayShutSeconds: number;
  readonly pressureSeconds: number;
  readonly pressureOffSeconds: number;
  readonly coolingSeconds: number;
  readonly shocks: readonly { readonly t: number; readonly worked: boolean }[];
  readonly refusals: readonly { readonly t: number; readonly reason: "touching" | "not-shockable" | "no-pads" | "off" }[];
  readonly harm: readonly { readonly id: HarmId; readonly count: number }[];
  readonly handover: Handover;
}

export interface Review {
  readonly scenarioId: string;
  readonly seconds: number;
  readonly findings: readonly Finding[];
  readonly whatIf: readonly WhatIf[];
  readonly metrics: readonly RunMetrics[];
  readonly timeline: readonly Change[];
}

export interface Comparison {
  readonly a: Review;
  readonly b: Review;
  /** The first second at which the two runs stopped looking the same. */
  readonly splitAt?: number;
  readonly differences: readonly {
    readonly id: FindingId | "brain-without-oxygen" | "blood-lost";
    readonly who: number;
    readonly a?: number;
    readonly b?: number;
  }[];
}

export type { ActId, EmergencyId, FactId, Level, PlaceId, SayId };
