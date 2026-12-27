import { sightOf } from "../body";
import type { Look, PracticeEvent, PracticeResult, TroubleCode } from "../types";
import { type Judge, type JudgeNow, type JudgeSettings, Latest, Pace, Steady } from "./judge";
import { Pushes, type Tuning } from "./pushes";
import { Rhythm } from "./rhythm";
import { HandsWitness } from "./witness";

/** A palm (wrist to the root of the middle finger) has to fill this part of the height of the picture. */
const NEAR = 0.1;
/** Milliseconds after a push in which it is taken for granted that the hands are still there. */
const GOING = 1200;
/** Close to the camera the hands fill the picture, so more of it moves with them than with a whole body. */
const SHAKE = 0.0025;
/** Milliseconds without a hand in the picture. */
const AWAY = 900;

/**
 * Compressions for a baby, seen by a camera that is close to the hands: two thumbs, two fingers or
 * the heel of one hand, on a rolled towel. The whole body is not in the picture, so the hands are
 * the witness.
 */
export class BabyJudge implements Judge {
  private readonly witness: HandsWitness;
  private readonly pushes: Pushes;
  private readonly rhythm = new Rhythm(1, 2);
  private readonly steady = new Steady(600, 900);
  private readonly pace = new Pace();
  private readonly latest = new Latest();
  private t = 0;
  private here = 0;
  private looked = 0;
  private seen = 0;
  private events: PracticeEvent[] = [];
  private middle = 0;
  private swing = 0.01;
  now: JudgeNow = { enough: false, trouble: ["hands-hidden"], hint: null, readings: [], step: "compress", began: null, over: false, sight: null };

  constructor(
    private readonly settings: JudgeSettings,
    tuning: Partial<Tuning> = {},
  ) {
    this.witness = new HandsWitness(settings.aspect);
    this.pushes = new Pushes(this.witness, { stays: 0.2, ...tuning });
  }

  look(raw: Look): void {
    const { aspect, target, length } = this.settings;
    const look = this.latest.of(raw);
    const { early } = this.latest;
    const dt = look.t - this.t;
    this.t = look.t;
    if (dt > 1000) {
      this.rhythm.lose();
      this.pushes.lose();
    }
    const found = this.pushes.push(raw);
    for (const { at, drop } of found) {
      this.rhythm.tick(at);
      this.rhythm.beat(at, drop);
    }
    if (found.length > 1) this.rhythm.correct();
    else if (!this.pushes.learned) this.rhythm.guess(this.pushes.maybe);
    // While pushes are being seen nothing is wrong, even if the model has lost the hands.
    const pushing = this.rhythm.last !== null && look.t - this.rhythm.last < GOING;
    const few = this.pace.tooFew;
    const trouble: TroubleCode[] = few ? ["busy"] : this.pushes.shake > SHAKE ? ["camera-moves"] : pushing || early ? [] : !look.hands.length ? ["hands-hidden"] : this.witness.size < NEAR ? ["too-far"] : [];
    const was = this.steady.value;
    const enough = this.steady.push(look.t, trouble.length === 0);
    if (was !== enough) this.events.push({ type: "sight", at: look.t, enough, trouble });
    if (few && !enough) this.rhythm.lose();
    if (look.hands.length || pushing || early) this.here = look.t;
    else if (look.t - this.here > AWAY) this.rhythm.lose();
    this.rhythm.tick(look.t);
    this.events.push(...this.rhythm.events.splice(0));

    const began = early ? this.rhythm.began : this.rhythm.first;
    if (this.rhythm.began !== null) {
      this.looked += dt;
      if (enough) this.seen += dt;
    }
    const y = this.pushes.height;
    this.middle += (y - this.middle) * 0.05;
    this.swing = Math.max(0.006, this.swing * 0.99, Math.abs(y - this.middle));
    const sight = sightOf(look, aspect, this.pace.push(look.t));
    sight.push = look.hands.length ? Math.max(-1, Math.min(1, (this.middle - y) / this.swing)) : null;
    this.now = {
      enough,
      trouble,
      hint: this.rhythm.hint(),
      readings: this.rhythm.readings(look.t),
      step: "compress",
      began,
      over: this.rhythm.began !== null && began !== null && ((target !== null && this.rhythm.reps.length >= target) || (length !== null && look.t - began >= length)),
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
      ask: null,
    };
  }
}
