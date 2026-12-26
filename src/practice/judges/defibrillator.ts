import { type Arm, SIDES, type Spot, arm, far, median, palm, sightOf } from "../body";
import type { Finding, HintCode, Look, Point, PracticeEvent, PracticeResult, Reading, StepCode } from "../types";
import { CompressionsJudge } from "./compressions";
import { type Judge, type JudgeNow, type JudgeSettings, Pace } from "./judge";

/**
 * Where the pads go, in arm lengths from the middle of the chest, as a camera sees it that looks
 * at a learner kneeling on the right side of the person, whose head is then on the right of the
 * picture. Under the right collarbone, and on the left side below the armpit.
 */
const PADS = { "pad-one": { x: 0.2, y: -0.08 }, "pad-two": { x: 0, y: 0.17 } } as const;
type Pad = keyof typeof PADS;
/** Radius of a place in arm lengths: about six centimetres. */
const ROUND = 0.11;
/** A hand this much further away still lays the pad on its place, and so big is the circle that is drawn. */
const NEAR = 1.5;
/** Milliseconds a hand must rest on a place. */
const REST = 350;
/** A hand that moves less than this, in arm lengths, rests. */
const CALM = 0.06;
/** A sheet of paper has arrived when the colour changes this much more than the rest of the cushion. */
const CHANGED = 0.07;
/** Hands this far from the middle of the chest do not touch it. */
const AWAY = 0.45;
/** Where the head lies from the middle of the chest, and how big it is, in arm lengths. */
const HEAD = { x: 0.55, r: 0.16 };
/** Milliseconds of hands off while the machine looks at the heart, and then the shock. */
const LOOKS = 4000;
/** Milliseconds for which the shock is announced; after that only what has to be done now. */
const ANNOUNCED = 2500;
/**
 * Seconds. The guidelines want as few interruptions as possible before the shock and pushing at once
 * after it, and give no number for somebody who is alone. Both limits are our own choice: thirty for
 * laying two sheets and waiting four seconds for the machine, five for putting the hands back.
 */
const SHOCK_WITHIN = { max: 30 };
const RESTART_WITHIN = { max: 5 };
const FIRST = 30;
const AFTER = 12;

type Phase = "first" | Pad | "clear" | "second" | "over";

/**
 * A whole round: thirty compressions, two pads, hands off, the shock, and compressions again.
 * The middle of the chest is where the learner has just been pressing, so nothing has to be set up.
 */
export class DefibrillatorJudge implements Judge {
  private phase: Phase = "first";
  private presses: CompressionsJudge;
  private readonly first: PracticeResult[] = [];
  private readonly pace = new Pace();
  private readonly middles: Point[] = [];
  private readonly sizes: number[] = [];
  private events: PracticeEvent[] = [];
  private chest: Point | null = null;
  private size = 0;
  private t = 0;
  private ended = 0;
  private shockAt: number | null = null;
  private restartAt: number | null = null;
  private restSince = 0;
  private restAt: Point | null = null;
  private rested = false;
  private awaySince: number | null = null;
  private touched = 0;
  private before: number[][] = [];
  private after: number[][] = [];
  private readonly pads: Partial<Record<Pad, "seen" | "unsure">> = {};
  private seen = 0;
  private looked = 0;
  /** The first compression of the round. From then on the practice is running, also between the two parts. */
  private began: number | null = null;
  now: JudgeNow;

  constructor(private readonly settings: JudgeSettings) {
    this.presses = new CompressionsJudge({ ...settings, target: FIRST, length: null });
    this.now = { ...this.presses.now, step: "compress" };
  }

  look(look: Look): void {
    const before = this.t;
    this.t = look.t;
    if (this.now.began !== null) {
      this.looked += look.t - before;
      if (look.pose || look.looked === false) this.seen += look.t - before;
    }
    if (this.phase === "first" || this.phase === "second") this.press(look);
    else if (this.phase !== "over" && look.looked !== false) this.handle(look);
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    if (this.phase === "first" || this.phase === "second") this.first.push(this.presses.finish());
    const reps = this.first.flatMap((r) => r.reps);
    const all = this.first[0];
    const pads = (["pad-one", "pad-two"] as Pad[]).map((p) => this.pads[p]);
    const placed = pads.filter(Boolean).length;
    const own: Finding[] = [
      {
        id: "pad-places",
        verdict: placed < 2 ? "not-yet" : pads.every((p) => p === "seen") ? "good" : "unsure",
        value: placed,
        unit: "times",
        goal: { min: 2 },
      },
      {
        id: "time-to-shock",
        verdict: this.shockAt === null ? "unsure" : (this.shockAt - this.ended) / 1000 <= SHOCK_WITHIN.max ? "good" : "not-yet",
        value: this.shockAt === null ? null : (this.shockAt - this.ended) / 1000,
        unit: "seconds",
        goal: SHOCK_WITHIN,
      },
      { id: "hands-off", verdict: this.shockAt === null ? "unsure" : this.touched ? "not-yet" : "good", value: this.touched, unit: "times", goal: { max: 0 } },
      {
        id: "restart",
        verdict: this.shockAt === null ? "unsure" : this.restartAt !== null && (this.restartAt - this.shockAt) / 1000 <= RESTART_WITHIN.max ? "good" : "not-yet",
        value: this.shockAt === null || this.restartAt === null ? null : (this.restartAt - this.shockAt) / 1000,
        unit: "seconds",
        goal: RESTART_WITHIN,
      },
    ];
    return {
      practice: "defibrillator-round",
      way: "camera",
      lasted: reps.length ? reps[reps.length - 1].at - reps[0].at : 0,
      findings: [...all.findings.filter((f) => f.id === "count" || f.id === "rate" || f.id === "straight-arms"), ...own],
      notMeasured: ["depth", "force", "place-on-chest", "breaths", "real-person"],
      reps,
      pauses: this.first.flatMap((r) => r.pauses),
      seen: this.looked ? this.seen / this.looked : 0,
      next: own[2].verdict === "not-yet" ? "stand-clear" : own[3].verdict === "not-yet" ? "start-again" : all.next,
      ask: null,
    };
  }

  private press(look: Look): void {
    this.presses.look(look);
    const now = this.presses.now;
    for (const event of this.presses.takeEvents()) {
      if (event.type === "rep" && now.readings[0].stands === "inside") {
        this.remember(look);
        if (this.phase === "second") this.restartAt ??= event.at;
      } else if (event.type === "recount" && this.phase === "second" && event.reps.length) this.restartAt = event.reps[0].at;
      this.events.push(event);
    }
    // After the shock nobody has pushed yet: the clock runs on, and what has to be done stands there at once.
    const waits = this.phase === "second" && now.began === null;
    this.now = {
      ...now,
      step: "compress",
      over: false,
      began: this.began ?? now.began,
      hint: waits ? (look.t - this.shockAt! < ANNOUNCED ? "shock-given" : "start-again") : now.hint,
      readings: waits ? [this.without(look.t)] : now.readings,
    };
    if (!now.over) return;
    this.first.push(this.presses.finish());
    this.events.push({ type: "step", at: look.t, step: "compress", done: true });
    if (this.phase === "second") {
      this.phase = "over";
      this.now = { ...this.now, over: true };
      return;
    }
    this.began = this.first[0].reps[0].at;
    this.ended = this.first[0].reps.at(-1)!.at;
    this.chest = { x: median(this.middles.map((m) => m.x))!, y: median(this.middles.map((m) => m.y))! };
    this.size = median(this.sizes)!;
    this.go("pad-one", look.t);
  }

  /** Where the hands were in every compression: that is the middle of the chest. */
  private remember(look: Look): void {
    const { aspect } = this.settings;
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure > 0.5);
    const palms = SIDES.map((s) => palm(look, s)).filter((p): p is Spot => p !== null && p.sure > 0.5);
    if (!arms.length || !palms.length) return;
    this.middles.push({ x: palms.reduce((n, p) => n + p.x, 0) / palms.length, y: palms.reduce((n, p) => n + p.y, 0) / palms.length });
    this.sizes.push(Math.max(...arms.map((a) => a.length)));
  }

  private go(phase: Exclude<Phase, "first" | "over">, t: number): void {
    this.phase = phase;
    this.restAt = null;
    this.rested = false;
    this.awaySince = null;
    this.before = [];
    this.after = [];
    this.events.push({ type: "step", at: t, step: phase === "second" ? "compress" : phase, done: false });
    if (phase === "second") this.presses = new CompressionsJudge({ ...this.settings, target: AFTER, length: null });
  }

  /** The part between the two rounds of compressions: pads, hands off, shock. */
  private handle(look: Look): void {
    const { aspect } = this.settings;
    const palms = SIDES.map((s) => palm(look, s)).filter((p): p is Spot => p !== null && p.sure > 0.4);
    let hint: HintCode | null = null;
    if (this.phase === "pad-one" || this.phase === "pad-two") this.pad(this.phase, look, palms);
    else {
      const near = palms.some((p) => far(p, this.chest!, aspect) < AWAY * this.size);
      if (!palms.length) this.awaySince = null;
      else if (near) {
        if (this.awaySince !== null && look.t - this.awaySince > 700) {
          this.touched++;
          this.events.push({ type: "step", at: look.t, step: "clear", done: false });
        }
        this.awaySince = null;
        hint = "stand-clear";
      } else {
        this.awaySince ??= look.t;
        hint = "machine-looks";
        if (look.t - this.awaySince >= LOOKS) {
          this.shockAt = look.t;
          this.events.push({ type: "step", at: look.t, step: "clear", done: true }, { type: "step", at: look.t, step: "shock", done: true });
          this.go("second", look.t);
          hint = "shock-given";
        }
      }
    }
    const sight = sightOf(look, aspect, this.pace.push(look.t));
    const step = (this.phase === "second" ? "compress" : this.phase) as StepCode;
    sight.places = (Object.keys(PADS) as Pad[]).map((id) => ({ id, ...this.at(id), r: ROUND * NEAR * this.size, done: this.pads[id] !== undefined }));
    sight.head = { x: this.chest!.x + (HEAD.x * this.size) / aspect, y: this.chest!.y, r: HEAD.r * this.size };
    const left = this.phase === "clear" && this.awaySince !== null ? Math.max(0, LOOKS - (look.t - this.awaySince)) / 1000 : null;
    this.now = {
      ...this.now,
      began: this.began,
      enough: look.pose !== null,
      trouble: !look.pose ? ["nobody"] : !palms.length ? ["hands-hidden"] : [],
      hint,
      step,
      // Seconds are only counted down while the machine looks. Otherwise the time without a push says most.
      readings: [...(left === null ? [] : [{ id: "left", value: left, unit: "seconds", stands: "inside" } as const]), this.without(look.t)],
      sight,
      watch: this.phase !== "pad-one" && this.phase !== "pad-two" ? [] : [this.place(this.phase), [this.chest!.x, this.chest!.y, (ROUND / 2) * this.size]],
    };
  }

  /** The time since the last push, from the pads until somebody pushes again. */
  private without(t: number): Reading {
    return { id: "pause", value: (t - this.ended) / 1000, unit: "seconds", stands: "inside" };
  }

  private pad(id: Pad, look: Look, palms: Spot[]): void {
    const place = this.at(id);
    const { aspect } = this.settings;
    const nearest = [...palms].sort((a, b) => far(a, place, aspect) - far(b, place, aspect))[0];
    const distance = nearest ? far(nearest, place, aspect) / this.size : Infinity;
    const on = distance < ROUND * NEAR;
    const off = distance > ROUND * 2.4;
    // A hand that only passes over the place on its way has not laid anything there.
    if (on && this.restAt && far(nearest, this.restAt, aspect) < CALM * this.size) {
      if (look.t - this.restSince >= REST) this.rested = true;
    } else {
      this.restAt = on ? nearest : null;
      this.restSince = look.t;
    }
    if (look.patches?.length === 6 && off) {
      const list = this.rested ? this.after : this.before;
      list.push(look.patches);
      if (list.length > 12) list.shift();
    }
    // The hand has been there and has gone: now the paper itself can be seen, or not.
    if (!this.rested || !off) return;
    if (look.patches && this.after.length < 6) return;
    this.pads[id] = this.changed() ? "seen" : "unsure";
    this.events.push({ type: "step", at: look.t, step: id, done: true });
    this.go(id === "pad-one" ? "pad-two" : "clear", look.t);
  }

  /** Something of another colour lies there now, and it is not just the light that has changed. */
  private changed(): boolean {
    if (this.before.length < 3 || this.after.length < 3) return false;
    const mean = (list: number[][], i: number) => list.reduce((sum, p) => sum + p[i], 0) / list.length;
    return [0, 1, 2].some((c) => {
      const here = mean(this.after, c) - mean(this.before, c);
      const elsewhere = mean(this.after, c + 3) - mean(this.before, c + 3);
      return Math.abs(here - elsewhere) > CHANGED;
    });
  }

  private at(id: Pad): Point {
    return { x: this.chest!.x + (PADS[id].x * this.size) / this.settings.aspect, y: this.chest!.y + PADS[id].y * this.size };
  }

  private place(id: Pad): [number, number, number] {
    const { x, y } = this.at(id);
    return [x, y, ROUND * this.size * 0.7];
  }
}
