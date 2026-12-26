/** How large the picture is and what is left out, from everything down to what still has to be there. */
const RUNGS = [
  { share: 1, light: 0 },
  { share: 0.78, light: 0 },
  { share: 0.6, light: 0 },
  { share: 0.46, light: 1 },
  { share: 0.34, light: 1 },
  { share: 0.26, light: 2 },
  { share: 0.18, light: 2 },
  { share: 0.1, light: 3 },
] as const;

/** Sixty pictures a second, with a little room for the clock of the browser. */
const FLUENT = 18.2;
/** Above this many milliseconds a picture the hand feels it. */
const HEAVY = 50;
/** This is no longer slow, it stands still. */
const FROZEN = 350;

/**
 * Keeps the game quick under the hand. It gives up size first and effects after that. When a smaller picture
 * does not help, because something else holds the machine up, it takes the better picture back.
 */
export class Pace {
  private rung = 0;
  /** Milliseconds between two pictures, smoothed. */
  mean = 16.7;
  private since = 0;
  private pictures = 0;
  private before = 0;
  private useless = 0;
  private restUntil = 0;
  private calm = 0;
  private patience = 7000;
  private climbed = -1e9;
  private heavyFor = 0;
  private frozen = 0;
  private odd = false;
  /** Nothing more can be done here, and it is still slow. */
  strained = false;

  /** `soft`: the browser draws without the graphics card. Then there is no use in trying the large picture first. */
  constructor(soft = false) {
    if (!soft) return;
    this.rung = RUNGS.length - 1;
    this.strained = true;
  }

  get share(): number {
    return RUNGS[this.rung].share;
  }
  get light(): number {
    return RUNGS[this.rung].light;
  }

  private to(rung: number, now: number) {
    this.before = this.mean;
    this.rung = Math.max(0, Math.min(RUNGS.length - 1, rung));
    this.since = now;
    this.pictures = 0;
    this.calm = 0;
    return true;
  }

  /** One picture later, `gap` milliseconds after the last one. True when size or effects have changed. */
  step(gap: number, now: number): boolean {
    this.pictures++;
    if (gap > FROZEN) {
      if (++this.frozen >= 3 && this.rung < RUNGS.length - 1) {
        this.frozen = 0;
        this.mean = gap;
        // If it was only a short hitch, the way back is short as well.
        this.patience = 1500;
        this.climbed = -1e9;
        return this.to(RUNGS.length - 1, now);
      }
    } else this.frozen = 0;
    // A single long pause says nothing about the machine: it was busy with something else.
    this.odd = gap > 120 && gap > this.mean * 5 && !this.odd;
    if (this.odd) return false;
    // The first pictures at a new size are slow because of the change itself.
    if (this.pictures < 4) return false;
    this.mean += (Math.min(gap, 1000) - this.mean) * (this.pictures < 12 ? 0.3 : 0.07);
    this.calm = gap > 22 ? 0 : this.calm + gap;
    this.heavyFor = this.mean > HEAVY ? this.heavyFor + gap : 0;
    if (this.heavyFor > 9000) this.strained = true;
    const settled = this.pictures > 40 || (this.pictures > 8 && now - this.since > 1100);
    if (!settled || now < this.restUntil) return false;

    if (this.mean > FLUENT + 1.6) {
      if (this.before && this.mean > this.before * 0.92) this.useless++;
      else this.useless = 0;
      this.before = 0;
      // A screen shows only whole sixtieths, so a gain may stay hidden for two steps. After three it is none.
      if (this.useless >= 3 || (this.useless && this.rung === RUNGS.length - 1)) {
        // Smaller was not quicker. Then rather a clear picture, and another try in a while.
        const back = this.rung - this.useless;
        this.useless = 0;
        this.restUntil = now + 25000;
        return this.to(this.mean > HEAVY ? Math.max(this.rung, 3) : back, now);
      }
      if (this.rung === RUNGS.length - 1) return false;
      if (now - this.climbed < 6000) this.patience *= 2;
      return this.to(this.rung + (this.mean > 140 ? 4 : this.mean > 60 ? 2 : 1), now);
    }
    if (this.rung > 0 && this.calm > this.patience) {
      this.climbed = now;
      this.useless = 0;
      this.before = 0;
      const changed = this.to(this.rung - 1, now);
      this.before = 0;
      return changed;
    }
    return false;
  }
}
