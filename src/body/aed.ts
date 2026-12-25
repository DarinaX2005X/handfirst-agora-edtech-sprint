// The defibrillator. It listens to the rhythm the heart really has, it will not
// listen while anybody is touching the person, and a shock works or does not work
// with a chance that falls the longer the blood has stood still.

import { AED_ANALYSE_SECONDS, AED_TOUCH_BLOCK_SECONDS, SHOCK_BEST_CHANCE } from "./constants";
import type { Body, Help } from "./state";
import { NEVER_T } from "./state";
import type { ActInput } from "./types";

const touching = (body: Body): boolean => body.t - body.hands.lastTouch < AED_TOUCH_BLOCK_SECONDS;

function refuse(help: Help, body: Body, reason: "touching" | "not-shockable" | "no-pads" | "off"): void {
  // One complaint a second is plenty; a stream of touches must not fill the log.
  if (body.t - help.lastRefusalAt < 1 && help.aedRefusals.at(-1)?.reason === reason) return;
  help.lastRefusalAt = body.t;
  help.aedRefusals.push({ t: body.t, reason });
}

/** The machine's own clock: arriving, looking at the heart, saying what it found. */
export function stepAed(body: Body, help: Help): void {
  const t = body.t;
  if (!help.aedHere && t >= help.aedArrivesAt) {
    help.aedHere = true;
    if (help.aed === "absent") help.aed = "here";
  }
  if (!help.aedHere) return;

  if (help.aed === "analysing") {
    if (touching(body)) {
      // It stops and says so rather than reading movement as a rhythm.
      refuse(help, body, "touching");
      help.analysingUntil = t + AED_ANALYSE_SECONDS;
      return;
    }
    if (t >= help.analysingUntil) {
      help.aed = body.rhythm === "shockable" ? "shock-advised" : "no-shock";
      help.nextAnalyseAt = t + 120;
    }
    return;
  }

  if ((help.aed === "pads" || help.aed === "no-shock") && t >= help.nextAnalyseAt) {
    help.aed = "analysing";
    help.analysingUntil = t + AED_ANALYSE_SECONDS;
  }
}

export function applyAedAct(body: Body, help: Help, input: ActInput): void {
  const t = body.t;
  switch (input.act) {
    case "aed-on":
      if (!help.aedHere) {
        refuse(help, body, "off");
        break;
      }
      if (help.aedOnAt === NEVER_T) help.aedOnAt = t;
      if (help.aed === "here") help.aed = "on";
      break;

    case "aed-pads":
      if (help.aed === "absent" || help.aed === "here") {
        refuse(help, body, "off");
        break;
      }
      if (help.padsOnAt === NEVER_T) help.padsOnAt = t;
      if (help.aed === "on") {
        help.aed = "analysing";
        help.analysingUntil = t + AED_ANALYSE_SECONDS;
      }
      body.hands.lastTouch = t;
      break;

    case "aed-clear":
      // Everybody lets go. The machine can work now.
      body.hands.pressing = false;
      body.hands.holdingHead = false;
      body.hands.cooling = false;
      body.hands.lastTouch = -999;
      body.hands.cleared = true;
      break;

    case "aed-shock": {
      if (help.aed === "absent" || help.aed === "here") {
        refuse(help, body, "off");
        break;
      }
      if (help.padsOnAt === NEVER_T) {
        refuse(help, body, "no-pads");
        break;
      }
      if (touching(body)) {
        refuse(help, body, "touching");
        break;
      }
      if (help.aed !== "shock-advised") {
        refuse(help, body, "not-shockable");
        break;
      }
      help.aedShocks += 1;
      help.aed = "pads";
      help.nextAnalyseAt = t + 120;

      // The chance that what is left of the rhythm will beat again. The shape of the
      // fall comes from the published decline of good outcomes with every minute of
      // standing blood; the number itself is this model's, not a measured one.
      const chance = SHOCK_BEST_CHANCE * Math.pow(Math.max(0, body.vf), 0.7);
      if (body.rng.chance(chance)) {
        body.rhythm = "sinus";
        body.vf = 0;
        body.stun = 1;
        body.heartRate = body.base.heartRate * 1.3;
        body.hypoxicSeconds = 0;
        body.goodCprSeconds = 0;
      } else if (body.rng.chance(0.25)) {
        body.rhythm = "nonshockable";
        body.vf = 0;
      } else {
        body.vf = Math.max(0, body.vf * 0.8);
      }
      break;
    }

    default:
      break;
  }
}
