import { sound } from "@/call/hearing";
import type { Lang } from "@/call/types";

/**
 * Plays recorded lines. What has no recording yet is not spoken: then the same time passes in silence, so
 * that a screen can show the words at the speed of speech.
 */

export interface Recorded {
  file: string;
  ms: number;
}
interface Manifest {
  /** key, then language */
  lines: Record<string, Partial<Record<Lang, Recorded>>>;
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

export function loadManifest(): Promise<Manifest> {
  manifest ??= fetch("/voice/manifest.json")
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : { lines: {} }))
    .catch(() => ({ lines: {} }))
    .then((m) => (known = m));
  return manifest;
}

/** How long it takes to say this, for lines without a recording. */
export function lengthOf(text: string, lang: Lang): number {
  const words = text.split(/\s+/).length;
  return Math.max(700, words * (lang === "vi" ? 235 : 330));
}

class Player implements Voice {
  muted = false;
  private context: AudioContext | null = null;
  private kept = new Map<string, Promise<AudioBuffer | null>>();
  private source: AudioBufferSourceNode | null = null;
  private gate: { cancel: () => void } | null = null;
  private run = 0;

  unlock() {
    void loadManifest();
    if (typeof AudioContext === "undefined") return;
    this.context ??= new AudioContext();
    if (this.context.state !== "running") void this.context.resume();
  }

  has(key: string, lang: Lang) {
    return !!known.lines[key]?.[lang];
  }

  private load(key: string, lang: Lang): Promise<AudioBuffer | null> {
    const file = known.lines[key]?.[lang]?.file;
    if (!file || !this.context) return Promise.resolve(null);
    let p = this.kept.get(file);
    if (!p) {
      p = fetch(`/voice/${file}`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => this.context!.decodeAudioData(b))
        .catch(() => {
          this.kept.delete(file);
          return null;
        });
      this.kept.set(file, p);
    }
    return p;
  }

  async ready(keys: string[], lang: Lang) {
    await loadManifest();
    await Promise.all(keys.map((k) => this.load(k, lang)));
  }

  async play(parts: SayPart[], lang: Lang, onPart?: (index: number, ms: number) => void): Promise<boolean> {
    this.stop();
    const run = ++this.run;
    await loadManifest();
    if (this.context && this.context.state !== "running") await Promise.race([this.context.resume(), wait(300)]);
    // The next line is on its way while this one plays.
    const loaded = parts.map((p) => (p.voice && !this.muted ? this.load(p.voice, lang) : Promise.resolve(null)));
    for (let i = 0; i < parts.length; i++) {
      const buffer = await Promise.race([loaded[i], wait(2500).then(() => null)]);
      if (run !== this.run) return false;
      const recorded = known.lines[parts[i].voice ?? ""]?.[lang]?.ms;
      const ms = buffer ? buffer.duration * 1000 : (recorded ?? lengthOf(parts[i].text, lang));
      onPart?.(i, ms);
      if (buffer && this.context) {
        sound("play");
        const s = this.context.createBufferSource();
        s.buffer = buffer;
        s.connect(this.context.destination);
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
/** One mouth for the whole site: two lines never sound at the same time. */
export function voice(): Voice {
  shared ??= createVoice();
  return shared;
}
