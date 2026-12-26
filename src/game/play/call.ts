import { createTalk, type SituationChange, type Talk } from "@/call";
import type { Place } from "../places/place";
import { callsAt, leadsTo } from "./situations";
import type { EmergencyId, PhoneView, Text } from "./types";
import { CALL } from "./words";

/** What the call needs from the run, and what it tells the run. */
export type CallWorld = {
  number: string;
  emergency: EmergencyId;
  place: Place;
  lang: "en" | "vi";
  say(text: Text): void;
  log(what: "called" | "speaker"): void;
  /** The crew has an address. `right`: it leads to this corner. */
  dispatched(right: boolean): void;
  changed(): void;
};

/** After how many seconds the ambulance knew where to go, and one good way to say it all. */
export type Told = { after: number | null; better: string };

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
  /** Whether what is said here can reach the phone. */
  private near = true;
  private readonly off: (() => void)[] = [];

  constructor(private readonly world: CallWorld) {
    this.talk = createTalk({ lang: world.lang, situation: callsAt(world.place)[world.emergency] });
    this.off.push(
      this.talk.onState(() => world.changed()),
      this.talk.call.onState(() => world.changed()),
      this.talk.call.onEvent((e) => {
        if (e.type === "dispatcher") this.hears(both(e.utterance.text));
        if (e.type === "fact" && e.fact === "place") world.dispatched(leadsTo(world.place, (e.value as { says: string }).says));
      }),
    );
    if (typeof window !== "undefined") {
      // Whoever goes to another page and comes back has to press again. A hidden tab is the matter of the talk.
      const gone = () => this.listen(false);
      addEventListener("pagehide", gone);
      this.off.push(() => removeEventListener("pagehide", gone));
    }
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
    if (this.stage === "talk") this.talk.say(words);
  }

  /** The microphone is on, or is just being opened. */
  get listens() {
    const { aloud, ear } = this.talk.state;
    return aloud || ear.stage === "asking" || ear.stage === "listening";
  }
  /** Whether the player speaks aloud instead of choosing. Only a press of the player may switch it on. */
  listen(on: boolean) {
    if (on ? this.stage !== "talk" || !this.near : !this.listens) return;
    this.talk.speak(on);
    this.world.changed();
  }

  get answers(): PhoneView["answers"] {
    if (this.stage !== "talk") return [];
    return this.talk.call.state.choices.map((c) => ({ label: both(c.text), run: () => this.stage === "talk" && this.talk.choose(c.id) }));
  }

  pass(dt: number, near: boolean) {
    this.near = near;
    // Out of the hand and without the speaker nobody could hear the player, so nobody listens.
    if (!near) this.listen(false);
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

  /** How well it was told, once the call is over. Null when nobody ever answered it. */
  told: Told | null = null;

  /** The call is over for good: the ear is closed, and nothing opens it again. */
  end() {
    if (this.stage === "ended") return;
    this.listen(false);
    const spoke = this.stage === "talk";
    this.stage = "ended";
    for (const f of this.off.splice(0)) f();
    if (spoke) {
      // The first time the dispatcher asks to stay on the line. Nobody is there to hear it any more.
      if (this.talk.hangUp() === "stay") this.talk.hangUp();
      const r = this.talk.call.state.review;
      if (r) this.told = { after: r.placeAfter === null ? null : Math.round(r.placeAfter / 1000), better: r.better };
    }
    this.talk.close();
    this.world.changed();
  }

  view(held: boolean): PhoneView {
    const { ear, failure } = this.talk.state;
    return {
      stage: this.stage, digits: this.digits, speaker: this.speaker, answers: this.answers, line: this.line, seconds: this.time, eta: this.eta, held,
      ear: { on: this.listens, open: ear.stage === "listening", words: ear.words, notice: this.talk.notice, failure },
    };
  }
}
