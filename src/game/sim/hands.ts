/** Listens to the pushes of one pair of hands: how fast, how deep, whether the chest comes back, how long they pause. */
export const RATE = { min: 100, max: 120 } as const;

export type Push = { at: number; depth: number; up: number; rate: number | null };

export class Hands {
  readonly pushes: Push[] = [];
  /** Seconds in which nobody pushed although somebody should have. */
  idle = 0;
  longest = 0;
  private gap = 0;
  private excused = -1;
  private begun = false;

  add(at: number, depth: number, up: number): Push {
    const last = this.pushes[this.pushes.length - 1];
    const since = last ? Math.max(last.at, this.excused) : at;
    if (at - since > 1.6) this.longest = Math.max(this.longest, at - since);
    this.pushes.push({ at, depth, up, rate: null });
    const p = this.pushes[this.pushes.length - 1];
    p.rate = this.rate(at);
    this.begun = true;
    this.gap = 0;
    return p;
  }

  /** Up to this moment nobody was allowed to push: the machine was looking or giving a shock. */
  excuse(until: number) {
    this.excused = until;
  }

  step(dt: number) {
    if (!this.begun) return;
    this.gap += dt;
    if (this.gap > 1.6) this.idle += dt;
  }

  /** Pushes a minute over the last few, or null when there is no rhythm yet. */
  rate(now: number): number | null {
    const p = this.pushes;
    const n = p.length;
    if (n < 3 || now - p[n - 1].at > 1.6) return null;
    let i = n - 1;
    while (i > 0 && n - i < 7 && p[i].at - p[i - 1].at < 1.6) i--;
    const steps = n - 1 - i;
    return steps < 2 ? null : Math.round((60 * steps) / (p[n - 1].at - p[i].at));
  }

  get since() {
    return this.gap;
  }

  /** The share of pushes that kept the speed, went deep enough, and let the chest come back. */
  shares() {
    const n = this.pushes.length || 1;
    const share = (f: (p: Push) => boolean) => this.pushes.filter(f).length / n;
    return {
      count: this.pushes.length,
      speed: share((p) => p.rate !== null && p.rate >= RATE.min - 3 && p.rate <= RATE.max + 4),
      depth: share((p) => p.depth >= 0.85),
      up: share((p) => p.up >= 0.75),
    };
  }
}
