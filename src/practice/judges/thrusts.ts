import { Beats } from "../beats";
import { type Arm, SIDES, type Spot, arm, far, median, palm, sightOf } from "../body";
import type { Finding, HintCode, Look, Point, PracticeEvent, PracticeResult, Rep, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady } from "./judge";

/** The smallest pull upwards, in arm lengths: about four centimetres. */
const LEAST = 0.07;
/** A pull that rises faster than this, in arm lengths a second, is sharp. */
const SHARP = 1.1;
/** Fist and other hand lie on each other. */
const TOGETHER = 0.45;
/** Milliseconds the hands rest on the cushion before the first pull, and how still. */
const SHOW = 700;
const CALM = 0.06;
/** A pull begins no further from there than this. */
const FROM = 0.28;
export const THRUSTS = 5;

/**
 * Abdominal thrusts on a cushion that the learner holds in front of the belly: the fist and the
 * other hand rest on it, are pulled in and up, and come back. From the front only the way up can
 * be seen, so that is what is counted.
 */
export class ThrustsJudge implements Judge {
  private readonly beats = new Beats({ least: LEAST, most: 0.4, part: 0.4, closest: 350 });
  private readonly steady = new Steady(500, 900);
  private readonly pace = new Pace();
  private readonly sizes: number[] = [];
  private rest: Point | null = null;
  private calm: { t: number; p: Point } | null = null;
  private past: { t: number; p: Point; y: number }[] = [];
  private readonly reps: Rep[] = [];
  private events: PracticeEvent[] = [];
  private t = 0;
  private looked = 0;
  private seen = 0;
  now: JudgeNow = { enough: false, trouble: ["nobody"], hint: null, readings: [], step: "fist", began: null, over: false, sight: null };

  constructor(private readonly settings: JudgeSettings) {}

  look(look: Look): void {
    const { aspect, target, length } = this.settings;
    const dt = look.t - this.t;
    this.t = look.t;
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure > 0.4);
    const palms = SIDES.map((s) => palm(look, s)).filter((p): p is Spot => p !== null && p.sure > 0.4);
    const trouble: TroubleCode[] = look.light !== undefined && look.light < 0.12 ? ["too-dark"] : !look.pose ? ["nobody"] : palms.length < 2 ? ["hands-hidden"] : [];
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
    const together = palms.length === 2 && far(palms[0], palms[1], aspect) < TOGETHER * size;
    let push: number | null = null;

    if (enough && together && arms.length) {
      const p = { x: (palms[0].x + palms[1].x) / 2, y: (palms[0].y + palms[1].y) / 2 };
      const shoulders = arms.reduce((sum, a) => sum + a.shoulder.y, 0) / arms.length;
      const front = p.y > shoulders + 0.2 * size;
      if (!this.rest) this.lay(look.t, p, front, size, aspect);
      else {
        // Beats looks for lowest points, and here the end of a pull is the highest one.
        const y = (p.y - this.rest.y) / size;
        this.past.push({ t: look.t, p, y });
        while (look.t - this.past[0].t > 900) this.past.shift();
        push = Math.max(-1, Math.min(1, -y / 0.2));
        const beat = this.beats.push(look.t, y);
        if (beat) this.pull(beat.at, size, aspect);
      }
    } else {
      this.calm = null;
      this.past = [];
      this.beats.forget();
    }

    const sight = sightOf(look, aspect, this.pace.push(look.t));
    sight.push = push;
    if (this.rest) sight.places = [{ id: "thrusts", ...this.rest, r: 0.15 * size, done: false }];
    const began = this.reps[0]?.at ?? null;
    this.now = {
      enough: enough && this.rest !== null,
      trouble,
      hint: this.hint(look.t, palms.length === 2 && !together),
      readings: [{ id: "count", value: this.reps.length, unit: "times", goal: { min: target ?? THRUSTS }, stands: "inside" }],
      step: this.rest ? "thrusts" : "fist",
      began,
      over: began !== null && ((target !== null && this.reps.length >= target) || (length !== null && look.t - began >= length)),
      sight,
    };
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const any = this.reps.length > 0;
    const goal = { min: this.settings.target ?? THRUSTS };
    const enough = Math.ceil(goal.min * 0.8);
    const sharp = this.reps.filter((r) => r.quality === "good").length;
    const findings: Finding[] = [
      { id: "count", verdict: any ? (this.reps.length >= goal.min ? "good" : "not-yet") : "unsure", value: any ? this.reps.length : null, unit: "times", goal },
      { id: "sharp", verdict: any ? (sharp >= enough ? "good" : "not-yet") : "unsure", value: any ? sharp : null, unit: "times", goal: { min: enough } },
    ];
    return {
      practice: "abdominal-thrusts",
      way: "camera",
      lasted: any ? this.reps[this.reps.length - 1].at - this.reps[0].at : 0,
      findings,
      notMeasured: ["force", "place-on-belly", "hand-part", "real-person"],
      reps: this.reps,
      pauses: [],
      seen: this.looked ? this.seen / this.looked : any ? 1 : 0,
      next: any && findings[1].verdict === "not-yet" ? "sharper" : null,
      ask: null,
    };
  }

  /** Both hands rest on the cushion: from here every pull begins. */
  private lay(t: number, p: Point, front: boolean, size: number, aspect: number): void {
    if (!front || !this.calm || far(p, this.calm.p, aspect) > CALM * size) {
      this.calm = front ? { t, p } : null;
      return;
    }
    if (t - this.calm.t < SHOW) return;
    this.rest = p;
    this.events.push({ type: "step", at: t, step: "fist", done: true });
  }

  private pull(at: number, size: number, aspect: number): void {
    const up = this.past.filter((m) => m.t <= at + 40);
    if (up.length < 3 || !this.rest) return;
    const low = up.reduce((a, b) => (b.y > a.y ? b : a));
    const top = up[up.length - 1];
    if (far(low.p, this.rest, aspect) > FROM * size || low.y - top.y < LEAST) return;
    let speed = 0;
    for (let i = 2; i < up.length; i++) speed = Math.max(speed, ((up[i - 2].y - up[i].y) * 1000) / (up[i].t - up[i - 2].t));
    // The cushion slips a little with every pull.
    this.rest = { x: this.rest.x + (low.p.x - this.rest.x) * 0.3, y: this.rest.y + (low.p.y - this.rest.y) * 0.3 };
    const quality = speed >= SHARP ? "good" : "weak";
    this.reps.push({ at, quality, rate: null });
    this.events.push({ type: "rep", at, n: this.reps.length, quality, rate: null });
  }

  private hint(t: number, apart: boolean): HintCode | null {
    if (apart) return "both-hands";
    const last = this.reps[this.reps.length - 1];
    if (!last) return null;
    if (last.quality === "weak") return "sharper";
    return t - last.at > 4000 ? "go-on" : null;
  }
}
