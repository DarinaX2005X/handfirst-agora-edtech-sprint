// The look back: what helped, what was missed, what it cost, in seconds and in the
// numbers of the model itself. No sentences, no marks out of ten, and never a chance
// of living. The cost of one thing is found by running the same scene again with that
// one thing put right, which is why the model has to be faster than real time.

import { DEPTH_MIN_CM } from "./constants";
import { median } from "./curves";
import { Sim } from "./engine";
import { play } from "./record";
import type {
  ActId,
  ActInput,
  Change,
  Comparison,
  EmergencyId,
  FactId,
  Finding,
  Input,
  Recording,
  Review,
  RunMetrics,
  SayId,
  Scenario,
  WhatIf,
  WhatIfId,
} from "./types";

const ALL_FACTS: readonly FactId[] = [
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

const round = (v: number) => Math.round(v * 10) / 10;

function emergenciesOf(scenario: Scenario, who: number): readonly { id: EmergencyId; onset: number; severity: number }[] {
  return scenario.casualties[who]?.emergencies ?? [];
}

function onsetOf(scenario: Scenario, who: number, id: EmergencyId): number | undefined {
  return emergenciesOf(scenario, who).find((e) => e.id === id)?.onset;
}

function has(scenario: Scenario, who: number, id: EmergencyId): boolean {
  return onsetOf(scenario, who, id) !== undefined;
}

function firstOnset(scenario: Scenario, who: number): number {
  const all = emergenciesOf(scenario, who).map((e) => e.onset);
  return all.length > 0 ? Math.min(...all) : 0;
}

const actsOf = (inputs: readonly Input[], who: number, act: ActId): ActInput[] =>
  inputs.filter((i): i is ActInput => i.kind === "act" && (i.who ?? 0) === who && i.act === act);

const firstActAt = (inputs: readonly Input[], who: number, act: ActId): number | undefined => actsOf(inputs, who, act)[0]?.t;

const firstSayAt = (inputs: readonly Input[], who: number, say: SayId): number | undefined =>
  inputs.find((i) => i.kind === "say" && (i.who ?? 0) === who && i.say === say)?.t;

// ---------------------------------------------------------------------------
// The same run with one thing put right

function hold(act: ActId, who: number, from: number, to: number, extra: Partial<ActInput> = {}): Input[] {
  const out: Input[] = [{ kind: "act", t: from, who, act, phase: "start", ...extra }];
  for (let t = from + 1.5; t < to; t += 1.5) out.push({ kind: "act", t, who, act, phase: "hold", ...extra });
  return out;
}

function compressionTrain(who: number, from: number, to: number, depth: number, release: number): Input[] {
  const out: Input[] = [];
  const gap = 60 / 110;
  for (let t = from; t < to; t += gap) out.push({ kind: "act", t, who, act: "push-chest", depth, release });
  return out;
}

function without(inputs: readonly Input[], who: number, acts: readonly ActId[]): Input[] {
  const drop = new Set(acts);
  return inputs.filter((i) => !(i.kind === "act" && (i.who ?? 0) === who && drop.has(i.act)));
}

function sorted(inputs: Input[]): Input[] {
  return [...inputs].sort((a, b) => a.t - b.t);
}

interface Variant {
  readonly id: WhatIfId;
  readonly who: number;
  readonly inputs: Input[];
}

function variantsFor(recording: Recording, metrics: readonly RunMetrics[]): Variant[] {
  const { scenario, inputs, endedAt } = recording;
  const out: Variant[] = [];
  const end = Math.max(endedAt, 1);

  for (let who = 0; who < scenario.casualties.length; who += 1) {
    const m = metrics[who];
    const onset = firstOnset(scenario, who);
    const depth = m && m.compressionDepthMedian > 0 ? m.compressionDepthMedian : DEPTH_MIN_CM + 0.5;
    const release = 1;

    const called = inputs.find((i) => i.kind === "say" && i.say === "call-ambulance");
    if (!called || called.t > 1) {
      out.push({
        id: "called-at-once",
        who,
        inputs: sorted([
          ...inputs.filter((i) => !(i.kind === "say" && i.say === "call-ambulance")),
          { kind: "say", t: 0, who, say: "call-ambulance", facts: [...ALL_FACTS] },
        ]),
      });
    }

    const arrestAt = m?.arrestAt;
    const inArrest = arrestAt !== undefined || has(scenario, who, "arrest");
    if (inArrest) {
      const from = Math.max(0, arrestAt ?? onsetOf(scenario, who, "arrest") ?? 0);
      out.push({
        id: "pushed-from-the-start",
        who,
        inputs: sorted([...without(inputs, who, ["push-chest"]), ...compressionTrain(who, from, end, depth, release)]),
      });
      const firstPush = m?.firstCompressionAt;
      if (firstPush !== undefined && (m?.longestPauseSeconds ?? 0) > 3) {
        out.push({
          id: "no-pauses",
          who,
          inputs: sorted([...without(inputs, who, ["push-chest"]), ...compressionTrain(who, firstPush, end, depth, release)]),
        });
      }
      if (scenario.aedSeconds !== undefined) {
        const arrives = scenario.aedSeconds;
        out.push({
          id: "shocked-as-soon-as-it-arrived",
          who,
          inputs: sorted([
            ...without(inputs, who, ["aed-on", "aed-pads", "aed-clear", "aed-shock"]),
            { kind: "say", t: 0, who, say: "ask-for-aed" },
            { kind: "act", t: arrives + 1, who, act: "aed-on" },
            { kind: "act", t: arrives + 4, who, act: "aed-pads" },
            { kind: "act", t: arrives + 16, who, act: "aed-clear" },
            { kind: "act", t: arrives + 17, who, act: "aed-shock" },
            ...compressionTrain(who, arrives + 18, end, depth, release),
          ]),
        });
      }
    }

    if (has(scenario, who, "bleeding")) {
      const pressedAt = firstActAt(inputs, who, "press-wound");
      out.push({
        id: "pressure-from-the-start",
        who,
        inputs: sorted([
          ...without(inputs, who, ["press-wound"]),
          ...hold("press-wound", who, Math.max(0, onset), end, { strength: 1, movement: 0 }),
        ]),
      });
      if (pressedAt !== undefined) {
        out.push({
          id: "pressure-never-let-go",
          who,
          inputs: sorted([
            ...without(inputs, who, ["press-wound"]),
            ...hold("press-wound", who, pressedAt, end, { strength: 1, movement: 0 }),
          ]),
        });
      }
    }

    if (has(scenario, who, "unconscious") || has(scenario, who, "seizure") || has(scenario, who, "stroke")) {
      out.push({
        id: "airway-opened-at-once",
        who,
        inputs: sorted([
          ...without(inputs, who, ["open-airway"]),
          ...hold("open-airway", who, Math.max(0, onset), end, { tilt: 1 }),
        ]),
      });
    }

    if (has(scenario, who, "burn")) {
      out.push({
        id: "cooled-the-whole-twenty-minutes",
        who,
        inputs: sorted([...without(inputs, who, ["cool-burn"]), ...hold("cool-burn", who, Math.max(0, onset), end)]),
      });
    }

    if (has(scenario, who, "allergy")) {
      out.push({
        id: "pen-at-once",
        who,
        inputs: sorted([
          ...without(inputs, who, ["use-pen"]),
          { kind: "act", t: Math.max(0, onset), who, act: "use-pen" },
          ...hold("comfort", who, Math.max(0, onset), Math.max(0, onset) + 3),
        ]),
      });
    }
  }
  return out;
}

function runVariant(scenario: Scenario, inputs: Input[], endedAt: number): RunMetrics[] {
  const sim = new Sim(scenario, { trackChanges: false });
  sim.inputs(inputs);
  sim.runTo(Math.max(endedAt, scenario.runSeconds));
  return sim.metrics();
}

// ---------------------------------------------------------------------------

function callFindings(recording: Recording, findings: Finding[]): void {
  const { inputs, scenario } = recording;
  const call = inputs.find((i) => i.kind === "say" && i.say === "call-ambulance");
  const onset = firstOnset(scenario, 0);
  if (call) {
    const told = new Set<string>();
    for (const i of inputs) if (i.kind === "say" && i.say === "call-ambulance") for (const f of i.facts ?? []) told.add(f);
    findings.push({ id: "called", kind: "helped", t: round(call.t), seconds: round(call.t - Math.min(0, onset)) });
    if (told.size > 0) findings.push({ id: "call-told", kind: "fact", count: told.size, ids: [...told] });
    const missing = ALL_FACTS.filter((f) => !told.has(f));
    if (missing.length > 0) findings.push({ id: "call-missed-facts", kind: "missed", count: missing.length, ids: missing });
  } else {
    findings.push({ id: "never-called", kind: "missed" });
  }
  if (firstSayAt(inputs, 0, "ask-for-doctor") !== undefined) {
    findings.push({ id: "asked-for-doctor", kind: "helped", t: round(firstSayAt(inputs, 0, "ask-for-doctor")!) });
  }
  if (firstSayAt(inputs, 0, "ask-for-aed") !== undefined) {
    findings.push({ id: "asked-for-aed", kind: "helped", t: round(firstSayAt(inputs, 0, "ask-for-aed")!) });
  }
  if (scenario.danger) {
    const safe = firstActAt(inputs, 0, "make-safe");
    if (safe === undefined) findings.push({ id: "never-made-safe", kind: "missed" });
    else findings.push({ id: "made-safe", kind: "helped", t: round(safe) });
  }
}

function bodyFindings(recording: Recording, m: RunMetrics, findings: Finding[]): void {
  const who = m.who;
  const { inputs, scenario } = recording;
  const onset = firstOnset(scenario, who);

  const respond = firstActAt(inputs, who, "respond");
  if (respond !== undefined) findings.push({ id: "checked-response", kind: "helped", who, t: round(respond) });
  const checks = actsOf(inputs, who, "check-breathing");
  if (checks.length > 0) {
    const longest = Math.max(...checks.map((c) => c.seconds ?? 0));
    findings.push({ id: "checked-breathing", kind: "helped", who, t: round(checks[0]!.t), seconds: round(longest) });
    if (longest < 3) findings.push({ id: "breathing-check-too-short", kind: "missed", who, seconds: round(longest) });
  }

  if (m.arrestAt !== undefined) {
    if (m.firstCompressionAt === undefined) {
      findings.push({ id: "no-compressions", kind: "missed", who });
    } else {
      findings.push({
        id: "first-compression",
        kind: "helped",
        who,
        t: round(m.firstCompressionAt),
        seconds: round(Math.max(0, m.firstCompressionAt - m.arrestAt)),
      });
      findings.push({ id: "compressions", kind: "fact", who, count: m.compressions });
      findings.push({ id: "compression-rate", kind: "fact", who, value: m.compressionRateMedian, share: m.rateInRange });
      findings.push({ id: "compression-depth", kind: "fact", who, value: m.compressionDepthMedian, share: m.depthInRange });
      findings.push({ id: "compression-release", kind: "fact", who, share: m.releaseGood });
      if (m.longestPauseSeconds > 3) {
        findings.push({ id: "longest-pause", kind: "cost", who, seconds: m.longestPauseSeconds, t: m.longestPauseAt });
      }
      findings.push({ id: "hands-off", kind: m.handsOffShare > 0.25 ? "cost" : "fact", who, share: m.handsOffShare });
    }
    findings.push({ id: "brain-without-oxygen", kind: "fact", who, seconds: m.brainWithoutOxygenSeconds });
  } else if (m.brainWithoutOxygenSeconds > 5) {
    findings.push({ id: "brain-without-oxygen", kind: "fact", who, seconds: m.brainWithoutOxygenSeconds });
  }

  for (const shock of m.shocks) {
    findings.push({
      id: "shock",
      kind: shock.worked ? "helped" : "fact",
      who,
      t: round(shock.t),
      seconds: m.arrestAt === undefined ? undefined : round(shock.t - m.arrestAt),
      ok: shock.worked,
    });
  }
  for (const refusal of m.refusals) {
    findings.push({ id: "shock-refused", kind: "fact", who, t: round(refusal.t), ids: [refusal.reason] });
  }

  if (m.airwayShutSeconds > 3) {
    findings.push({ id: "airway-shut", kind: "cost", who, seconds: m.airwayShutSeconds });
  }
  const needsAirway = has(scenario, who, "unconscious") || has(scenario, who, "seizure") || m.arrestAt !== undefined;
  if (needsAirway && firstActAt(inputs, who, "open-airway") === undefined) {
    findings.push({ id: "head-not-tilted", kind: "missed", who });
  }
  const rolled = firstActAt(inputs, who, "roll-side");
  if (has(scenario, who, "unconscious") || has(scenario, who, "seizure")) {
    if (rolled !== undefined) findings.push({ id: "rolled-on-side", kind: "helped", who, t: round(rolled) });
    else findings.push({ id: "left-on-back", kind: "missed", who, seconds: round(recording.endedAt - Math.max(0, onset)) });
  }

  if (has(scenario, who, "choking")) {
    const blows = actsOf(inputs, who, "back-blow").length;
    const thrusts = actsOf(inputs, who, "belly-thrust").length + actsOf(inputs, who, "chest-thrust").length;
    findings.push({ id: "back-blows", kind: blows > 0 ? "helped" : "missed", who, count: blows });
    findings.push({ id: "belly-thrusts", kind: "fact", who, count: thrusts });
    const cleared = m.handover.state.includes("awake-and-talking") || m.handover.oxygen > 0.9;
    findings.push({ id: cleared ? "choking-cleared" : "choking-not-cleared", kind: cleared ? "helped" : "missed", who });
  }

  if (has(scenario, who, "bleeding")) {
    const pressed = firstActAt(inputs, who, "press-wound");
    if (pressed === undefined) {
      findings.push({ id: "pressure-on-wound", kind: "missed", who });
    } else {
      findings.push({ id: "pressure-on-wound", kind: "helped", who, t: round(pressed), seconds: m.pressureSeconds });
      const late = pressed - Math.max(0, onset);
      if (late > 5) findings.push({ id: "pressure-late", kind: "cost", who, seconds: round(late) });
    }
    if (m.pressureOffSeconds > 5) {
      findings.push({ id: "pressure-let-go", kind: "cost", who, seconds: m.pressureOffSeconds });
    }
    findings.push({ id: "blood-lost", kind: "fact", who, ml: m.bloodLostMl });
  }

  if (has(scenario, who, "burn")) {
    const cooled = m.handover.burnCooledSeconds;
    if (cooled <= 0) findings.push({ id: "burn-not-cooled", kind: "missed", who });
    else {
      findings.push({ id: "burn-cooled", kind: "helped", who, seconds: cooled });
      if (cooled < 1200) findings.push({ id: "burn-cooling-short", kind: "missed", who, seconds: cooled });
    }
  }

  if (has(scenario, who, "allergy")) {
    const pen = firstActAt(inputs, who, "use-pen");
    if (pen === undefined) findings.push({ id: "pen-used", kind: "missed", who });
    else findings.push({ id: "pen-used", kind: "helped", who, t: round(pen), seconds: round(pen - Math.max(0, onset)) });
  }

  if (has(scenario, who, "sugar")) {
    const sugar = actsOf(inputs, who, "give-sugar")[0];
    if (sugar) {
      const breathedIn = m.harm.some((h) => h.id === "breathed-in-food");
      findings.push({
        id: breathedIn ? "sugar-while-asleep" : "sugar-given",
        kind: breathedIn ? "cost" : "helped",
        who,
        t: round(sugar.t),
      });
    } else {
      findings.push({ id: "sugar-given", kind: "missed", who });
    }
  }

  if (has(scenario, who, "heat")) {
    const cooledBody = firstActAt(inputs, who, "cool-body");
    findings.push({
      id: "body-cooled",
      kind: cooledBody === undefined ? "missed" : "helped",
      who,
      t: cooledBody === undefined ? undefined : round(cooledBody),
      value: m.handover.coreTempC,
    });
  }

  if (has(scenario, who, "stroke")) {
    const face = firstActAt(inputs, who, "face-test");
    const arms = firstActAt(inputs, who, "arms-test");
    const speech = firstActAt(inputs, who, "speech-test");
    const done = [face, arms, speech].filter((t) => t !== undefined).length;
    findings.push({ id: "fast-test", kind: done === 3 ? "helped" : "missed", who, count: done });
    const noted = firstActAt(inputs, who, "time-it");
    findings.push({ id: "onset-time-noted", kind: noted === undefined ? "missed" : "helped", who, t: noted === undefined ? undefined : round(noted) });
  }

  for (const harm of m.harm) {
    findings.push({ id: "harmful-act", kind: "cost", who, harm: harm.id, count: harm.count });
  }

  findings.push({ id: "handed-over", kind: "fact", who, ids: [...m.handover.state], seconds: m.brainWithoutOxygenSeconds, ml: m.bloodLostMl });
}

/** Nobody touched the second person while they needed it. */
function secondPersonFinding(recording: Recording, metrics: readonly RunMetrics[], findings: Finding[]): void {
  if (recording.scenario.casualties.length < 2) return;
  for (let who = 1; who < recording.scenario.casualties.length; who += 1) {
    const touched = recording.inputs.filter((i) => (i.who ?? 0) === who);
    if (touched.length === 0) {
      findings.push({ id: "second-person-left", kind: "missed", who, seconds: round(recording.endedAt) });
    } else {
      const first = Math.min(...touched.map((i) => i.t));
      findings.push({ id: "second-person-left", kind: first > 60 ? "cost" : "fact", who, seconds: round(first) });
    }
    void metrics;
  }
}

export function review(recording: Recording): Review {
  const sim = play(recording);
  const metrics = sim.metrics();
  const findings: Finding[] = [];

  callFindings(recording, findings);
  for (const m of metrics) bodyFindings(recording, m, findings);
  secondPersonFinding(recording, metrics, findings);

  const frame = sim.frame();
  if (frame.help.doctorTookOverAt !== undefined && frame.help.doctorHere) {
    findings.push({ id: "doctor-took-over", kind: "helped", t: round(frame.help.doctorTookOverAt) });
  }
  if (frame.help.crewHere) findings.push({ id: "crew-arrived", kind: "fact", t: round(sim.time) });

  // What one thing would have been worth, measured by running the scene again.
  const whatIf: WhatIf[] = [];
  for (const variant of variantsFor(recording, metrics)) {
    const other = runVariant(recording.scenario, variant.inputs, recording.endedAt);
    const a = metrics[variant.who];
    const b = other[variant.who];
    if (!a || !b) continue;
    const entry: WhatIf = {
      id: variant.id,
      who: variant.who,
      brainSecondsSaved: round(a.brainWithoutOxygenSeconds - b.brainWithoutOxygenSeconds),
      bloodMlSaved: Math.round(a.bloodLostMl - b.bloodLostMl),
      airwaySecondsSaved: round(a.airwayShutSeconds - b.airwayShutSeconds),
      circulationBack:
        a.handover.state.includes("still-in-arrest") && !b.handover.state.includes("still-in-arrest") ? true : undefined,
    };
    if (
      entry.brainSecondsSaved > 1 ||
      entry.bloodMlSaved > 20 ||
      entry.airwaySecondsSaved > 1 ||
      entry.circulationBack === true
    ) {
      whatIf.push(entry);
    }
  }
  whatIf.sort((x, y) => y.brainSecondsSaved + y.bloodMlSaved / 50 - (x.brainSecondsSaved + x.bloodMlSaved / 50));

  const order: Record<Finding["kind"], number> = { cost: 0, missed: 1, helped: 2, fact: 3 };
  findings.sort((a, b) => (order[a.kind] === order[b.kind] ? (a.t ?? 0) - (b.t ?? 0) : order[a.kind] - order[b.kind]));

  return {
    scenarioId: recording.scenario.id,
    seconds: round(recording.endedAt),
    findings,
    whatIf,
    metrics,
    timeline: [...sim.timeline()],
  };
}

/** Two runs of the same scene, side by side. */
export function compare(a: Recording, b: Recording): Comparison {
  const ra = review(a);
  const rb = review(b);
  const differences: Comparison["differences"][number][] = [];
  const count = Math.max(ra.metrics.length, rb.metrics.length);
  for (let who = 0; who < count; who += 1) {
    const ma = ra.metrics[who];
    const mb = rb.metrics[who];
    if (!ma || !mb) continue;
    const pairs: [Comparison["differences"][number]["id"], number, number][] = [
      ["brain-without-oxygen", ma.brainWithoutOxygenSeconds, mb.brainWithoutOxygenSeconds],
      ["blood-lost", ma.bloodLostMl, mb.bloodLostMl],
      ["compressions", ma.compressions, mb.compressions],
      ["longest-pause", ma.longestPauseSeconds, mb.longestPauseSeconds],
      ["airway-shut", ma.airwayShutSeconds, mb.airwayShutSeconds],
      ["burn-cooled", ma.handover.burnCooledSeconds, mb.handover.burnCooledSeconds],
    ];
    for (const [id, x, y] of pairs) if (Math.abs(x - y) > 0.5) differences.push({ id, who, a: x, b: y });
  }

  // Where the two runs stopped looking the same.
  let splitAt: number | undefined;
  const asTimeline = (changes: readonly Change[]) => changes.map((c) => `${c.who}:${c.what}:${c.to}`);
  const la = asTimeline(ra.timeline);
  const lb = asTimeline(rb.timeline);
  for (let i = 0; i < Math.max(la.length, lb.length); i += 1) {
    if (la[i] !== lb[i]) {
      splitAt = round(ra.timeline[i]?.t ?? rb.timeline[i]?.t ?? 0);
      break;
    }
  }

  return { a: ra, b: rb, splitAt, differences };
}

export const medianOf = median;
