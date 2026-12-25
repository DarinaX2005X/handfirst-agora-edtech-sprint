// One step of the body itself: air in, oxygen round, pressure, brain, heat, sugar.
// The emergencies have already said what they are doing to it; this is what the body
// does about it. Every number here has its source beside it in constants.ts.

import {
  AIRWAY_BY_POSTURE,
  BLOOD_ARREST_AT,
  BRAIN_FOGGY_AT,
  BRAIN_OUT_AT,
  BRAIN_VO2_WHEN_OUT,
  CPR_BUILDUP_TAU,
  CPR_DECAY_TAU,
  CPR_FLOW_SHARE,
  O2_ML_PER_L_BLOOD,
  PAUSE_AFTER_SECONDS,
  POSTURE_MAP,
  Q10_PER_C,
  STUN_RECOVER_TAU,
  TILT_AIRWAY,
  UPRIGHT_SHOCK_PENALTY,
  VF_FADE_TAU,
  VF_FADE_WITH_CPR,
  VF_FLAT_AT,
} from "./constants";
import { alveolarPO2, approach, clamp, clamp01, ramp, saturationAt } from "./curves";
import type { Body, Help } from "./state";
import { NEVER_T, addHarm, emBy } from "./state";
import type { BreathingKind, Rhythm } from "./types";

const perfusingRhythm = (r: Rhythm): boolean => r === "sinus" || r === "fast";

/** How open the way into the lungs is right now, 0 shut to 1 wide open. */
export function airwayOpenness(body: Body): number {
  const holdsOwnAirway = body.arousal > 0.35 && !body.convulsing;
  let open = 1;
  if (!holdsOwnAirway) {
    open = AIRWAY_BY_POSTURE[body.posture];
    if (body.hands.tilt > 0 || body.hands.holdingHead) {
      // A held tilt opens it wherever they are lying.
      open = Math.max(open, TILT_AIRWAY * Math.max(body.hands.tilt, body.hands.holdingHead ? 0.6 : 0));
    }
  }
  open *= 1 - clamp01(body.blockage);
  open *= 1 - clamp01(body.swelling);
  open *= 1 - clamp01(body.aspirated);
  return clamp01(open);
}

/** Oxygen the whole body is burning this second. */
function oxygenNeed(body: Body): number {
  const heat = 1 + Q10_PER_C * (body.coreTempC - 36.8);
  const work = body.convulsing ? 2.5 : 1 + 0.3 * body.fear + 0.2 * body.pain;
  return body.base.vo2MlPerSec * Math.max(0.4, heat) * work + body.extraVo2;
}

interface Breath {
  rate: number;
  tidalShare: number;
  effort: number;
  kind: BreathingKind;
}

/** What the brain stem is asking the chest to do. */
function breathingDrive(body: Body, airway: number): Breath {
  const sat = body.arterialSat;
  const co2Drive = ramp(body.paco2, 40, 72);
  const lowOxygenDrive = 1 - ramp(sat, 0.6, 0.92);
  const brainShare = body.brainO2Ml / body.base.brainStoreMl;
  const perfusing = perfusingRhythm(body.rhythm);

  if (body.convulsing) {
    // During a fit the chest works hard and moves almost no air.
    return { rate: 4, tidalShare: 0.25, effort: 1, kind: "noisy" };
  }
  if (body.arousal > 0.25) {
    const rate = body.base.breathsPerMin * (1 + 0.8 * co2Drive + 0.7 * lowOxygenDrive + 0.35 * body.pain + 0.3 * body.fear);
    const tidalShare = 1 + 0.35 * co2Drive + 0.3 * lowOxygenDrive - 0.25 * clamp01(body.bronchospasm);
    const kind: BreathingKind = airway < 0.5 ? "noisy" : rate > body.base.breathsPerMin * 1.5 ? "fast" : "normal";
    return { rate, tidalShare: Math.max(0.3, tidalShare), effort: 1, kind };
  }
  if (brainShare > 0.25 && perfusing) {
    // Out cold but the brain stem is still doing its work.
    const kind: BreathingKind = airway < 0.45 ? "noisy" : "normal";
    return { rate: body.base.breathsPerMin * 0.85, tidalShare: 0.85, effort: 0.8, kind };
  }
  if (!perfusing && body.arrestAt < NEVER_T) {
    // Gasps after the heart stops: a few a minute, fading over the first minutes.
    const since = body.t - body.arrestAt;
    const rate = 6 * Math.exp(-since / 150);
    if (rate < 1.5) return { rate: 0, tidalShare: 0, effort: 0, kind: "none" };
    return { rate, tidalShare: 0.5, effort: 1, kind: "gasping" };
  }
  return { rate: 0, tidalShare: 0, effort: 0, kind: "none" };
}

/** Blood the heart moves this second, litres, and what it does to the pressure. */
function circulate(body: Body, dt: number): void {
  const base = body.base;
  const volFrac = body.bloodMl / base.bloodMl;
  const lost = clamp01(1 - volFrac);

  // The body answers blood loss by squeezing the vessels and speeding the heart,
  // and stops being able to once it has lost about a third (ATLS classes).
  const compensation = clamp01(lost / 0.3);
  const failing = ramp(lost, 0.3, 0.45);
  const svr = body.svrFactor * (1 + 0.45 * compensation * (1 - failing));

  const sat = body.arterialSat;
  // A heart short of oxygen races at first and then slows right down.
  const hypoxicHeart = 0.2 + 0.8 * ramp(sat, 0.28, 0.5);
  let rateFactor =
    1 +
    0.9 * clamp01(lost / 0.4) +
    0.35 * (1 - ramp(sat, 0.6, 0.92)) +
    0.25 * body.pain +
    0.3 * body.fear +
    0.6 * body.adrenaline +
    0.07 * Math.max(0, body.coreTempC - 37) * 4;
  if (body.glucoseMmol < 3.5) rateFactor += 0.3 * ramp(3.5 - body.glucoseMmol, 0, 1.5);
  const target =
    body.hrOverride > 0 ? body.hrOverride : clamp(base.heartRate * rateFactor * hypoxicHeart, 20, base.child ? 220 : 190);
  body.heartRate = approach(body.heartRate, target, 3, dt);

  // Starling: a heart with less in it pushes less out.
  const fill = Math.pow(clamp01((volFrac - 0.5) / 0.45), 1.3);
  const pregnantOnBack = base.pregnantLate && (body.posture === "lying-back" || body.posture === "legs-raised") ? 0.85 : 1;
  body.strokeVolumeMl = base.strokeVolumeMl * fill * (1 - 0.5 * body.stun) * pregnantOnBack;

  const perfusing = perfusingRhythm(body.rhythm);
  const co0 = base.cardiacOutputLMin / 60;
  const pumped = (body.heartRate / 60) * (body.strokeVolumeMl / 1000);
  const compressed = co0 * CPR_FLOW_SHARE * body.buildup;
  body.flowLPerSec = perfusing ? pumped : compressed;

  const posture = POSTURE_MAP[body.posture];
  // Standing up in a reaction this bad empties the heart; the guidelines are blunt about it.
  const uprightDanger =
    body.svrFactor < 0.6 && (body.posture === "standing" || body.posture === "sitting" || body.posture === "bent-forward")
      ? UPRIGHT_SHOCK_PENALTY
      : 1;
  body.mapMmHg = Math.max(0, base.mapMmHg * (body.flowLPerSec / co0) * svr * posture * uprightDanger);

  const pulsePressure = perfusing ? 45 * (body.strokeVolumeMl / base.strokeVolumeMl) : 40 * body.buildup;
  body.systolic = body.mapMmHg + (2 * pulsePressure) / 3;
  body.diastolic = Math.max(0, body.mapMmHg - pulsePressure / 3);
  body.stun = approach(body.stun, 0, STUN_RECOVER_TAU, dt);
}

/** Air in and out, and oxygen between the lungs and the blood. */
function breathe(body: Body, airway: number, dt: number): BreathingKind {
  const base = body.base;
  const drive = breathingDrive(body, airway);
  body.breathsPerMin = approach(body.breathsPerMin, drive.rate, 1.5, dt);
  body.tidalMl = base.tidalMl * drive.tidalShare;
  body.effort = approach(body.effort, drive.effort, 0.5, dt);

  const before = body.breathPhase;
  body.breathPhase = (body.breathPhase + (body.breathsPerMin / 60) * dt) % 1;
  if (body.breathPhase < before) body.breathsTaken += 1;

  const movedPerBreath = Math.max(0, body.tidalMl * airway * (1 - 0.6 * clamp01(body.bronchospasm)) - base.deadSpaceMl);
  const alveolarMlPerSec = (body.breathsPerMin / 60) * movedPerBreath;

  // Carbon dioxide: the store is large, so it climbs about five a minute when nobody breathes.
  const need = oxygenNeed(body);
  const co2Made = need * 0.8 * 1.33;
  const co2Blown = (alveolarMlPerSec * body.paco2) / 713;
  body.paco2 = clamp(body.paco2 + ((co2Made - co2Blown) / (0.7 * base.person.weightKg)) * dt, 10, 160);

  const fractionO2 = clamp01(body.lungO2Ml / base.frcMl);
  const satLeavingLungs = saturationAt(alveolarPO2(fractionO2));
  const capacity = (body.bloodMl / 1000) * O2_ML_PER_L_BLOOD;
  const poolSat = clamp01(body.bloodO2Ml / Math.max(1, capacity));
  const flowShare = body.flowLPerSec / (base.cardiacOutputLMin / 60);

  let uptake = body.flowLPerSec * O2_ML_PER_L_BLOOD * Math.max(0, satLeavingLungs - poolSat);
  uptake = Math.min(uptake, Math.max(0, body.lungO2Ml - base.frcMl * 0.01) / dt);
  body.lungO2Ml = Math.max(0, body.lungO2Ml + (alveolarMlPerSec * (0.21 - fractionO2) - uptake) * dt);

  // Blood that is not moving still gives up some oxygen to the tissue beside it.
  const burned = need * (0.15 + 0.85 * Math.min(1, flowShare * 1.5));
  body.bloodO2Ml = clamp(body.bloodO2Ml + (uptake - burned) * dt, 0, capacity);

  // What a probe on the finger would read: the blood that has just left the lungs,
  // or, when nothing is moving, whatever is still standing in the arteries.
  if (flowShare > 0.02) {
    body.arterialSat = approach(body.arterialSat, satLeavingLungs, clamp(1.5 / flowShare, 1.5, 45), dt);
  } else {
    body.arterialSat = clamp01(body.arterialSat - (burned / Math.max(1, capacity)) * dt);
  }
  return drive.kind;
}

/** Blood and oxygen to the brain, and what is left of the person because of it. */
function brain(body: Body, dt: number): void {
  const base = body.base;
  // Below a mean pressure of about 60 the brain can no longer hold its own flow steady.
  const autoregulated = clamp01((body.mapMmHg - 20) / 40);
  const flowShare = body.flowLPerSec / (base.cardiacOutputLMin / 60);
  body.brainFlowShare = Math.min(autoregulated, flowShare * 2.2);
  const delivery = base.brainFlowLPerSec * body.brainFlowShare * body.arterialSat * O2_ML_PER_L_BLOOD;

  const heat = 1 + Q10_PER_C * (body.coreTempC - 36.8);
  const need =
    base.brainVo2MlPerSec *
    (body.arousal > 0.4 ? 1 : BRAIN_VO2_WHEN_OUT) *
    (body.convulsing ? 2.5 : 1) *
    Math.max(0.5, heat);

  body.brainO2Ml = clamp(body.brainO2Ml + (delivery - need) * dt, 0, base.brainStoreMl);
  if (delivery < need) body.brainWithoutOxygenSeconds += dt;
  if (body.glucoseMmol < 2) body.brainWithoutFuelSeconds += dt;

  const store = body.brainO2Ml / base.brainStoreMl;
  const fromOxygen = ramp(store, BRAIN_OUT_AT, BRAIN_FOGGY_AT);
  const fromSugar = ramp(body.glucoseMmol, 1.5, 3);
  // A brain that has been starved for a long time does not come straight back.
  const afterStarving = 1 - 0.9 * ramp(body.brainWithoutOxygenSeconds, 45, 240);
  const target = Math.min(fromOxygen, fromSugar, body.arousalCap, Math.max(afterStarving, fromOxygen * 0.1));
  body.arousal = approach(body.arousal, target, target < body.arousal ? 0.5 : 3, dt);
}

/** When the rhythm changes by itself: starved of oxygen, emptied of blood, fading, coming back. */
function rhythmChanges(body: Body, dt: number): void {
  const perfusing = perfusingRhythm(body.rhythm);
  const volFrac = body.bloodMl / body.base.bloodMl;

  if (perfusing) {
    if (body.arterialSat < 0.32) body.hypoxicSeconds += dt;
    else body.hypoxicSeconds = Math.max(0, body.hypoxicSeconds - dt * 0.5);
    // A heart starved of oxygen or emptied of blood stops without ever being shockable.
    if (body.hypoxicSeconds > 10 || volFrac < BLOOD_ARREST_AT) {
      body.rhythm = "nonshockable";
      body.arrestAt = Math.min(body.arrestAt, body.t);
      body.vf = 0;
    } else if (body.heartRate > 150 && body.rhythm === "sinus") {
      body.rhythm = "fast";
    } else if (body.heartRate <= 140 && body.rhythm === "fast") {
      body.rhythm = "sinus";
    }
    return;
  }

  const pushing = body.t - body.hands.lastCompression < PAUSE_AFTER_SECONDS;
  if (body.rhythm === "shockable") {
    // A rhythm worth shocking grows fainter by the minute, and more slowly while
    // somebody is pushing on the chest.
    const fade = pushing ? VF_FADE_WITH_CPR : 1;
    body.vf = Math.max(0, body.vf - (body.vf / VF_FADE_TAU) * fade * dt);
    if (body.vf < VF_FLAT_AT) {
      body.rhythm = "nonshockable";
      body.vf = 0;
    }
  }

  // A heart that stopped because it ran out of air can start again once the air is back
  // and the blood is moving. How likely that is, nobody has measured; this is plausible only.
  if (body.rhythm === "nonshockable" && volFrac > BLOOD_ARREST_AT + 0.05) {
    const good = body.buildup > 0.6 && body.arterialSat > 0.8 && body.blockage < 0.2;
    if (good) {
      body.goodCprSeconds += dt;
      if (body.goodCprSeconds > 30 && body.rng.chance(0.0005 * (dt / 0.05))) {
        body.rhythm = "sinus";
        body.stun = 1;
        body.heartRate = body.base.heartRate * 1.3;
        body.hypoxicSeconds = 0;
      }
    } else {
      body.goodCprSeconds = Math.max(0, body.goodCprSeconds - dt);
    }
  }
}

/** Heat, sugar, sweat, fear: the slow things. */
function slowThings(body: Body, dt: number): void {
  if (body.hands.coolingBody) {
    body.coreTempC -= (0.08 / 60) * dt;
    // A child cooled all over, or anybody cooled for too long, gets cold instead.
    if (body.coreTempC < 35.5 && (body.harm["chilled-whole-body"] ?? 0) === 0) addHarm(body, "chilled-whole-body");
  }
  if (body.hands.warming && body.coreTempC < 36.8) body.coreTempC += (0.04 / 60) * dt;
  body.coreTempC = clamp(body.coreTempC, 28, 43.5);

  const sweatWanted = clamp01(
    0.8 * ramp(body.coreTempC, 37.2, 39.5) +
      0.7 * ramp(1 - body.bloodMl / body.base.bloodMl, 0.1, 0.3) +
      0.8 * ramp(3.5 - body.glucoseMmol, 0, 1.5) +
      0.5 * body.fear +
      0.6 * body.adrenaline,
  );
  body.sweat = approach(body.sweat, Math.min(sweatWanted, body.sweatCap), 20, dt);

  body.adrenaline = approach(body.adrenaline, 0, 300, dt);
  const fearWanted = body.arousal < 0.3 ? 0 : clamp01(0.6 * body.pain + (body.blockage > 0.4 ? 0.9 : 0) - (body.hands.comforting ? 0.4 : 0));
  body.fear = approach(body.fear, fearWanted, 12, dt);
}

/** Standing up is work. When the brain goes quiet the body goes down. */
function postureAndTone(body: Body, dt: number): void {
  const upright = body.posture === "standing" || body.posture === "bent-forward" || body.posture === "sitting";
  if (body.arousal < 0.5 && upright) {
    body.posture = "sinking";
    body.sinkSince = body.t;
    body.collapsed = false;
  }
  if (body.posture === "sinking") {
    // It takes about a second to go from sinking to the ground.
    if (body.arousal >= 0.6) body.posture = "standing";
    else if (body.t - body.sinkSince >= 1) {
      body.collapsed = true;
      body.posture = "fallen";
    }
  }
  if (body.toneOverride) {
    body.tone = body.toneOverride;
  } else if (body.arousal < 0.25) {
    body.tone = "limp";
  } else if (body.arousal < 0.6) {
    body.tone = "weak";
  } else if (body.pain > 0.5 || body.blockage > 0.4) {
    body.tone = "tense";
  } else {
    body.tone = "normal";
  }
  void dt;
}

/** The pressure a run of compressions builds, and what it costs to stop. */
function compressionBuildup(body: Body, dt: number): void {
  const since = body.t - body.hands.lastCompression;
  if (since < PAUSE_AFTER_SECONDS) {
    body.buildup = approach(body.buildup, body.hands.lastCompressionQuality, CPR_BUILDUP_TAU, dt);
  } else {
    body.buildup = approach(body.buildup, 0, CPR_DECAY_TAU, dt);
  }
}

/** Everything above, once, in the order the body itself works in. */
export function integrate(body: Body, help: Help, dt: number): BreathingKind {
  void help;
  compressionBuildup(body, dt);

  // Blood out of the body, and plasma out of the vessels.
  if (body.bleedMlPerS > 0) {
    const out = Math.min(body.bleedMlPerS * dt, body.bloodMl);
    body.bloodMl -= out;
    body.bloodLostMl += out;
    body.bloodO2Ml = Math.max(0, body.bloodO2Ml - (out / 1000) * O2_ML_PER_L_BLOOD * body.arterialSat);
  }
  if (body.leakMlPerS > 0) {
    const out = Math.min(body.leakMlPerS * dt, body.bloodMl * 0.5);
    body.bloodMl -= out;
  }

  const airway = airwayOpenness(body);
  if (airway < 0.25) body.airwayShutSeconds += dt;

  circulate(body, dt);
  const kind = breathe(body, airway, dt);
  brain(body, dt);
  rhythmChanges(body, dt);
  slowThings(body, dt);
  postureAndTone(body, dt);

  if (body.hands.pressing) body.pressureSeconds += dt;
  if (body.t - body.hands.lastTouch < 1) body.handsOnSeconds += dt;

  const bleeding = emBy(body, "bleeding");
  if (bleeding?.started && body.bleedMlPerS > 0.2 && !body.hands.pressing) body.pressureOffSecondsWhileBleeding += dt;
  if (body.hands.cooling) body.coolingSeconds += dt;

  return kind;
}
