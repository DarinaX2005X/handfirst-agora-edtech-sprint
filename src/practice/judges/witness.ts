import { EAR, ELBOW, HIP, NOSE, SHOULDER, WRIST, far, median, spot } from "../body";
import type { Look, Point } from "../types";

/** Why a movement that went down and up was not taken for a push. */
export type Refusal = "small" | "echo" | "too-big" | "hands-high" | "hands-apart" | "arms-only" | "body-still" | "hands-travel";

export interface Word {
  /** Whether the person was seen closely enough in this time to vouch for the push. */
  seen: boolean;
  against: Refusal | null;
}

/** How far the picture went down since the last one, in heights of the picture. */
export interface Step {
  t: number;
  step: number;
}

type Hand = Point & { side: "left" | "right" };

/**
 * The drift of the picture says that something goes down and up. A witness says whose movement it
 * is: it has followed the points that a model finds, and it is asked about every single push.
 */
export interface Witness {
  /** The step down of what it follows, in heights of the picture; null when it cannot be seen. */
  push(look: Look): number | null;
  /** The way is the movement of the picture itself, step by step, and the drop is what it went down in this push. */
  about(from: number, to: number, way?: Step[], drop?: number): Word;
  /** How far apart the hands were at these moments, in sizes of the person; null when unknown. */
  apart(moments: number[]): number | null;
  /**
   * How alike somebody who is seen and the picture have gone up and down until now: 1 when they are one
   * movement, about 0 when something else moves in the picture. Null when nobody is seen well enough.
   * `where` is the place in the picture that goes up and down. Somebody who is not there does not do it.
   */
  alike(to: number, steps: Step[], where: Point): number | null;
  /** From this likeness on they are one movement. */
  readonly one: number;
  /** When somebody was last seen clearly enough to be a witness, and how many looks have found nobody since. */
  readonly seenAt: number;
  readonly missed: number;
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
const CLEAR = 0.75;
const EDGE = 0.03;
/** With the hands so far apart, in arm lengths, it is asked whether both of them go down. */
const BESIDE = 0.3;
/** Looks over which the size of the person is taken, and the milliseconds after which a look is too old for it. */
const SIZES = 45;
const OLD = 1800;
/** Milliseconds a witness remembers. */
const MEMORY = 6000;

/** With fewer looks than this during one push, its way down can fall between two of them. */
const DENSE = 5;
/** Then so many looks, not further away than this in milliseconds, say where the hands are. */
const FEW = 3;
const LATELY = 1100;
/** And the looks of so many milliseconds before and after say how the body moves. */
const STROBE = { before: 3500, after: 1500 };
/** So many steps from look to look, at least, before they say anything about the body. */
const PAIRS = 4;
/**
 * Looks that fall on the same moment of every push show nothing moving. This part of a push has to lie between
 * one look and the next: with ten looks a second it is 0.39, with two only 0.18.
 */
const BETWEEN = 0.3;
/** Milliseconds: a look further away than this from the bottom of a push shows the hands somewhere else. */
const PHASE = 60;
/** Then only the way to the side is known, and it counts for this much. */
const ACROSS = 1.4;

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
  readonly one = 0.5;
  seenAt = -Infinity;
  missed = 0;
  /** Shoulder to elbow to wrist, in heights of the picture. */
  size = 0;
  private readonly sizes: { t: number; size: number }[] = [];
  private last: (Point | null)[] = [];
  private sum = 0;
  private readonly past: { t: number; sum: number | null; below: number | null; apart: number | null; clear: boolean; hands: Hand[]; parts: (number | null)[] | null; arms: Point[] }[] = [];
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
    const t = look.at ?? look.t;
    const seen = this.size > SMALLEST ? parts(all) : null;
    if (seen) this.seenAt = t;
    this.missed = seen ? 0 : this.missed + 1;
    this.past.push({ t, sum: step === null ? null : this.sum, ...(upright ? this.hands(all) : { below: null, apart: null, clear: false, hands: [] }), parts: seen, arms: all.slice(3, 9).filter((p) => p !== null && p.sure >= SURE) as Point[] });
    while (look.t - this.past[0].t > MEMORY) this.past.shift();
    return step === null ? null : step * (this.size || 0.4);
  }

  about(from: number, to: number, steps?: Step[], drop = 0): Word {
    const during = this.past.filter((s) => s.t >= from && s.t <= to);
    const dense = during.length >= DENSE;
    const way = dense ? during : nearest(this.past, (from + to) / 2);
    let top = Infinity;
    let fall = 0;
    const falls = way.flatMap((s) => (s.sum === null ? [] : [s.sum]));
    for (const y of falls) {
      top = Math.min(top, y);
      fall = Math.max(fall, y - top);
    }
    const body = !dense && steps ? this.strobe(to, steps, drop) : falls.length >= Math.max(3, way.length * 0.6) ? fall : null;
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
        : (travel(during, this.aspect, this.size) ?? 0) > this.tuning.travel
          ? "hands-travel"
          : !this.oneHand && apart !== null && (apart > this.tuning.apart || (apart > BESIDE && this.alone(way, dense ? null : to, steps, drop)))
          ? "hands-apart"
          : body !== null && body < this.tuning.body
            ? below !== null
              ? "arms-only"
              : "body-still"
            : null;
    return { seen: dense && body !== null && below !== null, against };
  }

  apart(moments: number[]): number | null {
    return wander(this.past, moments, this.aspect, this.size);
  }

  alike(to: number, steps: Step[], where: Point): number | null {
    const like = alike(this.past, to, steps);
    if (like === null) return null;
    const lately = this.past.filter((s) => s.t > to - COMPARED && s.t <= to && s.parts !== null);
    const below = median(lately.flatMap((s) => s.below ?? []));
    const off = median(lately.map((s) => Math.min(...s.arms.map((p) => far(p, where, this.aspect))) / this.size));
    const presses = (below === null || below > this.tuning.below) && off !== null && off < BESIDE_IT;
    return presses ? like : Math.min(like, 0);
  }

  forget(): void {
    this.last = [];
  }

  /**
   * A model that looks four times a second sees a push now at the top and now at the bottom. Taken
   * together with the height of the picture at the same moments, its looks still say how far the body
   * goes along: like a wheel that is lit by flashes.
   */
  private strobe(to: number, steps: Step[], drop: number): number | null {
    const looks = this.around(to).flatMap((s) => (s.sum === null ? [] : [{ t: s.t, y: s.sum }]));
    const along = together(looks, steps, drop * BETWEEN);
    return along === null ? null : Math.max(0, along * drop);
  }

  /** One hand goes down and the other rests, on a thigh for example. */
  private alone(way: { hands: Hand[] }[], seldom: number | null, steps?: Step[], drop = 0): boolean {
    const [a, b] = (["left", "right"] as const).map((side) => {
      if (seldom !== null) {
        const looks = this.around(seldom).flatMap((s) => s.hands.filter((h) => h.side === side).map((h) => ({ t: s.t, y: h.y })));
        const along = steps ? together(looks, steps, drop * BETWEEN) : null;
        return along === null ? null : Math.abs(along);
      }
      const one = way.flatMap((s) => s.hands.filter((h) => h.side === side).map((h) => h.y));
      return one.length < way.length * 0.6 ? null : reach(one);
    });
    return a !== null && b !== null && Math.min(a, b) < 0.3 * Math.max(a, b);
  }

  /** The looks of the last seconds, as far as they are taken together when they come seldom. */
  private around(to: number) {
    return this.past.filter((s) => s.t > to - STROBE.before && s.t <= to + STROBE.after);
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
    this.sizes.push({ t: look.t, size: Math.max(...arms) });
    while (this.sizes.length > SIZES || look.t - this.sizes[0].t > OLD) this.sizes.shift();
    this.size = median(this.sizes.map((s) => s.size))!;
  }
}

/** Of shoulders, elbows and wrists so many have to be seen before anybody is there. */
const ARMS = 4;
/** So far from the arms of somebody, in arm lengths, or from the hands, in palms, something else is moving. */
const BESIDE_IT = 0.4;
const PALMS_AWAY = 4.2;
/** Arms shorter than this, in heights of the picture, belong to a cat or to a picture on the wall. */
const SMALLEST = 0.2;
/** Milliseconds that are compared, and so many looks at least: when they come seldom, everything that is remembered. */
const COMPARED = 3000;
const ENOUGH = 14;
const LEAST = 9;
/** So many spreads of a correlation between a few numbers that have nothing to do with each other. */
const CHANCE = 2.2;

/** The heights of the head with the shoulders, of the elbows, and of each hand; null when nobody is there. */
function parts(all: ReturnType<typeof spot>[]): (number | null)[] | null {
  const sure = (i: number) => (all[i] && all[i]!.sure >= SURE ? [all[i]!.y] : []);
  if ([3, 4, 5, 6, 7, 8].flatMap(sure).length < ARMS) return null;
  return [[0, 1, 2, 3, 4], [5, 6], [7], [8]].map((group) => {
    const seen = group.flatMap(sure);
    return seen.length ? seen.reduce((sum, y) => sum + y, 0) / seen.length : null;
  });
}

/** See Witness. The part of the person that goes along best counts: a hand, the elbows, or the shoulders. */
function alike(past: { t: number; parts: (number | null)[] | null }[], to: number, steps: Step[]): number | null {
  const seen = past.filter((s) => s.t <= to && s.parts !== null);
  const lately = seen.filter((s) => s.t > to - COMPARED);
  const looks = lately.length >= ENOUGH ? lately : seen.slice(-ENOUGH);
  if (looks.length < LEAST || to - looks[looks.length - 1].t > LATELY) return null;
  const height = heights(steps);
  let best: number | null = null;
  for (let part = 0; part < looks[0].parts!.length; part++) {
    const pairs = looks.flatMap(({ t, parts }) => {
      const [y, picture] = [parts![part], height(t)];
      return y === null || picture === null ? [] : [{ t, y, picture }];
    });
    if (pairs.length < Math.max(LEAST, looks.length * 0.6)) continue;
    const found = likeness(pairs);
    // Among a few looks some likeness is chance. What chance alone could give is not counted.
    const now = found !== null && found > 0 && found < Math.tanh(CHANCE / Math.sqrt(pairs.length - 4)) ? 0 : found;
    if (now !== null && (best === null || now > best)) best = now;
  }
  return best;
}

/** A step from one look to the next counts for at most this many usual ones: a camera that is bumped makes everything jump once. */
const JUMPS = 2.5;

/** The correlation of both, after single jumps and the slow drift of each have been taken out. */
function likeness(pairs: { t: number; y: number; picture: number }[]): number | null {
  const flat = (of: (p: (typeof pairs)[number]) => number) => {
    const steps = pairs.slice(1).map((p, i) => of(p) - of(pairs[i]));
    const most = JUMPS * median(steps.map(Math.abs))!;
    let sum = 0;
    const smooth = [0, ...steps.map((s) => (sum += Math.max(-most, Math.min(most, s))))];
    const t = pairs.reduce((all, p) => all + p.t, 0) / pairs.length;
    const mean = smooth.reduce((all, v) => all + v, 0) / smooth.length;
    let along = 0;
    let whole = 0;
    pairs.forEach((p, i) => {
      along += (p.t - t) * (smooth[i] - mean);
      whole += (p.t - t) ** 2;
    });
    return pairs.map((p, i) => smooth[i] - mean - (whole ? along / whole : 0) * (p.t - t));
  };
  const [a, b] = [flat((p) => p.y), flat((p) => p.picture)];
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) {
    ab += a[i] * b[i];
    aa += a[i] ** 2;
    bb += b[i] ** 2;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : null;
}

/** How far down the picture was at each moment, also between two of them; null before the first one. */
function heights(steps: Step[]): (t: number) => number | null {
  let y = 0;
  const sums = steps.map(({ step }) => (y += step));
  return (t) => {
    // The first step after this moment, by halves: this is asked for every look of the last seconds.
    let i = 0;
    for (let end = steps.length; i < end; ) {
      const middle = (i + end) >> 1;
      if (steps[middle].t > t) end = middle;
      else i = middle + 1;
    }
    if (!i) return null;
    if (i === steps.length) return sums[i - 1];
    return sums[i - 1] + (steps[i].step * (t - steps[i - 1].t)) / (steps[i].t - steps[i - 1].t);
  };
}

/**
 * How far something goes down for each step that the picture goes down, from a few looks at it. Null when
 * the picture moves by less than `least` from one look to the next, in the mean: they all show the same moment.
 */
function together(looks: { t: number; y: number }[], steps: Step[], least = 0): number | null {
  const height = heights(steps);
  let along = 0;
  let whole = 0;
  let pairs = 0;
  for (let i = 1; i < looks.length; i++) {
    const [from, to] = [height(looks[i - 1].t), height(looks[i].t)];
    if (from === null || to === null) continue;
    along += (to - from) * (looks[i].y - looks[i - 1].y);
    whole += (to - from) ** 2;
    pairs++;
  }
  return pairs >= PAIRS && whole > pairs * least * least ? along / whole : null;
}

/** The looks next to a moment, in their order. */
function nearest<S extends { t: number }>(past: S[], moment: number): S[] {
  const off = (s: S) => Math.abs(s.t - moment);
  return past
    .filter((s) => off(s) < LATELY)
    .sort((a, b) => off(a) - off(b))
    .slice(0, FEW)
    .sort((a, b) => a.t - b.t);
}

/** Root, middle and tip of the thumb: they press, or they go along with the heel of the hand. */
const THUMB = [2, 3, 4];
/** Hands that wander further than this during one push, in palms, are doing something else. */
const TRAVEL = 1.1;

/** Hands close to the camera, without a body: for the small movements of the thumbs. */
export class HandsWitness implements Witness {
  readonly one = 0.65;
  seenAt = -Infinity;
  missed = 0;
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
    if (look.hands.length) this.seenAt = look.at ?? look.t;
    this.missed = look.hands.length ? 0 : this.missed + 1;
    this.past.push({ t: look.at ?? look.t, hands: look.hands.map((h) => ({ side: h.side, x: (h.p[0] + h.p[27]) / 2, y: (h.p[1] + h.p[28]) / 2 })) });
    while (look.t - this.past[0].t > MEMORY) this.past.shift();
    return count ? move / count : null;
  }

  about(from: number, to: number): Word {
    const way = this.past.filter((s) => s.t >= from && s.t <= to);
    const near = way.length >= DENSE ? way : nearest(this.past, (from + to) / 2);
    if (near.filter((s) => s.hands.length).length < Math.max(3, near.length * 0.5)) return { seen: false, against: null };
    const far = travel(way, this.aspect, this.size);
    return { seen: way.length >= DENSE, against: far !== null && far > TRAVEL ? "hands-travel" : null };
  }

  apart(moments: number[]): number | null {
    return wander(this.past, moments, this.aspect, this.size);
  }

  alike(to: number, steps: Step[], where: Point): number | null {
    const lately = this.past.filter((s) => s.t > to - COMPARED && s.t <= to && s.hands.length);
    const off = median(lately.map((s) => Math.min(...s.hands.map((h) => far(h, where, this.aspect))) / this.size));
    if (off !== null && off > PALMS_AWAY) return 0;
    return alike(
      this.past.map(({ t, hands }) => ({ t, parts: hands.length ? (["left", "right"] as const).map((side) => hands.find((h) => h.side === side)?.y ?? null) : null })),
      to,
      steps,
    );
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
  const at = moments.map((t) => past.reduce((best, s) => (Math.abs(s.t - t) < Math.abs(best.t - t) ? s : best)));
  // Looks that come seldom show the hands now at the top of a push and now at the bottom: only sideways do they stay.
  const seldom = at.some((s, i) => Math.abs(s.t - moments[i]) > PHASE);
  const sides = (["left", "right"] as const).flatMap((side) => {
    const one = at.flatMap((s) => s.hands.filter((h) => h.side === side));
    if (one.length < Math.max(2, moments.length - 1)) return [];
    const width = (of: (h: Hand) => number) => Math.max(...one.map(of)) - Math.min(...one.map(of));
    const across = width((h) => h.x) * aspect;
    return [(seldom ? across * ACROSS : Math.hypot(across, width((h) => h.y))) / size];
  });
  return sides.length ? Math.min(...sides) : null;
}
