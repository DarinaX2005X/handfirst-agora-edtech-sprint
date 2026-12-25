import { type Arm, SIDES, arm, inside, median, sightOf } from "../body";
import { Beats } from "../beats";
import type { Finding, HintCode, Look, PracticeEvent, PracticeId, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady } from "./judge";
import { Rhythm } from "./rhythm";

/** An arm whose points are less sure than this is not used. */
const SURE = 0.5;
/** A straight arm measures 165 to 180 degrees; below this it is called bent. */
const STRAIGHT = { min: 150 };

/** Chest compressions seen by a camera: the hands go down and up under straight arms. */
export class CompressionsJudge implements Judge {
  private readonly beats = new Beats({ least: 0.03 });
  private readonly rhythm = new Rhythm();
  private readonly steady = new Steady(700, 900);
  private readonly pace = new Pace();
  private readonly lengths: number[] = [];
  private readonly bends: number[] = [];
  private bendNow: number | null = null;
  private t = 0;
  private seenFor = 0;
  private lookedFor = 0;
  private events: PracticeEvent[] = [];
  private readonly height = new Height();
  private middle = 0;
  private swing = 0.05;
  now: JudgeNow = { enough: false, trouble: ["nobody"], hint: null, readings: [], step: null, began: null, over: false, sight: null };

  constructor(
    private readonly settings: JudgeSettings,
    private readonly practice: PracticeId = "compressions",
  ) {}

  look(look: Look): void {
    const { aspect, target, length } = this.settings;
    const before = this.t;
    this.t = look.t;
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure >= SURE && inside(a.wrist));
    const trouble = this.trouble(look, arms);
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) {
      this.events.push({ type: "sight", at: look.t, enough, trouble });
      if (!enough) {
        this.rhythm.lose();
        this.beats.forget();
        this.height.forget();
      }
    }

    let push: number | null = null;
    if (arms.length) {
      this.lengths.push(median(arms.map((a) => a.length))!);
      if (this.lengths.length > 90) this.lengths.shift();
      const size = median(this.lengths)!;
      const y = this.height.push(arms, size);
      this.middle += (y - this.middle) * 0.04;
      this.swing = Math.max(0.04, this.swing * 0.99, Math.abs(y - this.middle));
      push = Math.max(-1, Math.min(1, (this.middle - y) / this.swing));
      const bend = arms.reduce((sum, a) => sum + a.bend, 0) / arms.length;
      this.bendNow = this.bendNow === null ? bend : this.bendNow + (bend - this.bendNow) * 0.15;
      const beat = this.beats.push(look.t, y);
      if (beat && enough) {
        this.rhythm.beat(beat.at);
        this.bends.push(bend);
      }
    } else this.bendNow = null;
    if (enough) this.rhythm.tick(look.t);

    const began = this.rhythm.began;
    if (began !== null) {
      this.lookedFor += look.t - before;
      if (enough) this.seenFor += look.t - before;
    }
    this.events.push(...this.rhythm.events.splice(0));

    const sight = sightOf(look, aspect, this.pace.push(look.t));
    sight.push = push;
    const bent = this.bendNow !== null && this.bendNow < STRAIGHT.min;
    this.now = {
      enough,
      trouble,
      hint: this.hint(bent),
      readings: [
        ...this.rhythm.readings(look.t),
        {
          id: "arms",
          value: this.bendNow === null ? null : Math.round(this.bendNow),
          unit: "degrees",
          goal: STRAIGHT,
          stands: this.bendNow === null ? "unknown" : bent ? "below" : "inside",
        },
      ],
      step: "compress",
      began,
      over:
        began !== null &&
        ((target !== null && this.rhythm.reps.length >= target) || (length !== null && look.t - began >= length)),
      sight,
    };
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const { reps, pauses } = this.rhythm;
    const straight = median(this.bends);
    const arms: Finding = {
      id: "straight-arms",
      verdict: straight === null ? "unsure" : straight >= STRAIGHT.min ? "good" : "not-yet",
      value: straight === null ? null : Math.round(straight),
      unit: "degrees",
      goal: STRAIGHT,
    };
    return {
      practice: this.practice,
      way: "camera",
      lasted: reps.length ? reps[reps.length - 1].at - reps[0].at : 0,
      findings: [...this.rhythm.findings(), arms],
      notMeasured: ["depth", "force", "release", "place-on-chest", "breaths"],
      reps,
      pauses,
      seen: this.lookedFor ? this.seenFor / this.lookedFor : 0,
      next: this.rhythm.next() ?? (arms.verdict === "not-yet" ? "straighten-arms" : null),
    };
  }

  private hint(bent: boolean): HintCode | null {
    const hint = this.rhythm.hint();
    return hint === "good-rhythm" && bent ? "straighten-arms" : hint;
  }

  private trouble(look: Look, arms: Arm[]): TroubleCode[] {
    if (look.light !== undefined && look.light < 0.12) return ["too-dark"];
    if (!look.pose) return ["nobody"];
    if (!arms.length) return ["arms-hidden"];
    if (arms.every((a) => a.length < 0.16)) return ["too-far"];
    return [];
  }
}

/**
 * Height of the hands in arm lengths. Only the steps between two pictures are added up, each arm
 * against itself, so that nothing jumps when one arm is lost or the measured arm length settles.
 */
class Height {
  private y = 0;
  private last: Partial<Record<Arm["side"], number>> = {};

  push(arms: Arm[], size: number): number {
    let step = 0;
    let known = 0;
    const now: typeof this.last = {};
    for (const { side, wrist } of arms) {
      const before = this.last[side];
      if (before !== undefined) {
        step += (before - wrist.y) / size;
        known++;
      }
      now[side] = wrist.y;
    }
    if (known) this.y += step / known;
    this.last = now;
    return this.y;
  }

  forget(): void {
    this.last = {};
  }
}
