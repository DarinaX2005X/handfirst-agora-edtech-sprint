import { type Arm, SHOULDER, SIDES, WRIST, arm, far, inside, median, sightOf, spot } from "../body";
import type { Finding, HintCode, Look, PracticeEvent, PracticeId, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Latest, Pace, Steady } from "./judge";
import { Pushes, type Tuning } from "./pushes";
import { Rhythm } from "./rhythm";
import { type BodyTuning, BodyWitness, HandsWitness, type Refusal } from "./witness";

/** Milliseconds after a push in which it is taken for granted that the person is still there. */
const GOING = 1200;
/** So much of the height the calm parts of the picture may move from one picture to the next. */
const SHAKE = 0.0009;
/** Milliseconds without anybody in the picture. */
const AWAY = 900;
/** Two hands on one place, in arm lengths; from the side the model puts them up to 0.45 apart. */
const TOGETHER = 0.5;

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
  private readonly pushes: Pushes;
  private readonly rhythm = new Rhythm(1, 2);
  private readonly steady = new Steady(700, 900);
  private readonly pace = new Pace();
  private readonly latest = new Latest();
  private readonly lengths: number[] = [];
  private readonly bends: number[] = [];
  private bendNow: number | null = null;
  private t = 0;
  private seenFor = 0;
  private lookedFor = 0;
  private events: PracticeEvent[] = [];
  /** A small child is pressed with one hand, a bigger one with two: both are right. */
  private readonly oneHand: boolean;
  /** Why the last movements were not counted. */
  private refusals: Refusal[] = [];
  private readonly handsUsed: number[] = [];
  private here = 0;
  private middle = 0;
  private swing = 0.05;
  now: JudgeNow = { enough: false, trouble: ["nobody"], hint: null, readings: [], step: null, began: null, over: false, sight: null };

  constructor(
    private readonly settings: JudgeSettings,
    private readonly practice: PracticeId = "compressions",
    tuning: Partial<Tuning & BodyTuning> = {},
  ) {
    this.oneHand = practice === "child-compressions";
    this.pushes = new Pushes(new BodyWitness(settings.aspect, this.oneHand, tuning), tuning, new HandsWitness(settings.aspect));
  }

  look(raw: Look): void {
    const { aspect, target, length } = this.settings;
    const look = this.latest.of(raw);
    const { early } = this.latest;
    const before = this.t;
    this.t = look.t;
    // Another tab was open, or the device was busy: what happened meanwhile is not known.
    if (look.t - before > 1000) this.lose();
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure >= SURE && inside(a.wrist));
    // While pushes are being seen nothing is wrong, even if the model has lost an arm or the person.
    const pushing = this.rhythm.last !== null && look.t - this.rhythm.last < GOING;
    const blind = this.blind(look);
    const trouble = blind ? [blind] : pushing || early ? [] : this.trouble(look, arms);
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) this.events.push({ type: "sight", at: look.t, enough, trouble });
    // Nobody there and nothing moves: what happens meanwhile is not known, so it is not a pause.
    if (look.pose || pushing || early) this.here = look.t;
    else if (look.t - this.here > AWAY) this.rhythm.lose();

    if (arms.length) {
      this.lengths.push(median(arms.map((a) => a.length))!);
      if (this.lengths.length > 90) this.lengths.shift();
      const bend = this.bend(arms, median(this.lengths)!);
      if (bend !== null) this.bendNow = this.bendNow === null ? bend : this.bendNow + (bend - this.bendNow) * 0.15;
      else this.bendNow = null;
    } else this.bendNow = null;

    // Better to say that nothing can be seen than to guess what hands outside the picture do.
    const unseen = blind !== null && !enough;
    if (unseen) this.rhythm.lose();
    const all = this.pushes.push(raw);
    const found = unseen ? [] : all;
    for (const { at, drop } of found) {
      // Pushes that have been waiting come together, and a pause between them was a pause.
      this.rhythm.tick(at);
      this.rhythm.beat(at, drop);
      if (this.bendNow !== null) this.bends.push(this.bendNow);
      if (this.oneHand) this.handsUsed.push(this.together(arms) ? 2 : 1);
    }
    if (found.length > 1) this.rhythm.correct();
    else if (!this.pushes.learned && !unseen) this.rhythm.guess(this.pushes.maybe);
    this.refusals = found.length ? [] : this.pushes.refused ? [...this.refusals.slice(-5), this.pushes.refused] : this.refusals;
    this.pushes.refused = null;
    const y = this.pushes.height;
    this.middle += (y - this.middle) * 0.04;
    this.swing = Math.max(0.04, this.swing * 0.99, Math.abs(y - this.middle));
    const push = look.pose ? Math.max(-1, Math.min(1, (this.middle - y) / this.swing)) : null;
    this.rhythm.tick(look.t);

    // While the models are still on their way only what is sure takes the learner into the practice.
    const began = early ? this.rhythm.began : this.rhythm.first;
    if (this.rhythm.began !== null) {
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
      hands: this.pushes.lonely ?? undefined,
      began,
      over:
        this.rhythm.began !== null &&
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
      ask: null,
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
    this.pushes.lose();
  }

  private together(arms: Arm[]): boolean {
    return arms.length < 2 || far(arms[0].wrist, arms[1].wrist, this.settings.aspect) < TOGETHER * median(this.lengths)!;
  }

  private hint(bent: boolean): HintCode | null {
    const same = (what: string, times: number) => this.refusals.length >= times && this.refusals.slice(-times).every((r) => r === what);
    if (same("hands-apart", 3)) return "both-hands";
    if (same("arms-only", 4)) return "whole-body";
    const hint = this.rhythm.hint();
    return hint === "good-rhythm" && bent ? "straighten-arms" : hint;
  }

  /** What makes every number a guess, even in the middle of pushing. */
  private blind(look: Look): TroubleCode | null {
    if (this.pace.tooFew) return "busy";
    if (this.pushes.shake > SHAKE) return "camera-moves";
    const wrists = [spot(look, WRIST.left), spot(look, WRIST.right)];
    return wrists.every((p) => p !== null && !inside(p)) ? "hands-hidden" : null;
  }

  private trouble(look: Look, arms: Arm[]): TroubleCode[] {
    if (look.light !== undefined && look.light < 0.12) return ["too-dark"];
    // Without a shoulder it is a pattern on the wall that looked like somebody.
    if (!SIDES.some((s) => (spot(look, SHOULDER[s])?.sure ?? 0) >= 0.5)) return ["nobody"];
    if (!arms.length) return ["arms-hidden"];
    if (arms.every((a) => a.length < 0.16)) return ["too-far"];
    return [];
  }
}
