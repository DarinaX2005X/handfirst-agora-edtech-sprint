// Every number the body model runs on, with the page it came from.
//
// Sources, opened for the earlier version of this project on 23 December 2026
// unless another date is given, and listed again here so that a constant can be
// checked without leaving the file:
//
//   R-BLS   Resuscitation Council UK, Adult Basic Life Support, 2025
//           https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines
//   R-FA    Resuscitation Council UK, First Aid, 2025
//   ERC     European Resuscitation Council, Guidelines 2025 for Everyone (page numbers as printed)
//   IFRC    International First Aid Guidelines 2025 (page numbers)
//   NHS-B   NHS, Burns and scalds, 31 March 2026
//   SJA     St John Ambulance first aid advice, 2025-2026
//   BRC     British Red Cross, learn first aid
//   ARC     American Red Cross, learn first aid and its textbooks
//   ATLS    Advanced Trauma Life Support, 10th edition, classes of haemorrhage
//   Nadler  Nadler, Hidalgo, Bloch 1962, blood volume from height and weight
//   Benumof Benumof, Dagg, Benumof 1997, Anesthesiology 87:979, time to 90 per cent
//           saturation during apnoea with and without preoxygenation
//   Severin Severinghaus 1979, J Appl Physiol 46:599, the oxyhaemoglobin curve as a formula
//   Rossen  Rossen, Kabat, Anderson 1943, Arch Neurol Psychiatry 50:510, consciousness
//           lost 6 to 10 seconds after the blood to the brain is cut off
//   Paradis Paradis et al 1990, JAMA 263:1106, coronary perfusion pressure above
//           15 mmHg before the heart starts again
//   Berg    Berg et al 2001, Circulation 104:2465, perfusion pressure built up over
//           several compressions and lost within seconds of a pause
//   Yanno   Yannopoulos et al 2005, Resuscitation 64:363, leaning on the chest between
//           compressions lowers perfusion pressure
//   Valenz  Valenzuela et al 1997, Circulation 96:3308, the chance of a good outcome
//           falling with every minute of collapse, less steeply when somebody pushes
//   Larsen  Larsen et al 1993, Ann Emerg Med 22:1652, the same decline per minute
//   Res2024 Resuscitation 2024, 709 choking cases in Canada, back blows against
//           abdominal thrusts, odds ratio 0.49 for the thrusts
//   Slama   Slama et al 1990, Arch Intern Med 150:589, 15 g of glucose by mouth raises
//           blood sugar by about 2 mmol/L in 20 minutes
//   Casa    Casa et al 2007, exertional heat stroke, cooling rates by method
//
// The comment beside a constant says which of these it came from. OWN marks a number
// that no source gives and that I chose so the model behaves sensibly; the README for
// this folder lists all of them together.

/** The model takes a step twenty times a second. Everything below is per second. */
export const DT = 0.05;
export const STEPS_PER_SECOND = 20;

/** Bumped when the model changes enough that an old recording would play differently. */
export const ENGINE_VERSION = 1;

// ---------------------------------------------------------------------------
// The body at rest

/** Blood in millilitres for each kilogram. ATLS: 70 for a man, 65 for a woman, 80 for a child. */
export const BLOOD_ML_PER_KG = { male: 70, female: 65, child: 80 } as const; // ATLS, Nadler
/** From about twenty weeks the blood volume is up by nearly half. */
export const PREGNANCY_BLOOD_GAIN = 0.4; // Hytten, quoted in ATLS

/** Oxygen a litre of blood can carry when the haemoglobin is full: 1.34 x 15 g/dL x 10. */
export const O2_ML_PER_L_BLOOD = 201; // standard figure for haemoglobin of 15 g/dL
/** Air that stays in the lungs between breaths, per kilogram. */
export const FRC_ML_PER_KG = 30; // standard estimate, about 2.1 L for 70 kg
/** Oxygen burned at rest, per kilogram each minute (one MET is 3.5). */
export const VO2_ML_PER_KG_MIN = 3.5;
/** The brain burns about 3.5 ml of oxygen per 100 g each minute and weighs about 1.4 kg. */
export const BRAIN_VO2_ML_PER_MIN = 49;
/** Blood through a grown brain: 50 ml per 100 g each minute. */
export const BRAIN_FLOW_ML_PER_MIN = 700;
/** The brain's own oxygen lasts about ten seconds, which is why fainting is so quick. */
export const BRAIN_STORE_SECONDS = 10; // Rossen

export const HEART_RATE_REST = 70;
/** Stroke volume at rest, per kilogram. 70 ml for 70 kg. */
export const STROKE_VOLUME_ML_PER_KG = 1;
export const MAP_REST_MMHG = 90;
export const BREATHS_PER_MIN_REST = 14;
/** Air in one ordinary breath, per kilogram. */
export const TIDAL_ML_PER_KG = 7;
/** The part of each breath that never reaches the air sacs, per kilogram. */
export const DEAD_SPACE_ML_PER_KG = 2.2;

export const CORE_TEMP_REST = 36.8;
export const GLUCOSE_REST = 5.2;

// ---------------------------------------------------------------------------
// Compressions

/** At least 5 cm and no more than 6: both councils say the same. */
export const DEPTH_MIN_CM = 5; // R-BLS, ERC 27, IFRC 160
export const DEPTH_MAX_CM = 6; // R-BLS
/** Below this a compression moves almost no blood. */
export const DEPTH_USELESS_CM = 2; // OWN, as a floor for the curve
export const RATE_MIN_PER_MIN = 100; // R-BLS, ERC 27, IFRC 159
export const RATE_MAX_PER_MIN = 120;

/** The best share of this person's ordinary blood flow that chest compressions reach. */
export const CPR_FLOW_SHARE = 0.35; // Berg, Paradis: a third or so of normal flow
/** Seconds of pushing before the pressure is built up. */
export const CPR_BUILDUP_TAU = 6; // Berg: built over the first ten to fifteen compressions
/** Seconds for it to drain away once the hands stop. */
export const CPR_DECAY_TAU = 1.5; // Berg: lost within seconds of a pause
/** Longer than this between two compressions and the model counts it as a pause. */
export const PAUSE_AFTER_SECONDS = 1.2; // OWN
/** How much of the flow is left when the chest is never let up fully. */
export const LEANING_FLOW_SHARE = 0.45; // Yanno

/** A rescue breath pushes this much air in, if the airway is open. */
export const RESCUE_BREATH_ML = 500; // ERC 28: just until the chest rises

// ---------------------------------------------------------------------------
// The brain

/** The brain starves when the blood through it falls below this share of its own flow. */
export const BRAIN_ISCHEMIA_SHARE = 0.33; // the oxygen taken out at rest is about a third
/** Unconscious when the brain's store falls under this. */
export const BRAIN_OUT_AT = 0.35; // OWN, tuned so that the ten seconds of Rossen come out
/** Consciousness wobbles below this. */
export const BRAIN_FOGGY_AT = 0.72; // OWN
/** A brain that is cold or asleep burns less; unconscious bodies need less oxygen. */
export const BRAIN_VO2_WHEN_OUT = 0.55; // OWN, within the range given for coma

// ---------------------------------------------------------------------------
// Defibrillation

/** Seconds a coarse rhythm takes to fade by a factor of e when nobody pushes. */
export const VF_FADE_TAU = 240; // OWN, shaped from the decline in Valenz and Larsen
/** Good compressions slow that fading to this fraction of its speed. */
export const VF_FADE_WITH_CPR = 0.4; // Valenz: three to four per cent a minute instead of ten
/** Under this the rhythm is no longer worth a shock; the machine says so. */
export const VF_FLAT_AT = 0.15; // OWN
/** The chance that a first shock on a fresh coarse rhythm leaves a rhythm that beats. */
export const SHOCK_BEST_CHANCE = 0.9; // reported first-shock termination with a biphasic machine
/** Seconds a machine spends listening to the heart before it says anything. */
export const AED_ANALYSE_SECONDS = 12; // SJA, R-BLS: it tells you not to touch while it looks
/** It will not listen while anybody is touching the person. */
export const AED_TOUCH_BLOCK_SECONDS = 1; // R-BLS, SJA
/** After a shock that works, the heart pumps weakly for a while. */
export const STUN_RECOVER_TAU = 60; // OWN

// ---------------------------------------------------------------------------
// Bleeding

/** Millilitres a second from the worst wound this model allows. */
export const BLEED_ML_PER_S_MAX = 3.3; // OWN: about 200 ml a minute, a limb artery
/** Firm, still pressure holds back this much. */
export const PRESSURE_BEST = 0.92; // IFRC 256-257, ARC: direct pressure is the first thing
/** A hand that slides about loses most of that. */
export const PRESSURE_MOVEMENT_LOSS = 0.7; // OWN
/** A dressing on its own, hands away. */
export const DRESSING_ALONE = 0.6; // OWN
/** A dressing with a hand on it. */
export const DRESSING_WITH_PRESSURE = 0.95; // OWN
/** Seconds of quiet before the blood begins to clot by itself. */
export const CLOT_SECONDS = 60; // BRC: pressing gives the clot time to form
/** Letting go reopens the wound to this share of what it was. */
export const REBLEED_SHARE = 0.8; // IFRC 257: do not lift the cloth to look

/** Shares of the blood volume at which the body answers differently. ATLS classes. */
export const BLOOD_CLASS_2 = 0.15;
export const BLOOD_CLASS_3 = 0.3;
export const BLOOD_CLASS_4 = 0.4;
/** Below this share of the blood left, the heart cannot fill and stops. */
export const BLOOD_ARREST_AT = 0.5; // OWN

// ---------------------------------------------------------------------------
// Choking

/** The chance one hard blow between the shoulder blades frees the airway. */
export const BLOW_CHANCE = 0.25; // OWN, with Res2024 for why it is the higher of the two
export const BELLY_THRUST_CHANCE = 0.14; // Res2024: odds ratio 0.49 against the blows
export const CHEST_THRUST_CHANCE = 0.1; // Res2024: 0.14 against the blows
/** A compression on somebody who has gone limp can push it out too. */
export const COMPRESSION_CLEAR_CHANCE = 0.05; // R-FA, ERC 58: start CPR, it may shift it
/** A finger in the mouth you cannot see into pushes it further in. */
export const FINGER_SWEEP_HARM = 0.5; // R-FA, IFRC 240: take out only what you can see

// ---------------------------------------------------------------------------
// Burns

/** Cool running water for twenty minutes. */
export const BURN_COOL_TARGET_SECONDS = 1200; // NHS-B, BRC, SJA
/** It still helps up to three hours afterwards. */
export const BURN_COOL_WINDOW_SECONDS = 10800; // NHS-B
/** Burnt skin keeps cooking above this temperature. */
export const BURN_PROGRESS_ABOVE_C = 42; // OWN, from "burned skin holds heat" in IFRC 288
/** Seconds for running water to pull the skin down towards the water's own temperature. */
export const BURN_COOL_TAU = 20; // OWN
/** The same in air alone. */
export const BURN_AIR_TAU = 300; // OWN
/** Ice takes the skin below this and hurts it another way. */
export const COLD_INJURY_BELOW_C = 8; // NHS-B, IFRC 290: cool water, never ice

// ---------------------------------------------------------------------------
// Anaphylaxis, heat, sugar, fainting

/** How low the vessels' resistance falls in a bad allergic reaction. */
export const ANAPHYLAXIS_SVR_FLOOR = 0.45; // OWN, from the collapse the guidelines describe
/** Fluid leaking out of the vessels, millilitres a second at the worst. */
export const ANAPHYLAXIS_LEAK_ML_PER_S = 0.6; // OWN
/** Seconds before an injected pen begins to tell. */
export const PEN_ONSET_SECONDS = 45; // OWN, within the few minutes the leaflets describe
/** Seconds over which it does its work. */
export const PEN_TAU = 120; // OWN
/** Standing or sitting up in a bad reaction empties the heart. */
export const UPRIGHT_SHOCK_PENALTY = 0.6; // R-FA: lie them down, do not stand them up

/** Degrees a minute that shade, water and fanning take off a hot body. */
export const COOLING_C_PER_MIN = 0.08; // Casa: far slower than immersion in cold water
/** Degrees a minute a body in heat stroke gains with nobody helping. */
export const HEAT_RISE_C_PER_MIN = 0.02; // OWN
/** Every degree above normal raises what the body burns by this much. */
export const Q10_PER_C = 0.13; // the usual 13 per cent per degree

/** Millimoles a litre that 15 g of glucose adds, and the minutes it takes. */
export const SUGAR_RISE_MMOL = 2.1; // Slama
export const SUGAR_RISE_MINUTES = 20; // Slama
/** Below this the person cannot think straight; below the second number they are out. */
export const GLUCOSE_CONFUSED = 3; // OWN, the usual clinical thresholds
export const GLUCOSE_DROWSY = 2.2;
export const GLUCOSE_OUT = 1.5;

/** How far the pressure falls in a simple faint, and how fast it comes back lying down. */
export const FAINT_SVR = 0.55; // OWN
export const FAINT_HEART_RATE = 45; // OWN: the vagus slows the heart
export const FAINT_RECOVER_SECONDS = 30; // IFRC, SJA: lying down they come round in under a minute

/** What lying down, lying with the legs up or standing does to the pressure. */
export const POSTURE_MAP = {
  standing: 0.86,
  "bent-forward": 0.9,
  sitting: 0.93,
  sinking: 0.9,
  fallen: 1,
  "lying-back": 1.08,
  "lying-side": 1.06,
  "legs-raised": 1.16,
} as const; // OWN, the direction of each from IFRC 389 and SJA on shock

/** How open the airway of somebody who cannot hold it themselves is, by position. */
export const AIRWAY_BY_POSTURE = {
  "lying-back": 0.45,
  fallen: 0.5,
  sinking: 0.6,
  sitting: 0.75,
  "bent-forward": 0.8,
  standing: 0.8,
  "legs-raised": 0.45,
  "lying-side": 0.95,
} as const; // R-FA, IFRC 152: on their side the tongue and the vomit fall clear
/** A head held tilted back opens it this far, wherever they lie. */
export const TILT_AIRWAY = 0.9; // ERC 27, SJA: tilt the head, lift the chin
