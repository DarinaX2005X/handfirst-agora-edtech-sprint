/**
 * The beat for chest compressions, 100 to 120 a minute, placed on the clock of the sound card. A timer of the
 * page only looks ahead: a late timer never makes a late beat.
 */
export const SLOWEST = 100;
export const FASTEST = 120;
const AHEAD = 0.35;
const LOOK = 0.08;

export interface BeatHost {
  /** Seconds on the clock of the sound card. */
  now(): number;
  /** Sounds one beat at that moment. */
  tick(at: number, count: number): void;
}

export class Beat {
  private timer: ReturnType<typeof setInterval> | null = null;
  private first = 0;
  private gap = 60 / 110;
  private count = 0;

  constructor(private readonly host: BeatHost) {}

  get running(): boolean {
    return this.timer !== null;
  }

  get rate(): number {
    return 60 / this.gap;
  }

  /** Returns the moment of the first beat. */
  start(rate = 110, delay = 0.15): number {
    this.stop();
    this.gap = 60 / Math.min(FASTEST, Math.max(SLOWEST, rate));
    this.first = this.host.now() + delay;
    this.count = 0;
    this.timer = setInterval(() => this.plan(), LOOK * 1000);
    this.plan();
    return this.first;
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /** The moment of beat number n, counted from 0. */
  at(n: number): number {
    return this.first + n * this.gap;
  }

  /** The next beat that has not been heard yet, for something that has to begin on the beat. */
  next(from = this.host.now()): { count: number; at: number } {
    const count = Math.max(0, Math.ceil((from - this.first) / this.gap - 1e-9));
    return { count, at: this.at(count) };
  }

  /** 0 on the beat, rising to 1 just before the next one. */
  phase(at = this.host.now()): number {
    const turn = (at - this.first) / this.gap;
    return turn - Math.floor(turn);
  }

  /** How far a push was from the nearest beat, in seconds. Negative is early. */
  offset(at = this.host.now()): number {
    const turn = (at - this.first) / this.gap;
    return (turn - Math.max(0, Math.round(turn))) * this.gap;
  }

  private plan(): void {
    const now = this.host.now();
    // After a long sleep of the page the missed beats are left out instead of being played all at once.
    this.count = Math.max(this.count, Math.ceil((now - this.first) / this.gap - 1e-9));
    while (this.at(this.count) < now + AHEAD) {
      this.host.tick(this.at(this.count), this.count);
      this.count++;
    }
  }
}

/** Pushes a minute, from the moments of the last pushes. Null until there are three. */
export function paceOf(pushes: readonly number[], last = 6): number | null {
  const recent = pushes.slice(-last);
  if (recent.length < 3) return null;
  const gaps = recent.slice(1).map((at, i) => at - recent[i]!).sort((a, b) => a - b);
  const middle = gaps.length % 2 ? gaps[(gaps.length - 1) / 2]! : (gaps[gaps.length / 2 - 1]! + gaps[gaps.length / 2]!) / 2;
  return middle > 0 ? 60 / middle : null;
}
