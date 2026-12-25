// The state the model keeps while a run is going on. Nothing here is part of the
// public interface: the folder answers with frames, not with its own insides.

import { CORE_TEMP_REST, GLUCOSE_REST } from "./constants";
import { saturationAt, alveolarPO2 } from "./curves";
import type { Baseline } from "./person";
import { baselineOf } from "./person";
import { Rng } from "./rng";
import type {
  ActId,
  AedState,
  BreathingKind,
  BurnDepth,
  CasualtySpec,
  EmergencySpec,
  HarmId,
  Posture,
  Rhythm,
  Scenario,
  Side,
  SignId,
  Tone,
  WoundSite,
} from "./types";

/** One emergency as it lives inside the body: its own clock and its own memory. */
export interface Em {
  readonly spec: EmergencySpec;
  started: boolean;
  /** Seconds since this emergency began. */
  age: number;
  /** Where it has got to. The words differ from emergency to emergency. */
  phase: string;
  phaseAge: number;
  /** Choking: cleared, and whether the lump can now be seen in the mouth. */
  cleared: boolean;
  visible: boolean;
  /** Choking: a blind finger in the mouth makes the next tries less likely to work. */
  spoiledUntil: number;
  /** Burn. */
  skinTempC: number;
  cooledSeconds: number;
  coolingStoppedShivering: boolean;
  covered: boolean;
  deepened: number;
  /** Allergy: when the pen went in, and how many. */
  penAt: number;
  pens: number;
  /** Seizure, faint, heat, sugar: a general-purpose countdown in seconds. */
  timer: number;
  /** Stroke and one-sided weakness. */
  side: Side;
  /** Bleeding. */
  site: WoundSite;
  bleedShare: number;
  clotSeconds: number;
  dressed: boolean;
  objectInWound: boolean;
  /** Ice or a frozen bottle was put on the burn. */
  iced: boolean;
}

export interface Hands {
  pressing: boolean;
  pressStrength: number;
  pressMovement: number;
  pressSince: number;
  tilt: number;
  tiltSince: number;
  cooling: boolean;
  coolingBody: boolean;
  warming: boolean;
  holdingHead: boolean;
  comforting: boolean;
  /** Seconds the last touch of any kind happened at. The machine needs this. */
  lastTouch: number;
  /** Seconds the last compression happened at, and how good it was. */
  lastCompression: number;
  lastCompressionQuality: number;
  /** Set by `aed-clear` and cleared by the next touch. */
  cleared: boolean;
  /** When each act that lasts was last kept alive, so that a stream which stops
   *  sending it lets go instead of pressing on a wound for ever. */
  refresh: Partial<Record<ActId, number>>;
}

/** What the player found out, for the look back. The body is none the wiser. */
export interface Checks {
  respondAt: number;
  breathingChecks: number[];
  faceAt: number;
  armsAt: number;
  speechAt: number;
  timeNotedAt: number;
  askedPatientAt: number;
  askedWhatHappenedAt: number;
  handedOverAt: number;
}

export interface Body {
  readonly who: number;
  readonly base: Baseline;
  readonly rng: Rng;
  t: number;

  ems: Em[];

  // --- what the emergencies and the helper do to the body, worked out every step
  /** 0 nothing blocks the airway, 1 nothing gets through. */
  blockage: number;
  swelling: number;
  bronchospasm: number;
  aspirated: number;
  bleedMlPerS: number;
  leakMlPerS: number;
  svrFactor: number;
  extraVo2: number;
  /** Set while a fit is going on. */
  convulsing: boolean;
  /** Held low while the brain stem is quiet after a fit or a faint. */
  arousalCap: number;
  /** A rate the heart is held at whatever else happens, as the vagus does in a faint. -1 for none. */
  hrOverride: number;
  /** Muscles set by something outside the usual run of things. */
  toneOverride: Tone | null;
  /** Seconds spent with too little oxygen in the blood for the heart to keep beating. */
  hypoxicSeconds: number;
  /** Seconds of compressions good enough to count towards the heart starting again. */
  goodCprSeconds: number;

  // --- circulation
  bloodMl: number;
  bloodLostMl: number;
  rhythm: Rhythm;
  heartRate: number;
  strokeVolumeMl: number;
  mapMmHg: number;
  systolic: number;
  diastolic: number;
  /** How much of the heart's work is still missing after a shock, 1 to 0. */
  stun: number;
  /** Pressure built up by a run of compressions, 0 to 1. */
  buildup: number;
  /** Blood through the body, litres a second. */
  flowLPerSec: number;
  brainFlowShare: number;
  /** How coarse a shockable rhythm still is. */
  vf: number;

  // --- lungs and blood
  lungO2Ml: number;
  paco2: number;
  breathsPerMin: number;
  tidalMl: number;
  effort: number;
  breathPhase: number;
  breathsTaken: number;
  breathKind: BreathingKind;
  /** Oxygen carried in all the blood, millilitres. */
  bloodO2Ml: number;
  /** What a finger probe would read, 0 to 1. */
  arterialSat: number;

  // --- brain
  brainO2Ml: number;
  arousal: number;
  brainWithoutOxygenSeconds: number;
  brainWithoutFuelSeconds: number;

  // --- the rest of the body
  coreTempC: number;
  glucoseMmol: number;
  pain: number;
  fear: number;
  adrenaline: number;
  sweat: number;
  /** Heat stroke can leave the skin hot and dry; this holds the sweat down. */
  sweatCap: number;

  posture: Posture;
  tone: Tone;
  /** True once they can no longer hold themselves up. */
  collapsed: boolean;
  /** When the legs started to go. */
  sinkSince: number;

  hands: Hands;
  checks: Checks;
  harm: Partial<Record<HarmId, number>>;

  // --- things that happened and are worth keeping
  vomitAt: number;
  vomited: boolean;
  signs: Map<SignId, number>;
  /** Acts that arrived and did nothing, for the look back. */
  wasted: Partial<Record<ActId, number>>;

  // --- counters the look back reads
  compressionsAt: number[];
  compressionDepths: number[];
  compressionReleases: number[];
  pressureSeconds: number;
  pressureOffSecondsWhileBleeding: number;
  airwayShutSeconds: number;
  coolingSeconds: number;
  handsOnSeconds: number;
  arrestAt: number;
  firstCompressionAt: number;
  ribsBroken: boolean;
}

export interface Help {
  calledAt: number;
  factsTold: Set<string>;
  crewArrivesAt: number;
  crewHere: boolean;
  aedAskedAt: number;
  aedArrivesAt: number;
  aedHere: boolean;
  aed: AedState;
  aedOnAt: number;
  padsOnAt: number;
  analysingUntil: number;
  /** A machine that has given its answer looks again after two minutes. */
  nextAnalyseAt: number;
  /** When it last complained that somebody was touching the person. */
  lastRefusalAt: number;
  aedShocks: number;
  aedRefusals: { t: number; reason: "touching" | "not-shockable" | "no-pads" | "off" }[];
  aedTarget: number;
  doctorAskedAt: number;
  doctorHere: boolean;
  doctorTookOverAt: number;
  madeSafeAt: number;
  helpersCalled: number;
  crowdClear: boolean;
}

const NEVER = Number.POSITIVE_INFINITY;

export function emOf(spec: EmergencySpec, rng: Rng): Em {
  const depth: BurnDepth = spec.depth ?? "part";
  return {
    spec,
    started: false,
    age: 0,
    phase: "none",
    phaseAge: 0,
    cleared: false,
    visible: false,
    spoiledUntil: -1,
    // Skin right after a scald or a flame: hot enough to keep cooking for minutes.
    skinTempC: spec.id === "burn" ? (depth === "deep" ? 58 : depth === "part" ? 52 : 46) : CORE_TEMP_REST,
    cooledSeconds: 0,
    coolingStoppedShivering: false,
    covered: false,
    deepened: 0,
    penAt: NEVER,
    pens: 0,
    timer: 0,
    side: spec.side ?? (rng.chance(0.5) ? "left" : "right"),
    site: spec.site ?? "arm",
    bleedShare: 1,
    clotSeconds: 0,
    dressed: false,
    objectInWound: spec.id === "bleeding" && spec.severity > 0.75 && rng.chance(0.35),
    iced: false,
  };
}

export function bodyOf(spec: CasualtySpec, who: number, seed: number): Body {
  const base = baselineOf(spec.person);
  const rng = new Rng(seed + who * 7919);
  // The air in the lungs sits at about 14 per cent oxygen while somebody breathes.
  const lungO2Ml = base.frcMl * 0.14;
  const satLung = saturationAt(alveolarPO2(0.14));
  return {
    who,
    base,
    rng,
    t: 0,
    ems: spec.emergencies.map((e) => emOf(e, rng)),
    blockage: 0,
    swelling: 0,
    bronchospasm: 0,
    aspirated: 0,
    bleedMlPerS: 0,
    leakMlPerS: 0,
    svrFactor: 1,
    extraVo2: 0,
    convulsing: false,
    arousalCap: 1,
    hrOverride: -1,
    toneOverride: null,
    hypoxicSeconds: 0,
    goodCprSeconds: 0,
    bloodMl: base.bloodMl,
    bloodLostMl: 0,
    rhythm: "sinus",
    heartRate: base.heartRate,
    strokeVolumeMl: base.strokeVolumeMl,
    mapMmHg: base.mapMmHg,
    systolic: base.mapMmHg + 30,
    diastolic: base.mapMmHg - 15,
    stun: 0,
    buildup: 0,
    flowLPerSec: base.cardiacOutputLMin / 60,
    brainFlowShare: 1,
    vf: 1,
    lungO2Ml,
    paco2: 40,
    breathsPerMin: base.breathsPerMin,
    tidalMl: base.tidalMl,
    effort: 1,
    breathPhase: 0,
    breathsTaken: 0,
    breathKind: "normal",
    // The body's blood sits between what leaves the lungs and what comes back from
    // the tissues; this pool is that average, and the probe reading is worked out apart.
    bloodO2Ml: base.bloodO2CapacityMl * 0.78,
    arterialSat: satLung,
    brainO2Ml: base.brainStoreMl,
    arousal: 1,
    brainWithoutOxygenSeconds: 0,
    brainWithoutFuelSeconds: 0,
    coreTempC: CORE_TEMP_REST,
    glucoseMmol: GLUCOSE_REST,
    pain: 0,
    fear: 0,
    adrenaline: 0,
    sweat: 0,
    sweatCap: 1,
    posture: "standing",
    tone: "normal",
    collapsed: false,
    sinkSince: NEVER,
    hands: {
      pressing: false,
      pressStrength: 0,
      pressMovement: 0,
      pressSince: NEVER,
      tilt: 0,
      tiltSince: NEVER,
      cooling: false,
      coolingBody: false,
      warming: false,
      holdingHead: false,
      comforting: false,
      lastTouch: -999,
      lastCompression: -999,
      lastCompressionQuality: 0,
      cleared: false,
      refresh: {},
    },
    checks: {
      respondAt: NEVER,
      breathingChecks: [],
      faceAt: NEVER,
      armsAt: NEVER,
      speechAt: NEVER,
      timeNotedAt: NEVER,
      askedPatientAt: NEVER,
      askedWhatHappenedAt: NEVER,
      handedOverAt: NEVER,
    },
    harm: {},
    vomitAt: NEVER,
    vomited: false,
    signs: new Map(),
    wasted: {},
    compressionsAt: [],
    compressionDepths: [],
    compressionReleases: [],
    pressureSeconds: 0,
    pressureOffSecondsWhileBleeding: 0,
    airwayShutSeconds: 0,
    coolingSeconds: 0,
    handsOnSeconds: 0,
    arrestAt: NEVER,
    firstCompressionAt: NEVER,
    ribsBroken: false,
  };
}

export function helpOf(scenario: Scenario): Help {
  return {
    calledAt: NEVER,
    factsTold: new Set<string>(),
    crewArrivesAt: NEVER,
    crewHere: false,
    aedAskedAt: NEVER,
    aedArrivesAt: NEVER,
    aedHere: false,
    aed: "absent",
    aedOnAt: NEVER,
    padsOnAt: NEVER,
    analysingUntil: NEVER,
    nextAnalyseAt: NEVER,
    lastRefusalAt: -999,
    aedShocks: 0,
    aedRefusals: [],
    aedTarget: 0,
    doctorAskedAt: NEVER,
    doctorHere: false,
    doctorTookOverAt: NEVER,
    madeSafeAt: NEVER,
    helpersCalled: 0,
    crowdClear: false,
  };
}

export const NEVER_T = NEVER;

export function addHarm(body: Body, id: HarmId, n = 1): void {
  body.harm[id] = (body.harm[id] ?? 0) + n;
}

export function wasted(body: Body, act: ActId): void {
  body.wasted[act] = (body.wasted[act] ?? 0) + 1;
}

/** The one emergency of this kind, if the person has it. */
export function emBy(body: Body, id: EmergencySpec["id"]): Em | undefined {
  return body.ems.find((e) => e.spec.id === id);
}

/** True while this emergency is running at all. */
export function hasEm(body: Body, id: EmergencySpec["id"]): boolean {
  const em = emBy(body, id);
  return em !== undefined && em.started;
}

export type { Tone, Posture };
