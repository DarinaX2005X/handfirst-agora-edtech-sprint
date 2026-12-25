import { type Arm, SIDES, type Side, type Spot, arm, far, inside, median, palm, sightOf } from "../body";
import type { Finding, HintCode, Look, Point, PracticeEvent, PracticeResult, Reading, Rep, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady, stand } from "./judge";

/**
 * Speeds in arm lengths a second. A trainer who gave real back blows in a film reached 11 to 13;
 * the hands of people who talked mostly stayed below 6.
 */
const MOVES = 3.2;
const SWINGS = 7;
const SURE = 9;
/** No arm is so fast: the point has jumped to something else. */
const JUMP = 24;
/** After a strike the hand stands still within a moment; a hand that sweeps past does not. */
const STOPPED = 2.2;
const STOP_WITHIN = 200;
/** A strike lands this close to the place shown at the beginning, in arm lengths. */
const HIT = 0.4;
/** A gentle one has to come closer, or every hand that talks would count. */
const PAT = 0.28;
/** Beside a hand that only holds the cushion, a real swing may land this far. */
const BESIDE = 0.95;
/** Between two blows the hand comes off the cushion by at least this. */
const OFF = 0.22;
/** Two blows cannot follow each other faster than this (ms). */
const APART = 300;
/** Milliseconds the hand lies on the cushion at the beginning, and how still. */
const SHOW = 900;
const CALM = 0.07;
/** An arm from shoulder to wrist, in metres: only to say a speed in words people know. */
const ARM = 0.55;
export const BLOWS = 5;

interface Track {
  past: { t: number; p: Point; v: number }[];
  /** The hand has been off the cushion since the last blow. */
  free: boolean;
  /** Where this hand has lain still: the place its blows should reach. */
  spot: Point | null;
}

/**
 * Blows on a cushion that stands upright. The learner first lays a hand where the blows should
 * land, so nothing has to be recognised in the picture except the person.
 */
export class BlowsJudge implements Judge {
  private readonly steady = new Steady(500, 900);
  private readonly pace = new Pace();
  private readonly tracks: Record<Side, Track> = { left: { past: [], free: false, spot: null }, right: { past: [], free: false, spot: null } };
  private readonly sizes: number[] = [];
  /** The hand that was laid down or struck last. */
  private main: Side | null = null;
  private readonly showing: Partial<Record<Side, { t: number; p: Point }>> = {};
  private readonly reps: Rep[] = [];
  private events: PracticeEvent[] = [];
  private t = 0;
  private looked = 0;
  private seen = 0;
  now: JudgeNow = { enough: false, trouble: ["nobody"], hint: null, readings: [], step: "touch", began: null, over: false, sight: null };

  constructor(private readonly settings: JudgeSettings) {}

  look(look: Look): void {
    const { aspect, target, length } = this.settings;
    const dt = look.t - this.t;
    this.t = look.t;
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure > 0.5);
    const trouble: TroubleCode[] = look.light !== undefined && look.light < 0.12 ? ["too-dark"] : !look.pose ? ["nobody"] : !arms.length ? ["arms-hidden"] : [];
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) this.events.push({ type: "sight", at: look.t, enough, trouble });
    if (this.reps.length) {
      this.looked += dt;
      if (enough) this.seen += dt;
    }
    if (arms.length) {
      this.sizes.push(Math.max(...arms.map((a) => a.length)));
      if (this.sizes.length > 120) this.sizes.shift();
    }
    const size = median(this.sizes) ?? 0.4;
    let push: number | null = null;
    for (const side of SIDES) {
      const p = palm(look, side);
      const fast = this.follow(this.tracks[side], look.t, p, size, aspect);
      if (fast !== null) push = Math.max(push ?? -1, Math.min(1, fast / SWINGS) * 2 - 1);
      if (!enough || !p) continue;
      if (!this.reps.length) this.show(side, look, p, size, aspect);
      this.strike(side, size, aspect);
    }

    const sight = sightOf(look, aspect, this.pace.push(look.t));
    sight.push = push;
    const spot = this.main && this.tracks[this.main].spot;
    if (spot) sight.places = [{ id: "blows", ...spot, r: 0.2 * size, done: false }];
    const began = this.reps[0]?.at ?? null;
    this.now = {
      enough: enough && this.main !== null,
      trouble,
      hint: this.hint(look.t),
      readings: this.readings(),
      step: this.main ? "blows" : "touch",
      began,
      over: began !== null && ((target !== null && this.reps.length >= target) || (length !== null && look.t - began >= length)),
      sight,
    };
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const swung = this.reps.filter((r) => r.quality === "good").length;
    const any = this.reps.length > 0;
    const goal = { min: this.settings.target ?? BLOWS };
    /** One gentle blow among five is forgiven. */
    const enough = Math.ceil(goal.min * 0.8);
    const findings: Finding[] = [
      { id: "count", verdict: any ? (this.reps.length >= goal.min ? "good" : "not-yet") : "unsure", value: any ? this.reps.length : null, unit: "times", goal },
      { id: "swung", verdict: any ? (swung >= enough ? "good" : "not-yet") : "unsure", value: any ? swung : null, unit: "times", goal: { min: enough } },
    ];
    return {
      practice: "back-blows",
      way: "camera",
      lasted: any ? this.reps[this.reps.length - 1].at - this.reps[0].at : 0,
      findings,
      notMeasured: ["force", "place-on-back", "hand-part", "real-person"],
      reps: this.reps,
      pauses: [],
      seen: this.looked ? this.seen / this.looked : any ? 1 : 0,
      next: any && findings[1].verdict === "not-yet" ? "swing-more" : null,
    };
  }

  /** Keeps the way of a hand for half a second, with its speed. Gives the speed now. */
  private follow(track: Track, t: number, p: Spot | null, size: number, aspect: number): number | null {
    if (!p || p.sure < 0.4) {
      track.past = [];
      return null;
    }
    const last = track.past[track.past.length - 1];
    const dt = last ? (t - last.t) / 1000 : 0;
    if (dt > 0.25) track.past = [];
    const v = last && dt > 0 && dt <= 0.25 ? far(p, last.p, aspect) / size / dt : 0;
    if (v > JUMP) {
      track.past = [{ t, p, v: 0 }];
      return null;
    }
    track.past.push({ t, p, v });
    while (t - track.past[0].t > 600) track.past.shift();
    return v;
  }

  /** The hand lies still on the cushion: this is the place. */
  private show(side: Side, look: Look, p: Spot, size: number, aspect: number): void {
    const a = arm(look, side, aspect);
    // A hand that hangs down or rests on the leg shows nothing.
    const reaching = a !== null && a.sure > 0.5 && inside(p) && a.wrist.y > a.shoulder.y - 0.3 * size && a.wrist.y - a.shoulder.y < 0.85 * size;
    const since = this.showing[side];
    if (!reaching || !since || far(p, since.p, aspect) > CALM * size) {
      this.showing[side] = reaching ? { t: look.t, p } : undefined;
      return;
    }
    if (look.t - since.t < SHOW) return;
    if (!this.main) this.events.push({ type: "step", at: look.t, step: "touch", done: true });
    this.tracks[side].spot = { x: p.x, y: p.y };
    this.main = side;
  }

  private strike(side: Side, size: number, aspect: number): void {
    const track = this.tracks[side];
    const { past } = track;
    const now = past[past.length - 1];
    // One hand may hold the cushion while the other strikes without having been laid on it.
    const spot = track.spot ?? (this.main ? this.tracks[this.main].spot : null);
    if (!now) return;
    const away = spot ? far(now.p, spot, aspect) / size : null;
    const last = this.reps[this.reps.length - 1];
    if ((away === null || away > OFF) && (!last || now.t - last.at > APART)) track.free = true;
    if (!track.free) return;
    // The fastest moment shortly before the hand stood still.
    const before = past.filter((m) => now.t - m.t <= STOP_WITHIN + 100);
    const top = before.reduce((best, m) => (m.v > best.v ? m : best), before[0]);
    // A hand that springs back never quite stands still, but it loses most of its speed at once.
    if (now.v > STOPPED && now.v > top.v * 0.35) return;
    const way = Math.max(...before.map((m) => far(m.p, now.p, aspect))) / size;
    if (top.v < MOVES || way < OFF) return;
    track.free = false;
    track.past = [now];
    // Somebody who strikes at once without laying the hand down first shows the place with the
    // blow itself, and then only a blow that nobody makes while talking is believed.
    const believed = away === null ? top.v >= SURE : track.spot ? away <= (top.v < SWINGS ? PAT : HIT) : away <= BESIDE && top.v >= SWINGS;
    if (!believed) return;
    if (!this.main) this.events.push({ type: "step", at: now.t, step: "touch", done: true });
    // The cushion gives way and moves a little with every blow.
    track.spot = track.spot ? { x: track.spot.x + (now.p.x - track.spot.x) * 0.3, y: track.spot.y + (now.p.y - track.spot.y) * 0.3 } : now.p;
    this.main = side;
    const at = before.find((m) => m.t > top.t && m.v < top.v * 0.5)?.t ?? now.t;
    const quality = top.v >= SWINGS ? "good" : "weak";
    const swing = Math.round(top.v * ARM * 2) / 2;
    this.reps.push({ at, quality, rate: null, swing });
    this.events.push({ type: "rep", at, n: this.reps.length, quality, rate: null, swing });
  }

  private readings(): Reading[] {
    const last = this.reps[this.reps.length - 1];
    const goal = { min: Math.round(SWINGS * ARM) };
    return [
      { id: "count", value: this.reps.length, unit: "times", goal: { min: this.settings.target ?? BLOWS }, stands: "inside" },
      { id: "swing", value: last?.swing ?? null, unit: "metres-per-second", goal, stands: last ? (last.quality === "good" ? "inside" : "below") : stand(null) },
    ];
  }

  private hint(t: number): HintCode | null {
    const last = this.reps[this.reps.length - 1];
    if (!last) return null;
    if (last.quality === "weak") return "swing-more";
    return t - last.at > 4000 ? "go-on" : null;
  }
}
