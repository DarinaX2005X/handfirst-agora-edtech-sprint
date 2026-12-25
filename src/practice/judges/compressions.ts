import { type Arm, SIDES, arm, far, inside, median, sightOf } from "../body";
import { Beats } from "../beats";
import type { Finding, HintCode, Look, PracticeEvent, PracticeId, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady } from "./judge";
import { Rhythm } from "./rhythm";

/**
 * What tells a compression from hands that move while somebody talks. Measured on films of real
 * people, in arm lengths: in compressions the shoulders came down by 0.11 or more, and at least half
 * as far as the hands; in gestures they came down by less than 0.07. The hands lie on each other,
 * but seen from the side the model puts them up to 0.45 apart.
 */
const SINK = 0.05;
const FOLLOW = 0.45;
const TOGETHER = 0.5;
/** The hands are nearly a whole arm length below the shoulders. */
const BELOW = 0.65;
/** How far back a movement is looked at when a lowest point has been found. */
const BACK = 400;

/** An arm whose points are less sure than this is not used. */
const SURE = 0.5;
/**
 * Elbows can only be judged from the front. There straight arms measured 160 to 178 degrees; from
 * the side the same straight arms came out anywhere from 112 to 170, so nothing is said then.
 */
const STRAIGHT = { min: 158 };
const BENT = 146;
/** From the front the shoulders are at least this wide and the wrists this close, in arm lengths. */
const FRONT = { shoulders: 0.45, gap: 0.2, sure: 0.65 };

/** Chest compressions seen by a camera: the hands go down and up under straight arms. */
export class CompressionsJudge implements Judge {
  private readonly beats = new Beats({ least: 0.03, most: 0.15 });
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
  private readonly height = new Height((a) => a.wrist.y);
  private readonly shoulders = new Height((a) => a.shoulder.y);
  private past: Moment[] = [];
  /** A small child is pressed with one hand, a bigger one with two: both are right. */
  private readonly oneHand: boolean;
  /** Presses in a row in which the second hand was somewhere else. */
  private apart = 0;
  private armsOnly = 0;
  private readonly handsUsed: number[] = [];
  private middle = 0;
  private swing = 0.05;
  now: JudgeNow = { enough: false, trouble: ["nobody"], hint: null, readings: [], step: null, began: null, over: false, sight: null };

  constructor(
    private readonly settings: JudgeSettings,
    private readonly practice: PracticeId = "compressions",
  ) {
    this.oneHand = practice === "child-compressions";
  }

  look(look: Look): void {
    const { aspect, target, length } = this.settings;
    const before = this.t;
    this.t = look.t;
    // Another tab was open, or the device was busy: what happened meanwhile is not known.
    if (look.t - before > 1000) this.lose();
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure >= SURE && inside(a.wrist));
    const trouble = this.trouble(look, arms);
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) {
      this.events.push({ type: "sight", at: look.t, enough, trouble });
      if (!enough) this.lose();
    }

    let push: number | null = null;
    if (arms.length) {
      this.lengths.push(median(arms.map((a) => a.length))!);
      if (this.lengths.length > 90) this.lengths.shift();
      const size = median(this.lengths)!;
      const hands = this.height.push(arms, size);
      const shoulders = this.shoulders.push(arms, size);
      // The shoulders are found more surely than hands that lie on each other, so both have a say.
      const y = this.oneHand ? shoulders : (hands + shoulders) / 2;
      this.past.push({ t: look.t, hands, shoulders, ...pose(arms, size, aspect) });
      while (look.t - this.past[0].t > 1500) this.past.shift();
      this.middle += (y - this.middle) * 0.04;
      this.swing = Math.max(0.04, this.swing * 0.99, Math.abs(y - this.middle));
      push = Math.max(-1, Math.min(1, (this.middle - y) / this.swing));
      const bend = this.bend(arms, size);
      if (bend !== null) this.bendNow = this.bendNow === null ? bend : this.bendNow + (bend - this.bendNow) * 0.15;
      else if (this.steady.value) this.bendNow = null;
      const beat = this.beats.push(look.t, y);
      if (beat && enough && this.isPress(beat.at)) {
        this.rhythm.beat(beat.at, beat.drop);
        if (bend !== null) this.bends.push(bend);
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
    const bent = this.bendNow !== null && this.bendNow < BENT;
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
    // One lucky look is not enough: the elbows must have been visible in at least a third of the compressions.
    const straight = this.bends.length >= Math.max(3, reps.length / 3) ? median(this.bends) : null;
    const arms: Finding = {
      id: "straight-arms",
      verdict: straight === null || (straight >= BENT && straight < STRAIGHT.min) ? "unsure" : straight < BENT ? "not-yet" : "good",
      value: straight === null ? null : Math.round(straight),
      unit: "degrees",
      goal: STRAIGHT,
    };
    const used = median(this.handsUsed);
    const hands: Finding[] = this.oneHand
      ? [{ id: "hands", verdict: used === null ? "unsure" : "good", value: used === null ? null : Math.round(used), unit: "times" }]
      : [];
    return {
      practice: this.practice,
      way: "camera",
      lasted: reps.length ? reps[reps.length - 1].at - reps[0].at : 0,
      findings: [...this.rhythm.findings(), ...hands, ...(this.oneHand ? [] : [arms])],
      notMeasured: ["depth", "force", "release", "place-on-chest", "breaths"],
      reps,
      pauses,
      seen: this.lookedFor ? this.seenFor / this.lookedFor : 0,
      next: this.rhythm.next() ?? (arms.verdict === "not-yet" ? "straighten-arms" : null),
    };
  }

  /** Mean angle of both elbows, or null when this view cannot show it. */
  private bend(arms: Arm[], size: number): number | null {
    if (arms.length < 2) return null;
    const [a, b] = arms;
    const { aspect } = this.settings;
    const front =
      Math.min(a.sure, b.sure) >= FRONT.sure &&
      Math.abs(a.shoulder.x - b.shoulder.x) * aspect > FRONT.shoulders * size &&
      far(a.wrist, b.wrist, aspect) < FRONT.gap * size;
    return front ? (a.bend + b.bend) / 2 : null;
  }

  private lose(): void {
    this.rhythm.lose();
    this.beats.forget();
    this.height.forget();
    this.shoulders.forget();
    this.past = [];
  }

  /** The hands lie on each other, straight below the shoulders, and the whole body came down with them. */
  private isPress(at: number): boolean {
    const way = this.past.filter((m) => m.t >= at - BACK && m.t <= at + 60);
    if (way.length < 3) return false;
    const drop = (of: (m: Moment) => number) => Math.max(...way.map(of)) - Math.min(...way.map(of));
    const sink = drop((m) => m.shoulders);
    const low = median(way.map((m) => m.lowest))! > BELOW;
    const alone = sink < SINK || sink < FOLLOW * drop((m) => m.hands);
    // Hands that go up and down in the right place while the body stays: the arms do the work.
    this.armsOnly = low && alone ? this.armsOnly + 1 : 0;
    if (!low || alone) return false;
    const gap = median(way.flatMap((m) => (m.gap === null ? [] : [m.gap])));
    const together = gap === null || gap < TOGETHER;
    if (this.oneHand) {
      this.handsUsed.push(together ? 2 : 1);
      return true;
    }
    const both = together && median(way.map((m) => m.below))! > BELOW;
    this.apart = both ? 0 : this.apart + 1;
    return both;
  }

  private hint(bent: boolean): HintCode | null {
    if (this.apart >= 3) return "both-hands";
    if (this.armsOnly >= 4) return "whole-body";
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

interface Moment {
  t: number;
  hands: number;
  shoulders: number;
  /** Between the wrists; null when only one arm can be seen. */
  gap: number | null;
  /** From the shoulders down to the wrists: the mean of both arms, and the arm that reaches lower. */
  below: number;
  lowest: number;
}

function pose(arms: Arm[], size: number, aspect: number): Pick<Moment, "gap" | "below" | "lowest"> {
  return {
    lowest: Math.max(...arms.map((a) => a.wrist.y - a.shoulder.y)) / size,
    gap: arms.length === 2 ? far(arms[0].wrist, arms[1].wrist, aspect) / size : null,
    below: arms.reduce((sum, a) => sum + a.wrist.y - a.shoulder.y, 0) / arms.length / size,
  };
}

/**
 * Height of a point of both arms in arm lengths. Only the steps between two pictures are added up, each arm
 * against itself, so that nothing jumps when one arm is lost or the measured arm length settles.
 */
class Height {
  private y = 0;
  private last: Partial<Record<Arm["side"], number>> = {};

  constructor(private readonly of: (arm: Arm) => number) {}

  push(arms: Arm[], size: number): number {
    let step = 0;
    let known = 0;
    const now: typeof this.last = {};
    for (const a of arms) {
      const before = this.last[a.side];
      const y = this.of(a);
      if (before !== undefined) {
        step += (before - y) / size;
        known++;
      }
      now[a.side] = y;
    }
    if (known) this.y += step / known;
    this.last = now;
    return this.y;
  }

  forget(): void {
    this.last = {};
  }
}
