import type { PhoneView, Text } from "./types";
import { CALL } from "./words";

/** What the call needs to know from the run, and what it tells the run. */
export type CallWorld = {
  number: string;
  /** What the player has found out so far. */
  asked(): boolean;
  looked(): null | "gasps" | "nothing" | "breathes";
  pushing(): boolean;
  say(text: Text): void;
  log(what: "called" | "speaker"): void;
  /** The crew knows where to go and sets out. */
  dispatched(): void;
  changed(): void;
};

type Step = "place" | "number" | "what" | "awake" | "breathing" | "instruct" | "with";

/** The call to the ambulance: a number to dial, an operator who asks, and answers one can only give when one has looked. */
export class Call {
  stage: PhoneView["stage"] = "dial";
  digits = "";
  speaker = false;
  line: Text | null = null;
  private step: Step = "place";
  private time = 0;
  private since = 0;
  private spoke = 0;
  private waitsFor: "ask" | "look" | null = null;
  eta: number | null = null;
  known = { place: false, what: false };

  constructor(private readonly world: CallWorld) {}

  press(digit: string) {
    if (this.stage !== "dial" || this.digits.length >= 6) return;
    this.digits += digit;
    this.world.changed();
  }
  wipe() {
    this.digits = this.digits.slice(0, -1);
    this.world.changed();
  }

  dial() {
    if (this.stage !== "dial" || !this.digits) return;
    this.stage = "ringing";
    this.since = 0;
    this.line = null;
    this.world.changed();
  }

  setSpeaker() {
    if (this.speaker) return;
    this.speaker = true;
    this.world.log("speaker");
    this.world.changed();
  }

  /** The operator can be heard when the phone is at the ear or on speaker. */
  private speak(text: Text) {
    this.line = text;
    this.spoke = 0;
    this.world.say(text);
    this.world.changed();
  }

  private go(step: Step, text: Text) {
    this.step = step;
    this.since = 0;
    this.speak(text);
  }

  get answers(): PhoneView["answers"] {
    if (this.stage !== "talk") return [];
    const a = (label: Text, run: () => void) => ({ label, run });
    switch (this.step) {
      case "place":
        return [a(CALL.placeStreet, () => this.go("number", CALL.whichNumber)), a(CALL.placeRight, () => this.located()), a(CALL.placeNone, () => this.go("number", CALL.lookAround))];
      case "number":
        return ["82", "86", "68"].map((n) =>
          a({ en: `Number ${n}, Nguyễn Trãi`, vi: `Số ${n} Nguyễn Trãi` }, () => (n === "86" ? this.located() : this.go("number", CALL.lookAround))),
        );
      case "what":
        return [a(CALL.whatPanic, () => this.speak(CALL.calm)), a(CALL.whatRight, () => this.told()), a(CALL.whatFaint, () => this.speak(CALL.calm))];
      case "awake":
        return this.waitsFor === "ask" && !this.world.asked()
          ? []
          : [a(CALL.awakeNo, () => this.go("breathing", CALL.breathing)), ...(this.world.asked() ? [] : [a(CALL.awakeUnknown, () => this.wait("ask"))])];
      case "breathing": {
        const seen = this.world.looked();
        if (this.waitsFor === "look" && !seen) return [];
        const list = [a(CALL.breathingYes, () => this.speak(CALL.checkHim))];
        if (seen === "gasps") list.push(a(CALL.breathingNo, () => this.instruct()));
        else list.push(a(CALL.breathingNone, () => this.instruct()));
        if (!seen) list.push(a(CALL.breathingUnknown, () => this.wait("look")));
        return list;
      }
      default:
        return [];
    }
  }

  private located() {
    this.known.place = true;
    this.world.dispatched();
    this.go("what", CALL.what);
  }

  private told() {
    this.known.what = true;
    if (this.world.asked()) this.go("breathing", CALL.breathing);
    else this.go("awake", CALL.awake);
  }

  private wait(what: "ask" | "look") {
    this.waitsFor = what;
    this.speak(what === "ask" ? CALL.shakeHim : CALL.checkHim);
  }

  private instruct() {
    this.go("instruct", CALL.pushNow);
  }

  private cheer = 0;
  pass(dt: number) {
    this.time += dt;
    this.since += dt;
    this.spoke += dt;
    if (this.stage === "ringing" && this.since > 2.2) {
      if (this.digits === this.world.number) {
        this.stage = "talk";
        this.world.log("called");
        this.go("place", CALL.hello);
      } else {
        this.stage = "dial";
        this.digits = "";
        this.speak(CALL.wrongNumber);
      }
    }
    if (this.stage !== "talk") return;
    if (this.waitsFor === "ask" && this.world.asked()) {
      this.waitsFor = null;
      this.speak(CALL.awake);
    }
    if (this.waitsFor === "look" && this.world.looked()) {
      this.waitsFor = null;
      this.speak(CALL.breathing);
    }
    // The hands are on the chest already: the operator sees no reason to ask further.
    if (this.world.pushing() && this.speaker && (this.step === "awake" || this.step === "breathing") && this.spoke > 3) this.go("with", CALL.pushTogether);
    if (this.step === "instruct" && this.world.pushing() && this.spoke > 3) this.go("with", CALL.pushTogether);
    if (this.step === "with" && this.spoke > 16) {
      const list = [CALL.onTheWay, CALL.goOn, CALL.another, CALL.goOn];
      this.speak(this.eta !== null && this.eta < 25 ? CALL.near : list[this.cheer++ % list.length]);
    }
  }

  end() {
    this.stage = "ended";
    this.world.changed();
  }

  view(held: boolean): PhoneView {
    return { stage: this.stage, digits: this.digits, speaker: this.speaker, answers: this.answers, line: this.line, seconds: this.time, eta: this.eta, held };
  }
}
