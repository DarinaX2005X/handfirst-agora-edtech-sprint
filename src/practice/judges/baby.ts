import { Beats } from "../beats";
import { type Side, far, median, sightOf } from "../body";
import type { Look, Point, PracticeEvent, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady } from "./judge";
import { Rhythm } from "./rhythm";

/** Root, middle and tip of the thumb: they press, or they go along with the heel of the hand. */
const THUMB = [2, 3, 4];
/** A palm (wrist to the root of the middle finger) has to fill this part of the height of the picture. */
const NEAR = 0.1;
/** The smallest press, in palms: about half a centimetre. */
const LEAST = 0.055;
/** Hands that wander further than this in a second, in palms, are doing something else. */
const WANDER = 1.1;
/** Pressing goes to and fro on one line; talking hands draw loops. */
const LINE = 2;

/**
 * Compressions for a baby, seen by a camera that is close to the hands: two thumbs, or the heel of
 * one hand, on a rolled towel. The direction in which the thumbs move is found from the movement
 * itself, because the camera may stand anywhere in front of the hands.
 */
export class BabyJudge implements Judge {
  private readonly beats = new Beats({ least: LEAST, most: 0.5, part: 0.4 });
  private readonly rhythm = new Rhythm();
  private readonly steady = new Steady(600, 900);
  private readonly pace = new Pace();
  private last: Partial<Record<Side, number[]>> = {};
  private readonly palms: number[] = [];
  private spread = [0, 0, 0];
  private axis: Point = { x: 0, y: 1 };
  private place = 0;
  private path: { t: number; p: Point; palm: number }[] = [];
  private t = 0;
  private looked = 0;
  private seen = 0;
  private events: PracticeEvent[] = [];
  private middle = 0;
  private swing = 0.1;
  now: JudgeNow = { enough: false, trouble: ["hands-hidden"], hint: null, readings: [], step: "compress", began: null, over: false, sight: null };

  constructor(private readonly settings: JudgeSettings) {}

  look(look: Look): void {
    const { aspect, target, length } = this.settings;
    const dt = look.t - this.t;
    this.t = look.t;
    if (dt > 1000) this.lose();

    let palm = 0;
    let move: Point = { x: 0, y: 0 };
    let count = 0;
    const now: typeof this.last = {};
    for (const hand of look.hands) {
      const at = (i: number): Point => ({ x: hand.p[i * 3], y: hand.p[i * 3 + 1] });
      // Seen from the finger tips a palm looks short, so the longest side of it counts, over a while.
      this.palms.push(Math.max(far(at(0), at(5), aspect), far(at(0), at(17), aspect), far(at(5), at(17), aspect) * 1.2));
      if (this.palms.length > 60) this.palms.shift();
      const size = [...this.palms].sort((a, b) => a - b)[Math.floor(this.palms.length * 0.8)];
      palm = size;
      now[hand.side] = hand.p;
      const before = this.last[hand.side];
      if (!before) continue;
      for (const i of THUMB) {
        const d = { x: ((hand.p[i * 3] - before[i * 3]) * aspect) / size, y: (hand.p[i * 3 + 1] - before[i * 3 + 1]) / size };
        // A point that jumps by half a palm between two pictures is another hand, not a movement.
        if (Math.hypot(d.x, d.y) > 0.5) continue;
        move = { x: move.x + d.x, y: move.y + d.y };
        count++;
      }
    }
    this.last = now;

    const trouble: TroubleCode[] = !look.hands.length ? ["hands-hidden"] : palm < NEAR ? ["too-far"] : [];
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) {
      this.events.push({ type: "sight", at: look.t, enough, trouble });
      if (!enough) this.lose();
    }

    let push: number | null = null;
    if (count) {
      const step = { x: move.x / count, y: move.y / count };
      this.aim(step, dt / 1000);
      this.place -= step.x * this.axis.x + step.y * this.axis.y;
      const first = look.hands[0].p;
      this.path.push({ t: look.t, p: { x: first[0], y: first[1] }, palm });
      while (look.t - this.path[0].t > 1000) this.path.shift();
      this.middle += (this.place - this.middle) * 0.05;
      this.swing = Math.max(0.06, this.swing * 0.99, Math.abs(this.place - this.middle));
      push = Math.max(-1, Math.min(1, (this.middle - this.place) / this.swing));
      const beat = this.beats.push(look.t, this.place);
      if (beat && enough && this.stays() && this.straight() > LINE) this.rhythm.beat(beat.at, beat.drop);
    }
    if (enough) this.rhythm.tick(look.t);
    this.events.push(...this.rhythm.events.splice(0));

    const began = this.rhythm.began;
    if (began !== null) {
      this.looked += dt;
      if (enough) this.seen += dt;
    }
    const sight = sightOf(look, aspect, this.pace.push(look.t));
    sight.push = push;
    this.now = {
      enough,
      trouble,
      hint: this.rhythm.hint(),
      readings: this.rhythm.readings(look.t),
      step: "compress",
      began,
      over: began !== null && ((target !== null && this.rhythm.reps.length >= target) || (length !== null && look.t - began >= length)),
      sight,
    };
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const { reps, pauses } = this.rhythm;
    return {
      practice: "baby-compressions",
      way: "camera",
      lasted: reps.length ? reps[reps.length - 1].at - reps[0].at : 0,
      findings: this.rhythm.findings(),
      notMeasured: ["depth", "force", "release", "place-on-chest", "breaths", "hand-part"],
      reps,
      pauses,
      seen: this.looked ? this.seen / this.looked : 0,
      next: this.rhythm.next(),
    };
  }

  private lose(): void {
    this.rhythm.lose();
    this.beats.forget();
    this.last = {};
    this.path = [];
  }

  /** The hands lie around the towel: they press, but they do not travel. */
  private stays(): boolean {
    const x = this.path.map((s) => s.p.x * this.settings.aspect);
    const y = this.path.map((s) => s.p.y);
    const palm = median(this.path.map((s) => s.palm)) ?? 1;
    return Math.hypot(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) < WANDER * palm;
  }

  /** How much more the thumbs move along their line than across it. */
  private straight(): number {
    const [a, b, c] = this.spread;
    const middle = (a + b) / 2;
    const reach = Math.hypot((a - b) / 2, c);
    return Math.sqrt((middle + reach) / Math.max(1e-9, middle - reach));
  }

  /** The direction in which the thumbs move most, kept pointing down. */
  private aim(step: Point, dt: number): void {
    const k = 1 - Math.exp(-dt / 1.2);
    const s = this.spread;
    s[0] += (step.x * step.x - s[0]) * k;
    s[1] += (step.y * step.y - s[1]) * k;
    s[2] += (step.x * step.y - s[2]) * k;
    const { x, y } = this.axis;
    const n = { x: s[0] * (x + 0.01) + s[2] * y, y: s[2] * x + s[1] * (y + 0.01) };
    const size = Math.hypot(n.x, n.y);
    if (size < 1e-9) return;
    const sign = n.y < 0 ? -1 : 1;
    this.axis = { x: (sign * n.x) / size, y: (sign * n.y) / size };
  }
}
