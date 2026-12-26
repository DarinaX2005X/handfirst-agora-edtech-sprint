import { sound } from "@/call/hearing";
import type { Lang } from "@/call/types";
import { find, knownFrom, packUrl, unpack, type Known, type Manifest } from "./pack";

/**
 * Plays recorded lines. What has no recording yet is not spoken: then the same time passes in silence, so
 * that a screen can show the words at the speed of speech. A recording knows the words that are in it: when
 * somebody changes a sentence, the old one stays silent instead of saying something else than the screen.
 */

export interface Recorded {
  file: string;
  ms: number;
}
export { packUrl, wordsId, type Manifest } from "./pack";

const known: Partial<Record<Lang, Known>> = {};
const asked: Partial<Record<Lang, Promise<void>>> = {};

/** What has been recorded in this language. */
export function loadManifest(lang: Lang): Promise<void> {
  return (asked[lang] ??= fetch(`/voice/${lang}.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : {}))
    .catch(() => ({}))
    .then((m: Manifest) => {
      known[lang] = knownFrom(m);
    }));
}

/** The recording of a line, if it says these words. Without a key the words alone find it. */
export function recordingOf(text: string | null, lang: Lang, key?: string): Recorded | null {
  const k = known[lang];
  if (!k) return null;
  const r = find(k, text, lang, key);
  return r ? { file: `${lang}/${r[0]}.mp3`, ms: r[1] } : null;
}

/** One piece to say. Its recording is found by its words, or words without a recording are only shown. */
export interface SayPart {
  text: string;
  /** The name of the line. Needed only when two people say the same words. */
  voice?: string;
}

export interface Voice {
  /** Call it from a click. Browsers let a page make a sound only after one. */
  unlock(): void;
  /** Plays the parts one after another. Resolves with false when it was stopped. */
  play(parts: SayPart[], lang: Lang, onPart?: (index: number, ms: number) => void): Promise<boolean>;
  stop(): void;
  /** Whether this line has a recording. */
  has(key: string, lang: Lang): boolean;
  /** Loads lines before they are needed. Works before the first click. */
  ready(keys: string[], lang: Lang): Promise<void>;
  /** Without sound everything takes the same time, so the words on the screen go on as before. */
  muted: boolean;
  /** Somebody speaks right now. */
  readonly busy: boolean;
}

/** One sound system for all voices: a browser allows only a few. */
let context: AudioContext | null = null;

function wake() {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume();
}

/** The files as they came, a few kilobytes each. This works before the first click, behind a loading screen. */
const files = new Map<string, Promise<ArrayBuffer | null>>();
const arrived = new Map<string, ArrayBuffer>();
let running = 0;
const waiting: (() => void)[] = [];

function fetchFile(file: string): Promise<ArrayBuffer | null> {
  let p = files.get(file);
  if (!p) {
    p = turn()
      .then(() => fetch(`/voice/${file}`))
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null)
      .then((b) => {
        running--;
        waiting.shift()?.();
        if (b) arrived.set(file, b);
        else files.delete(file);
        return b;
      });
    files.set(file, p);
  }
  return p;
}
const packs = new Map<string, Promise<boolean>>();
/**
 * Loads many recordings with one request, see src/voice/lists.ts for the names. Works before the first click.
 * False when it did not come: then every line is fetched by itself as soon as it is needed.
 */
export function loadPack(name: string, lang: Lang, urgent = false): Promise<boolean> {
  const id = `${name}.${lang}`;
  let p = packs.get(id);
  if (!p) {
    p = fetch(packUrl(name, lang), { priority: urgent ? "high" : "low" })
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null)
      .then((b) => {
        const inside = b ? unpack(b) : new Map<string, ArrayBuffer>();
        for (const [k, bytes] of inside) {
          const file = `${lang}/${k}.mp3`;
          arrived.set(file, bytes);
          files.set(file, Promise.resolve(bytes));
        }
        if (!inside.size) packs.delete(id);
        return inside.size > 0;
      });
    packs.set(id, p);
  }
  return p;
}

/** A whole street has hundreds of lines. Six at a time leave room for everything else that loads. */
function turn(): Promise<void> {
  if (running < 6) {
    running++;
    return Promise.resolve();
  }
  return new Promise((go) =>
    waiting.push(() => {
      running++;
      go();
    }),
  );
}

/** Ready to sound. Only the last ones are kept: a minute of sound takes twenty times the room of its file. */
const open = new Map<string, Promise<AudioBuffer | null>>();
function decode(r: Recorded | null): Promise<AudioBuffer | null> {
  if (!r || !context) return Promise.resolve(null);
  const now = open.get(r.file) ?? fetchFile(r.file).then((b) => (b ? context!.decodeAudioData(b.slice(0)).catch(() => null) : null));
  open.delete(r.file);
  open.set(r.file, now);
  if (open.size > 24) open.delete(open.keys().next().value!);
  return now;
}

/** How long it takes to say this, for lines without a recording. */
export function lengthOf(text: string, lang: Lang): number {
  const words = text.split(/\s+/).length;
  return Math.max(700, words * (lang === "vi" ? 235 : 330));
}

class Player implements Voice {
  busy = false;
  private off = false;
  /** Behind everything this mouth says: here the sound is switched off, also in the middle of a word. */
  private out: GainNode | null = null;
  private line: { source: AudioBufferSourceNode; level: GainNode } | null = null;
  private gate: { cancel: () => void } | null = null;
  private run = 0;

  get muted() {
    return this.off;
  }
  set muted(on: boolean) {
    this.off = on;
    if (this.out && context) this.out.gain.setTargetAtTime(on ? 0 : 1, context.currentTime, 0.015);
  }

  unlock() {
    wake();
  }

  has(key: string, lang: Lang) {
    return !!recordingOf(null, lang, key);
  }

  async ready(keys: string[], lang: Lang) {
    await loadManifest(lang);
    await Promise.all(keys.map((k) => recordingOf(null, lang, k)).map((r) => r && fetchFile(r.file)));
  }

  async play(parts: SayPart[], lang: Lang, onPart?: (index: number, ms: number) => void): Promise<boolean> {
    this.stop();
    const run = ++this.run;
    this.busy = true;
    await loadManifest(lang);
    if (context && context.state !== "running") await Promise.race([context.resume(), wait(300)]);
    // The next line is on its way while this one plays.
    const found = parts.map((p) => recordingOf(p.text, lang, p.voice));
    const loaded = found.map((r) => (this.off ? Promise.resolve(null) : decode(r)));
    for (let i = 0; i < parts.length; i++) {
      const buffer = await Promise.race([loaded[i], wait(2500).then(() => null)]);
      if (run !== this.run) return false;
      const ms = buffer ? buffer.duration * 1000 : (found[i]?.ms ?? lengthOf(parts[i].text, lang));
      onPart?.(i, ms);
      if (buffer && context) {
        sound("play");
        this.out ??= new GainNode(context, { gain: this.off ? 0 : 1 });
        const level = new GainNode(context);
        const source = new AudioBufferSourceNode(context, { buffer });
        source.connect(level).connect(this.out).connect(context.destination);
        source.onended = () => level.disconnect();
        this.line = { source, level };
        source.start();
      }
      const through = await this.hold(ms + (i < parts.length - 1 ? 180 : 60));
      if (!through || run !== this.run) return false;
    }
    this.line = null;
    this.busy = false;
    return true;
  }

  private hold(ms: number): Promise<boolean> {
    return new Promise((resolve) => {
      const id = setTimeout(() => resolve(true), ms);
      this.gate = {
        cancel: () => {
          clearTimeout(id);
          resolve(false);
        },
      };
    });
  }

  stop() {
    this.run++;
    this.busy = false;
    this.gate?.cancel();
    this.gate = null;
    if (this.line && context) {
      // Within a few hundredths of a second, without a click.
      this.line.level.gain.setTargetAtTime(0, context.currentTime, 0.015);
      this.line.source.stop(context.currentTime + 0.08);
    }
    this.line = null;
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createVoice(): Voice {
  return new Player();
}

let shared: Voice | null = null;
/** One mouth for the teacher and the dispatcher: two of their lines never sound at the same time. */
export function voice(): Voice {
  shared ??= createVoice();
  return shared;
}

/* ---------------------------------------------------------------- People at places */

/** A point on the ground, in metres. */
export interface Spot {
  x: number;
  z: number;
}

export interface Speaking {
  /** How long the line is. Show the words for so long. */
  ms: number;
  stop(): void;
  /** True when it was said to the end, false when it was cut off. */
  done: Promise<boolean>;
}

/**
 * People who speak in a scene, each from where they stand: louder when near, left when they stand left.
 * Several may speak at the same time, but nobody says two things at once.
 */
export interface Crowd {
  /** Call it from the first click, or no browser lets it sound. */
  unlock(): void;
  /** Loads what somebody may say soon, with the name of a pack in one request. Give the whole scene behind its loading screen. */
  ready(texts: Record<Lang, string>[], lang: Lang, pack?: string): Promise<void>;
  /** Where the player stands and looks: call it with every frame. `ahead` needs no particular length. */
  hear(at: Spot, ahead: Spot): void;
  /**
   * `who` says `text` at `at`. For somebody who walks, `at` is a function that `hear` asks again. Returns null
   * when there is no recording of these words, when it has not been loaded or when the sound is off: then show
   * the words as before.
   */
  say(who: string, text: Record<Lang, string>, lang: Lang, at: Spot | (() => Spot), loud?: number): Speaking | null;
  /** Somebody falls silent, or without a name everybody. */
  hush(who?: string): void;
  muted: boolean;
}

interface Mouth {
  panner: PannerNode;
  at: () => Spot;
  stop: () => void;
}

class People implements Crowd {
  private off = false;
  private mouths = new Map<string, Mouth>();

  get muted() {
    return this.off;
  }
  set muted(off: boolean) {
    this.off = off;
    if (off) this.hush();
  }

  unlock() {
    wake();
  }

  async ready(texts: Record<Lang, string>[], lang: Lang, pack?: string) {
    const [, packed] = await Promise.all([loadManifest(lang), pack ? loadPack(pack, lang, true) : false]);
    // What the pack leaves out is seldom said, and comes by itself when it is.
    if (packed) return;
    await Promise.all(texts.map((t) => recordingOf(t[lang], lang)).map((r) => r && fetchFile(r.file)));
  }

  hear(at: Spot, ahead: Spot) {
    if (!context) return;
    const l = context.listener;
    const far = Math.hypot(ahead.x, ahead.z) || 1;
    const now = context.currentTime;
    if (l.positionX) {
      // A short glide: with a jump at every frame a voice would crackle while the player turns.
      const to = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.03);
      to(l.positionX, at.x);
      to(l.positionZ, at.z);
      to(l.forwardX, ahead.x / far);
      to(l.forwardZ, ahead.z / far);
    } else {
      // Firefox has only the old way.
      l.setPosition(at.x, 0, at.z);
      l.setOrientation(ahead.x / far, 0, ahead.z / far, 0, 1, 0);
    }
    for (const m of this.mouths.values()) this.put(m.panner, m.at());
  }

  private put(p: PannerNode, at: Spot) {
    const now = context!.currentTime;
    p.positionX.setTargetAtTime(at.x, now, 0.03);
    p.positionZ.setTargetAtTime(at.z, now, 0.03);
  }

  say(who: string, text: Record<Lang, string>, lang: Lang, at: Spot | (() => Spot), loud = 1): Speaking | null {
    this.hush(who);
    const r = recordingOf(text[lang], lang);
    if (this.off || !r || !context || context.state !== "running") return null;
    if (!arrived.has(r.file)) {
      // Too late for this time. The next time it is there.
      void fetchFile(r.file);
      return null;
    }
    sound("play");
    const where = typeof at === "function" ? at : () => at;
    const spot = where();
    const level = new GainNode(context, { gain: loud });
    // Two loudspeakers are enough for left and right, and cost next to nothing.
    const panner = new PannerNode(context, { panningModel: "equalpower", distanceModel: "inverse", refDistance: 2.2, rolloffFactor: 0.9, positionX: spot.x, positionZ: spot.z });
    level.connect(panner).connect(context.destination);
    let end: (whole: boolean) => void = () => undefined;
    const done = new Promise<boolean>((resolve) => (end = resolve));
    let source: AudioBufferSourceNode | null = null;
    let over = false;
    const close = (whole: boolean) => {
      if (over) return;
      over = true;
      if (this.mouths.get(who) === mouth) this.mouths.delete(who);
      panner.disconnect();
      end(whole);
    };
    const mouth: Mouth = {
      panner,
      at: where,
      stop: () => {
        if (this.mouths.get(who) === mouth) this.mouths.delete(who);
        if (!source) return close(false);
        // Cut off within a few hundredths of a second, without a click.
        const now = context!.currentTime;
        level.gain.setTargetAtTime(0, now, 0.015);
        source.onended = () => close(false);
        source.stop(now + 0.08);
      },
    };
    this.mouths.set(who, mouth);
    void decode(r).then((buffer) => {
      if (over) return;
      if (!buffer) return close(false);
      source = new AudioBufferSourceNode(context!, { buffer });
      source.connect(level);
      source.onended = () => close(true);
      source.start();
    });
    return { ms: r.ms, stop: () => this.mouths.get(who) === mouth && mouth.stop(), done };
  }

  hush(who?: string) {
    if (who !== undefined) this.mouths.get(who)?.stop();
    else for (const m of [...this.mouths.values()]) m.stop();
  }
}

let everybody: Crowd | null = null;
/** The people of a scene. */
export function crowd(): Crowd {
  everybody ??= new People();
  return everybody;
}
