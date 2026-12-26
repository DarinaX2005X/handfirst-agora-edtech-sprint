import type { HintCode, Look, Move, PracticeEvent, PracticeResult, Reading, Sight, StepCode, TroubleCode } from "../types";

/**
 * Turns the numbers of the pictures, or of the motion sensor, into what the learner did.
 * A judge has no clock and no browser: the same numbers always give the same answer, so a
 * recording can be judged again in a test.
 */
export interface Judge {
  look?(look: Look): void;
  move?(move: Move): void;
  readonly now: JudgeNow;
  /** Events since the last call. */
  takeEvents(): PracticeEvent[];
  finish(): PracticeResult;
}

export interface JudgeNow {
  /** Enough can be seen, steadily, to begin. */
  enough: boolean;
  trouble: TroubleCode[];
  hint: HintCode | null;
  readings: Reading[];
  step: StepCode | null;
  /** The moment of the first counted movement. */
  began: number | null;
  /** The practice has reached its end by itself. */
  over: boolean;
  sight: Sight | null;
  /** Places whose colour the next looks should bring: x, y and radius, all from 0 to 1 (radius in heights). */
  watch?: [number, number, number][];
}

export interface JudgeSettings {
  aspect: number;
  target: number | null;
  length: number | null;
}

/**
 * The models see fewer pictures than the camera gives. In between, what they saw last still holds;
 * before they have seen anything, nothing can be said about the person at all.
 */
export class Latest {
  /** No model has looked yet. */
  early = true;
  private last: Look | null = null;

  of(look: Look): Look {
    if (look.looked !== false) {
      this.last = look;
      this.early = false;
      return look;
    }
    return this.last ? { ...look, pose: this.last.pose, hands: this.last.hands } : look;
  }
}

/** Says yes only when something has been true for a while, and no only when it has been false for a while. */
export class Steady {
  private since: number | null = null;
  value = false;

  constructor(
    private readonly on: number,
    private readonly off: number,
  ) {}

  push(t: number, now: boolean): boolean {
    if (now === this.value) this.since = null;
    else {
      this.since ??= t;
      if (t - this.since >= (now ? this.on : this.off)) {
        this.value = now;
        this.since = null;
      }
    }
    return this.value;
  }
}

/** With fewer pictures a second than this, pushes fall between two of them. */
const FEWEST = 6;

/** Pictures per second over the last second. */
export class Pace {
  private times: number[] = [];

  constructor(private readonly fewest = FEWEST) {}

  /** Too few pictures to follow a push. Say so, and do not call it a pause. */
  get tooFew(): boolean {
    const span = this.times[this.times.length - 1] - this.times[0];
    return span > 700 && ((this.times.length - 1) * 1000) / span < this.fewest;
  }

  push(t: number): number {
    this.times.push(t);
    while (this.times.length > 2 && t - this.times[0] > 1000) this.times.shift();
    const span = t - this.times[0];
    return span > 0 ? ((this.times.length - 1) * 1000) / span : 0;
  }
}

export function stand(value: number | null, goal?: { min?: number; max?: number }): Reading["stands"] {
  if (value === null) return "unknown";
  if (goal?.min !== undefined && value < goal.min) return "below";
  if (goal?.max !== undefined && value > goal.max) return "above";
  return "inside";
}
