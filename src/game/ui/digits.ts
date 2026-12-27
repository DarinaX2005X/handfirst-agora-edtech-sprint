/** Seconds a number rests after its button has gone, so that a finger already on its way hits nothing else. */
const REST = 1.1;
/** Seconds after a question has come or gone in which no number is taken. */
const DAZE = 0.6;

/**
 * Which number key belongs to which button. A button keeps its number for as long as it stands there, and a
 * number is not given to another one right after. Until then the new button has none.
 */
export class Digits {
  private readonly given = new Map<string, { digit: number; seen: number }>();
  private asked = -1;
  private changed = -Infinity;

  /** Tells what is on the screen now. `question` is the moment since when something is asked, or null. */
  update(ids: readonly string[], question: number | null, now: number) {
    // Another run has begun.
    if (now < this.changed) this.changed = -Infinity;
    if ((question ?? -1) !== this.asked) {
      this.asked = question ?? -1;
      this.changed = now;
    }
    for (const [id, g] of this.given) {
      if (ids.includes(id)) g.seen = now;
      else if (now - g.seen > REST || now < g.seen) this.given.delete(id);
    }
    for (const id of ids) {
      if (this.given.has(id)) continue;
      const taken = [...this.given.values()].map((g) => g.digit);
      // Those that are leaving still hold theirs. The new ones wait, so that they get low numbers in their order.
      if ([...this.given].some(([k]) => !ids.includes(k))) break;
      let digit = 1;
      while (taken.includes(digit)) digit++;
      this.given.set(id, { digit, seen: now });
    }
  }

  of(id: string): number | null {
    const d = this.given.get(id)?.digit;
    return d !== undefined && d < 10 ? d : null;
  }

  /** The button of a number, when it stands there and the hand has had time to see it. */
  id(digit: number, now: number): string | null {
    if (this.asked >= 0 || now - this.changed < DAZE) return null;
    for (const [id, g] of this.given) if (g.digit === digit && now - g.seen < 0.35) return id;
    return null;
  }

  /** Whether an answer to the question may be chosen by its number already. */
  ready(now: number) {
    return this.asked >= 0 && now - this.changed >= DAZE;
  }
}
