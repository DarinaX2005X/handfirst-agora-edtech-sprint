import type { Lang, Text } from "../types";
import { assemble, unfinished, type Piece } from "./assemble";
import { ears, tongue, type Ears } from "./where";

export { ears, notice, type Ears, type Maker } from "./where";

/** The ear of the call. One interface over the speech recognition of all browsers, with clean ways out. */

export type HearingFailure =
  /** This browser cannot do it: Firefox, for example. */
  | "no-recognition"
  /** The page has no secure address. */
  | "not-secure"
  /** The person has said no, now or earlier. */
  | "refused"
  | "no-microphone"
  /** The maker's service does not answer, or there is no connection. */
  | "no-connection"
  /** This language is not known to it. */
  | "no-language"
  /** It says that it listens, and nothing ever comes. */
  | "deaf";

export interface HearingState {
  stage: "off" | "asking" | "listening" | "failed";
  /** Somebody is speaking right now. */
  voice: boolean;
  /** The words so far. They may still change. */
  words: string;
  failure: HearingFailure | null;
}

export type Turn = { text: string; others: string[] } | { silence: true } | { failure: HearingFailure } | { stopped: true };

export interface Hearing {
  readonly ears: Ears;
  readonly state: HearingState;
  /** Looks whether the words can be made on this device, without asking the person for anything. */
  prepare(): Promise<Ears>;
  /** Listens for one turn. The first time call it from a click: that is when browsers ask for the microphone. */
  listen(): Promise<Turn>;
  /** Takes what was heard so far as the whole turn. For a "Done" button. */
  finish(): void;
  /** Stops and throws away what was heard. */
  stop(): void;
  close(): void;
  onState(listener: (s: HearingState) => void): () => void;
}

export interface HearingOptions {
  lang: Lang;
  /** Milliseconds without a word after which the turn is over. */
  pause?: number;
  /** Milliseconds without any word at all until it counts as silence. */
  wait?: number;
  /** For tests: another recogniser and another browser. */
  recogniser?: new () => Recogniser;
  ears?: Ears;
}

/* The part of the browser's interface that is used here. TypeScript does not know it yet. */
export interface Recogniser {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((e: ResultEvent) => void) | null;
  onnomatch?: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
interface ResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }> & { isFinal: boolean }>;
}
interface RecogniserMaker {
  new (): Recogniser;
  available?(o: { langs: string[]; processLocally: boolean }): Promise<string>;
}

const FAILURES: Record<string, HearingFailure | "quiet" | "again"> = {
  "not-allowed": "refused",
  "service-not-allowed": "no-connection",
  "audio-capture": "no-microphone",
  network: "no-connection",
  "language-not-supported": "no-language",
  "no-speech": "quiet",
  aborted: "again",
};

function maker(): RecogniserMaker | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, RecogniserMaker | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** An iPhone gives its loudspeaker or its microphone to a page. Safari wants to be told which of them comes next. */
export function sound(mode: "play" | "listen") {
  if (typeof navigator === "undefined") return;
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = mode === "play" ? "playback" : "play-and-record";
  } catch {
    /* An older Safari: nothing to be done. */
  }
}

export function createHearing(options: HearingOptions): Hearing {
  return new BrowserHearing(options);
}

class BrowserHearing implements Hearing {
  ears: Ears;
  state: HearingState = { stage: "off", voice: false, words: "", failure: null };
  private lang: Lang;
  private pause: number;
  private wait: number;
  private Make: (new () => Recogniser) | null;
  private now: Recogniser | null = null;
  private done: ((t: Turn) => void) | null = null;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private pieces: Piece[][] = [];
  private others: string[] = [];
  private local = false;
  private closed = false;
  /** Turns in a row in which nothing at all arrived although it seemed to listen. */
  private empty = 0;
  private listeners = new Set<(s: HearingState) => void>();

  constructor(o: HearingOptions) {
    this.lang = o.lang;
    this.ears = o.ears ?? ears();
    this.pause = o.pause ?? 1400;
    this.wait = o.wait ?? 8000;
    this.Make = o.recogniser ?? maker();
  }

  onState(l: (s: HearingState) => void) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }
  private set(s: Partial<HearingState>) {
    this.state = { ...this.state, ...s };
    for (const l of this.listeners) l(this.state);
  }
  private after(ms: number, f: () => void) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      f();
    }, ms);
    this.timers.add(id);
    return id;
  }
  private clear(id?: ReturnType<typeof setTimeout>) {
    if (id !== undefined) {
      clearTimeout(id);
      this.timers.delete(id);
      return;
    }
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
  }

  async prepare(): Promise<Ears> {
    const Make = this.Make as RecogniserMaker | null;
    if (this.ears.possible && Make?.available) {
      try {
        const answer = await Make.available({ langs: [tongue(this.lang)], processLocally: true });
        if (answer === "available") {
          this.local = true;
          this.ears = { ...this.ears, goes: "device" };
          this.set({});
        }
      } catch {
        /* Not known here: the ordinary way stays. */
      }
    }
    return this.ears;
  }

  listen(): Promise<Turn> {
    if (this.closed) return Promise.resolve({ stopped: true });
    if (this.done) this.stop();
    if (!this.ears.possible || !this.Make) return Promise.resolve(this.fail(this.ears.why ?? "no-recognition"));
    this.pieces = [];
    this.others = [];
    return new Promise((resolve) => {
      this.done = resolve;
      this.set({ stage: "asking", voice: false, words: "", failure: null });
      sound("listen");
      this.begin(0);
    });
  }

  /** A new recogniser for every start: the old one keeps states that nobody can reset. */
  private begin(tries: number) {
    // Without somebody who waits for the words nothing may listen, whoever calls this and however late.
    if (!this.done) return;
    const r = new this.Make!();
    this.now = r;
    const mine = () => this.now === r && this.done !== null;
    const part: Piece[] = [];
    this.pieces.push(part);
    let heardAudio = false;
    let heardVoice = false;
    let over: ReturnType<typeof setTimeout> | undefined;
    let silent: ReturnType<typeof setTimeout> | undefined;
    let ended = false;

    r.lang = tongue(this.lang);
    r.interimResults = true;
    r.maxAlternatives = 3;
    // Android repeats itself when it goes on by itself, so there every sentence gets a start of its own.
    r.continuous = !this.ears.android;
    if (this.local) r.processLocally = true;

    const listening = () => {
      if (!mine() || this.state.stage === "listening") return;
      this.set({ stage: "listening" });
    };
    const armSilence = () => {
      this.clear(silent);
      silent = this.after(this.wait, () => {
        if (!mine() || this.text()) return;
        this.empty++;
        // Twice nothing, not even a sound: on an iPhone this happens after a recording was played.
        if (this.empty >= 3 && !heardVoice) this.end(this.fail("deaf"));
        else this.end({ silence: true });
      });
    };
    const armPause = () => {
      this.clear(over);
      const text = this.text();
      over = this.after(unfinished(text, this.lang) ? this.pause * 1.8 : this.pause, () => {
        if (!mine()) return;
        try {
          r.stop();
        } catch {
          /* It has stopped by itself. */
        }
        // The last words often come only after the stop.
        this.after(450, () => mine() && this.complete());
      });
    };

    // Nothing starts: no window is open and no sound comes in.
    const dead = this.after(tries === 0 ? 12000 : 5000, async () => {
      if (!mine() || heardAudio) return;
      const answer = await microphone();
      // Browsers may take their time with this answer. Whoever has switched off meanwhile is not listened to.
      if (!mine() || heardAudio || answer === "prompt") return;
      this.drop(r);
      if (tries < 2) this.begin(tries + 1);
      else this.end(this.fail("deaf"));
    });

    r.onstart = () => {
      // Safari never tells when the sound begins, so the start has to do.
      if (this.ears.apple) this.after(400, listening);
      armSilence();
    };
    r.onaudiostart = () => {
      heardAudio = true;
      this.clear(dead);
      listening();
    };
    r.onspeechstart = () => {
      heardVoice = true;
      if (mine()) this.set({ voice: true });
    };
    r.onspeechend = () => {
      if (mine()) this.set({ voice: false });
    };
    r.onresult = (e) => {
      if (!mine()) return;
      heardAudio = true;
      heardVoice = true;
      this.empty = 0;
      this.clear(silent);
      listening();
      part.length = 0;
      const others: string[] = [];
      for (let i = 0; i < e.results.length; i++) {
        const x = e.results[i];
        part.push({ text: x[0].transcript, final: x.isFinal });
        for (let k = 1; k < Math.min(3, x.length); k++) others.push(x[k].transcript);
      }
      if (e.results.length === 1) this.others = others;
      this.set({ words: this.text() });
      armPause();
    };
    r.onerror = (e) => {
      if (!mine()) return;
      const what = FAILURES[e.error] ?? "again";
      if (what === "quiet" || what === "again") return;
      this.end(this.fail(what));
    };
    r.onend = () => {
      if (!mine() || ended) return;
      ended = true;
      this.clear(dead);
      const text = this.text();
      if (text && !unfinished(text, this.lang)) {
        this.clear(over);
        this.after(this.ears.android ? 700 : 150, () => mine() && this.complete());
        return;
      }
      // It ended by itself without a word, or in the middle of a sentence: go on until the time is over.
      const waited = this.state.stage === "listening" || this.state.stage === "asking";
      if (waited && this.pieces.length < 6) {
        this.after(this.ears.phone ? 300 : 120, () => {
          if (this.now !== r || !this.done) return;
          this.clear(silent);
          if (text) this.after(this.pause * 1.6, () => this.done && this.text() === text && this.complete());
          this.begin(tries);
        });
      } else if (text) this.complete();
      else this.end({ silence: true });
    };

    try {
      r.start();
    } catch {
      // "Already started": the last one has not let go yet.
      this.drop(r);
      if (tries < 3) this.after(250, () => this.done && this.begin(tries + 1));
      else this.end(this.fail("deaf"));
    }
  }

  private text(): string {
    return assemble(this.pieces.flat());
  }

  private complete() {
    const text = this.text();
    this.end(text ? { text, others: this.others } : { silence: true });
  }

  finish() {
    if (this.done) this.complete();
  }

  stop() {
    if (this.done) this.end({ stopped: true });
  }

  private fail(failure: HearingFailure): Turn {
    this.set({ stage: "failed", failure, voice: false });
    return { failure };
  }

  private drop(r: Recogniser) {
    r.onstart = r.onaudiostart = r.onspeechstart = r.onspeechend = r.onresult = r.onerror = r.onend = null;
    try {
      r.abort();
    } catch {
      /* It was not running. */
    }
  }

  private end(turn: Turn) {
    const done = this.done;
    this.done = null;
    this.clear();
    if (this.now) this.drop(this.now);
    this.now = null;
    if (!("failure" in turn)) this.set({ stage: "off", voice: false, words: "text" in turn ? turn.text : "" });
    done?.(turn);
  }

  close() {
    this.closed = true;
    this.stop();
    this.listeners.clear();
  }
}

async function microphone(): Promise<string> {
  try {
    const p = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return p.state;
  } catch {
    return "unknown";
  }
}

/** One sentence for every way in which it can fail, and what to do then. */
export const FAILURE_WORDS: Record<HearingFailure, Text> = {
  "no-recognition": { en: "This browser cannot turn speech into words. Type what you would say, or choose a sentence.", vi: "Trình duyệt này không đổi được giọng nói thành chữ. Bạn gõ câu mình muốn nói, hoặc chọn một câu." },
  "not-secure": { en: "The browser gives the microphone only to an address that starts with https. Type or choose instead.", vi: "Trình duyệt chỉ cho dùng micro khi địa chỉ bắt đầu bằng https. Bạn gõ hoặc chọn câu nha." },
  refused: { en: "The microphone is closed for this page. Open it in the address bar if you want to speak, or go on by typing.", vi: "Micro đang bị khóa với trang này. Muốn nói thì mở lại ở thanh địa chỉ, không thì cứ gõ." },
  "no-microphone": { en: "No microphone was found. Type or choose instead.", vi: "Không tìm thấy micro. Bạn gõ hoặc chọn câu nha." },
  "no-connection": { en: "The speech service of this browser does not answer. Type or choose instead.", vi: "Dịch vụ nhận giọng nói của trình duyệt không trả lời. Bạn gõ hoặc chọn câu nha." },
  "no-language": { en: "This browser does not understand this language. Type or choose instead.", vi: "Trình duyệt này không nhận được tiếng Việt. Bạn gõ hoặc chọn câu nha." },
  deaf: { en: "The microphone is open, but nothing comes through. Tap to try once more, or type.", vi: "Micro đang mở nhưng không nghe được gì. Bấm để thử lại, hoặc gõ." },
};
