import { median } from "../body";
import type { Finding, HintCode, PracticeEvent, Reading, Rep, RepQuality, Side } from "../types";
import { stand } from "./judge";

/** European Resuscitation Council and American Heart Association, 2025: 100 to 120 a minute at any age. */
export const RATE = { min: 100, max: 120 };
/** The rate is known to about two a minute, so a verdict begins a little outside the goal. */
const SLACK = 3;
/** Without a compression for so long the hands have stopped. */
export const PAUSE = 1500;
/**
 * Compressions stop only for breaths or when the defibrillator says so, and in a practice of
 * nothing but compressions there is neither. That no pause belongs there is medicine; the two
 * seconds are our own choice for the practice: they forgive a hand that slips.
 */
export const LONGEST_PAUSE = { max: 2 };

/** Two moments closer than this are the same movement, looked at twice. */
const SAME = 250;
/** Milliseconds after which first movements that nothing followed are taken back. */
const DROPPED = 2500;

/** A movement with less than this part of the usual strength is not a compression. */
const WEAK = 0.3;

/** Counting, rate and pauses of compressions. It does not know whether a camera or a phone found them. */
export class Rhythm {
  readonly reps: Rep[] = [];
  readonly pauses: { at: number; length: number }[] = [];
  readonly events: PracticeEvent[] = [];
  /** Movements not yet believed: one alone is a hand put down, three in a row are compressions. */
  private waiting: number[] = [];
  private pausedAt: number | null = null;
  private stretch: number[] = [];
  private readonly drops: number[] = [];
  /** First movements that have been told but are not sure yet. */
  private guessed: number[] = [];
  /** Since when there is something to see again, after a time out of sight. */
  private back: number | null = -Infinity;

  /** So many are needed to begin, and so many to go on after a pause: one movement alone is a hand that is put down. */
  constructor(
    private readonly needed = 3,
    private readonly again = needed,
  ) {}

  get began(): number | null {
    return this.reps[0]?.at ?? null;
  }

  get last(): number | null {
    return this.reps.at(-1)?.at ?? null;
  }

  get pausing(): boolean {
    return this.pausedAt !== null;
  }

  /**
   * The first movements, before it is known that they are compressions. Each is told at once and
   * the number grows with it. Nothing of them goes into the result, and when no other movement
   * follows they are taken back.
   */
  guess(at: number | null, side?: Side | null): void {
    if (this.reps.length || at === null) return;
    const last = this.guessed.at(-1);
    if (last !== undefined && at - last < SAME) return;
    this.guessed.push(at);
    this.events.push({ type: "rep", at, n: this.guessed.length, quality: "unsure", rate: null, ...(side === undefined ? {} : { side }) });
  }

  private takeBack(): void {
    if (!this.guessed.length) return;
    this.events.push({ type: "recount", at: this.guessed[this.guessed.length - 1], reps: [] });
    this.guessed = [];
  }

  /** When the first of them came, sure or not. */
  get first(): number | null {
    return this.began ?? this.guessed[0] ?? null;
  }

  /** `drop` is how far the movement went, in any unit that stays the same. */
  beat(at: number, drop: number, side?: Side | null): void {
    if (this.isWeak(drop)) return;
    if (this.stretch.length && this.pausedAt === null) {
      this.add(at, side);
      return;
    }
    const before = this.waiting.at(-1);
    if (before !== undefined && at - before > PAUSE) this.waiting = [];
    this.waiting.push(at);
    this.guess(at);
    if (this.waiting.length < (this.reps.length ? this.again : this.needed)) return;
    if (!even(this.waiting)) {
      this.waiting.shift();
      return;
    }
    if (this.pausedAt !== null) {
      const length = this.waiting[0] - this.pausedAt;
      // It may turn out that somebody had gone on sooner than it seemed.
      if (length > PAUSE) this.pauses.push({ at: this.pausedAt, length });
      this.events.push({ type: "pause", at, length, over: true });
      this.pausedAt = null;
    }
    this.stretch = [];
    const told = this.guessed.length > 0;
    for (const w of this.waiting) this.add(w, side);
    this.waiting = [];
    if (told) this.correct();
  }

  /** Several at once: the list is put right, and only the newest is told as something that happens now. */
  correct(): void {
    this.guessed = [];
    const now = this.events.findLastIndex((e) => e.type === "rep");
    const kept = this.events.filter((e, i) => e.type !== "rep" || i === now);
    const at = kept.findIndex((e) => e.type === "rep");
    if (at >= 0) kept.splice(at, 0, { type: "recount", at: this.reps[this.reps.length - 1].at, reps: this.reps.slice(0, -1) });
    this.events.splice(0, this.events.length, ...kept);
  }

  /** After a few it is known how strong they are. Much weaker ones are steps in the room or a trembling point. */
  private isWeak(drop: number): boolean {
    if (this.drops.length >= 8 && drop < median(this.drops)! * WEAK) return true;
    this.drops.push(drop);
    if (this.drops.length > 40) this.drops.shift();
    return false;
  }

  /** Call it for every picture or sample, so that a stop is noticed without a movement. */
  tick(t: number): void {
    this.back ??= t;
    if (this.guessed.length && t - Math.max(this.guessed[this.guessed.length - 1], this.back) > DROPPED) this.takeBack();
    if (this.stretch.length && this.pausedAt === null && t - this.stretch[this.stretch.length - 1] > PAUSE) {
      this.pausedAt = this.stretch[this.stretch.length - 1];
      this.events.push({ type: "pause", at: this.pausedAt, length: 0, over: false });
    }
  }

  /** The hands were out of sight: what happened meanwhile is not known, so it is not called a pause. */
  lose(): void {
    this.pausedAt = null;
    this.waiting = [];
    this.stretch = [];
    // The first movements stay on the screen for a while: it was not the learner who stopped.
    this.back = null;
  }

  private add(at: number, side?: Side | null): void {
    this.stretch.push(at);
    if (this.stretch.length > 6) this.stretch.shift();
    const rate = rateOf(this.stretch);
    const quality = qualityOf(rate);
    const rep: Rep = { at, quality, rate, ...(side === undefined ? {} : { side }) };
    this.reps.push(rep);
    this.events.push({ type: "rep", n: this.reps.length, ...rep });
  }

  /** The rate of the last few compressions, or null while the hands rest or cannot be seen. */
  get rate(): number | null {
    return this.pausedAt === null ? rateOf(this.stretch) : null;
  }

  hint(): HintCode | null {
    if (this.pausedAt !== null) return "go-on";
    const quality = qualityOf(this.rate);
    if (quality === "unsure") return null;
    return quality === "too-slow" ? "faster" : quality === "too-fast" ? "slower" : "good-rhythm";
  }

  readings(t: number): Reading[] {
    const rate = this.rate;
    const pause = this.pausedAt === null ? null : (t - this.pausedAt) / 1000;
    const quality = qualityOf(rate);
    return [
      { id: "count", value: this.reps.length || this.guessed.length, unit: "times", stands: this.reps.length ? "inside" : "unknown" },
      {
        id: "rate",
        value: rate === null ? null : Math.round(rate),
        unit: "per-minute",
        goal: RATE,
        stands: quality === "unsure" ? "unknown" : quality === "too-slow" ? "below" : quality === "too-fast" ? "above" : "inside",
      },
      { id: "pause", value: pause, unit: "seconds", goal: LONGEST_PAUSE, stands: stand(pause, LONGEST_PAUSE) },
    ];
  }

  findings(): Finding[] {
    const gap = median(this.gaps());
    const rate = gap === null ? null : 60000 / gap;
    const rated = this.reps.filter((r) => r.rate !== null);
    const inRhythm = rated.length ? rated.filter((r) => r.quality === "good").length / rated.length : null;
    const longest = this.pauses.length ? Math.max(...this.pauses.map((p) => p.length)) / 1000 : this.reps.length > 1 ? 0 : null;
    return [
      { id: "count", verdict: this.reps.length ? "good" : "unsure", value: this.reps.length, unit: "times" },
      {
        id: "rate",
        verdict: rate === null ? "unsure" : qualityOf(rate) === "good" ? "good" : "not-yet",
        value: rate === null ? null : Math.round(rate),
        unit: "per-minute",
        goal: RATE,
      },
      {
        id: "in-rhythm",
        verdict: inRhythm === null ? "unsure" : inRhythm >= 0.75 ? "good" : "not-yet",
        value: inRhythm,
        unit: "share",
        goal: { min: 0.75 },
      },
      {
        id: "longest-pause",
        verdict: longest === null ? "unsure" : longest <= LONGEST_PAUSE.max ? "good" : "not-yet",
        value: longest,
        unit: "seconds",
        goal: LONGEST_PAUSE,
      },
    ];
  }

  /** The one thing to say at the end. */
  next(): HintCode | null {
    const f = this.findings();
    const rate = f[1];
    if (f[3].verdict === "not-yet") return "go-on";
    if (rate.value !== null && rate.verdict === "not-yet") return rate.value < RATE.min ? "faster" : "slower";
    return null;
  }

  /** Times between neighbours, without the pauses. */
  private gaps(): number[] {
    const out: number[] = [];
    for (let i = 1; i < this.reps.length; i++) {
      const gap = this.reps[i].at - this.reps[i - 1].at;
      if (gap <= PAUSE) out.push(gap);
    }
    return out;
  }
}

/** A start is believed when the first movements come at even distances. */
function even(times: number[]): boolean {
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  return Math.max(...gaps) < 1200 && Math.max(...gaps) < 1.7 * Math.min(...gaps);
}

function rateOf(times: number[]): number | null {
  if (times.length < 3) return null;
  return (60000 * (times.length - 1)) / (times[times.length - 1] - times[0]);
}

function qualityOf(rate: number | null): RepQuality {
  if (rate === null) return "unsure";
  if (rate < RATE.min - SLACK) return "too-slow";
  if (rate > RATE.max + SLACK) return "too-fast";
  return "good";
}
