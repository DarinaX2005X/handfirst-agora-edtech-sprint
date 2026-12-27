import { FLOW } from "../body";
import type { Look, Point, PracticeEvent, PracticeResult, Side, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady } from "./judge";
import { Pushes } from "./pushes";
import { PAUSE, Rhythm } from "./rhythm";
import { BodyWitness, HandsWitness, type Step, type Witness, type Word } from "./witness";

/** So much of the height the calm parts of the picture may move from one picture to the next. */
const SHAKE = 0.0009;
/** Milliseconds over which it is found where in the picture something moves. */
const WHERE = 500;
const MEMORY = 6000;
/** Parts of the width. Somebody who walks through the picture gets further than this in four steps. */
const STAYS = 0.12;
/** Looks of the model that have to find nobody before it is said. */
const FEW = 5;
/** So close to the middle of the picture it is not said on which side the movement was. */
const MIDDLE = 0.04;

/**
 * Two people and more are in the picture, and any of them may push. So afterwards no skeleton is asked, only
 * where the picture moves: pushes stay on one place, somebody who walks past does not. But before the first
 * push counts, somebody has to be seen making it, or a curtain would open the round.
 */
class TeamWitness implements Witness {
  readonly one: number;
  seenAt = -Infinity;
  private readonly body: BodyWitness;
  private readonly past: { t: number; x: number; weight: number }[] = [];

  constructor(
    aspect: number,
    /** Somebody has been seen, or it is known that somebody is there. */
    public opened: boolean,
  ) {
    this.body = new BodyWitness(aspect, false);
    this.one = this.body.one;
  }

  get missed(): number {
    return this.opened ? 0 : this.body.missed;
  }

  /** Every picture, also those that no model has looked at. */
  see(look: Look): void {
    let x = 0;
    let weight = 0;
    const { flow } = look;
    if (flow)
      for (let i = 0; i < FLOW.columns * FLOW.rows; i++) {
        const move = Math.abs(flow[i * 2]);
        weight += move;
        x += move * (((i % FLOW.columns) + 0.5) / FLOW.columns);
      }
    this.past.push({ t: look.t, x, weight });
    while (look.t - this.past[0].t > MEMORY) this.past.shift();
  }

  push(look: Look): number | null {
    this.body.push(look);
    this.seenAt = this.body.seenAt;
    return null;
  }

  about(from: number, to: number, steps: Step[], drop: number): Word {
    // Somebody who talks with raised hands does not open the round either.
    return this.opened ? { seen: false, against: null } : { seen: false, against: this.body.about(from, to, steps, drop).against };
  }

  apart(moments: number[]): number | null {
    const places = moments.flatMap((t) => this.at(t) ?? []);
    return places.length ? Math.max(...places) - Math.min(...places) : null;
  }

  alike(to: number, steps: Step[], where: Point): number | null {
    if (!this.opened) return this.body.alike(to, steps, where);
    this.seenAt = to;
    return 1;
  }

  forget(): void {
    this.body.forget();
  }

  /** Where it moved around this moment, from 0 on the left to 1 on the right. */
  private at(t: number): number | null {
    let x = 0;
    let weight = 0;
    for (const p of this.past) {
      if (Math.abs(p.t - t) > WHERE / 2) continue;
      x += p.x;
      weight += p.weight;
    }
    return weight ? x / weight : null;
  }
}

/**
 * One stream of pushes, whoever gives them. After every stop the next person is learned anew, and
 * the pause is then measured back to the first push of that person.
 */
export class TeamJudge implements Judge {
  private readonly witness: TeamWitness;
  private readonly pushes: Pushes;
  private readonly rhythm = new Rhythm(1);
  private readonly steady = new Steady(700, 900);
  private readonly pace = new Pace();
  private t = 0;
  private looks = 0;
  private middle = 0;
  private swing = 0.01;
  private looked = 0;
  private seen = 0;
  private events: PracticeEvent[] = [];
  now: JudgeNow = { enough: false, trouble: [], hint: null, readings: [], step: "compress", began: null, over: false, sight: null };

  constructor(
    private readonly settings: JudgeSettings,
    /** In calculated movements nobody can be seen, and it is known that somebody pushes. */
    opened = false,
  ) {
    this.witness = new TeamWitness(settings.aspect, opened);
    this.pushes = new Pushes(this.witness, { stays: STAYS }, new HandsWitness(settings.aspect));
  }

  look(look: Look): void {
    const { target, length } = this.settings;
    const before = this.t;
    this.t = look.t;
    if (look.t - before > 1000) {
      this.rhythm.lose();
      this.pushes.lose();
    }
    const trouble: TroubleCode[] = look.light !== undefined && look.light < 0.06 ? ["too-dark"] : this.pace.tooFew ? ["busy"] : this.pushes.shake > SHAKE ? ["camera-moves"] : this.nobody(look) ? ["nobody"] : [];
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) this.events.push({ type: "sight", at: look.t, enough, trouble });
    // With nobody in sight pushes only wait. With a picture that shakes or stands still they are not to be believed.
    const unseen = trouble.length > 0 && trouble[0] !== "nobody" && !enough;
    if (unseen) this.rhythm.lose();

    this.witness.see(look);
    const all = this.pushes.push(look);
    if (all.length) this.witness.opened = true;
    const found = unseen ? [] : all;
    const x = this.pushes.place.x;
    const side: Side | null = Math.abs(x - 0.5) < MIDDLE ? null : x < 0.5 ? "left" : "right";
    for (const { at, drop } of found) {
      this.rhythm.tick(at);
      this.rhythm.beat(at, drop, side);
    }
    if (found.length > 1) this.rhythm.correct();
    else if (!this.pushes.learned && !unseen) this.rhythm.guess(this.pushes.maybe, side);
    // Whoever begins after a stop, or takes over without one, may press quite differently.
    const { last } = this.rhythm;
    if (last !== null && this.pushes.learned && look.t - last > PAUSE) this.pushes.relearn(last);
    this.rhythm.tick(look.t);
    this.events.push(...this.rhythm.events.splice(0));

    if (this.rhythm.began !== null) {
      this.looked += look.t - before;
      if (enough) this.seen += look.t - before;
    }
    const y = this.pushes.height;
    this.middle += (y - this.middle) * 0.05;
    this.swing = Math.max(0.01, this.swing * 0.99, Math.abs(y - this.middle));
    const began = this.rhythm.first;
    const { aspect } = this.settings;
    this.now = {
      enough,
      trouble,
      hint: this.rhythm.hint(),
      readings: this.rhythm.readings(look.t),
      step: "compress",
      hands: this.pushes.lonely ?? undefined,
      rest: this.witness.opened,
      began,
      over: this.rhythm.began !== null && began !== null && ((target !== null && this.rhythm.reps.length >= target) || (length !== null && look.t - began >= length)),
      sight: {
        at: look.t,
        aspect,
        arms: [],
        hands: [],
        thing: null,
        places: this.pushes.learned ? [{ id: "compress", ...this.pushes.place, r: 0.2, done: this.rhythm.rate !== null }] : [],
        push: Math.max(-1, Math.min(1, (this.middle - y) / this.swing)),
        cost: { work: look.work ?? 0, fps: this.pace.push(look.t) },
      },
    };
  }

  /** Said until the first push has been seen, and only after the models have looked a few times. */
  private nobody(look: Look): boolean {
    if (look.looked !== false) this.looks++;
    return !this.witness.opened && this.looks >= FEW && this.witness.missed >= FEW;
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const { reps, pauses } = this.rhythm;
    return {
      practice: "compressions",
      way: "camera",
      lasted: reps.length ? reps[reps.length - 1].at - reps[0].at : 0,
      findings: this.rhythm.findings(),
      notMeasured: ["depth", "force", "release", "arms", "place-on-chest", "breaths"],
      reps,
      pauses,
      seen: this.looked ? this.seen / this.looked : 0,
      next: this.rhythm.next(),
      ask: null,
    };
  }
}
