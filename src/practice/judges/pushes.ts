import { type Beat, Beats } from "../beats";
import { median } from "../body";
import type { Look, Point } from "../types";
import { Drift } from "./drift";
import type { Refusal, Witness } from "./witness";

export interface Tuning {
  /** The smallest common movement of the picture that can be a push, in heights of the picture. */
  least: number;
  /** Even pushes from which a person is learned: with the witness, and without. */
  lessons: number;
  alone: number;
  /** The longest time between these pushes against the shortest, and the same for their strength. */
  even: number;
  equal: number;
  /** Afterwards a push has at least this part of the usual strength. */
  weak: number;
  /** A movement that comes sooner than this part of the usual time after the last push is its echo. */
  soon: number;
  /** While a person is learned the hands come back to the same place, in sizes of the person. */
  stays: number;
}

export const TUNING: Tuning = { least: 0.005, lessons: 3, alone: 4, even: 1.45, equal: 3, weak: 0.4, soon: 0.55, stays: 0.3 };

/** How far back a push is looked at from its lowest point, and how far beyond it. */
const BACK = 450;
const AFTER = 70;
/** How quickly the learned person changes with every push. */
const ADAPT = 0.15;
/** While a person is learned, pushes follow each other within these times. */
const FASTEST = 330;
const SLOWEST = 1000;
/** Without a witness only a rhythm near the one that is asked for is believed. */
const ALONE = { gap: [400, 760], even: 1.22 };
/**
 * Pushes in such a rhythm whose strongest is no more than this times the weakest are believed even when the
 * model doubts a few of them or sees the hands jump: it loses hands more easily than the picture loses the beat.
 */
const ALIKE = 1.6;
/** What a wrongly learned person looks like, and how often in a row it has to happen. */
const MISFITS: Refusal[] = ["small", "echo", "too-big"];
const MISTAKEN = 4;
/** Milliseconds that are looked at again while a person is learned. */
const KEEP = 6000;
/** What came before the even pushes has to be this strong: it may also be the hands that were laid down. */
const SURELY = 0.65;
/** Somebody who gets up or moves the camera goes further than any push of this person. */
const MOST = 3;

/** Heights of the picture between two places that are still the same one. A picture is about so much wider than high. */
const THERE = 0.22;
const WIDE = 1.6;
/** With less likeness than this somebody is there and does something else. */
const STRANGE = 0.2;
/** Milliseconds from one question to the witness to the next, while pushes wait. */
const ASKED = 90;
/** So many looks have to agree, and so many milliseconds lie between the first of them and the last. */
const AGAIN = 3;
const TWICE = 300;
/** Milliseconds for which that holds. The model loses somebody for a moment now and then. */
const TRUSTED = 3000;
/** Milliseconds after which the second witness is called: with pushes that wait, and with nobody in sight. */
const LONELY = 1500;
const NOBODY = 1000;
/** So many looks in a row that have found nobody. */
const MISSED = 5;
/** So long a push waits for somebody to be seen: on a busy laptop a model takes ten seconds to open. */
const WAITS = 14000;
/** After a longer break it may have been somebody else, or something else, and that is not vouched for. */
const UNBROKEN = 3000;

export interface Push {
  at: number;
  drop: number;
}

interface Asked extends Push {
  seen: boolean;
  against: Refusal | null;
}

/**
 * Finds the pushes of one person. What goes down and up is taken from the drift of the picture
 * itself. The first even pushes show how strongly and how fast this person presses in this
 * picture; after that everything is measured against them, and they go on adapting.
 */
export class Pushes {
  /** The usual push of this person, once it is known. */
  learned: { drop: number; gap: number } | null = null;
  /** Why the last movement was not taken for a push. */
  refused: Refusal | null = null;
  /** A movement that may be one of the first pushes, while the person is still being learned. */
  maybe: number | null = null;
  /** Pushes that nobody has been seen making yet. */
  private held: (Push & { parts: Float32Array; where: Point })[] = [];
  /** When somebody was last seen going up and down with the picture. */
  private vouched = -Infinity;
  /** The looks in which somebody has been seen doing so, without a doubt in between. */
  private agreed: { first: number; last: number; looks: number } | null = null;
  private askedAt = -Infinity;
  /** There is a body, it has been looked at often enough, and it does something else. */
  private doubted = false;
  /** Somebody has been seen making several in a row. */
  private presses = false;
  /** When a model looked for the first time. */
  private looked: number | null = null;
  /** The same for the first witness alone. */
  private known = -Infinity;
  private readonly drift = new Drift();
  private readonly tuning: Tuning;
  private readonly beats: Beats;
  private readonly past: { t: number; step: number }[] = [];
  private y = 0;
  private last = -Infinity;
  /** Movements in a row that did not fit to what was learned. */
  private misfits = 0;
  private lost = -Infinity;

  constructor(
    private readonly witness: Witness,
    tuning: Partial<Tuning> = {},
    /** Sees somebody whom the first one cannot see: hands from close by, without a body. */
    private readonly second: Witness | null = null,
  ) {
    this.tuning = { ...TUNING, ...tuning };
    this.beats = this.turns();
  }

  /** The common height, for a drawing that moves with the hands. */
  get height(): number {
    return -this.y;
  }

  /** Nobody can be seen, or pushes have been waiting for a while, or it is only the second witness who knows somebody. */
  get lonely(): "mostly" | "too" | null {
    const now = this.past[this.past.length - 1]?.t ?? 0;
    if (this.looked === null || now - this.known < LONELY) return null;
    // On a slow device there is a long time between two looks, and that alone does not mean that nobody is there.
    if (this.witness.missed >= MISSED && now - Math.max(this.looked, this.witness.seenAt) > NOBODY) return "mostly";
    return now - this.vouched < TRUSTED || (this.doubted && this.held.length > 1 && now - this.held[0].at > LONELY) ? "too" : null;
  }

  /** See Drift. */
  get shake(): number {
    return this.drift.shake;
  }

  get place(): Point {
    return this.drift.where;
  }

  /**
   * Gives pushes that are now believed: none, one, or the first few at once. The movement of the picture runs
   * ahead, but a fan and a lamp go up and down as well. So its pushes wait until somebody has been seen making
   * them, and come out together as soon as that is known.
   */
  push(look: Look): Push[] {
    const found = this.find(look);
    if (found.length) {
      const parts = this.drift.aimed;
      const where = this.drift.middle(parts);
      this.held.push(...found.map((push) => ({ ...push, parts, where })));
    }
    while (this.held.length && look.t - this.held[0].at > WAITS) this.held.shift();
    const newest = this.held[this.held.length - 1];
    if (found.length || this.maybe !== null || (newest && look.looked !== false && look.t - this.askedAt >= ASKED)) {
      this.askedAt = look.t;
      this.ask(look, newest?.parts ?? this.drift.aimed);
    }
    if (look.t - this.vouched > TRUSTED) this.maybe = null;
    if (!newest || look.t - this.vouched > TRUSTED) return [];
    const own: Push[] = [];
    const others: typeof this.held = [];
    for (const push of [...this.held].reverse()) {
      // Whoever is seen moving a hand here has not made what went up and down over there.
      const here = Math.hypot((push.where.x - newest.where.x) * WIDE, push.where.y - newest.where.y) < THERE;
      if (here && (!own.length || own[0].at - push.at < UNBROKEN)) own.unshift({ at: push.at, drop: push.drop });
      else others.unshift(push);
    }
    // One hand that is waved is not yet somebody who presses. After a few in a row every single one counts.
    if (!this.presses && own.length < this.tuning.lessons) return [];
    this.presses = true;
    this.held = others;
    return own;
  }

  /** Has somebody gone up and down just like these parts of the picture? */
  private ask(look: Look, parts: Float32Array): void {
    // Calculated examples have no picture that could move without somebody.
    const steps = look.flow ? this.drift.again(parts) : this.past;
    const where = this.drift.middle(parts);
    const first = this.witness.alike(look.t, steps, where);
    const second = this.second?.alike(look.t, steps, where) ?? null;
    const one = (first !== null && first >= this.witness.one) || (second !== null && second >= this.second!.one);
    const seen = Math.max(this.witness.seenAt, this.second?.seenAt ?? -Infinity);
    // Once may be a jump of the model. Somebody who presses is seen doing it again and again, in new looks.
    if (!one) this.agreed = null;
    else if (!this.agreed) this.agreed = { first: seen, last: seen, looks: 1 };
    else if (seen !== this.agreed.last) this.agreed = { ...this.agreed, last: seen, looks: this.agreed.looks + 1 };
    const sure = this.agreed !== null && this.agreed.looks >= AGAIN && seen - this.agreed.first >= TWICE;
    if (sure || (one && this.vouched > -Infinity)) this.vouched = look.t;
    if (first !== null && first >= this.witness.one) this.known = look.t;
    this.doubted = first !== null && first < this.witness.one;
    // Somebody is there, and something else moves.
    if (!one && (first !== null || second !== null) && Math.max(first ?? -1, second ?? -1) < STRANGE) this.vouched = -Infinity;
  }

  private find(look: Look): Push[] {
    const told = look.looked === false || look.only ? null : this.witness.push(look);
    if (look.only) this.second?.push(look);
    if (look.looked !== false) this.looked ??= look.t;
    const common = this.drift.push(look.t, look.flow);
    // Calculated examples have no picture that could drift, only the points of the body.
    const step = common ?? (look.flow ? 0 : (told ?? 0));
    this.y += step;
    this.past.push({ t: look.t, step });
    while (look.t - this.past[0].t > KEEP) this.past.shift();
    const beat = this.beats.push(look.t, -this.y);
    this.maybe = null;
    if (!beat) return [];
    if (this.learned) {
      const found = this.compare(this.weigh(beat, this.past));
      this.misfits = found.length ? 0 : this.refused && MISFITS.includes(this.refused) ? this.misfits + 1 : this.misfits;
      if (this.misfits < MISTAKEN) return found;
      // So many movements in a row that do not fit: the person was learned wrongly, from the first
      // jerky pictures for example, or has changed. Everything since the last push is looked at again.
      this.relearn(this.last);
    }
    const push = this.weigh(beat, this.past);
    this.refused = push.drop < this.tuning.least ? "small" : push.against;
    const first = this.learn(look.flow ? this.drift.again() : this.past);
    // Looked at again, the last push may not have come up far enough yet to be one. It belongs to them all the same.
    return first.length && push.at - this.last > this.tuning.soon * this.learned!.gap ? [...first, ...this.compare(push)] : first;
  }

  /** The person was out of sight. What has been learned stays. */
  lose(): void {
    this.lost = this.past[this.past.length - 1]?.t ?? -Infinity;
    this.witness.forget();
    this.beats.forget();
  }

  /** Somebody else may go on: what was learned holds no longer, and nothing before this moment counts again. */
  relearn(after: number): void {
    this.learned = null;
    this.lost = after;
    this.misfits = 0;
  }

  private turns(): Beats {
    return new Beats({ least: this.tuning.least * 0.6, most: 0.2, part: 0.35 });
  }

  /** Only the last moments of the way down count: hands that are laid down sink slowly and then rest. */
  private weigh({ at }: Beat, way: { t: number; step: number }[]): Asked {
    let y = 0;
    let top = 0;
    let drop = 0;
    for (const { t, step } of way) {
      if (t < at - BACK || t > at + AFTER) continue;
      y += step;
      top = Math.min(top, y);
      drop = Math.max(drop, y - top);
    }
    return { at, drop, ...this.witness.about(at - BACK, at + AFTER, way, drop) };
  }

  /**
   * Looks at the last seconds again with everything that is known by now. At the first push it is
   * not yet clear which part of the picture presses; at the third or fourth it is, and then the
   * first ones can be seen as well.
   */
  private learn(way: { t: number; step: number }[]): Push[] {
    const { least, lessons, alone, even, equal } = this.tuning;
    const beats = this.turns();
    const all: Asked[] = [];
    let y = 0;
    for (const { t, step } of way) {
      y += step;
      if (t <= this.lost) continue;
      const beat = beats.push(t, -y);
      const push = beat && this.weigh(beat, way);
      if (push && push.drop >= least) all.push(push);
    }
    for (const n of [lessons, alone]) {
      const few = all.slice(-n);
      if (few.length < n || few.some((p) => p.against)) continue;
      const witnessed = few.filter((p) => p.seen).length >= 2;
      if (n < alone && !witnessed) continue;
      const [gap, longer, , stronger] = spread(few);
      const [fastest, slowest] = witnessed ? [FASTEST, SLOWEST] : ALONE.gap;
      if (gap < fastest || gap * longer > slowest) continue;
      if (longer > (witnessed ? even : ALONE.even) || stronger > equal) continue;
      if ((this.witness.apart(few.map((p) => p.at)) ?? 0) > this.tuning.stays) continue;
      return this.know(all, few);
    }
    const few = all.slice(-alone);
    if (few.length === alone && few.filter((p) => p.against).length < alone / 2) {
      const [gap, longer, , stronger] = spread(few);
      if (gap >= ALONE.gap[0] && gap * longer <= ALONE.gap[1] && longer <= ALONE.even && stronger <= ALIKE) return this.know(all, few);
    }
    const newest = all[all.length - 1];
    if (newest && !newest.against) this.maybe = newest.at;
    return [];
  }

  /** From now on this person is known, by these pushes. */
  private know(all: Asked[], few: Asked[]): Push[] {
    this.learned = { drop: median(few.map((p) => p.drop))!, gap: median(few.slice(1).map((p, i) => p.at - few[i].at))! };
    this.last = few[few.length - 1].at;
    this.refused = null;
    return [...this.earlier(all, few.length), ...few].map(({ at, drop }) => ({ at, drop }));
  }

  /** What came before the even ones, as long as it fits to them. */
  private earlier(all: Asked[], taken: number): Asked[] {
    const { drop, gap } = this.learned!;
    const found: Asked[] = [];
    let next = all[all.length - taken];
    for (let i = all.length - taken - 1; i >= 0; i--) {
      const push = all[i];
      const between = next.at - push.at;
      if (between < 0.6 * gap || between > 1.7 * gap || push.drop < SURELY * drop || push.drop > MOST * drop || push.against) break;
      found.unshift(push);
      next = push;
    }
    return found;
  }

  private compare(push: Asked): Push[] {
    const known = this.learned!;
    const { weak, soon } = this.tuning;
    const gap = push.at - this.last;
    this.refused = gap < soon * known.gap ? "echo" : push.drop < weak * known.drop ? "small" : push.drop > MOST * known.drop ? "too-big" : push.against;
    if (this.refused) return [];
    if (gap < SLOWEST) known.gap += (gap - known.gap) * ADAPT;
    known.drop += (Math.min(push.drop, 2 * known.drop) - known.drop) * ADAPT;
    this.last = push.at;
    return [{ at: push.at, drop: push.drop }];
  }
}

/** The shortest time between these pushes, the longest as a multiple of it, and the same for their strength. */
function spread(few: Push[]): [number, number, number, number] {
  const gaps = few.slice(1).map((p, i) => p.at - few[i].at);
  const drops = few.map((p) => p.drop);
  return [Math.min(...gaps), Math.max(...gaps) / Math.min(...gaps), Math.min(...drops), Math.max(...drops) / Math.min(...drops)];
}
