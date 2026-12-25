// Everything the player does, arriving as a stream of events: several in one frame,
// late, repeated or senseless. Nothing in here may throw, and nothing may trust a number.

import {
  BELLY_THRUST_CHANCE,
  BLOW_CHANCE,
  CHEST_THRUST_CHANCE,
  COMPRESSION_CLEAR_CHANCE,
  DEPTH_MAX_CM,
  DEPTH_MIN_CM,
  DEPTH_USELESS_CM,
  FINGER_SWEEP_HARM,
  LEANING_FLOW_SHARE,
  RATE_MAX_PER_MIN,
  RATE_MIN_PER_MIN,
  RESCUE_BREATH_ML,
} from "./constants";
import { clamp, clamp01, finite, plateau, ramp } from "./curves";
import { airwayOpenness } from "./physiology";
import type { Body, Em, Help } from "./state";
import { NEVER_T, addHarm, emBy, wasted } from "./state";
import type { ActId, ActInput, SayInput, Scenario } from "./types";

/** Acts that go on until they are let go of. */
const HELD: ReadonlySet<ActId> = new Set<ActId>([
  "press-wound",
  "cool-burn",
  "hold-head-still",
  "open-airway",
  "cool-body",
  "keep-warm",
  "comfort",
]);

/** Two seconds after the last `hold`, a held act is treated as let go of. */
const HOLD_GRACE = 2;

function touch(body: Body, t: number): void {
  body.hands.lastTouch = t;
  body.hands.cleared = false;
}

/** One try at freeing a blocked airway. */
function tryClear(body: Body, em: Em, chance: number): void {
  if (em.cleared) return;
  const spoiled = body.t < em.spoiledUntil ? FINGER_SWEEP_HARM : 1;
  if (body.rng.chance(clamp01(chance * spoiled))) {
    em.cleared = true;
    em.phase = "cleared";
    em.phaseAge = 0;
  } else if (!em.visible && body.rng.chance(0.15)) {
    // It has moved, and now it can be seen.
    em.visible = true;
  }
}

function choke(body: Body): Em | undefined {
  const em = emBy(body, "choking");
  return em?.started && !em.cleared ? em : undefined;
}

/** A compression: how deep, how often, how well the chest was let up again. */
function compression(body: Body, input: ActInput): void {
  const t = body.t;
  const depth = clamp(finite(input.depth, DEPTH_MIN_CM), 0, 12);
  const release = clamp01(finite(input.release, 1));
  const gap = t - body.hands.lastCompression;
  const measured = gap > 0.1 && gap < 3 ? 60 / gap : finite(input.rate, 110);

  // Too shallow moves nothing; deeper than six centimetres still moves blood but
  // starts breaking things. Too fast and the heart has no time to fill.
  const depthQuality = depth <= DEPTH_MAX_CM ? ramp(depth, DEPTH_USELESS_CM, DEPTH_MIN_CM) : 0.95;
  const rateQuality = plateau(measured, 50, RATE_MIN_PER_MIN, RATE_MAX_PER_MIN, 170, 0.35);
  const releaseQuality = LEANING_FLOW_SHARE + (1 - LEANING_FLOW_SHARE) * release;
  const quality = clamp01(depthQuality * rateQuality * releaseQuality);

  body.hands.lastCompression = t;
  body.hands.lastCompressionQuality = quality;
  touch(body, t);
  body.compressionsAt.push(t);
  body.compressionDepths.push(depth);
  body.compressionReleases.push(release);
  if (body.firstCompressionAt === NEVER_T) body.firstCompressionAt = t;

  if (depth > 6.5 && !body.ribsBroken && body.rng.chance(0.25)) {
    body.ribsBroken = true;
    addHarm(body, "ribs");
  }
  // Pushing on somebody who is awake does nothing but frighten them.
  if (body.arousal > 0.6) wasted(body, "push-chest");

  const stuck = choke(body);
  if (stuck && body.arousal < 0.3) tryClear(body, stuck, COMPRESSION_CLEAR_CHANCE);
}

/** A rescue breath. Breathed-out air still holds about seventeen per cent oxygen. */
function rescueBreath(body: Body): void {
  const open = airwayOpenness(body);
  const volume = RESCUE_BREATH_ML * open * (body.base.child ? 0.5 : 1) * (body.base.baby ? 0.3 : 1);
  const fraction = clamp01(body.lungO2Ml / body.base.frcMl);
  body.lungO2Ml = clamp(body.lungO2Ml + volume * (0.17 - fraction), 0, body.base.frcMl * 0.21);
  touch(body, body.t);
  if (open < 0.3) wasted(body, "rescue-breath");
}

function swallows(body: Body): boolean {
  return body.arousal > 0.6;
}

/** Anything by mouth into somebody who cannot swallow goes into the lungs. */
function intoMouth(body: Body, what: "drink" | "food"): void {
  if (swallows(body)) return;
  body.aspirated = clamp01(body.aspirated + 0.3);
  addHarm(body, what === "drink" ? "breathed-in-drink" : "breathed-in-food");
}

function spineHarm(body: Body, id: "moved-a-hurt-neck" | "helmet-off"): void {
  const em = emBy(body, "spine");
  if (em?.started) addHarm(body, id);
}

export function applyAct(body: Body, help: Help, scenario: Scenario, input: ActInput): void {
  const t = body.t;
  const act = input.act;

  if (HELD.has(act)) {
    const phase = input.phase ?? "start";
    if (phase === "stop") {
      delete body.hands.refresh[act];
    } else {
      if (phase === "hold") body.hands.refresh[act] = t;
      else if (body.hands.refresh[act] === undefined) body.hands.refresh[act] = -1;
    }
  }

  switch (act) {
    // --- before touching -------------------------------------------------
    case "make-safe":
      if (help.madeSafeAt === NEVER_T) help.madeSafeAt = t;
      break;
    case "respond":
      if (body.checks.respondAt === NEVER_T) body.checks.respondAt = t;
      touch(body, t);
      break;
    case "open-airway": {
      const phase = input.phase ?? "start";
      if (phase === "stop") {
        body.hands.tilt = 0;
        body.hands.tiltSince = NEVER_T;
      } else {
        const tilt = clamp01(finite(input.tilt, 1));
        if (body.hands.tilt === 0) body.hands.tiltSince = t;
        body.hands.tilt = tilt;
        touch(body, t);
      }
      break;
    }
    case "check-breathing":
      body.checks.breathingChecks.push(clamp(finite(input.seconds, 0), 0, 60));
      touch(body, t);
      break;

    // --- the heart -------------------------------------------------------
    case "push-chest":
      compression(body, input);
      break;
    case "rescue-breath":
      rescueBreath(body);
      break;

    // --- the airway ------------------------------------------------------
    case "back-blow": {
      const stuck = choke(body);
      touch(body, t);
      if (!stuck) {
        wasted(body, act);
        break;
      }
      tryClear(body, stuck, BLOW_CHANCE * clamp01(finite(input.strength, 1)));
      break;
    }
    case "belly-thrust": {
      const stuck = choke(body);
      touch(body, t);
      if (!stuck) {
        wasted(body, act);
        break;
      }
      if (body.base.baby) {
        // Never on a baby: the liver is right there.
        addHarm(body, "held-down");
        break;
      }
      const reach = body.base.pregnantLate ? 0.2 : 1;
      if (body.base.pregnantLate) addHarm(body, "held-down");
      tryClear(body, stuck, BELLY_THRUST_CHANCE * clamp01(finite(input.strength, 1)) * reach);
      break;
    }
    case "chest-thrust": {
      const stuck = choke(body);
      touch(body, t);
      if (!stuck) {
        wasted(body, act);
        break;
      }
      tryClear(body, stuck, CHEST_THRUST_CHANCE * clamp01(finite(input.strength, 1)));
      break;
    }
    case "look-in-mouth": {
      const stuck = choke(body);
      touch(body, t);
      if (stuck?.visible) tryClear(body, stuck, 0.7);
      else wasted(body, act);
      break;
    }
    case "blind-finger-sweep": {
      const stuck = choke(body);
      touch(body, t);
      addHarm(body, "pushed-object-deeper");
      if (stuck) {
        stuck.spoiledUntil = t + 30;
        stuck.visible = false;
      }
      break;
    }

    // --- blood, skin, cold and heat ---------------------------------------
    case "press-wound": {
      const phase = input.phase ?? "start";
      if (phase === "stop") {
        body.hands.pressing = false;
        body.hands.pressSince = NEVER_T;
      } else {
        if (!body.hands.pressing) body.hands.pressSince = t;
        body.hands.pressing = true;
        body.hands.pressStrength = clamp01(finite(input.strength, 1));
        body.hands.pressMovement = clamp01(finite(input.movement, 0));
        touch(body, t);
      }
      break;
    }
    case "dress-wound": {
      const em = emBy(body, "bleeding");
      touch(body, t);
      if (em?.started) em.dressed = true;
      else wasted(body, act);
      break;
    }
    case "pull-out-object": {
      const em = emBy(body, "bleeding");
      touch(body, t);
      if (em?.started && em.objectInWound) {
        em.objectInWound = false;
        em.bleedShare = Math.min(2, em.bleedShare * 1.8);
        em.clotSeconds = 0;
        addHarm(body, "object-pulled-out");
      } else {
        wasted(body, act);
      }
      break;
    }
    case "cool-burn": {
      const phase = input.phase ?? "start";
      body.hands.cooling = phase !== "stop";
      if (phase !== "stop") touch(body, t);
      if (!emBy(body, "burn")?.started) wasted(body, act);
      break;
    }
    case "cover-burn": {
      const em = emBy(body, "burn");
      touch(body, t);
      if (em?.started) em.covered = true;
      else wasted(body, act);
      break;
    }
    case "ice-on-burn": {
      const em = emBy(body, "burn");
      touch(body, t);
      if (em?.started) em.iced = true;
      addHarm(body, "cold-injury");
      break;
    }
    case "paste-on-burn":
      touch(body, t);
      addHarm(body, "dirt-in-burn");
      break;
    case "take-off-rings":
      touch(body, t);
      if (!emBy(body, "burn")?.started) wasted(body, act);
      break;
    case "cool-body": {
      const phase = input.phase ?? "start";
      body.hands.coolingBody = phase !== "stop";
      if (phase !== "stop") touch(body, t);
      break;
    }
    case "keep-warm": {
      const phase = input.phase ?? "start";
      body.hands.warming = phase !== "stop";
      if (phase !== "stop") touch(body, t);
      break;
    }

    // --- position ---------------------------------------------------------
    case "roll-side":
      touch(body, t);
      if (!body.hands.holdingHead) spineHarm(body, "moved-a-hurt-neck");
      body.posture = "lying-side";
      body.collapsed = true;
      break;
    case "lay-down":
      touch(body, t);
      body.posture = "lying-back";
      body.collapsed = true;
      break;
    case "sit-up": {
      touch(body, t);
      const allergy = emBy(body, "allergy");
      if (allergy?.started && body.svrFactor < 0.7) addHarm(body, "stood-up-in-shock");
      body.posture = "sitting";
      break;
    }
    case "raise-legs":
      touch(body, t);
      body.posture = "legs-raised";
      body.collapsed = true;
      break;
    case "hold-head-still": {
      const phase = input.phase ?? "start";
      body.hands.holdingHead = phase !== "stop";
      if (phase !== "stop") touch(body, t);
      break;
    }
    case "cushion-head":
      touch(body, t);
      break;
    case "clear-space":
      help.crowdClear = true;
      break;

    // --- finding out and helping -------------------------------------------
    case "face-test":
      if (body.checks.faceAt === NEVER_T) body.checks.faceAt = t;
      break;
    case "arms-test":
      if (body.checks.armsAt === NEVER_T) body.checks.armsAt = t;
      break;
    case "speech-test":
      if (body.checks.speechAt === NEVER_T) body.checks.speechAt = t;
      break;
    case "time-it":
      if (body.checks.timeNotedAt === NEVER_T) body.checks.timeNotedAt = t;
      break;
    case "use-pen": {
      const em = emBy(body, "allergy");
      touch(body, t);
      if (em?.started) {
        // A second pen only counts once the first has had its time.
        if (em.penAt === NEVER_T || t - em.penAt > 300) {
          em.penAt = t;
          em.pens += 1;
        }
      } else {
        wasted(body, act);
      }
      break;
    }
    case "give-sugar": {
      const em = emBy(body, "sugar");
      touch(body, t);
      if (!swallows(body)) {
        intoMouth(body, "food");
        break;
      }
      if (em?.started) em.timer = t;
      else wasted(body, act);
      break;
    }
    case "comfort": {
      const phase = input.phase ?? "start";
      body.hands.comforting = phase !== "stop";
      break;
    }

    // --- things people try and should not ------------------------------------
    case "give-water":
      touch(body, t);
      intoMouth(body, "drink");
      if (swallows(body)) wasted(body, act);
      break;
    case "put-in-mouth":
      touch(body, t);
      addHarm(body, "teeth-or-mouth");
      intoMouth(body, "food");
      break;
    case "hold-down":
      touch(body, t);
      addHarm(body, "held-down");
      break;
    case "take-off-helmet":
      touch(body, t);
      addHarm(body, "helmet-off");
      spineHarm(body, "moved-a-hurt-neck");
      break;
    case "move-person":
      touch(body, t);
      spineHarm(body, "moved-a-hurt-neck");
      if (scenario.danger && help.madeSafeAt === NEVER_T) help.madeSafeAt = t;
      break;
    case "slap-or-shake":
      touch(body, t);
      spineHarm(body, "moved-a-hurt-neck");
      break;

    // --- the machine --------------------------------------------------------
    case "aed-on":
    case "aed-pads":
    case "aed-clear":
    case "aed-shock":
      // aed.ts answers these; it needs the whole scene.
      break;
  }
}

/** A held act that nobody is keeping alive any more has been let go of. */
export function expireHolds(body: Body): void {
  const { hands } = body;
  for (const key of Object.keys(hands.refresh) as ActId[]) {
    const last = hands.refresh[key];
    if (last === undefined || last < 0) continue;
    if (body.t - last <= HOLD_GRACE) continue;
    delete hands.refresh[key];
    switch (key) {
      case "press-wound":
        hands.pressing = false;
        break;
      case "cool-burn":
        hands.cooling = false;
        break;
      case "hold-head-still":
        hands.holdingHead = false;
        break;
      case "open-airway":
        hands.tilt = 0;
        break;
      case "cool-body":
        hands.coolingBody = false;
        break;
      case "keep-warm":
        hands.warming = false;
        break;
      case "comfort":
        hands.comforting = false;
        break;
      default:
        break;
    }
  }
}

export function applySay(body: Body, help: Help, scenario: Scenario, input: SayInput): void {
  const t = body.t;
  switch (input.say) {
    case "call-ambulance":
      if (help.calledAt === NEVER_T) {
        help.calledAt = t;
        help.crewArrivesAt = t + Math.max(10, scenario.ambulanceSeconds);
      }
      for (const fact of input.facts ?? []) help.factsTold.add(fact);
      break;
    case "ask-for-aed":
      if (help.aedAskedAt === NEVER_T) {
        help.aedAskedAt = t;
        if (scenario.aedSeconds !== undefined) help.aedArrivesAt = t + Math.max(0, scenario.aedSeconds);
      }
      break;
    case "ask-for-doctor":
      if (help.doctorAskedAt === NEVER_T) {
        help.doctorAskedAt = t;
        if (scenario.doctorSeconds !== undefined) help.doctorTookOverAt = t + Math.max(0, scenario.doctorSeconds);
      }
      break;
    case "ask-for-help":
      help.helpersCalled += 1;
      break;
    case "clear-people":
      help.crowdClear = true;
      break;
    case "ask-what-happened":
      if (body.checks.askedWhatHappenedAt === NEVER_T) body.checks.askedWhatHappenedAt = t;
      break;
    case "ask-patient":
      if (body.checks.askedPatientAt === NEVER_T) body.checks.askedPatientAt = t;
      break;
    case "hand-over":
      if (body.checks.handedOverAt === NEVER_T) body.checks.handedOverAt = t;
      break;
    case "calm-people":
      break;
  }
}
