/**
 * Finds the turning points of a movement that goes down and up: one beat is one lowest point.
 *
 * It keeps no filter window. A lowest point counts as soon as the hands have come back up by a
 * part of what they usually travel, so a beat is known about a quarter of a second after it
 * happened, and a slow drift of the picture does not matter.
 */
export interface Beat {
  /** The moment of the lowest point, finer than the time between two pictures. */
  at: number;
  /** How far the hands came down to it. */
  drop: number;
}

export interface BeatOptions {
  /** The smallest travel that is a movement at all, in the unit of the signal. */
  least: number;
  /** One movement never counts for more than this when the usual travel is learned. */
  most?: number;
  /** The part of the usual travel after which a turn is believed. */
  part?: number;
  /** Two lowest points closer than this (ms) are one. */
  closest?: number;
}

export class Beats {
  private rising = false;
  private high = -Infinity;
  private low = Infinity;
  private lowAt = 0;
  private lowBefore: Sample | null = null;
  private lowAfter: Sample | null = null;
  private last: Sample | null = null;
  private drops: number[] = [];
  private lastBeat = -1e6;
  private readonly least: number;
  private readonly most: number;
  private readonly part: number;
  private readonly closest: number;

  constructor(options: BeatOptions) {
    this.least = options.least;
    this.most = options.most ?? Infinity;
    this.part = options.part ?? 0.35;
    this.closest = options.closest ?? 260;
  }

  /** The usual travel of the last beats. */
  get travel(): number {
    if (!this.drops.length) return this.least;
    const s = [...this.drops].sort((a, b) => a - b);
    return s[(s.length - 1) >> 1];
  }

  /** `y` grows upwards. Gives a beat when one has just been confirmed. */
  push(t: number, y: number): Beat | null {
    const now = { t, y };
    // One big movement, like putting the hands down, must not hide the small ones after it:
    // the usual travel is capped, and it is forgotten when nothing comes.
    const quiet = Math.max(0, t - this.lastBeat - 700) / 400;
    const turn = Math.max(this.least, this.travel * this.part * 0.5 ** Math.min(quiet, 9));
    let beat: Beat | null = null;
    if (this.high === -Infinity) this.high = y;

    if (this.rising) {
      if (y > this.high) this.high = y;
      else if (this.high - y > turn) {
        this.rising = false;
        this.low = y;
        this.lowAt = t;
        this.lowBefore = this.last;
        this.lowAfter = null;
      }
    } else {
      if (this.lowAfter === null && this.low !== Infinity && t > this.lowAt) this.lowAfter = now;
      if (y < this.low) {
        this.low = y;
        this.lowAt = t;
        this.lowBefore = this.last;
        this.lowAfter = null;
      } else if (y - this.low > turn) {
        const drop = this.high - this.low;
        const at = this.finer();
        this.rising = true;
        this.high = y;
        if (drop >= turn && at - this.lastBeat >= this.closest) {
          beat = { at, drop };
          this.lastBeat = at;
          this.drops.push(Math.min(drop, this.most));
          if (this.drops.length > 7) this.drops.shift();
        }
      }
    }
    this.last = now;
    return beat;
  }

  /** After a gap in the picture the old turning points mean nothing. */
  forget(): void {
    this.rising = false;
    this.high = -Infinity;
    this.low = Infinity;
    this.last = null;
    this.lowBefore = null;
    this.lowAfter = null;
  }

  /** A pause may be followed by a gentler or a stronger movement. */
  forgetTravel(): void {
    this.drops = [];
  }

  /** The lowest point of a parabola through the lowest picture and its two neighbours. */
  private finer(): number {
    const a = this.lowBefore;
    const c = this.lowAfter;
    if (!a || !c) return this.lowAt;
    const h1 = this.lowAt - a.t;
    const h2 = c.t - this.lowAt;
    if (h1 <= 0 || h2 <= 0) return this.lowAt;
    const d1 = (this.low - a.y) / h1;
    const d2 = (c.y - this.low) / h2;
    const curve = (d2 - d1) / (h1 + h2);
    if (curve <= 0) return this.lowAt;
    const slope = (d1 * h2 + d2 * h1) / (h1 + h2);
    return this.lowAt + Math.max(-h1 / 2, Math.min(h2 / 2, -slope / (2 * curve)));
  }
}

interface Sample {
  t: number;
  y: number;
}
