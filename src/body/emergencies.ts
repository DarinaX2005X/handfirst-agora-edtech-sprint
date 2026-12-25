// What each emergency does to the body, every step, for as long as it lasts.
// A driver only ever says what it is doing to the airway, the blood, the vessels,
// the muscles or the heat. What comes of that is physiology.ts's business, which is
// why one emergency can turn into another without a single line saying that it should.

import {
  ANAPHYLAXIS_LEAK_ML_PER_S,
  ANAPHYLAXIS_SVR_FLOOR,
  BLEED_ML_PER_S_MAX,
  BURN_COOL_TAU,
  BURN_COOL_WINDOW_SECONDS,
  BURN_AIR_TAU,
  BURN_PROGRESS_ABOVE_C,
  CLOT_SECONDS,
  COLD_INJURY_BELOW_C,
  DRESSING_ALONE,
  DRESSING_WITH_PRESSURE,
  FAINT_HEART_RATE,
  FAINT_RECOVER_SECONDS,
  FAINT_SVR,
  GLUCOSE_OUT,
  HEAT_RISE_C_PER_MIN,
  PEN_ONSET_SECONDS,
  PEN_TAU,
  PRESSURE_BEST,
  PRESSURE_MOVEMENT_LOSS,
  REBLEED_SHARE,
  SUGAR_RISE_MINUTES,
  SUGAR_RISE_MMOL,
} from "./constants";
import { approach, clamp, clamp01, ramp } from "./curves";
import type { Body, Em, Help } from "./state";
import { NEVER_T, addHarm } from "./state";
import type { WoundSite } from "./types";

/** How fast a wound in each place bleeds, against the worst this model allows. */
const SITE_FLOW: Record<WoundSite, number> = {
  neck: 1.2,
  leg: 1,
  belly: 0.9,
  arm: 0.8,
  chest: 0.85,
  head: 0.5,
  hand: 0.4,
};

interface Insults {
  pain: number;
}

function setPhase(em: Em, phase: string): void {
  if (em.phase !== phase) {
    em.phase = phase;
    em.phaseAge = 0;
  }
}

function start(body: Body, em: Em): void {
  em.started = true;
  em.age = 0;
  const s = clamp01(em.spec.severity);
  switch (em.spec.id) {
    case "arrest":
      // A heart that stops in the street is usually still worth a shock at first.
      body.rhythm = "shockable";
      body.vf = clamp01(1 - 0.4 * s);
      body.arrestAt = Math.min(body.arrestAt, body.t);
      setPhase(em, "arrest");
      break;
    case "choking":
      setPhase(em, em.spec.complete === false ? "partial" : "complete");
      break;
    case "heat":
      body.coreTempC = clamp(39.5 + 2 * s, 37, 43);
      setPhase(em, "hot");
      break;
    case "sugar":
      body.glucoseMmol = clamp(3.2 - 1.6 * s, 0.8, 5);
      setPhase(em, "low");
      break;
    case "faint":
      setPhase(em, "going");
      break;
    case "seizure":
      setPhase(em, "tonic");
      break;
    case "unconscious":
      setPhase(em, "out");
      body.vomitAt = body.t + body.rng.between(60, 300);
      break;
    case "stroke":
      setPhase(em, "stroke");
      if (s > 0.5) body.vomitAt = Math.min(body.vomitAt, body.t + body.rng.between(60, 240));
      break;
    default:
      setPhase(em, em.spec.id);
      break;
  }
}

// ---------------------------------------------------------------------------

function choking(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  if (em.cleared) {
    // A throat that has been cleared is sore and a little swollen for a while.
    body.blockage += 0.15 * Math.max(0, 1 - em.phaseAge / 60);
    into.pain += 0.25 * Math.max(0, 1 - em.phaseAge / 120);
    return;
  }
  const complete = em.spec.complete !== false;
  body.blockage += complete ? 1 : clamp01(0.5 + 0.4 * s);
  into.pain += 0.35;
  if (body.arousal < 0.3) setPhase(em, "limp");
  void dt;
}

function bleeding(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  const thinner = body.base.illnesses.includes("blood-thinner");
  const base = BLEED_ML_PER_S_MAX * s * SITE_FLOW[em.site] * (thinner ? 1.3 : 1);

  const hands = body.hands;
  let held = 0;
  if (hands.pressing) {
    held = PRESSURE_BEST * clamp01(hands.pressStrength) * (1 - PRESSURE_MOVEMENT_LOSS * clamp01(hands.pressMovement));
  }
  if (em.dressed) held = Math.max(held, hands.pressing ? DRESSING_WITH_PRESSURE : DRESSING_ALONE);
  if (em.objectInWound && hands.pressing) {
    // Pressing straight onto something stuck in a wound does less and hurts more.
    held *= 0.6;
    into.pain += 0.2;
  }

  const flowing = base * em.bleedShare * (1 - held);
  body.bleedMlPerS += flowing;

  // Quiet, steady pressure gives a clot time to form; a hand that comes away undoes it.
  if (flowing < 0.15 && !thinner) {
    em.clotSeconds += dt;
    if (em.clotSeconds > CLOT_SECONDS) em.bleedShare = approach(em.bleedShare, 0.35, 120, dt);
  } else if (em.clotSeconds > CLOT_SECONDS && !hands.pressing && !em.dressed) {
    em.clotSeconds = 0;
    em.bleedShare = Math.min(1, em.bleedShare / REBLEED_SHARE);
    addHarm(body, "pressure-let-go");
  }

  into.pain += 0.3 + 0.3 * s;
}

function burn(body: Body, em: Em, into: Insults, dt: number): void {
  const area = clamp(em.spec.areaPercent ?? 9, 0.5, 90);
  const deep = em.spec.depth ?? "part";
  const hands = body.hands;

  // Running water carries the heat away; air alone hardly does.
  const target = em.iced ? 2 : hands.cooling ? 20 : 30;
  const tau = hands.cooling || em.iced ? BURN_COOL_TAU : BURN_AIR_TAU;
  em.skinTempC = approach(em.skinTempC, target, tau, dt);

  if (hands.cooling && em.age < BURN_COOL_WINDOW_SECONDS) em.cooledSeconds += dt;
  if (em.skinTempC < COLD_INJURY_BELOW_C && (body.harm["cold-injury"] ?? 0) === 0) addHarm(body, "cold-injury");

  // Burnt skin holds its heat, so the burn keeps going deeper until it is cooled.
  if (em.skinTempC > BURN_PROGRESS_ABOVE_C) {
    em.deepened = clamp01(em.deepened + dt / 1800);
  }

  // A big burn leaks fluid out of the vessels for hours. Over one run it is small.
  if (area > 10) body.leakMlPerS += (area - 10) * 0.02;

  const depthPain = deep === "deep" ? 0.55 : deep === "part" ? 0.9 : 0.6;
  into.pain += clamp01(depthPain * (0.4 + area / 40)) * (hands.cooling ? 0.55 : 1);

  // Twenty minutes of water on a child, or on a large burn, cools the whole body too.
  if (hands.cooling && (area > 15 || body.base.child)) body.coreTempC -= (0.02 / 60) * dt;
}

function stroke(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  // A big stroke makes somebody drowsy over the first minutes, and the airway is then at risk.
  body.arousalCap = Math.min(body.arousalCap, 1 - 0.5 * s * ramp(em.age, 30, 420));
  into.pain += 0.2 * s;
  void dt;
}

function seizure(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  const clonicEnds = 15 + 30 + 60 * s;
  if (em.age < 15) {
    setPhase(em, "tonic");
    body.convulsing = true;
    body.toneOverride = "stiff";
    body.arousalCap = 0;
  } else if (em.age < clonicEnds) {
    setPhase(em, "clonic");
    body.convulsing = true;
    body.toneOverride = "jerking";
    body.arousalCap = 0;
    // A long fit empties the bladder; the helper has to see that and not be put off by it.
    if (em.phaseAge > 20 && !body.signs.has("wet-clothes") && body.rng.chance(0.002)) body.signs.set("wet-clothes", 1);
  } else if (s > 0.8) {
    // The fit stops and the breathing does not come back on its own: the tongue and
    // the secretions are in the way until somebody opens the airway.
    setPhase(em, "not-breathing");
    body.arousalCap = 0;
    body.blockage += 0.85;
  } else {
    setPhase(em, "sleeping");
    // Deeply asleep at first, coming back over the next several minutes.
    body.arousalCap = Math.min(body.arousalCap, 0.08 + 0.5 * ramp(em.phaseAge, 60, 420));
  }
  into.pain += 0.15;
  void dt;
}

function faint(body: Body, em: Em, into: Insults, dt: number): void {
  const lying =
    body.posture === "fallen" || body.posture === "lying-back" || body.posture === "lying-side" || body.posture === "legs-raised";
  if (em.phase === "going" || em.phase === "down") {
    body.svrFactor *= FAINT_SVR;
    body.hrOverride = FAINT_HEART_RATE * (body.base.child ? 1.4 : 1);
    body.arousalCap = Math.min(body.arousalCap, 0.15);
    if (lying) {
      setPhase(em, "down");
      em.timer += dt;
      if (em.timer > FAINT_RECOVER_SECONDS) setPhase(em, "coming-round");
    } else {
      // Held upright, the blood cannot get back to the heart and they stay out.
      em.timer = 0;
    }
  } else if (em.phase === "coming-round") {
    body.svrFactor *= 0.9;
    body.arousalCap = Math.min(body.arousalCap, 0.55 + 0.45 * ramp(em.phaseAge, 0, 40));
    if (!lying && em.phaseAge < 60) {
      // Up too soon and they go down again.
      setPhase(em, "going");
      em.timer = 0;
    } else if (em.phaseAge > 120) {
      setPhase(em, "over");
    }
  }
  into.pain += 0.05;
}

function allergy(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  // A reaction builds over one to three minutes and then holds.
  let strength = s * ramp(em.age, 0, 60 + 120 * (1 - s));

  if (em.penAt < NEVER_T) {
    const since = body.t - em.penAt - PEN_ONSET_SECONDS;
    const working = ramp(since, 0, PEN_TAU) * (em.pens > 1 ? 1 : 0.85);
    strength *= 1 - 0.85 * working;
    body.adrenaline = Math.max(body.adrenaline, working * 0.8);
  }

  body.swelling += 0.75 * strength;
  body.bronchospasm += 0.6 * strength * (body.base.illnesses.includes("asthma") ? 1.3 : 1);
  body.svrFactor *= 1 - (1 - ANAPHYLAXIS_SVR_FLOOR) * strength;
  body.leakMlPerS += ANAPHYLAXIS_LEAK_ML_PER_S * strength;
  into.pain += 0.3 * strength;
  if (strength > 0.4) setPhase(em, "bad");
  void dt;
}

function unconscious(body: Body, em: Em, into: Insults, dt: number): void {
  body.arousalCap = 0;
  // Spit and secretions gather in the throat of somebody who cannot swallow.
  body.blockage += 0.2 * ramp(em.age, 30, 240);
  into.pain += 0;
  void dt;
}

function spine(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  body.arousalCap = Math.min(body.arousalCap, 1 - 0.6 * s);
  if (s > 0.6) body.bleedMlPerS += 0.1 * s; // a scalp wound bleeds, and looks worse than it is
  into.pain += 0.5 * s;
  void dt;
}

function heat(body: Body, em: Em, into: Insults, dt: number): void {
  const s = clamp01(em.spec.severity);
  if (!body.hands.coolingBody) body.coreTempC += (HEAT_RISE_C_PER_MIN / 60) * dt;
  body.arousalCap = Math.min(body.arousalCap, 1 - 0.85 * ramp(body.coreTempC, 39.5, 41.8));
  body.svrFactor *= 1 - 0.25 * ramp(body.coreTempC, 39, 41.5);
  // In the worst heat stroke the skin stops sweating and goes hot and dry.
  if (s > 0.7) body.sweatCap = Math.min(body.sweatCap, 0.15);
  into.pain += 0.25;
  void em;
}

function sugar(body: Body, em: Em, into: Insults, dt: number): void {
  body.glucoseMmol -= (0.04 / 60) * dt;
  if (em.timer > 0) {
    const since = body.t - em.timer;
    if (since >= 0 && since < SUGAR_RISE_MINUTES * 60) {
      body.glucoseMmol += (SUGAR_RISE_MMOL / (SUGAR_RISE_MINUTES * 60)) * dt;
    }
  }
  body.glucoseMmol = clamp(body.glucoseMmol, 0.6, 20);
  if (body.glucoseMmol < GLUCOSE_OUT * 0.8 && body.rng.chance(0.00004)) {
    // Sugar low enough for long enough can end in a fit.
    body.convulsing = true;
    body.toneOverride = "jerking";
  }
  into.pain += 0.1;
}

// ---------------------------------------------------------------------------

/** Vomit: it has to go somewhere, and where depends on how they are lying. */
function vomit(body: Body): void {
  body.vomited = true;
  const onSide = body.posture === "lying-side";
  if (!onSide && body.arousal <= 0.6) {
    // On their back it goes down into the lungs instead of out onto the ground.
    body.aspirated = clamp01(body.aspirated + 0.35);
    addHarm(body, "breathed-in-food");
  }
}

/** Every emergency in this body, once. Call it before physiology. */
export function driveEmergencies(body: Body, help: Help, dt: number): void {
  body.blockage = 0;
  body.swelling = 0;
  body.bronchospasm = 0;
  body.bleedMlPerS = 0;
  body.leakMlPerS = 0;
  body.svrFactor = 1;
  body.extraVo2 = 0;
  body.convulsing = false;
  body.arousalCap = 1;
  body.hrOverride = -1;
  body.toneOverride = null;
  body.sweatCap = 1;
  // What went into the lungs stays there, and only slowly settles.
  body.aspirated = Math.max(0, body.aspirated - dt / 1200);

  const into: Insults = { pain: 0 };

  for (const em of body.ems) {
    if (!em.started) {
      if (body.t + 1e-9 >= em.spec.onset) start(body, em);
      else continue;
    } else {
      em.age += dt;
      em.phaseAge += dt;
    }
    switch (em.spec.id) {
      case "choking":
        choking(body, em, into, dt);
        break;
      case "bleeding":
        bleeding(body, em, into, dt);
        break;
      case "burn":
        burn(body, em, into, dt);
        break;
      case "stroke":
        stroke(body, em, into, dt);
        break;
      case "seizure":
        seizure(body, em, into, dt);
        break;
      case "faint":
        faint(body, em, into, dt);
        break;
      case "allergy":
        allergy(body, em, into, dt);
        break;
      case "unconscious":
        unconscious(body, em, into, dt);
        break;
      case "spine":
        spine(body, em, into, dt);
        break;
      case "heat":
        heat(body, em, into, dt);
        break;
      case "sugar":
        sugar(body, em, into, dt);
        break;
      case "arrest":
        break;
    }
  }

  if (!body.vomited && body.t >= body.vomitAt) vomit(body);

  // Pain is felt by somebody who is awake enough to feel it.
  const feltPain = clamp01(into.pain) * clamp01(body.arousal * 1.4);
  body.pain = approach(body.pain, feltPain, 3, dt);

  void help;
}

/** Severe bleeding, a fit or a reaction can leave the heart with nothing to pump.
 *  That is handled in physiology.ts, so that nothing here has to know about it. */
export const emergencyNotes = "see README.md in this folder";
