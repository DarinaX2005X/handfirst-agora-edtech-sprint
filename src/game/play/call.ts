import { createTalk, type SituationChange, type Talk } from "@/call";
import { CALLS, leadsHere } from "./situations";
import type { EmergencyId, PhoneView, Text } from "./types";
import { CALL } from "./words";

/** What the call needs from the run, and what it tells the run. */
export type CallWorld = {
  number: string;
  emergency: EmergencyId;
  lang: "en" | "vi";
  say(text: Text): void;
  log(what: "called" | "speaker"): void;
  /** The crew has an address. `right`: it leads to this corner. */
  dispatched(right: boolean): void;
  changed(): void;
};

const RINGS = 2.2;
const both = (s: string): Text => ({ en: s, vi: s });

/**
 * The phone in the hand of the player: a number to dial, and a dispatcher who understands sentences.
 * One can choose what to say, type it or speak it.
 */
export class Call {
  stage: PhoneView["stage"] = "dial";
  digits = "";
  speaker = false;
  line: Text | null = null;
  eta: number | null = null;
  readonly talk: Talk;
  private time = 0;
  private since = 0;
  private readonly off: (() => void)[] = [];

  constructor(private readonly world: CallWorld) {
    this.talk = createTalk({ lang: world.lang, situation: CALLS[world.emergency] });
    this.off.push(
      this.talk.onState(() => world.changed()),
      this.talk.call.onState(() => world.changed()),
      this.talk.call.onEvent((e) => {
        if (e.type === "dispatcher") this.hears(both(e.utterance.text));
        if (e.type === "fact" && e.fact === "place") world.dispatched(leadsHere((e.value as { says: string }).says));
      }),
    );
  }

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

  /** The dispatcher can be heard when the phone is at the ear or on speaker. */
  private hears(text: Text) {
    this.line = text;
    this.world.say(text);
    this.world.changed();
  }

  /** Something happens beside the phone, and the player should tell it. */
  happens(change: SituationChange) {
    if (this.stage === "talk") this.talk.call.change(change);
  }

  /** What the player types. */
  tell(words: string) {
    this.talk.say(words);
  }
  /** Whether the player speaks aloud instead of choosing. */
  listen(on: boolean) {
    this.talk.speak(on);
    this.world.changed();
  }

  get answers(): PhoneView["answers"] {
    if (this.stage !== "talk") return [];
    return this.talk.call.state.choices.map((c) => ({ label: both(c.text), run: () => this.talk.choose(c.id) }));
  }

  pass(dt: number) {
    this.time += dt;
    this.since += dt;
    if (this.stage !== "ringing" || this.since < RINGS) return;
    if (this.digits === this.world.number) {
      this.stage = "talk";
      this.world.log("called");
      this.talk.start();
    } else {
      this.stage = "dial";
      this.digits = "";
      this.hears(CALL.wrongNumber);
    }
  }

  end() {
    this.stage = "ended";
    this.close();
    this.world.changed();
  }

  /** Nothing of it goes on after the run. */
  close() {
    for (const f of this.off.splice(0)) f();
    this.talk.close();
  }

  view(held: boolean): PhoneView {
    const { aloud, ear, failure } = this.talk.state;
    return {
      stage: this.stage, digits: this.digits, speaker: this.speaker, answers: this.answers, line: this.line, seconds: this.time, eta: this.eta, held,
      ear: { on: aloud, open: ear.stage === "listening", words: ear.words, notice: this.talk.notice, failure },
    };
  }
}
