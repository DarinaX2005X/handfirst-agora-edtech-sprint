// The run: a scene of one or two bodies, a stream of acts coming in, a frame going out.
// Time moves in fixed steps of a twentieth of a second, so eight minutes of a run take
// a few milliseconds and the same seed always gives the same run.

import { applyAedAct, stepAed } from "./aed";
import { applyAct, applySay, expireHolds } from "./acts";
import { DT, ENGINE_VERSION } from "./constants";
import { median, shareInRange } from "./curves";
import { driveEmergencies } from "./emergencies";
import { integrate } from "./physiology";
import { insideOf, outsideOf } from "./signs";
import type { Body, Help } from "./state";
import { NEVER_T, bodyOf, emBy, helpOf } from "./state";
import type {
  BodyFrame,
  Change,
  ChangeWhat,
  Handover,
  HandoverId,
  HarmId,
  Input,
  Outside,
  Recording,
  RunMetrics,
  SceneFrame,
  Scenario,
  SignId,
} from "./types";

export interface SimOptions {
  /** Keep a list of the moments things changed. On by default; off makes a replay cheaper. */
  readonly trackChanges?: boolean;
}

interface Queued {
  readonly input: Input;
  readonly seq: number;
}

const RATE_LO = 100;
const RATE_HI = 120;

export class Sim {
  readonly scenario: Scenario;
  private readonly bodies: Body[];
  private readonly help: Help;
  private readonly queue: Queued[] = [];
  private readonly taken: Input[] = [];
  private readonly log: Change[] = [];
  private pending: Change[] = [];
  private readonly lastChangeAt = new Map<string, number>();
  private readonly prevSigns: Set<SignId>[] = [];
  private readonly prevState: Record<string, string>[] = [];
  private seq = 0;
  private steps = 0;
  private ended = false;
  private trackChanges: boolean;

  constructor(scenario: Scenario, options: SimOptions = {}) {
    this.scenario = scenario;
    this.trackChanges = options.trackChanges ?? true;
    this.bodies = scenario.casualties.map((c, i) => bodyOf(c, i, scenario.seed));
    this.help = helpOf(scenario);
    if (scenario.aedSeconds === undefined) this.help.aedArrivesAt = NEVER_T;
    for (let i = 0; i < this.bodies.length; i += 1) {
      this.prevSigns.push(new Set());
      this.prevState.push({});
    }

    // An emergency can have begun before the player got there. Those seconds are run
    // through with nobody helping, so the body arrives already the worse for them.
    let earliest = 0;
    for (const c of scenario.casualties) for (const e of c.emergencies) earliest = Math.min(earliest, e.onset);
    if (earliest < 0) {
      this.steps = Math.round(earliest / DT);
      const wasTracking = this.trackChanges;
      this.trackChanges = false;
      while (this.steps < 0) this.step();
      this.trackChanges = wasTracking;
      for (let i = 0; i < this.bodies.length; i += 1) this.remember(i, this.bodies[i]!);
    }
  }

  get time(): number {
    return this.steps * DT;
  }

  get over(): boolean {
    return this.ended;
  }

  /** Everything the player does comes in here, in any order and at any time. */
  input(event: Input): void {
    if (!event || typeof event !== "object") return;
    const raw = Number(event.t);
    if (!Number.isFinite(raw)) return;
    const who = Math.trunc(Number(event.who ?? 0));
    if (!Number.isFinite(who) || who < 0 || who >= this.bodies.length) return;
    // An act that arrives late happens now; one that cannot be undone is not undone.
    const t = Math.max(raw, this.time);
    const input = { ...event, t, who } as Input;
    this.queue.push({ input, seq: this.seq });
    this.seq += 1;
    this.queue.sort((a, b) => (a.input.t === b.input.t ? a.seq - b.seq : a.input.t - b.input.t));
  }

  inputs(events: Iterable<Input>): void {
    for (const e of events) this.input(e);
  }

  /** One step of the whole scene. */
  step(): void {
    if (this.ended) return;
    this.steps += 1;
    const t = this.time;
    for (const body of this.bodies) body.t = t;

    while (this.queue.length > 0 && this.queue[0]!.input.t <= t + 1e-9) {
      const { input } = this.queue.shift()!;
      this.apply(input);
      this.taken.push(input);
      this.watchShocks();
    }

    if (!this.help.doctorHere && t >= this.help.doctorTookOverAt) this.help.doctorHere = true;
    if (this.help.doctorHere) this.doctorHelps();

    for (const body of this.bodies) {
      expireHolds(body);
      driveEmergencies(body, this.help, DT);
      body.breathKind = integrate(body, this.help, DT);
      if (body.arrestAt === NEVER_T && (body.rhythm === "shockable" || body.rhythm === "nonshockable")) {
        body.arrestAt = t;
      }
    }
    stepAed(this.bodies[this.help.aedTarget] ?? this.bodies[0]!, this.help);

    if (this.trackChanges) {
      for (let i = 0; i < this.bodies.length; i += 1) this.noteChanges(i, this.bodies[i]!);
    }

    if (!this.help.crewHere && t >= this.help.crewArrivesAt) {
      this.help.crewHere = true;
      this.ended = true;
    }
    if (t >= this.scenario.runSeconds) this.ended = true;
  }

  /** Step until the clock reaches this second, or the run is over. */
  runTo(seconds: number): void {
    const target = Math.min(seconds, this.scenario.runSeconds);
    let guard = 0;
    while (!this.ended && this.time < target - 1e-9) {
      this.step();
      guard += 1;
      if (guard > 2_000_000) break;
    }
  }

  /** Step to the end of the run: the crew arriving, or the time running out. */
  run(): void {
    this.runTo(this.scenario.runSeconds);
  }

  private apply(input: Input): void {
    const who = input.who ?? 0;
    const body = this.bodies[who];
    if (!body) return;
    if (input.kind === "say") {
      applySay(body, this.help, this.scenario, input);
      return;
    }
    if (input.act === "aed-on" || input.act === "aed-pads" || input.act === "aed-clear" || input.act === "aed-shock") {
      this.help.aedTarget = who;
      applyAedAct(body, this.help, input);
      return;
    }
    applyAct(body, this.help, this.scenario, input);
  }

  /** A doctor or a nurse who has taken over goes on doing the right thing while the
   *  player sees to everything else. They are not better than the model, only steady. */
  private doctorHelps(): void {
    const t = this.time;
    const inArrest = this.bodies.find((b) => b.rhythm === "shockable" || b.rhythm === "nonshockable");
    if (inArrest) {
      if (t - inArrest.hands.lastCompression >= 60 / 110 - 1e-9) {
        this.apply({ kind: "act", t, act: "push-chest", who: inArrest.who, depth: 5.5, release: 1 });
      }
      return;
    }
    const bleeding = this.bodies.find((b) => b.bleedMlPerS > 0.2);
    if (bleeding && !bleeding.hands.pressing) {
      this.apply({ kind: "act", t, act: "press-wound", who: bleeding.who, phase: "start", strength: 1, movement: 0 });
      return;
    }
    const shutAirway = this.bodies.find((b) => b.arousal < 0.35 && b.posture !== "lying-side");
    if (shutAirway && shutAirway.hands.tilt < 0.9) {
      this.apply({ kind: "act", t, act: "open-airway", who: shutAirway.who, phase: "start", tilt: 1 });
    }
  }

  // --- what changed, and when -------------------------------------------------

  private stateOf(body: Body): Record<string, string> {
    const arousal = body.arousal;
    return {
      consciousness: arousal > 0.75 ? "awake" : arousal > 0.45 ? "confused" : arousal > 0.2 ? "drowsy" : "unresponsive",
      breathing: body.breathKind,
      pulse: body.rhythm === "sinus" || body.rhythm === "fast" ? (body.mapMmHg > 25 ? "yes" : "no") : "no",
      rhythm: body.rhythm,
      posture: body.posture,
      tone: body.tone,
    };
  }

  private remember(who: number, body: Body): void {
    this.prevState[who] = this.stateOf(body);
    this.prevSigns[who] = new Set(outsideOf(body, this.help).signs.map((s) => s.id));
  }

  private push(change: Change): void {
    if (this.log.length > 1200) return;
    const key = `${change.who}:${change.what}:${change.to}`;
    const last = this.lastChangeAt.get(key);
    // The same thing coming and going twice a second is noise, not a moment.
    if (last !== undefined && change.t - last < 1.5) return;
    this.lastChangeAt.set(key, change.t);
    this.log.push(change);
    this.pending.push(change);
  }

  private noteChanges(who: number, body: Body): void {
    const now = this.stateOf(body);
    const before = this.prevState[who] ?? {};
    for (const key of Object.keys(now) as ChangeWhat[]) {
      const to = now[key]!;
      const from = before[key];
      if (from !== undefined && from !== to) this.push({ t: this.time, who, what: key, from, to });
    }
    this.prevState[who] = now;

    const outside = outsideOf(body, this.help);
    const nowSigns = new Set(outside.signs.map((s) => s.id));
    const beforeSigns = this.prevSigns[who] ?? new Set<SignId>();
    for (const id of nowSigns) {
      if (!beforeSigns.has(id)) this.push({ t: this.time, who, what: "sign-came", from: "", to: id });
    }
    for (const id of beforeSigns) {
      if (!nowSigns.has(id)) this.push({ t: this.time, who, what: "sign-went", from: id, to: "" });
    }
    this.prevSigns[who] = nowSigns;
  }

  // --- what comes out ----------------------------------------------------------

  frame(): SceneFrame {
    const t = this.time;
    const bodies: BodyFrame[] = this.bodies.map((body) => ({
      who: body.who,
      id: body.base.person.id,
      t,
      outside: outsideOf(body, this.help),
      inside: insideOf(body),
    }));
    const changes = this.pending;
    this.pending = [];
    const help = this.help;
    return {
      t,
      bodies,
      help: {
        calledAt: help.calledAt === NEVER_T ? undefined : help.calledAt,
        crewArrivesAt: help.crewArrivesAt === NEVER_T ? undefined : help.crewArrivesAt,
        crewHere: help.crewHere,
        aedAskedAt: help.aedAskedAt === NEVER_T ? undefined : help.aedAskedAt,
        aedArrivesAt: help.aedArrivesAt === NEVER_T ? undefined : help.aedArrivesAt,
        aed: help.aed,
        aedShocks: help.aedShocks,
        doctorAskedAt: help.doctorAskedAt === NEVER_T ? undefined : help.doctorAskedAt,
        doctorHere: help.doctorHere,
        doctorTookOverAt: help.doctorTookOverAt === NEVER_T ? undefined : help.doctorTookOverAt,
        madeSafeAt: help.madeSafeAt === NEVER_T ? undefined : help.madeSafeAt,
        sceneDangerous: (this.scenario.danger ?? false) && help.madeSafeAt === NEVER_T,
      },
      changes,
      over: this.ended,
    };
  }

  timeline(): readonly Change[] {
    return this.log;
  }

  recording(): Recording {
    return { engine: ENGINE_VERSION, scenario: this.scenario, inputs: [...this.taken], endedAt: this.time };
  }

  private handoverOf(body: Body, outside: Outside): Handover {
    const state: HandoverId[] = [];
    const perfusing = body.rhythm === "sinus" || body.rhythm === "fast";
    if (!perfusing) state.push("still-in-arrest");
    else if (body.arrestAt < NEVER_T) state.push("circulation-back");
    if (body.arousal > 0.75 && outside.speech !== "none") state.push("awake-and-talking");
    else if (body.arousal > 0.45) state.push("awake-but-unwell");
    else if (perfusing && outside.breathing.normal) state.push("breathing-not-awake");
    if (body.arousal < 0.45 && outside.breathing.kind !== "none" && insideOf(body).airwayOpen < 0.5) {
      state.push("airway-at-risk");
    }
    const bleeding = emBy(body, "bleeding");
    if (bleeding?.started) state.push(body.bleedMlPerS < 0.12 ? "bleeding-stopped" : "bleeding-not-stopped");
    const burn = emBy(body, "burn");
    const harm = (Object.keys(body.harm) as HarmId[])
      .filter((id) => (body.harm[id] ?? 0) > 0)
      .map((id) => ({ id, count: body.harm[id] ?? 0 }));
    return {
      who: body.who,
      state,
      brainWithoutOxygenSeconds: Math.round(body.brainWithoutOxygenSeconds * 10) / 10,
      bloodLostMl: Math.round(body.bloodLostMl),
      bloodFraction: Math.round((body.bloodMl / body.base.bloodMl) * 1000) / 1000,
      rhythm: body.rhythm,
      oxygen: Math.round(body.arterialSat * 1000) / 1000,
      coreTempC: Math.round(body.coreTempC * 10) / 10,
      burnCooledSeconds: Math.round(burn?.cooledSeconds ?? 0),
      harm,
    };
  }

  metrics(): RunMetrics[] {
    return this.bodies.map((body) => {
      const gaps: number[] = [];
      for (let k = 1; k < body.compressionsAt.length; k += 1) {
        const gap = body.compressionsAt[k]! - body.compressionsAt[k - 1]!;
        if (gap > 0.05 && gap < 3) gaps.push(60 / gap);
      }
      let longest = 0;
      let longestAt = 0;
      if (body.compressionsAt.length > 0) {
        let last = body.compressionsAt[0]!;
        for (const at of body.compressionsAt) {
          if (at - last > longest) {
            longest = at - last;
            longestAt = last;
          }
          last = at;
        }
        const tail = this.time - last;
        if (body.rhythm !== "sinus" && body.rhythm !== "fast" && tail > longest) {
          longest = tail;
          longestAt = last;
        }
      }
      const harm = (Object.keys(body.harm) as HarmId[])
        .filter((id) => (body.harm[id] ?? 0) > 0)
        .map((id) => ({ id, count: body.harm[id] ?? 0 }));
      const arrestSeconds = body.arrestAt === NEVER_T ? 0 : Math.max(0, this.time - body.arrestAt);
      return {
        who: body.who,
        compressions: body.compressionsAt.length,
        compressionRateMedian: Math.round(median(gaps)),
        compressionDepthMedian: Math.round(median(body.compressionDepths) * 10) / 10,
        depthInRange: Math.round(shareInRange(body.compressionDepths, 5, 6) * 100) / 100,
        rateInRange: Math.round(shareInRange(gaps, RATE_LO, RATE_HI) * 100) / 100,
        releaseGood: Math.round(shareInRange(body.compressionReleases, 0.9, 1) * 100) / 100,
        longestPauseSeconds: Math.round(longest * 10) / 10,
        longestPauseAt: Math.round(longestAt * 10) / 10,
        handsOffShare:
          arrestSeconds > 0 ? Math.round((1 - Math.min(1, body.handsOnSeconds / arrestSeconds)) * 100) / 100 : 0,
        firstCompressionAt: body.firstCompressionAt === NEVER_T ? undefined : body.firstCompressionAt,
        arrestAt: body.arrestAt === NEVER_T ? undefined : Math.round(body.arrestAt * 10) / 10,
        brainWithoutOxygenSeconds: Math.round(body.brainWithoutOxygenSeconds * 10) / 10,
        brainWithoutFuelSeconds: Math.round(body.brainWithoutFuelSeconds * 10) / 10,
        bloodLostMl: Math.round(body.bloodLostMl),
        airwayShutSeconds: Math.round(body.airwayShutSeconds * 10) / 10,
        pressureSeconds: Math.round(body.pressureSeconds * 10) / 10,
        pressureOffSeconds: Math.round(body.pressureOffSecondsWhileBleeding * 10) / 10,
        coolingSeconds: Math.round(body.coolingSeconds),
        shocks: this.shocksOf(body),
        refusals: [...this.help.aedRefusals],
        harm,
        handover: this.handoverOf(body, outsideOf(body, this.help)),
      };
    });
  }

  /** Which shocks landed on a heart that then beat again. */
  private shocksOf(body: Body): { t: number; worked: boolean }[] {
    return this.shockLog.filter((s) => s.who === body.who).map(({ t, worked }) => ({ t, worked }));
  }

  private readonly shockLog: { t: number; who: number; worked: boolean }[] = [];

  /** aed.ts has no idea what a run is, so the engine watches the shocks from here. */
  private watchShocks(): void {
    const seen = this.help.aedShocks;
    if (seen > this.shockLog.length) {
      const body = this.bodies[this.help.aedTarget] ?? this.bodies[0]!;
      this.shockLog.push({ t: this.time, who: body.who, worked: body.rhythm === "sinus" || body.rhythm === "fast" });
    }
  }

  /** The body behind a frame, for tests and for the drawing of curves. */
  peek(who = 0): Body | undefined {
    return this.bodies[who];
  }
}
