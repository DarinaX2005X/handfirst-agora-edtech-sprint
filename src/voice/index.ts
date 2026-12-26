import { sound } from "@/call/hearing";
import type { Lang } from "@/call/types";

/**
 * Plays recorded lines. What has no recording yet is not spoken: then the same time passes in silence, so
 * that a screen can show the words at the speed of speech. A recording knows the words that are in it: when
 * somebody changes a sentence, the old one stays silent instead of saying something else than the screen.
 */

export interface Recorded {
  file: string;
  ms: number;
  /** `wordsId` of what is said in it. */
  of: string;
}
export interface Manifest {
  /** key, then language */
  lines: Record<string, Partial<Record<Lang, Recorded>>>;
}

/** A short name for a sentence. tools/voice/speak.py makes the same one. */
export function wordsId(text: string, lang: Lang): string {
  let h = 0x811c9dc5;
  for (const c of `${lang} ${text.normalize("NFC")}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(36);
}

/** One piece to say: a recorded line, or words that are only shown. */
export interface SayPart {
  text: string;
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
  /** Loads lines before they are needed. */
  ready(keys: string[], lang: Lang): Promise<void>;
  muted: boolean;
}

let manifest: Promise<Manifest> | null = null;
let known: Manifest = { lines: {} };
/** The same recordings, found by their words. */
let spoken = new Map<string, Recorded>();

export function loadManifest(): Promise<Manifest> {
  manifest ??= fetch("/voice/manifest.json")
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : { lines: {} }))
    .catch(() => ({ lines: {} }))
    .then((m) => {
      known = m;
      const all = Object.values(m.lines).flatMap((l) => Object.values(l) as Recorded[]);
      spoken = new Map(all.map((r): [string, Recorded] => [r.of, r]));
      return m;
    });
  return manifest;
}

/** The recording of a line, if it says these words. Without a key the words alone find it. */
export function recordingOf(text: string | null, lang: Lang, key?: string): Recorded | null {
  const of = text === null ? null : wordsId(text, lang);
  const r = key ? known.lines[key]?.[lang] : undefined;
  if (r && (of === null || r.of === of)) return r;
  return (of && spoken.get(of)) || null;
}

/** One sound system for all voices: a browser allows only a few. */
let context: AudioContext | null = null;
const kept = new Map<string, Promise<AudioBuffer | null>>();

function wake() {
  void loadManifest();
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume();
}

function load(r: Recorded | null): Promise<AudioBuffer | null> {
  if (!r || !context) return Promise.resolve(null);
  let p = kept.get(r.file);
  if (!p) {
    p = fetch(`/voice/${r.file}`)
      .then((x) => (x.ok ? x.arrayBuffer() : Promise.reject(new Error(String(x.status)))))
      .then((b) => context!.decodeAudioData(b))
      .catch(() => {
        kept.delete(r.file);
        return null;
      });
    kept.set(r.file, p);
  }
  return p;
}

/** How long it takes to say this, for lines without a recording. */
export function lengthOf(text: string, lang: Lang): number {
  const words = text.split(/\s+/).length;
  return Math.max(700, words * (lang === "vi" ? 235 : 330));
}

class Player implements Voice {
  muted = false;
  private source: AudioBufferSourceNode | null = null;
  private gate: { cancel: () => void } | null = null;
  private run = 0;

  unlock() {
    wake();
  }

  has(key: string, lang: Lang) {
    return !!known.lines[key]?.[lang];
  }

  async ready(keys: string[], lang: Lang) {
    await loadManifest();
    await Promise.all(keys.map((k) => load(recordingOf(null, lang, k))));
  }

  async play(parts: SayPart[], lang: Lang, onPart?: (index: number, ms: number) => void): Promise<boolean> {
    this.stop();
    const run = ++this.run;
    await loadManifest();
    if (context && context.state !== "running") await Promise.race([context.resume(), wait(300)]);
    // The next line is on its way while this one plays.
    const found = parts.map((p) => (p.voice ? recordingOf(p.text, lang, p.voice) : null));
    const loaded = found.map((r) => (this.muted ? Promise.resolve(null) : load(r)));
    for (let i = 0; i < parts.length; i++) {
      const buffer = await Promise.race([loaded[i], wait(2500).then(() => null)]);
      if (run !== this.run) return false;
      const ms = buffer ? buffer.duration * 1000 : (found[i]?.ms ?? lengthOf(parts[i].text, lang));
      onPart?.(i, ms);
      if (buffer && context) {
        sound("play");
        const s = context.createBufferSource();
        s.buffer = buffer;
        s.connect(context.destination);
        this.source = s;
        s.start();
      }
      const through = await this.hold(ms + (i < parts.length - 1 ? 180 : 60));
      if (!through || run !== this.run) return false;
    }
    this.source = null;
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
    this.gate?.cancel();
    this.gate = null;
    try {
      this.source?.stop();
    } catch {
      /* It had ended already. */
    }
    this.source = null;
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
  /** Loads what somebody may say soon. Give the whole scene behind its loading screen. */
  ready(texts: Record<Lang, string>[], lang: Lang): Promise<void>;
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
  private buffers = new Map<string, AudioBuffer>();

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

  async ready(texts: Record<Lang, string>[], lang: Lang) {
    await loadManifest();
    await Promise.all(
      texts.map(async (t) => {
        const r = recordingOf(t[lang], lang);
        const b = await load(r);
        if (r && b) this.buffers.set(r.file, b);
      }),
    );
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
    const buffer = this.buffers.get(r.file);
    if (!buffer) {
      // Too late for this time. The next time it is there.
      void load(r).then((b) => b && this.buffers.set(r.file, b));
      return null;
    }
    sound("play");
    const where = typeof at === "function" ? at : () => at;
    const spot = where();
    const source = context.createBufferSource();
    const level = context.createGain();
    // Two loudspeakers are enough for left and right, and cost next to nothing.
    const panner = new PannerNode(context, { panningModel: "equalpower", distanceModel: "inverse", refDistance: 2.2, rolloffFactor: 0.9, positionX: spot.x, positionZ: spot.z });
    source.buffer = buffer;
    level.gain.value = loud;
    source.connect(level).connect(panner).connect(context.destination);
    let end: (whole: boolean) => void = () => undefined;
    const done = new Promise<boolean>((resolve) => (end = resolve));
    const close = (whole: boolean) => {
      if (this.mouths.get(who) === mouth) this.mouths.delete(who);
      source.onended = null;
      panner.disconnect();
      end(whole);
    };
    const mouth: Mouth = {
      panner,
      at: where,
      stop: () => {
        // Cut off within a few hundredths of a second, without a click.
        const now = context!.currentTime;
        level.gain.setTargetAtTime(0, now, 0.015);
        source.stop(now + 0.08);
        if (this.mouths.get(who) === mouth) this.mouths.delete(who);
        source.onended = () => close(false);
      },
    };
    source.onended = () => close(true);
    this.mouths.set(who, mouth);
    source.start();
    return { ms: buffer.duration * 1000, stop: () => this.mouths.get(who) === mouth && mouth.stop(), done };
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
