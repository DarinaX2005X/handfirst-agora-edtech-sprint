import type { Look, PracticeEvent, PracticeId, PracticeResult, QuestionCode, StepCode } from "../types";
import type { Judge, JudgeNow, JudgeSettings } from "./judge";

interface Plan {
  /** What the learner gets ready, and for how long. */
  first: StepCode;
  ready: number;
  /** What is done at every cue, and the time from one to the next. */
  then: StepCode;
  every: number;
  times: number;
  ask: QuestionCode;
}

const PLANS: Partial<Record<PracticeId, Plan>> = {
  "abdominal-thrusts": { first: "fist", ready: 8000, then: "thrusts", every: 2500, times: 5, ask: "pulled-up" },
  "back-blows": { first: "touch", ready: 6000, then: "blows", every: 1800, times: 5, ask: "swung-through" },
};

/**
 * Leads through a movement and measures nothing. It says when, and at the end it asks the learner:
 * nothing in the result may look as if somebody had counted.
 */
export class LedJudge implements Judge {
  private readonly plan: Plan;
  private readonly times: number;
  private cues = 0;
  private t = 0;
  private events: PracticeEvent[] = [];
  now: JudgeNow;

  constructor(
    settings: JudgeSettings,
    private readonly practice: PracticeId,
  ) {
    const plan = PLANS[practice];
    if (!plan) throw new Error(`Nothing leads through ${practice} yet`);
    this.plan = plan;
    this.times = settings.target ?? plan.times;
    this.now = this.at(0);
  }

  look({ t }: Look): void {
    const { first, ready, every } = this.plan;
    this.t = t;
    while (this.cues < this.times && t >= ready + this.cues * every) {
      const at = ready + this.cues * every;
      if (!this.cues) this.events.push({ type: "step", at, step: first, done: true });
      this.events.push({ type: "cue", at, n: ++this.cues, of: this.times });
    }
    this.now = this.at(t);
  }

  takeEvents(): PracticeEvent[] {
    return this.events.splice(0);
  }

  finish(): PracticeResult {
    const { ready, every, ask } = this.plan;
    return {
      practice: this.practice,
      way: "led",
      // Somebody who stops half way has not been through it.
      lasted: this.cues === this.times ? Math.min(this.t, ready + this.times * every) - ready : 0,
      findings: [],
      notMeasured: [],
      reps: [],
      pauses: [],
      seen: 0,
      next: null,
      ask: this.cues ? ask : null,
    };
  }

  private at(t: number): JudgeNow {
    const { first, ready, then, every } = this.plan;
    const going = this.cues > 0;
    return {
      enough: true,
      trouble: [],
      hint: null,
      readings: going
        ? [{ id: "turn", value: this.cues, unit: "times", goal: { min: this.times }, stands: "inside" }]
        : [{ id: "left", value: Math.ceil((ready - t) / 1000), unit: "seconds", stands: "inside" }],
      step: going ? then : first,
      began: going ? ready : null,
      over: t >= ready + this.times * every,
      sight: null,
    };
  }
}
