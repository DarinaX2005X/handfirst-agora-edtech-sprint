// A run kept as the scene it started from and the acts that arrived, nothing else.
// Everything else can be worked out again, because the same seed and the same acts
// always give the same run. Eight minutes of compressions come to about ten kilobytes.

import { Sim } from "./engine";
import type { SimOptions } from "./engine";
import { ENGINE_VERSION } from "./constants";
import type { ActId, ActInput, FactId, Input, Recording, SayId, SceneFrame, Scenario } from "./types";

/** The order of these three lists is part of the file format. Add to the end, never
 *  in the middle, or old recordings will play as something else. */
const ACTS: readonly ActId[] = [
  "make-safe",
  "respond",
  "open-airway",
  "check-breathing",
  "push-chest",
  "rescue-breath",
  "aed-on",
  "aed-pads",
  "aed-clear",
  "aed-shock",
  "back-blow",
  "belly-thrust",
  "chest-thrust",
  "look-in-mouth",
  "press-wound",
  "dress-wound",
  "cool-burn",
  "cover-burn",
  "take-off-rings",
  "cool-body",
  "keep-warm",
  "roll-side",
  "lay-down",
  "sit-up",
  "raise-legs",
  "hold-head-still",
  "cushion-head",
  "clear-space",
  "face-test",
  "arms-test",
  "speech-test",
  "time-it",
  "use-pen",
  "give-sugar",
  "comfort",
  "give-water",
  "put-in-mouth",
  "hold-down",
  "take-off-helmet",
  "pull-out-object",
  "paste-on-burn",
  "ice-on-burn",
  "blind-finger-sweep",
  "move-person",
  "slap-or-shake",
];

const SAYS: readonly SayId[] = [
  "call-ambulance",
  "ask-for-doctor",
  "ask-for-aed",
  "ask-for-help",
  "ask-what-happened",
  "ask-patient",
  "calm-people",
  "clear-people",
  "hand-over",
];

const FACTS: readonly FactId[] = [
  "place",
  "what-happened",
  "how-many",
  "age",
  "awake",
  "breathing",
  "bleeding",
  "danger",
  "phone",
];

const SAY_BASE = 100;
const WHO_STEP = 1000;

/** An act, packed: time since the last event, what it was, and its numbers. */
type PackedEvent = number[];

interface PackedRecording {
  readonly v: number;
  readonly s: Scenario;
  readonly e: readonly PackedEvent[];
  readonly end: number;
}

const cs = (seconds: number) => Math.round(seconds * 100);
const unCs = (hundredths: number) => hundredths / 100;

function trim(values: number[]): number[] {
  const out = [...values];
  while (out.length > 0 && out[out.length - 1] === -1) out.pop();
  return out;
}

const phaseCode = { start: 0, hold: 1, stop: 2 } as const;
const phaseName = ["start", "hold", "stop"] as const;

/** Small enough to keep a dozen runs in a browser's own store. */
export function packRecording(recording: Recording): string {
  const events: PackedEvent[] = [];
  let last = 0;
  for (const input of recording.inputs) {
    const who = input.who ?? 0;
    const delta = cs(input.t) - last;
    last = cs(input.t);
    if (input.kind === "say") {
      const code = SAYS.indexOf(input.say);
      if (code < 0) continue;
      let mask = 0;
      for (const fact of input.facts ?? []) {
        const bit = FACTS.indexOf(fact);
        if (bit >= 0) mask |= 1 << bit;
      }
      events.push(trim([delta, SAY_BASE + code + who * WHO_STEP, mask === 0 ? -1 : mask]));
      continue;
    }
    const code = ACTS.indexOf(input.act);
    if (code < 0) continue;
    const params = trim([
      input.depth === undefined ? -1 : Math.round(input.depth * 10),
      input.release === undefined ? -1 : Math.round(input.release * 100),
      input.strength === undefined ? -1 : Math.round(input.strength * 100),
      input.movement === undefined ? -1 : Math.round(input.movement * 100),
      input.tilt === undefined ? -1 : Math.round(input.tilt * 100),
      input.seconds === undefined ? -1 : Math.round(input.seconds * 10),
      input.phase === undefined ? -1 : phaseCode[input.phase],
    ]);
    events.push([delta, code + who * WHO_STEP, ...params]);
  }
  const packed: PackedRecording = { v: recording.engine, s: recording.scenario, e: events, end: cs(recording.endedAt) };
  return JSON.stringify(packed);
}

export function unpackRecording(text: string): Recording {
  const packed = JSON.parse(text) as PackedRecording;
  const inputs: Input[] = [];
  let at = 0;
  for (const event of packed.e) {
    const [delta = 0, codeRaw = 0, ...params] = event;
    at += delta;
    const t = unCs(at);
    const who = Math.floor(codeRaw / WHO_STEP);
    const code = codeRaw % WHO_STEP;
    if (code >= SAY_BASE) {
      const say = SAYS[code - SAY_BASE];
      if (!say) continue;
      const mask = params[0] ?? -1;
      const facts: FactId[] = [];
      if (mask > 0) FACTS.forEach((fact, bit) => ((mask >> bit) & 1 ? facts.push(fact) : undefined));
      inputs.push(facts.length > 0 ? { kind: "say", t, who, say, facts } : { kind: "say", t, who, say });
      continue;
    }
    const act = ACTS[code];
    if (!act) continue;
    const [depth = -1, release = -1, strength = -1, movement = -1, tilt = -1, seconds = -1, phase = -1] = params;
    const input: ActInput = {
      kind: "act",
      t,
      who,
      act,
      ...(depth >= 0 ? { depth: depth / 10 } : {}),
      ...(release >= 0 ? { release: release / 100 } : {}),
      ...(strength >= 0 ? { strength: strength / 100 } : {}),
      ...(movement >= 0 ? { movement: movement / 100 } : {}),
      ...(tilt >= 0 ? { tilt: tilt / 100 } : {}),
      ...(seconds >= 0 ? { seconds: seconds / 10 } : {}),
      ...(phase >= 0 ? { phase: phaseName[phase] ?? "start" } : {}),
    };
    inputs.push(input);
  }
  return { engine: packed.v, scenario: packed.s, inputs, endedAt: unCs(packed.end) };
}

export function recordingBytes(recording: Recording): number {
  return packRecording(recording).length;
}

/** Play a recording back and stop where it stopped. */
export function play(recording: Recording, options?: SimOptions): Sim {
  const sim = new Sim(recording.scenario, options);
  sim.inputs(recording.inputs);
  sim.runTo(recording.endedAt);
  return sim;
}

/** The whole scene as it was at that second. */
export function frameAt(recording: Recording, seconds: number, options?: SimOptions): SceneFrame {
  const sim = new Sim(recording.scenario, options ?? { trackChanges: false });
  sim.inputs(recording.inputs);
  sim.runTo(Math.min(seconds, recording.endedAt));
  return sim.frame();
}

/** A frame every so many seconds, for drawing a run as a line. */
export function framesEvery(recording: Recording, seconds: number, options?: SimOptions): SceneFrame[] {
  const sim = new Sim(recording.scenario, options ?? { trackChanges: false });
  sim.inputs(recording.inputs);
  const out: SceneFrame[] = [];
  out.push(sim.frame());
  for (let t = seconds; t <= recording.endedAt + 1e-9; t += seconds) {
    sim.runTo(t);
    out.push(sim.frame());
    if (sim.over) break;
  }
  return out;
}

/** A run that nobody helped in: the same scene with an empty stream of acts. */
export function nothingDone(scenario: Scenario, seconds?: number): Recording {
  return { engine: ENGINE_VERSION, scenario, inputs: [], endedAt: seconds ?? scenario.runSeconds };
}
