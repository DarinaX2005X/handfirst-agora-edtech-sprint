// src/body: a living model of the ill or injured person.
//
//   const sim = new Sim(scenarios["metro-arrest"]);
//   sim.input({ kind: "say", t: 8, say: "call-ambulance", facts: ["place", "breathing"] });
//   sim.input({ kind: "act", t: 20, act: "push-chest", depth: 5.4, release: 1 });
//   sim.runTo(30);
//   const frame = sim.frame();          // what is seen, heard and measured at 30 seconds
//   const recording = sim.recording();  // small enough for the browser
//   const look = review(recording);     // what helped, what was missed, what it cost
//
// Nothing in here draws, speaks, stores or decides what the player should have done.
// README.md beside this file says what is measured, what is simplified and what is
// only plausible.

export { Sim } from "./engine";
export type { SimOptions } from "./engine";
export { DT, ENGINE_VERSION } from "./constants";
export { baselineOf, people } from "./person";
export type { Baseline } from "./person";
export { scenarioList, scenarios } from "./scenarios";
export type { ScenarioId } from "./scenarios";
export { frameAt, framesEvery, nothingDone, packRecording, play, recordingBytes, unpackRecording } from "./record";
export { compare, review } from "./review";
export { Rng } from "./rng";

export type {
  ActInput,
  AedState,
  BodyFrame,
  BreathingKind,
  BreathingOut,
  BleedingOut,
  BurnDepth,
  BurnOut,
  CasualtySpec,
  Change,
  ChangeWhat,
  ComplaintId,
  Comparison,
  Consciousness,
  EmergencySpec,
  Finding,
  FindingId,
  FindingKind,
  FocalOut,
  Handover,
  HandoverId,
  HarmId,
  HelpOut,
  HoldPhase,
  IllnessId,
  Input,
  Inside,
  LipColour,
  Outside,
  Person,
  Posture,
  PulseStrength,
  Recording,
  Review,
  Rhythm,
  RunMetrics,
  SayInput,
  Scenario,
  SceneFrame,
  Sex,
  Side,
  Sign,
  SignId,
  SkinColour,
  Speech,
  Tone,
  WhatIf,
  WhatIfId,
  WoundSite,
} from "./types";
