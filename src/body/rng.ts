// One seed, one run. Every chance in the model is drawn from here, so two runs
// with the same seed and the same acts come out the same on any machine.

/** mulberry32: small, fast and the same everywhere, because it only uses 32-bit maths. */
export class Rng {
  private state: number;

  constructor(seed: number) {
    // Mix the seed so that 1, 2, 3 do not behave like neighbours.
    let s = (seed | 0) ^ 0x9e3779b9;
    s = Math.imul(s ^ (s >>> 16), 0x21f0aaad);
    s = Math.imul(s ^ (s >>> 15), 0x735a2d97);
    this.state = (s ^ (s >>> 15)) >>> 0;
  }

  /** 0 up to but not including 1. */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** True with the given chance. */
  chance(p: number): boolean {
    return this.next() < p;
  }

  between(lo: number, hi: number): number {
    return lo + (hi - lo) * this.next();
  }

  /** A fresh stream that depends on this one, for a part of the model that must not
   *  shift all the other draws when it asks for one more number. */
  fork(tag: number): Rng {
    return new Rng((this.state ^ Math.imul(tag + 1, 0x85ebca6b)) | 0);
  }
}
