import { type Arm, SIDES, type Spot, arm, far, inside, median, palm, sightOf } from "../body";
import type { Finding, HintCode, Look, Point, PracticeEvent, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Pace, Steady } from "./judge";

/** Milliseconds the hands must rest before it counts as pressing: at first, and when they come back. */
const SETTLE = { first: 1500, again: 900 };
/** Looks in this time that all have to show the hands at rest. */
const LOOKS = 4;
/** Hands that move less than this between looks (arm lengths) rest. */
const CALM = 0.05;
/** The hands have left the wound when they are this far from it, in arm lengths: about six centimetres. */
const LEFT = 0.12;
/** Both hands on one towel: the palms are this close, in arm lengths. */
const TOGETHER = 0.4;

/**
 * Pressure that is held: where both hands rest is the wound, and every time they leave it is
 * noticed. A camera sees that the hands stay, never how hard they press.
 */
export class PressureJudge implements Judge {
  private readonly steady = new Steady(500, 900);
  private readonly pace = new Pace();
  private readonly sizes: number[] = [];
  private recent: { t: number; p: Point }[] = [];
  private wound: Point | null = null;
  private pressing = false;
  private t = 0;
  private began: number | null = null;
  private held = 0;
  private hold = 0;
  private longest = 0;
  private outSince: number | null = null;
  private let_go: { at: number; length: number }[] = [];
  private looked = 0;
  private seen = 0;
  private both = 0;
  /** Milliseconds in which both hands were seen and one of them was somewhere else. */
  private apart = 0;
  private events: PracticeEvent[] = [];
  now: JudgeNow = { enough: false, trouble: ["nobody"], hint: null, readings: [], step: "hold", began: null, over: false, sight: null };

  constructor(private readonly settings: JudgeSettings) {}

  look(look: Look): void {
    const { aspect, length } = this.settings;
    const dt = Math.min(500, look.t - this.t);
    this.t = look.t;
    const arms = SIDES.map((s) => arm(look, s, aspect)).filter((a): a is Arm => a !== null && a.sure > 0.4 && inside(a.wrist));
    const palms = SIDES.map((s) => palm(look, s)).filter((p): p is Spot => p !== null && p.sure > 0.4 && inside(p));
    const trouble: TroubleCode[] = !look.pose ? ["nobody"] : !palms.length ? ["hands-hidden"] : [];
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) this.events.push({ type: "sight", at: look.t, enough, trouble });

    if (arms.length) {
      this.sizes.push(Math.max(...arms.map((a) => a.length)));
      if (this.sizes.length > 90) this.sizes.shift();
    }
    const size = median(this.sizes) ?? 0.4;
    const together = palms.length === 2 && far(palms[0], palms[1], aspect) < TOGETHER * size;
    const middle = palms.length ? { x: palms.reduce((n, p) => n + p.x, 0) / palms.length, y: palms.reduce((n, p) => n + p.y, 0) / palms.length } : null;

    const settle = this.wound ? SETTLE.again : SETTLE.first;
    if (middle && enough) {
      this.recent.push({ t: look.t, p: middle });
      // One look from before stays, or a slow device would never fill this time.
      while (this.recent.length > 1 && look.t - this.recent[1].t > settle) this.recent.shift();
    }
    if (palms.length === 2 && !together) this.apart += dt;
    if (this.began !== null) {
      this.looked += dt;
      if (enough && middle) this.seen += dt;
    }

    if (!this.pressing) {
      const low = arms.length > 0 && arms.every((a) => a.wrist.y > a.shoulder.y + 0.3 * size);
      const calm = this.recent.length >= LOOKS && look.t - this.recent[0].t > settle * 0.85 && this.recent.every((r) => far(r.p, middle ?? r.p, aspect) < CALM * size);
      // Back on the wound may be a little beside it, but hands that hover above it do not press.
      const { wound } = this;
      const back = !wound || (middle !== null && Math.abs(middle.y - wound.y) < LEFT * 0.7 * size && far(middle, wound, aspect) < LEFT * 2 * size);
      if (together && low && calm && back) this.press(this.recent[0].t);
    } else if (middle && this.wound) {
      const away = far(middle, this.wound, aspect) > LEFT * size || (palms.length === 2 && !together);
      if (away) {
        this.outSince ??= look.t;
        if (look.t - this.outSince > 250) this.release(this.outSince);
      } else {
        this.outSince = null;
        // The body sways slowly while it leans on the hands.
        this.wound = { x: this.wound.x + (middle.x - this.wound.x) * 0.004, y: this.wound.y + (middle.y - this.wound.y) * 0.004 };
        this.held += dt;
        this.hold += dt;
        this.longest = Math.max(this.longest, this.hold);
        if (together) this.both += dt;
      }
    }

    const goal = (length ?? 60000) / 1000;
    const sight = sightOf(look, aspect, this.pace.push(look.t));
    if (this.wound) sight.places = [{ id: "hold", ...this.wound, r: 0.2 * size, done: this.pressing }];
    this.now = {
      enough,
      trouble,
      hint: this.hint(palms.length, together),
      readings: [
        { id: "held", value: this.began === null ? null : Math.floor(this.held / 1000), unit: "seconds", goal: { min: goal }, stands: this.held / 1000 >= goal ? "inside" : "below" },
        { id: "left", value: Math.max(0, Math.ceil(goal - this.held / 1000)), unit: "seconds", stands: "inside" },
      ],
      step: "hold",
      began: this.began,
      over: length !== null && this.held >= length,
      sight,
    };
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const goal = (this.settings.length ?? 60000) / 1000;
    const held = this.held / 1000;
    const findings: Finding[] = [
      { id: "held-time", verdict: this.began === null ? "unsure" : held >= goal - 0.5 ? "good" : "not-yet", value: this.began === null ? null : Math.round(held), unit: "seconds", goal: { min: goal } },
      { id: "lifted", verdict: this.began === null ? "unsure" : this.let_go.length ? "not-yet" : "good", value: this.began === null ? null : this.let_go.length, unit: "times", goal: { max: 0 } },
      this.hands(),
    ];
    return {
      practice: "wound-pressure",
      way: "camera",
      lasted: this.held,
      findings,
      notMeasured: ["force", "bleeding", "real-person"],
      reps: [],
      pauses: this.let_go,
      seen: this.looked ? this.seen / this.looked : 0,
      next: this.let_go.length ? "keep-holding" : null,
      ask: this.began === null ? null : "leaned",
    };
  }

  /** Two hands, one hand, or a second hand that could not be seen, which is not the same as a missing one. */
  private hands(): Finding {
    const finding = { id: "hands", unit: "times", goal: { min: 2 } } as const;
    if (this.held && this.both / this.held > 0.8) return { ...finding, verdict: "good", value: 2 };
    if (this.apart > Math.max(2000, this.held - this.both)) return { ...finding, verdict: "not-yet", value: 1 };
    return { ...finding, verdict: "unsure", value: null };
  }

  private press(since: number): void {
    const { p } = this.recent[this.recent.length - 1];
    this.wound ??= p;
    this.pressing = true;
    this.outSince = null;
    this.hold = 0;
    if (this.began === null) {
      this.began = since;
      this.events.push({ type: "step", at: since, step: "hold", done: false });
    } else {
      const last = this.let_go[this.let_go.length - 1];
      last.length = since - last.at;
      this.events.push({ type: "pause", at: this.t, length: last.length, over: true });
    }
  }

  private release(at: number): void {
    this.pressing = false;
    this.outSince = null;
    this.recent = [];
    this.let_go.push({ at, length: 0 });
    this.events.push({ type: "pause", at, length: 0, over: false });
  }

  private hint(hands: number, together: boolean): HintCode | null {
    if (this.pressing) return "keep-holding";
    if (this.began !== null) return "press-again";
    return hands === 2 && !together ? "both-hands" : null;
  }
}
