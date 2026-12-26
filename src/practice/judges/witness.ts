import { EAR, ELBOW, HIP, NOSE, SHOULDER, WRIST, far, median, spot } from "../body";
import type { Look, Point } from "../types";

/** Why a movement that went down and up was not taken for a push. */
export type Refusal = "small" | "echo" | "too-big" | "hands-high" | "hands-apart" | "arms-only" | "body-still" | "hands-travel";

export interface Word {
  /** Whether enough of the person was seen in this time to say anything. */
  seen: boolean;
  against: Refusal | null;
}

type Hand = Point & { side: "left" | "right" };

/**
 * The drift of the picture says that something goes down and up. A witness says whose movement it
 * is: it has followed the points that a model finds, and it is asked about every single push.
 */
export interface Witness {
  /** The step down of what it follows, in heights of the picture; null when it cannot be seen. */
  push(look: Look): number | null;
  about(from: number, to: number): Word;
  /** How far apart the hands were at these moments, in sizes of the person; null when unknown. */
  apart(moments: number[]): number | null;
  /** The person has been out of sight: the next step would be a jump. */
  forget(): void;
}

/** The points of the upper body that all go down together in a compression. */
const UPPER = [NOSE, EAR.left, EAR.right, SHOULDER.left, SHOULDER.right, ELBOW.left, ELBOW.right, WRIST.left, WRIST.right];
const SEEN = 0.3;
/** Points less sure than this do not testify about the hands. */
const SURE = 0.5;
/**
 * To speak against a push the hands must be clearly in the picture. When they are outside of it,
 * the model still guesses where they are, and those guesses are often wrong.
 */
const CLEAR = Number(process.env.CLEAR ?? 0.75);
const EDGE = 0.03;
/** With the hands so far apart, in arm lengths, it is asked whether both of them go down. */
const BESIDE = 0.3;
/** Pictures over which the size of the person is taken. */
const SIZES = 45;
/** Milliseconds a witness remembers. */
const MEMORY = 6000;

export interface BodyTuning {
  /** With the hands the body goes down by this, in arm lengths. */
  body: number;
  /** The lower hand is so far below the shoulders, in arm lengths. */
  below: number;
  /** Two hands further apart than this do not press on one place. */
  apart: number;
  /** Hands that come from further away than this are only being laid down. */
  travel: number;
}

export const BODY: BodyTuning = { body: 0.025, below: 0.45, apart: 0.5, travel: 0.45 };

/** The upper body. The middle value of all its points is taken, so that one arm that waves changes nothing. */
export class BodyWitness implements Witness {
  /** Shoulder to elbow to wrist, in heights of the picture. */
  size = 0;
  private readonly sizes: number[] = [];
  private last: (Point | null)[] = [];
  private sum = 0;
  private readonly past: { t: number; sum: number | null; below: number | null; apart: number | null; clear: boolean; hands: Hand[] }[] = [];
  private readonly tuning: BodyTuning;

  constructor(
    private readonly aspect: number,
    private readonly oneHand: boolean,
    tuning: Partial<BodyTuning> = {},
  ) {
    this.tuning = { ...BODY, ...tuning };
  }

  push(look: Look): number | null {
    const all = UPPER.map((i) => spot(look, i));
    const points = all.map((p) => (p && p.sure >= SEEN ? { x: p.x, y: p.y } : null));
    if (look.pose) this.measure(look);
    const steps = points.flatMap((p, i) => {
      const q = this.last[i];
      return p && q && this.size ? [(p.y - q.y) / this.size] : [];
    });
    this.last = points;
    const upright = this.upright(look);
    const step = upright && steps.length >= 4 ? median(steps) : null;
    this.sum += step ?? 0;
    this.past.push({ t: look.t, sum: step === null ? null : this.sum, ...(upright ? this.hands(all) : { below: null, apart: null, clear: false, hands: [] }) });
    while (look.t - this.past[0].t > MEMORY) this.past.shift();
    return step === null ? null : step * (this.size || 0.4);
  }

  about(from: number, to: number): Word {
    const way = this.past.filter((s) => s.t >= from && s.t <= to);
    let top = Infinity;
    let fall = 0;
    const falls = way.flatMap((s) => (s.sum === null ? [] : [s.sum]));
    for (const y of falls) {
      top = Math.min(top, y);
      fall = Math.max(fall, y - top);
    }
    const body = falls.length >= Math.max(3, way.length * 0.6) ? fall : null;
    const most = (of: (s: (typeof way)[number]) => number | null) => {
      const all = way.flatMap((s) => of(s) ?? []);
      return all.length >= Math.max(2, way.length / 2) ? median(all) : null;
    };
    const below = most((s) => s.below);
    const apart = most((s) => s.apart);
    const clear = way.filter((s) => s.clear).length >= way.length * 0.6;
    const against = !clear
      ? null
      : below !== null && below < this.tuning.below
        ? "hands-high"
        : (travel(way, this.aspect, this.size) ?? 0) > this.tuning.travel
          ? "hands-travel"
          : !this.oneHand && apart !== null && (apart > this.tuning.apart || (apart > BESIDE && this.alone(way)))
          ? "hands-apart"
          : body !== null && body < this.tuning.body
            ? below !== null
              ? "arms-only"
              : "body-still"
            : null;
    return { seen: body !== null && below !== null, against };
  }

  apart(moments: number[]): number | null {
    return wander(this.past, moments, this.aspect, this.size);
  }

  forget(): void {
    this.last = [];
  }

  /** One hand goes down and the other rests, on a thigh for example. */
  private alone(way: { hands: Hand[] }[]): boolean {
    const [a, b] = (["left", "right"] as const).map((side) => {
      const one = way.flatMap((s) => s.hands.filter((h) => h.side === side).map((h) => h.y));
      return one.length < way.length * 0.6 ? null : reach(one);
    });
    return a !== null && b !== null && Math.min(a, b) < 0.3 * Math.max(a, b);
  }

  /**
   * Seen from behind or in dark clothes the model sometimes puts the body upside down, or on the
   * doll. Such a witness is not heard: nobody presses with the hips above the shoulders.
   */
  private upright(look: Look): boolean {
    const y = (pair: { left: number; right: number }) => {
      const [l, r] = [spot(look, pair.left), spot(look, pair.right)];
      return l && r ? (l.y + r.y) / 2 : null;
    };
    const [shoulders, hips] = [y(SHOULDER), y(HIP)];
    return shoulders === null || hips === null || shoulders - hips < 0.2 * this.size;
  }

  private hands(all: ReturnType<typeof spot>[]): { below: number | null; apart: number | null; clear: boolean; hands: Hand[] } {
    const sure = (i: number) => (all[i] && all[i]!.sure >= SURE ? [all[i]!] : []);
    const shoulders = [...sure(3), ...sure(4)];
    const wrists = [...sure(7), ...sure(8)];
    const hands: Hand[] = [...sure(7).map((p) => ({ side: "left" as const, x: p.x, y: p.y })), ...sure(8).map((p) => ({ side: "right" as const, x: p.x, y: p.y }))];
    if (!shoulders.length || !wrists.length || !this.size) return { below: null, apart: null, clear: false, hands };
    const height = shoulders.reduce((sum, p) => sum + p.y, 0) / shoulders.length;
    return {
      below: (Math.max(...wrists.map((p) => p.y)) - height) / this.size,
      apart: wrists.length === 2 ? far(wrists[0], wrists[1], this.aspect) / this.size : null,
      clear: [...shoulders, ...wrists].every((p) => p.x > EDGE && p.x < 1 - EDGE && p.y > EDGE && p.y < 1 - EDGE) && Math.min(...wrists.map((p) => p.sure)) >= CLEAR,
      hands,
    };
  }

  private measure(look: Look): void {
    const p = (i: number) => spot(look, i)!;
    const arms = (["left", "right"] as const).flatMap((side) => {
      const [s, e, w] = [p(SHOULDER[side]), p(ELBOW[side]), p(WRIST[side])];
      return Math.min(s.sure, e.sure, w.sure) < SEEN ? [] : [far(s, e, this.aspect) + far(e, w, this.aspect)];
    });
    if (!arms.length) return;
    this.sizes.push(Math.max(...arms));
    if (this.sizes.length > SIZES) this.sizes.shift();
    this.size = median(this.sizes)!;
  }
}

/** Root, middle and tip of the thumb: they press, or they go along with the heel of the hand. */
const THUMB = [2, 3, 4];
/** Hands that wander further than this during one push, in palms, are doing something else. */
const TRAVEL = 1.1;

/** Hands close to the camera, without a body: for the small movements of the thumbs. */
export class HandsWitness implements Witness {
  /** Wrist to the root of a finger, in heights of the picture. */
  size = 0;
  private readonly palms: number[] = [];
  private last: Partial<Record<"left" | "right", number[]>> = {};
  private readonly past: { t: number; hands: Hand[] }[] = [];

  constructor(private readonly aspect: number) {}

  push(look: Look): number | null {
    let move = 0;
    let count = 0;
    const now: typeof this.last = {};
    for (const hand of look.hands) {
      const at = (i: number): Point => ({ x: hand.p[i * 3], y: hand.p[i * 3 + 1] });
      // Seen from the finger tips a palm looks short, so the longest side of it counts, over a while.
      this.palms.push(Math.max(far(at(0), at(5), this.aspect), far(at(0), at(17), this.aspect), far(at(5), at(17), this.aspect) * 1.2));
      if (this.palms.length > 60) this.palms.shift();
      this.size = [...this.palms].sort((a, b) => a - b)[Math.floor(this.palms.length * 0.8)];
      now[hand.side] = hand.p;
      const before = this.last[hand.side];
      if (!before) continue;
      for (const i of THUMB) {
        const step = hand.p[i * 3 + 1] - before[i * 3 + 1];
        // A point that jumps by half a palm between two pictures is another hand, not a movement.
        if (Math.abs(step) > 0.5 * this.size) continue;
        move += step;
        count++;
      }
    }
    this.last = now;
    this.past.push({ t: look.t, hands: look.hands.map((h) => ({ side: h.side, x: (h.p[0] + h.p[27]) / 2, y: (h.p[1] + h.p[28]) / 2 })) });
    while (look.t - this.past[0].t > MEMORY) this.past.shift();
    return count ? move / count : null;
  }

  about(from: number, to: number): Word {
    const way = this.past.filter((s) => s.t >= from && s.t <= to);
    if (way.filter((s) => s.hands.length).length < Math.max(3, way.length * 0.5)) return { seen: false, against: null };
    const far = travel(way, this.aspect, this.size);
    return { seen: true, against: far !== null && far > TRAVEL ? "hands-travel" : null };
  }

  apart(moments: number[]): number | null {
    return wander(this.past, moments, this.aspect, this.size);
  }

  forget(): void {
    this.last = {};
  }
}

/**
 * How far the hands travelled in this time, in sizes of the person. One hand may only hold the
 * doll or the towel and slip about; the one that presses stays, so the smaller way counts.
 */
function travel(way: { hands: Hand[] }[], aspect: number, size: number): number | null {
  const sides = (["left", "right"] as const).flatMap((side) => {
    const one = way.flatMap((s) => s.hands.filter((h) => h.side === side));
    return one.length < Math.max(3, way.length * 0.4) ? [] : [Math.hypot(reach(one.map((h) => h.x)) * aspect, reach(one.map((h) => h.y))) / size];
  });
  return sides.length && size ? Math.min(...sides) : null;
}

/** Between the tenth and the ninetieth part, so that one jump of the model changes nothing. */
function reach(all: number[]): number {
  const s = [...all].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) * 0.9)] - s[Math.ceil((s.length - 1) * 0.1)];
}

/**
 * Hands that press come back to the same place with every push; hands that talk do not. One hand
 * may only hold something and slip about, so the one that stays better counts.
 */
function wander(past: { t: number; hands: Hand[] }[], moments: number[], aspect: number, size: number): number | null {
  if (!past.length || !size) return null;
  const at = moments.map((t) => past.reduce((best, s) => (Math.abs(s.t - t) < Math.abs(best.t - t) ? s : best)).hands);
  const sides = (["left", "right"] as const).flatMap((side) => {
    const one = at.flatMap((hands) => hands.filter((h) => h.side === side));
    if (one.length < Math.max(2, moments.length - 1)) return [];
    const width = (of: (h: Hand) => number) => Math.max(...one.map(of)) - Math.min(...one.map(of));
    return [Math.hypot(width((h) => h.x) * aspect, width((h) => h.y)) / size];
  });
  return sides.length ? Math.min(...sides) : null;
}
