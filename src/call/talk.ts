import { whenItStands } from "@/lib/stands";
import { loadPack, voice as sharedVoice, type Voice } from "@/voice";
import { createCall, type Call, type CallOptions, type Way } from "./call";
import { createHearing, notice, type Hearing, type HearingFailure, type HearingOptions, type HearingState } from "./hearing";
import { voiceKey, type LineId } from "./lines";
import { samePlace } from "./understand/score";

/**
 * A call with a mouth and an ear: the dispatcher speaks, then the microphone opens, then the call answers.
 * The two never overlap, so the dispatcher does not hear himself. Typing and choosing work at any time.
 */

export interface TalkState {
  /** Whose turn it is. */
  turn: "nobody" | "dispatcher" | "learner";
  /** Speaking aloud is switched on. */
  aloud: boolean;
  ear: HearingState;
  /** Which part of the dispatcher's sentence sounds now, and for how long, to let the words appear. */
  part: number;
  partMs: number;
  /** Speaking does not work here. The other ways stay open. */
  failure: HearingFailure | null;
  /** The voice of the dispatcher is switched off. The words come at the same speed. */
  muted: boolean;
}

export interface TalkOptions extends CallOptions {
  /** Begin with the microphone. Without it the learner types and chooses. */
  aloud?: boolean;
  voice?: Voice;
  hearing?: Hearing;
  listen?: Partial<HearingOptions>;
}

export interface Talk {
  readonly call: Call;
  readonly state: TalkState;
  /** What the screen has to say before the microphone is asked for. */
  readonly notice: string;
  /** From a click. */
  /** Loads the voice of the dispatcher before anybody presses anything. */
  warm(): void;
  start(): void;
  say(text: string, way?: Way): void;
  choose(id: string): void;
  /** Switches speaking on or off. From a click. */
  speak(on: boolean): void;
  /** Switches the voice of the dispatcher off or on. */
  mute(on: boolean): void;
  /** "I am done", for a button beside the microphone. */
  done(): void;
  hangUp(): "stay" | "ended";
  close(): void;
  onState(listener: (s: TalkState) => void): () => void;
}

const SOON: LineId[] = ["place.right", "place.sent", "place.home", "place.again", "calm.1", "calm.2", "ask.happened", "ask.awake", "ask.breathing", "ask.age"];

export function createTalk(options: TalkOptions): Talk {
  return new OneTalk(options);
}

class OneTalk implements Talk {
  readonly call: Call;
  state: TalkState;
  notice: string;
  private voice: Voice;
  /** The recordings of this emergency in one file. A scene of its own brings its voices itself. */
  private pack: string | null;
  private hearing: Hearing;
  private listeners = new Set<(s: TalkState) => void>();
  private off: (() => void)[] = [];
  private turnNo = 0;
  private ready: Promise<void> | null = null;
  private idle: ReturnType<typeof setTimeout> | undefined;

  constructor(o: TalkOptions) {
    this.call = createCall(o);
    this.pack = typeof o.situation === "string" ? `call-${o.situation}` : o.situation ? null : "call-free";
    this.voice = o.voice ?? sharedVoice();
    this.hearing = o.hearing ?? createHearing({ lang: o.lang, ...o.listen });
    this.notice = notice(this.hearing.ears, o.lang);
    this.state = { turn: "nobody", aloud: !!o.aloud && this.hearing.ears.possible, ear: this.hearing.state, part: 0, partMs: 0, muted: this.voice.muted, failure: o.aloud && !this.hearing.ears.possible ? this.hearing.ears.why : null };
    this.off.push(
      this.hearing.onState((ear) => this.set({ ear })),
      this.call.onEvent((e) => {
        if (e.type === "dispatcher") void this.answer();
        if (e.type === "ended") this.silence();
      }),
    );
    if (typeof document !== "undefined") {
      // Nobody is listened to while the page is out of sight. Only a press switches it on again.
      const hide = () => document.hidden && this.state.aloud && this.speak(false);
      document.addEventListener("visibilitychange", hide);
      this.off.push(() => document.removeEventListener("visibilitychange", hide));
    }
  }

  /**
   * Asks the browser whether it can make the words on this device. Only when somebody wants to speak:
   * the question alone crashes a headless Chromium, and so every preview of a page that merely opens.
   */
  private prepare(): Promise<void> {
    this.ready ??= this.hearing.prepare().then((e) => {
      this.notice = notice(e, this.call.lang);
      this.set({});
    });
    return this.ready;
  }

  onState(l: (s: TalkState) => void) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }
  private set(s: Partial<TalkState>) {
    this.state = { ...this.state, ...s };
    for (const l of this.listeners) l(this.state);
  }

  /** The first sentence has to be there when somebody presses the button, and the others soon after. */
  warm() {
    // The page itself comes first. Whoever presses earlier gets everything at once from start().
    void whenItStands()
      .then(() => this.voice.ready([voiceKey("hello", this.call.lang, "n")], this.call.lang))
      .then(() => {
        // A call of the learner's own can go anywhere: that is much, and it waits until the call begins.
        if (this.pack && this.pack !== "call-free") void loadPack(this.pack, this.call.lang);
      });
  }

  start() {
    this.voice.unlock();
    if (this.state.aloud) void this.prepare();
    this.call.start();
    // What nearly every call needs is on its way while the first sentence sounds.
    if (this.pack) void loadPack(this.pack, this.call.lang);
    if (!this.pack || this.pack === "call-free") void this.voice.ready(SOON.map((id) => voiceKey(id, this.call.lang, "n")), this.call.lang);
  }

  private async answer() {
    const no = ++this.turnNo;
    clearTimeout(this.idle);
    this.hearing.stop();
    const u = this.call.state.now;
    if (!u) return;
    this.set({ turn: "dispatcher", part: 0, partMs: 0 });
    const parts = u.parts.map((p) => ("slot" in p ? { text: p.text } : { text: p.text, voice: p.voice }));
    const through = await this.voice.play(parts, this.call.lang, (part, partMs) => no === this.turnNo && this.set({ part, partMs }));
    if (!through || no !== this.turnNo || this.call.state.stage !== "talking") return;
    this.set({ turn: "learner" });
    void this.listen(no);
  }

  private async listen(no: number) {
    if (!this.state.aloud) {
      // Whoever types needs longer. While the hands are at work the dispatcher goes on by himself.
      if (this.call.state.helping && !this.call.state.asking) this.idle = setTimeout(() => no === this.turnNo && this.call.quiet(), 14000);
      return;
    }
    // The echo of the last word and the switch from loudspeaker to microphone take a moment.
    await new Promise((r) => setTimeout(r, this.hearing.ears.apple ? 350 : 120));
    await Promise.race([this.prepare(), new Promise((r) => setTimeout(r, 1000))]);
    if (no !== this.turnNo || !this.state.aloud) return;
    const turn = await this.hearing.listen();
    if (no !== this.turnNo) return;
    if ("text" in turn) {
      if (this.isEcho(turn.text)) return void this.listen(no);
      void this.call.say(turn.text, "spoken", turn.others);
    } else if ("silence" in turn) this.call.quiet();
    else if ("failure" in turn) this.set({ aloud: false, failure: turn.failure });
  }

  /** Without earphones a microphone hears the end of the dispatcher's own sentence. */
  private isEcho(text: string): boolean {
    const last = this.call.state.now?.text ?? "";
    return text.split(" ").length >= 4 && (last.toLowerCase().includes(text.toLowerCase()) || samePlace(text, last.split(/[.?!]/).filter((s) => s.trim()).pop() ?? ""));
  }

  say(text: string, way: Way = "typed") {
    if (!text.trim()) return;
    this.interrupt();
    void this.call.say(text, way);
  }
  choose(id: string) {
    this.interrupt();
    void this.call.choose(id);
  }
  private interrupt() {
    this.turnNo++;
    clearTimeout(this.idle);
    this.voice.stop();
    this.hearing.stop();
  }

  speak(on: boolean) {
    this.voice.unlock();
    if (!on) {
      this.set({ aloud: false });
      this.hearing.stop();
      return;
    }
    if (!this.hearing.ears.possible) {
      this.set({ failure: this.hearing.ears.why });
      return;
    }
    void this.prepare();
    this.set({ aloud: true, failure: null });
    if (this.state.turn === "learner") void this.listen(this.turnNo);
  }

  mute(on: boolean) {
    this.voice.muted = on;
    this.set({ muted: on });
  }

  done() {
    this.hearing.finish();
  }

  hangUp() {
    const answer = this.call.hangUp();
    if (answer === "ended") this.silence();
    return answer;
  }
  private silence() {
    this.interrupt();
    this.set({ turn: "nobody" });
  }

  close() {
    this.silence();
    for (const f of this.off) f();
    this.hearing.close();
    this.listeners.clear();
  }
}
