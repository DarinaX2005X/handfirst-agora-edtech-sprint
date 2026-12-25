// From the state of the body to what can be seen, heard and felt, and to the numbers
// that only the model knows. This file decides nothing; it only looks.

import { clamp01, ramp } from "./curves";
import { airwayOpenness } from "./physiology";
import type { Body, Help } from "./state";
import { emBy } from "./state";
import type {
  BurnOut,
  ComplaintId,
  Consciousness,
  FocalOut,
  Inside,
  LipColour,
  Outside,
  PulseStrength,
  Sign,
  SignId,
  SkinColour,
  Speech,
} from "./types";

function consciousnessOf(arousal: number): Consciousness {
  if (arousal > 0.75) return "awake";
  if (arousal > 0.45) return "confused";
  if (arousal > 0.2) return "drowsy";
  return "unresponsive";
}

function speechOf(body: Body, airway: number): Speech {
  if (body.arousal < 0.2) return "none";
  const stroke = emBy(body, "stroke");
  const strokeSpeech = stroke?.started ? clamp01(stroke.spec.severity * ramp(stroke.age, 0, 60)) : 0;
  if (body.blockage > 0.85 || airway < 0.15) return "none";
  if (body.blockage > 0.4 || body.swelling > 0.5) return "words";
  if (strokeSpeech > 0.75) return "sounds";
  if (strokeSpeech > 0.35 || body.arousal < 0.45) return "words";
  if (body.arousal < 0.7) return "words";
  return "sentences";
}

function skinOf(body: Body): { colour: SkinColour; lips: LipColour; feelsC: number } {
  const volFrac = body.bloodMl / body.base.bloodMl;
  const sat = body.arterialSat;
  const arrested = body.rhythm === "nonshockable" || body.rhythm === "shockable";
  let colour: SkinColour = "normal";
  if (sat < 0.72 || (arrested && body.t - body.arrestAt > 45)) colour = "grey";
  else if (sat < 0.85) colour = "blue";
  else if (volFrac < 0.88 || body.svrFactor < 0.8 || body.glucoseMmol < 3) colour = "pale";
  else if (body.coreTempC > 38.5) colour = "flushed";

  const lips: LipColour = sat < 0.85 ? "blue" : sat < 0.93 ? "pale" : "normal";

  // A hand on the forehead feels the heat of the body, less what the vessels hold back.
  const shut = clamp01((1 - volFrac) * 3 + body.sweat * 0.3);
  const feelsC = body.coreTempC - 1.5 - 4 * shut + (body.coreTempC > 38.5 ? 1.5 : 0);
  return { colour, lips, feelsC };
}

function pulseStrengthOf(body: Body, present: boolean): PulseStrength {
  if (!present) return "none";
  if (body.systolic < 75) return "weak";
  if (body.systolic > 145) return "strong";
  return "normal";
}

function burnOf(body: Body): BurnOut | undefined {
  const em = emBy(body, "burn");
  if (!em?.started) return undefined;
  const base = em.spec.depth ?? "part";
  // A burn that was never cooled goes deeper than it started.
  const depth = em.deepened > 0.5 && base !== "deep" ? (base === "surface" ? "part" : "deep") : base;
  return {
    areaPercent: em.spec.areaPercent ?? 9,
    depth,
    skinTempC: em.skinTempC,
    cooledSeconds: em.cooledSeconds,
    covered: em.covered,
    deepened: em.deepened,
  };
}

function focalOf(body: Body): FocalOut | undefined {
  const em = emBy(body, "stroke");
  if (!em?.started) return undefined;
  const grown = clamp01(em.spec.severity * ramp(em.age, 0, 60));
  return { side: em.side, face: grown, arm: clamp01(grown * 1.1), speech: clamp01(grown * 0.9) };
}

function complaintsOf(body: Body, speech: Speech): ComplaintId[] {
  if (speech === "none" || body.arousal < 0.4) return [];
  const out: ComplaintId[] = [];
  const add = (id: ComplaintId) => {
    if (!out.includes(id)) out.push(id);
  };
  for (const em of body.ems) {
    if (!em.started) continue;
    switch (em.spec.id) {
      case "choking":
        if (!em.cleared) {
          add("something-stuck");
          add("cannot-breathe");
        }
        break;
      case "allergy":
        add("throat-closing");
        add("itching");
        break;
      case "burn":
        add("it-burns");
        break;
      case "bleeding":
        add("pain-here");
        break;
      case "stroke":
        add(em.spec.severity > 0.6 ? "my-head" : "my-arm");
        break;
      case "faint":
        add("feel-faint");
        break;
      case "sugar":
        add("hungry");
        break;
      case "heat":
        add("hot");
        add("thirsty");
        break;
      case "spine":
        add("my-head");
        break;
      case "arrest":
      case "unconscious":
      case "seizure":
        break;
    }
  }
  if (body.pain > 0.5) add("pain-here");
  if (body.fear > 0.5) add("frightened");
  if (body.paco2 > 55) add("cannot-breathe");
  if (body.coreTempC < 35.8) add("cold");
  return out;
}

function signsOf(body: Body, airway: number, speech: Speech, focal: FocalOut | undefined, burn: BurnOut | undefined): Sign[] {
  const out: Sign[] = [];
  const add = (id: SignId, strength: number) => {
    if (strength > 0.12) out.push({ id, strength: clamp01(strength) });
  };
  const sat = body.arterialSat;
  const volFrac = body.bloodMl / body.base.bloodMl;
  const perfusing = body.rhythm === "sinus" || body.rhythm === "fast";

  // Answering and speaking
  if (body.arousal < 0.2) add("no-answer", 1);
  else if (body.arousal < 0.45) add("answers-slowly", 1 - body.arousal);
  else if (body.arousal < 0.72) add("confused-words", 0.8 - body.arousal);
  if (speech === "none" && body.arousal > 0.2) add("cannot-speak", 1);
  if (body.blockage > 0.8 && body.arousal > 0.3) {
    add("holds-throat", 0.8);
    add("silent-cough", 1);
  }

  // Breathing
  switch (body.breathKind) {
    case "gasping":
      add("gasping", 1);
      break;
    case "none":
      add("no-breathing", 1);
      add("chest-not-moving", body.effort < 0.3 ? 1 : 0.3);
      break;
    case "noisy":
      add("noisy-breathing", 1);
      break;
    case "fast":
      add("fast-breathing", ramp(body.breathsPerMin, body.base.breathsPerMin * 1.3, body.base.breathsPerMin * 2.2));
      break;
    case "shallow":
      add("shallow-breathing", 1);
      break;
    case "normal":
      break;
  }
  if (body.bronchospasm > 0.25 && body.breathsPerMin > 0) add("wheeze", body.bronchospasm);
  if (body.tidalMl < body.base.tidalMl * 0.6 && body.breathsPerMin > 0) add("shallow-breathing", 0.6);

  // Colour, sweat, heat
  const skin = skinOf(body);
  if (skin.lips === "blue") add("blue-lips", ramp(0.9 - sat, 0, 0.2));
  if (skin.colour === "pale") add("pale-skin", 0.8);
  if (skin.colour === "grey") add("grey-skin", 1);
  if (skin.colour === "blue") add("blue-lips", 0.8);
  if (skin.colour === "flushed") add("flushed-skin", ramp(body.coreTempC, 38.5, 41));
  if (body.sweat > 0.3) add(skin.feelsC < 33 ? "cold-sweat" : "heavy-sweat", body.sweat);
  if (body.coreTempC > 39.5 && body.sweat < 0.2) add("hot-dry-skin", 1);
  if (body.coreTempC < 36 || body.hands.cooling) add("shivering", ramp(36.4 - body.coreTempC, 0, 1));
  if (body.glucoseMmol < 3.2) add("trembling", ramp(3.2 - body.glucoseMmol, 0, 1.2));

  // Blood
  if (body.bleedMlPerS > 0.1) {
    add("blood-pooling", ramp(body.bloodLostMl, 50, 600));
    if (body.bleedMlPerS > 1.5 && perfusing) add("blood-spurting", 1);
    if (body.hands.pressing || emBy(body, "bleeding")?.dressed) add("soaked-cloth", ramp(body.bloodLostMl, 100, 500));
  }
  const spineEm = emBy(body, "spine");
  if (spineEm?.started && spineEm.spec.severity > 0.6) add("bleeding-from-head", 0.6);

  // Allergy
  if (body.swelling > 0.2) {
    add("swollen-lips", body.swelling);
    add("hives", clamp01(body.swelling * 1.2));
  }

  // One side
  if (focal) {
    add("face-droop", focal.face);
    add("arm-drift", focal.arm);
    if (body.arousal > 0.3) add("slurred-speech", focal.speech);
  }

  // Muscles
  if (body.tone === "stiff") add("stiff-body", 1);
  if (body.tone === "jerking") {
    add("jerking", 1);
    add("froth-at-mouth", 0.6);
  }
  if (body.tone === "limp") add("limp-body", 1);
  if (body.arousal < 0.3) add("eyes-closed", 1);
  else if (body.arousal < 0.6) add("eyes-blank", 0.7);
  if (body.arousal < 0.75 && body.arousal > 0.3 && volFrac < 0.85) add("cannot-stand", 0.8);
  if (body.vomited) add("vomit", 1);

  // Burn
  if (burn) {
    if (burn.depth === "surface") add("red-skin-burn", 1);
    if (burn.depth === "part") add("blisters", 1);
    if (burn.depth === "deep") add("white-leather-skin", 1);
  }
  // Signs an emergency has set and that stay set, such as wet clothes after a fit.
  for (const [id, strength] of body.signs) add(id, strength);
  void airway;
  return out;
}

export function outsideOf(body: Body, help: Help): Outside {
  const airway = airwayOpenness(body);
  const speech = speechOf(body, airway);
  const skin = skinOf(body);
  const focal = focalOf(body);
  const burn = burnOf(body);
  const perfusing = body.rhythm === "sinus" || body.rhythm === "fast";
  const pulsePresent = perfusing && body.mapMmHg > 25;

  const bleedingEm = emBy(body, "bleeding");
  const movedAir = body.tidalMl * airway;
  const kind = body.breathKind;
  const normal =
    kind === "normal" && body.breathsPerMin >= 6 && movedAir > body.base.tidalMl * 0.5 && airway > 0.4 && !body.convulsing;

  // The chest stands out most just after the air is in.
  const rise = Math.sin(Math.PI * Math.min(1, body.breathPhase / 0.45)) * body.effort;
  const chest = clamp01(body.breathsPerMin > 0 ? Math.max(0, rise) * (0.4 + 0.6 * clamp01(movedAir / body.base.tidalMl)) : 0);

  if (help.aedHere && help.aed === "absent") help.aed = "here";

  return {
    consciousness: consciousnessOf(body.arousal),
    answers: body.arousal > 0.45 && speech !== "none",
    understands: body.arousal > 0.6 && body.glucoseMmol > 2.5,
    speech,
    breathing: {
      rate: Math.round(body.breathsPerMin * 10) / 10,
      depth: Math.round((movedAir / body.base.tidalMl) * 100) / 100,
      kind,
      normal,
      phase: body.breathPhase,
      chest,
    },
    pulse: {
      present: pulsePresent,
      rate: pulsePresent ? Math.round(body.heartRate) : 0,
      strength: pulseStrengthOf(body, pulsePresent),
    },
    skin: {
      colour: skin.colour,
      lips: skin.lips,
      sweat: Math.round(body.sweat * 100) / 100,
      feelsC: Math.round(skin.feelsC * 10) / 10,
    },
    pain: Math.round(body.pain * 100) / 100,
    posture: body.posture,
    tone: body.tone,
    bleeding: {
      site: bleedingEm?.started ? bleedingEm.site : undefined,
      mlPerMin: Math.round(body.bleedMlPerS * 60 * 10) / 10,
      totalMl: Math.round(body.bloodLostMl),
      pool: clamp01(ramp(body.bloodLostMl, 20, 900)),
      pressureOn: body.hands.pressing,
      dressed: bleedingEm?.dressed ?? false,
    },
    burn,
    focal,
    says: complaintsOf(body, speech),
    signs: signsOf(body, airway, speech, focal, burn),
  };
}

export function insideOf(body: Body): Inside {
  return {
    oxygen: Math.round(body.arterialSat * 1000) / 1000,
    brainOxygen: Math.round((body.brainO2Ml / body.base.brainStoreMl) * 1000) / 1000,
    bloodMl: Math.round(body.bloodMl),
    bloodFraction: Math.round((body.bloodMl / body.base.bloodMl) * 1000) / 1000,
    mapMmHg: Math.round(body.mapMmHg * 10) / 10,
    systolic: Math.round(body.systolic),
    diastolic: Math.round(body.diastolic),
    rhythm: body.rhythm,
    heartRate: Math.round(body.rhythm === "sinus" || body.rhythm === "fast" ? body.heartRate : 0),
    brainFlow: Math.round(Math.max(0, body.brainFlowShare) * 1000) / 1000,
    brainWithoutOxygenSeconds: Math.round(body.brainWithoutOxygenSeconds * 10) / 10,
    brainWithoutFuelSeconds: Math.round(body.brainWithoutFuelSeconds * 10) / 10,
    coreTempC: Math.round(body.coreTempC * 10) / 10,
    glucoseMmol: Math.round(body.glucoseMmol * 100) / 100,
    airwayOpen: Math.round(airwayOpenness(body) * 1000) / 1000,
    adrenalineGiven: Math.round(body.adrenaline * 100) / 100,
  };
}

/** Which of the signs are showing right now, for telling one frame from the next. */
export function signKeys(outside: Outside): Set<string> {
  return new Set(outside.signs.map((s) => s.id));
}
