import { Beats } from "../beats";
import { median } from "../body";
import type { Move, PracticeEvent, PracticeId, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Steady } from "./judge";
import { Rhythm } from "./rhythm";

/** Seconds. Slower changes than this are the phone being tilted, not pressed. */
const SETTLE = 0.45;
/** Seconds. Long enough to keep the rhythm, short enough to forget a jolt. */
const LEAK = 0.22;
/** Seconds over which the direction of the movement is found. */
const AIM = 1.2;
/** The smallest travel that is believed, in metres of the leaky sum. Below it there is only noise. */
const LEAST = 0.0002;
/** m/s². A phone that lies still trembles less than this. */
const STILL = 0.35;

/** A push that arrives with less than this part of the usual strength is not a push. */
const WEAK = 0.3;

type Vector = [number, number, number];

/**
 * Compressions felt by a phone that lies under the cushion. Acceleration shows every push as
 * several spikes, so it is summed twice into something like a movement, in which one push is one
 * wave. The sum leaks: it gives the rhythm, and it can never give a depth.
 */
export class PhoneCompressionsJudge implements Judge {
  private readonly beats = new Beats({ least: LEAST, part: 0.4, closest: 290 });
  private readonly rhythm = new Rhythm();
  private readonly quiet = new Steady(800, 60000);
  private gravity: Vector | null = null;
  private spread = [0, 0, 0, 0, 0, 0];
  private axis: Vector = [0.4, 0.5, 0.77];
  private speed = 0;
  private place = 0;
  private shake = 0;
  private t = 0;
  private events: PracticeEvent[] = [];
  private ready = false;
  private readonly drops: number[] = [];
  now: JudgeNow = { enough: false, trouble: ["phone-moved"], hint: null, readings: [], step: null, began: null, over: false, sight: null };

  constructor(
    private readonly settings: JudgeSettings,
    private readonly practice: PracticeId = "compressions",
  ) {}

  move({ t, a }: Move): void {
    const gap = (t - this.t) / 1000;
    this.t = t;
    if (!this.gravity || gap > 0.5) {
      // The browser gave nothing for a while: what happened meanwhile is not known.
      this.gravity = [...a];
      this.speed = this.place = 0;
      this.beats.forget();
      if (this.rhythm.began !== null) this.rhythm.lose();
      return;
    }
    const dt = Math.max(0.001, gap);
    const g = this.gravity;
    const slow = 1 - Math.exp(-dt / SETTLE);
    for (let i = 0; i < 3; i++) g[i] += (a[i] - g[i]) * slow;
    const d: Vector = [a[0] - g[0], a[1] - g[1], a[2] - g[2]];
    this.aim(d, dt);
    const along = d[0] * this.axis[0] + d[1] * this.axis[1] + d[2] * this.axis[2];
    this.shake += (Math.hypot(...d) - this.shake) * (1 - Math.exp(-dt / 0.3));
    const leak = Math.exp(-dt / LEAK);
    this.speed = (this.speed + along * dt) * leak;
    this.place = (this.place + this.speed * dt) * leak;

    const beat = this.beats.push(t, this.place);
    if (beat && this.isPress(beat.drop)) this.rhythm.beat(beat.at);
    this.rhythm.tick(t);
    // Somebody who begins at once does not have to wait for the phone to lie still.
    if (!this.ready && (this.quiet.push(t, this.shake < STILL) || this.rhythm.began !== null)) {
      this.ready = true;
      this.events.push({ type: "sight", at: t, enough: true, trouble: [] });
    }
    this.events.push(...this.rhythm.events.splice(0));

    const { target, length } = this.settings;
    const began = this.rhythm.began;
    const trouble: TroubleCode[] = this.ready ? [] : ["phone-moved"];
    this.now = {
      enough: this.ready,
      trouble,
      hint: this.rhythm.hint(),
      readings: this.rhythm.readings(t),
      step: "compress",
      began,
      over: began !== null && ((target !== null && this.rhythm.reps.length >= target) || (length !== null && t - began >= length)),
      sight: null,
    };
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const { reps, pauses } = this.rhythm;
    return {
      practice: this.practice,
      way: "phone",
      lasted: reps.length ? reps[reps.length - 1].at - reps[0].at : 0,
      findings: this.rhythm.findings(),
      notMeasured: ["depth", "force", "release", "arms", "place-on-chest", "breaths"],
      reps,
      pauses,
      seen: this.ready ? 1 : 0,
      next: this.rhythm.next(),
    };
  }

  /** After a few pushes it is known how strong they arrive; steps in the room and a moved cushion are weaker. */
  private isPress(drop: number): boolean {
    const usual = this.drops.length >= 8 ? median(this.drops)! : 0;
    if (drop < usual * WEAK) return false;
    this.drops.push(drop);
    if (this.drops.length > 40) this.drops.shift();
    return true;
  }

  /** The direction in which the phone moves most: it may lie in any way under the cushion. */
  private aim(d: Vector, dt: number): void {
    const k = 1 - Math.exp(-dt / AIM);
    const s = this.spread;
    const now = [d[0] * d[0], d[1] * d[1], d[2] * d[2], d[0] * d[1], d[0] * d[2], d[1] * d[2]];
    for (let i = 0; i < 6; i++) s[i] += (now[i] - s[i]) * k;
    // A little of every direction, so that it can still turn when the phone has slipped.
    const [x, y, z] = this.axis.map((v) => v + 0.002);
    const n: Vector = [s[0] * x + s[3] * y + s[4] * z, s[3] * x + s[1] * y + s[5] * z, s[4] * x + s[5] * y + s[2] * z];
    const size = Math.hypot(...n);
    if (size > 1e-9) this.axis = [n[0] / size, n[1] / size, n[2] / size];
  }
}
