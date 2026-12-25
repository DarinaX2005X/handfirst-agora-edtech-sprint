// From who the person is to the numbers their body runs on at rest.

import {
  BLOOD_ML_PER_KG,
  BRAIN_FLOW_ML_PER_MIN,
  BRAIN_STORE_SECONDS,
  BRAIN_VO2_ML_PER_MIN,
  BREATHS_PER_MIN_REST,
  CORE_TEMP_REST,
  DEAD_SPACE_ML_PER_KG,
  FRC_ML_PER_KG,
  GLUCOSE_REST,
  HEART_RATE_REST,
  MAP_REST_MMHG,
  O2_ML_PER_L_BLOOD,
  PREGNANCY_BLOOD_GAIN,
  STROKE_VOLUME_ML_PER_KG,
  TIDAL_ML_PER_KG,
  VO2_ML_PER_KG_MIN,
} from "./constants";
import { clamp } from "./curves";
import type { IllnessId, Person } from "./types";

/** Everything about this body that never changes during a run. */
export interface Baseline {
  readonly person: Person;
  readonly child: boolean;
  readonly baby: boolean;
  readonly pregnantLate: boolean;
  readonly bloodMl: number;
  /** Litres a minute when the heart is working normally. */
  readonly cardiacOutputLMin: number;
  readonly strokeVolumeMl: number;
  readonly heartRate: number;
  readonly mapMmHg: number;
  readonly breathsPerMin: number;
  readonly tidalMl: number;
  readonly deadSpaceMl: number;
  readonly frcMl: number;
  /** Oxygen burned by the whole body, millilitres a second. */
  readonly vo2MlPerSec: number;
  /** The same for the brain alone. */
  readonly brainVo2MlPerSec: number;
  /** Blood through the brain, litres a second. */
  readonly brainFlowLPerSec: number;
  /** The brain's own oxygen store in millilitres. */
  readonly brainStoreMl: number;
  /** Oxygen the blood can hold when the haemoglobin is full, millilitres. */
  readonly bloodO2CapacityMl: number;
  readonly coreTempC: number;
  readonly glucoseMmol: number;
  readonly illnesses: readonly IllnessId[];
}

const ageFactor = (ageYears: number) => clamp(ageYears, 0, 100);

/** Heart rate at rest by age: a baby's heart runs at about 140, a grown-up's at 70. */
function restingHeartRate(ageYears: number): number {
  const a = ageFactor(ageYears);
  if (a < 1) return 140;
  if (a < 3) return 120;
  if (a < 8) return 100;
  if (a < 13) return 90;
  if (a < 18) return 78;
  if (a > 70) return 74;
  return HEART_RATE_REST;
}

/** Mean pressure at rest by age. Children run lower. */
function restingMap(ageYears: number, illnesses: readonly IllnessId[]): number {
  const a = ageFactor(ageYears);
  let map = MAP_REST_MMHG;
  if (a < 1) map = 55;
  else if (a < 8) map = 68;
  else if (a < 16) map = 80;
  if (illnesses.includes("high-blood-pressure")) map += 15;
  return map;
}

function restingBreaths(ageYears: number): number {
  const a = ageFactor(ageYears);
  if (a < 1) return 34;
  if (a < 5) return 26;
  if (a < 12) return 20;
  return BREATHS_PER_MIN_REST;
}

export function baselineOf(person: Person): Baseline {
  const illnesses = person.illnesses ?? [];
  const age = ageFactor(person.ageYears);
  const child = age < 16;
  const baby = age < 1;
  const weight = clamp(person.weightKg, 3, 200);
  const pregnantWeeks = person.pregnantWeeks ?? 0;
  const pregnantLate = pregnantWeeks >= 20;

  const perKg = child ? BLOOD_ML_PER_KG.child : person.sex === "female" ? BLOOD_ML_PER_KG.female : BLOOD_ML_PER_KG.male;
  const bloodMl = weight * perKg * (pregnantLate ? 1 + PREGNANCY_BLOOD_GAIN * Math.min(1, pregnantWeeks / 36) : 1);

  const heartRate = restingHeartRate(age);
  // A heavy build carries more body than heart, a slight one the other way round.
  const buildSv = person.build === "heavy" ? 0.94 : person.build === "slight" ? 1.04 : 1;
  const strokeVolumeMl = weight * STROKE_VOLUME_ML_PER_KG * buildSv * (child ? 0.8 : 1);
  const cardiacOutputLMin = (strokeVolumeMl * heartRate) / 1000;

  const vo2MlPerSec = (weight * VO2_ML_PER_KG_MIN) / 60;
  // A child's brain takes a far bigger share of the body than a grown-up's.
  const brainShare = baby ? 0.5 : child ? 0.75 : 1;
  const brainVo2MlPerSec = (BRAIN_VO2_ML_PER_MIN * brainShare) / 60;
  const brainFlowLPerSec = (BRAIN_FLOW_ML_PER_MIN * brainShare) / 1000 / 60;

  return {
    person,
    child,
    baby,
    pregnantLate,
    bloodMl,
    cardiacOutputLMin,
    strokeVolumeMl,
    heartRate,
    mapMmHg: restingMap(age, illnesses),
    breathsPerMin: restingBreaths(age),
    tidalMl: weight * TIDAL_ML_PER_KG,
    deadSpaceMl: weight * DEAD_SPACE_ML_PER_KG,
    frcMl: weight * FRC_ML_PER_KG,
    vo2MlPerSec,
    brainVo2MlPerSec,
    brainFlowLPerSec,
    brainStoreMl: brainVo2MlPerSec * BRAIN_STORE_SECONDS,
    bloodO2CapacityMl: (bloodMl / 1000) * O2_ML_PER_L_BLOOD,
    coreTempC: CORE_TEMP_REST,
    glucoseMmol: GLUCOSE_REST,
    illnesses,
  };
}

/** A few people to build scenarios from. Names belong to the folder that shows them. */
export const people = {
  saigonMan: {
    id: "saigon-man",
    ageYears: 54,
    sex: "male",
    weightKg: 68,
    build: "average",
    illnesses: ["high-blood-pressure"],
  },
  saigonWoman: { id: "saigon-woman", ageYears: 31, sex: "female", weightKg: 52, build: "slight", illnesses: [] },
  student: { id: "student", ageYears: 19, sex: "female", weightKg: 55, build: "slight", illnesses: ["known-allergy"] },
  rider: { id: "rider", ageYears: 27, sex: "male", weightKg: 72, build: "average", illnesses: [] },
  grandmother: { id: "grandmother", ageYears: 76, sex: "female", weightKg: 49, build: "slight", illnesses: ["diabetes"] },
  boy: { id: "boy", ageYears: 7, sex: "male", weightKg: 23, build: "average", illnesses: ["asthma"] },
  pregnant: { id: "pregnant", ageYears: 29, sex: "female", weightKg: 70, build: "average", pregnantWeeks: 32, illnesses: [] },
  worker: { id: "worker", ageYears: 41, sex: "male", weightKg: 80, build: "heavy", illnesses: ["epilepsy"] },
} as const satisfies Record<string, Person>;
