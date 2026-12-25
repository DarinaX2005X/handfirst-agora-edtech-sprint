import type { Lang, PlaceId } from "@/shared/types";
import { Beat } from "./beat";
import { curveAt } from "./curve";
import { seamless } from "./loop";
import { ROOMS, echo } from "./room";
import book from "./sounds.json";
import type { Ending, LineBook, LineInfo, SoundBook, SoundInfo, Vec } from "./types";

const SOUNDS = book as unknown as SoundBook;
/** Decoded speech that is kept, in seconds of sound. Older lines are fetched again from the browser's cache. */
const KEEP_SPEECH = 240;
const CUT = 0.045;

export interface SoundOptions {
  lang: Lang;
  /** Where /voice and /sound are, if not at the root of the site. */
  base?: string;
  /** For tests. */
  context?: () => AudioContext;
  load?: (url: string) => Promise<ArrayBuffer>;
}

export interface SayOptions {
  /** Where the speaker's mouth is. Leave it out for a voice in the listener's head: the teacher, a thought. */
  at?: Vec;
  /** A person has one mouth: a new line of the same speaker ends the old one. The voice of the line if left out. */
  speaker?: string;
  /** Through the telephone. */
  phone?: boolean;
  gain?: number;
  /** A moment on `sound.now()`, for counting on the beat. */
  when?: number;
  /** false: do not lower the place while this is said (a murmur, somebody far away). */
  duck?: boolean;
}

export interface Line {
  readonly id: string;
  readonly speaker: string;
  /** Seconds, 0 if the recording is missing. */
  readonly seconds: number;
  readonly ended: Promise<Ending>;
  /** How far open the mouth is now, 0 to 1. Works without sound as well. */
  mouth(): number;
  /** Seconds since the line began. */
  time(): number;
  move(at: Vec): void;
  stop(): void;
}

export interface PlayOptions {
  at?: Vec;
  gain?: number;
  /** 1 is as recorded, 0.9 is lower and slower. A little chance keeps repeated steps from sounding stamped. */
  rate?: number;
  /** For sounds that are not loops by themselves. */
  loop?: boolean;
  /** Seconds to fade in. */
  fade?: number;
  when?: number;
  /** ui: straight to the ear, no room and never lowered. */
  as?: "world" | "ui";
}

export interface Playing {
  readonly ended: Promise<void>;
  move(at: Vec, seconds?: number): void;
  gain(to: number, seconds?: number): void;
  rate(to: number, seconds?: number): void;
  stop(fade?: number): void;
}

interface Layer {
  info: SoundInfo;
  gain: GainNode;
  source: AudioBufferSourceNode;
}

interface Graph {
  ctx: AudioContext;
  master: GainNode;
  world: GainNode;
  voices: GainNode;
  phone: GainNode;
  ui: GainNode;
  /** Everything that sounds in the room is also sent here. */
  room: GainNode;
  hall: ConvolverNode;
}

const wait = (seconds: number) => new Promise<void>((done) => setTimeout(done, Math.max(0, seconds) * 1000));

export class Sound {
  readonly beat: Beat;
  private graph: Graph | null = null;
  private lang: Lang;
  private readonly base: string;
  private readonly load: (url: string) => Promise<ArrayBuffer>;
  private books = new Map<Lang, Promise<LineBook>>();
  private speech = new Map<string, Promise<AudioBuffer | null>>();
  private speechSeconds = new Map<string, number>();
  private effects = new Map<string, Promise<AudioBuffer | null>>();
  private speaking = new Map<string, Line>();
  private ducking = 0;
  private layers = new Map<string, Layer>();
  private mixture = new Map<string, number>();
  private here: PlaceId | null = null;
  private wanted: PlaceId | null = null;
  private loudness = 1;
  private silent = false;
  private resting = false;
  /** The clock of the page, which also stands still during a pause. It counts as long as there is no sound. */
  private stoodStill = 0;
  private stoppedAt = 0;
  private ear: { at: Vec; look: Vec } = { at: [0, 1.6, 0], look: [0, 0, -1] };
  private disarm: (() => void) | null = null;

  constructor(private readonly options: SoundOptions) {
    this.lang = options.lang;
    this.base = (options.base ?? "").replace(/\/$/, "");
    this.load = options.load ?? (async (url) => {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      return answer.arrayBuffer();
    });
    this.beat = new Beat({ now: () => this.now(), tick: (at, count) => this.tick(at, count) });
  }

  // Beginning and stopping

  /** True once the browser lets sound out. */
  get open(): boolean {
    return this.graph?.ctx.state === "running";
  }

  /**
   * Opens the sound at the first touch, click or key, wherever it happens, and again whenever a phone has taken it
   * away (a call, another app). Returns a function that stops listening.
   */
  arm(target: EventTarget = window): () => void {
    this.disarm?.();
    const kinds = ["pointerup", "touchend", "click", "keydown"];
    const touch = () => {
      if (!this.resting && !this.open) void this.unlock();
    };
    for (const kind of kinds) target.addEventListener(kind, touch, { capture: true, passive: true });
    this.disarm = () => {
      for (const kind of kinds) target.removeEventListener(kind, touch, { capture: true });
      this.disarm = null;
    };
    return this.disarm;
  }

  /** Call it from inside a touch or click. Never throws: without sound the app goes on in silence. */
  async unlock(): Promise<boolean> {
    try {
      const graph = (this.graph ??= this.build());
      const { ctx } = graph;
      // An iPhone wants to have played something during the touch itself, be it only one empty sample.
      const empty = ctx.createBufferSource();
      empty.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      empty.connect(ctx.destination);
      empty.start();
      if (!this.resting && ctx.state !== "running") await Promise.race([ctx.resume(), wait(1)]);
      if (this.wanted && this.wanted !== this.here) void this.place(this.wanted);
      return this.open;
    } catch {
      return false;
    }
  }

  /** Everything stands still, also the beat, and goes on from the same moment. */
  async pause(): Promise<void> {
    if (!this.resting) this.stoppedAt = performance.now();
    this.resting = true;
    await this.graph?.ctx.suspend();
  }

  async resume(): Promise<void> {
    if (this.resting) this.stoodStill += performance.now() - this.stoppedAt;
    this.resting = false;
    await this.graph?.ctx.resume();
  }

  get paused(): boolean {
    return this.resting;
  }

  /** 0 to 1. */
  volume(to?: number): number {
    if (to !== undefined) {
      this.loudness = Math.min(1, Math.max(0, to));
      this.applyVolume();
    }
    return this.loudness;
  }

  mute(to?: boolean): boolean {
    if (to !== undefined) {
      this.silent = to;
      this.applyVolume();
    }
    return this.silent;
  }

  async close(): Promise<void> {
    this.disarm?.();
    this.beat.stop();
    this.hush();
    const ctx = this.graph?.ctx;
    this.graph = null;
    this.layers.clear();
    this.here = this.wanted = null;
    await ctx?.close();
  }

  /** Seconds on the clock of the sound card, or of the page as long as there is no sound. */
  now(): number {
    return this.playing ? this.graph!.ctx.currentTime : this.page();
  }

  /** The moment that is being heard now: a Bluetooth headphone can be a fifth of a second late. */
  heard(): number {
    if (!this.playing) return this.page();
    const { ctx } = this.graph!;
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  }

  /** Sound is coming out, or would be if there were no pause. */
  private get playing(): boolean {
    return this.open || (this.resting && this.graph !== null);
  }

  private page(): number {
    return ((this.resting ? this.stoppedAt : performance.now()) - this.stoodStill) / 1000;
  }

  // Speech

  language(lang: Lang): void {
    if (lang === this.lang) return;
    this.lang = lang;
    this.hush();
  }

  /** Fetches lines before they are needed, so that they begin at once. */
  async prepare(ids: readonly string[], phone = false): Promise<void> {
    const lines = await this.lines();
    await Promise.all(ids.map((id) => (lines.lines[id] ? this.line(id, lines.lines[id], phone) : null)));
  }

  /** Whether a line is recorded in the present language, and how long it is. */
  async has(id: string): Promise<LineInfo | null> {
    return (await this.lines()).lines[id] ?? null;
  }

  say(id: string, options: SayOptions = {}): Line {
    const line = new Spoken(id, options);
    void this.speak(line, options);
    return line;
  }

  /** The line somebody is saying now. */
  saying(speaker: string): Line | null {
    return this.speaking.get(speaker) ?? null;
  }

  /** How far open somebody's mouth is, 0 if they are silent. */
  mouth(speaker: string): number {
    return this.speaking.get(speaker)?.mouth() ?? 0;
  }

  /** Ends the line of one person, or of everybody. */
  hush(speaker?: string): void {
    if (speaker !== undefined) this.speaking.get(speaker)?.stop();
    else for (const line of [...this.speaking.values()]) line.stop();
  }

  private lines(): Promise<LineBook> {
    const { lang } = this;
    let found = this.books.get(lang);
    if (!found) {
      found = this.load(`${this.base}/voice/${lang}.json`)
        .then((data) => JSON.parse(new TextDecoder().decode(data)) as LineBook)
        .catch(() => {
          // Try again the next time instead of staying silent for good.
          this.books.delete(lang);
          return { lang, lines: {} };
        });
      this.books.set(lang, found);
    }
    return found;
  }

  private line(id: string, info: LineInfo, phone: boolean): Promise<AudioBuffer | null> {
    const file = `${this.lang}/${id}${phone && info.p ? ".phone" : ""}.mp3`;
    const url = `${this.base}/voice/${file}?${info.h}`;
    const known = this.speech.get(url);
    if (known) {
      // The last used is the last to be forgotten.
      this.speech.delete(url);
      this.speech.set(url, known);
      return known;
    }
    const loading = this.decode(url).then((buffer) => {
      if (!buffer) this.speech.delete(url);
      return buffer;
    });
    this.speech.set(url, loading);
    this.speechSeconds.set(url, info.s);
    let kept = [...this.speechSeconds.values()].reduce((sum, s) => sum + s, 0);
    for (const old of this.speech.keys()) {
      if (kept <= KEEP_SPEECH || old === url) break;
      kept -= this.speechSeconds.get(old) ?? 0;
      this.speech.delete(old);
      this.speechSeconds.delete(old);
    }
    return loading;
  }

  private async speak(line: Spoken, options: SayOptions): Promise<void> {
    const info = (await this.lines()).lines[line.id];
    if (line.over) return;
    if (!info) return line.finish("missing");
    line.know(info, options.speaker ?? info.v);
    this.speaking.get(line.speaker)?.stop();
    this.speaking.set(line.speaker, line);
    void line.ended.then(() => {
      if (this.speaking.get(line.speaker) === line) this.speaking.delete(line.speaker);
    });
    const { graph } = this;
    const buffer = graph && this.playing ? await this.line(line.id, info, options.phone ?? false) : null;
    if (line.over) return;
    if (!graph || !buffer || this.graph !== graph || !this.playing) return this.mime(line, info, options);

    const { ctx } = graph;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = options.gain ?? 1;
    source.connect(gain);
    const position = options.at && !options.phone ? this.locate(gain, options.at, graph.voices) : null;
    if (!position) gain.connect(options.phone ? graph.phone : graph.voices);
    const at = Math.max(ctx.currentTime, options.when ?? 0);
    source.start(at);
    if (options.duck !== false) this.duck(options.phone ? 0.32 : 0.5, line.ended);
    line.begin(at, () => this.heard(), {
      move: (to) => position?.move(to, 0.08),
      stop: () => {
        const now = ctx.currentTime;
        gain.gain.setTargetAtTime(0, now, CUT / 3);
        source.stop(now + CUT);
      },
    });
    source.onended = () => {
      line.finish("done");
      // Cut off from the graph only when the echo has died away.
      setTimeout(() => {
        gain.disconnect();
        position?.free();
      }, 3000);
    };
  }

  /** Without sound a line still takes its time, so that a scene goes on in the same rhythm. */
  private async mime(line: Spoken, info: LineInfo, options: SayOptions): Promise<void> {
    const now = () => this.page();
    const begin = now() + Math.max(0, (options.when ?? 0) - this.now());
    line.begin(begin, now, null);
    while (!line.over && now() < begin + info.s) await wait(Math.min(0.25, begin + info.s - now()));
    line.finish("done");
  }

  // Everything else that sounds

  /** Fetches sounds before they are needed. */
  async ready(ids: readonly string[]): Promise<void> {
    await Promise.all(ids.map((id) => this.effect(id)));
  }

  play(id: string, options: PlayOptions = {}): Playing {
    const info = SOUNDS[id];
    let finish!: () => void;
    const ended = new Promise<void>((done) => (finish = done));
    let stopped: number | null = null;
    let live: { gain: GainNode; source: AudioBufferSourceNode; position: Position | null; ctx: AudioContext } | null = null;
    let { at } = options;
    let level = (options.gain ?? 1) * (info?.gain ?? 1);
    let speed = options.rate ?? 1;
    const { graph } = this;
    if (!info || !graph) finish();
    else
      void this.effect(id).then((buffer) => {
        if (!buffer || stopped !== null || this.graph !== graph) return finish();
        const { ctx } = graph;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = options.loop ?? info.loop;
        source.playbackRate.value = speed;
        const gain = ctx.createGain();
        const begin = Math.max(ctx.currentTime, options.when ?? 0);
        if (options.fade) {
          gain.gain.setValueAtTime(0, begin);
          gain.gain.linearRampToValueAtTime(level, begin + options.fade);
        } else gain.gain.value = level;
        source.connect(gain);
        const out = options.as === "ui" ? graph.ui : graph.world;
        const position = at && options.as !== "ui" ? this.locate(gain, at, out) : null;
        if (!position) gain.connect(out);
        source.start(begin);
        live = { gain, source, position, ctx };
        source.onended = () => {
          finish();
          setTimeout(() => {
            gain.disconnect();
            position?.free();
          }, 3000);
        };
      });
    return {
      ended,
      move: (to, seconds = 0.08) => {
        at = to;
        live?.position?.move(to, seconds);
      },
      gain: (to, seconds = 0.1) => {
        level = to * (info?.gain ?? 1);
        live?.gain.gain.setTargetAtTime(level, live.ctx.currentTime, seconds / 3);
      },
      rate: (to, seconds = 0.1) => {
        speed = to;
        live?.source.playbackRate.setTargetAtTime(to, live.ctx.currentTime, seconds / 3);
      },
      stop: (fade = CUT) => {
        if (stopped !== null) return;
        stopped = fade;
        if (!live) return finish();
        live.gain.gain.cancelScheduledValues(live.ctx.currentTime);
        live.gain.gain.setTargetAtTime(0, live.ctx.currentTime, fade / 4);
        live.source.stop(live.ctx.currentTime + fade);
      },
    };
  }

  // Places

  /** Brings a place to life: its layers fade in one after another as they arrive. null leaves it. */
  async place(id: PlaceId | null, fade = 1.6): Promise<void> {
    this.wanted = id;
    const { graph } = this;
    if (!graph || id === this.here) return;
    this.here = id;
    const now = graph.ctx.currentTime;
    for (const [name, layer] of this.layers) {
      layer.gain.gain.setTargetAtTime(0, now, fade / 4);
      layer.source.stop(now + fade);
      this.layers.delete(name);
    }
    this.mixture.clear();
    this.furnish(id ?? "plain");
    if (!id) return;
    await Promise.all(
      Object.entries(SOUNDS)
        .filter(([, info]) => info.place === id && info.loop && info.layer)
        .map(async ([name, info]) => {
          const buffer = await this.effect(name);
          if (!buffer || this.here !== id || this.graph !== graph) return;
          const { ctx } = graph;
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          const gain = ctx.createGain();
          gain.gain.value = 0;
          source.connect(gain);
          if (info.at) this.locate(gain, info.at, graph.world);
          else gain.connect(graph.world);
          // Not every visit begins with the same horn.
          source.start(0, Math.random() * buffer.duration);
          this.layers.set(info.layer!, { info, gain, source });
          this.level(info.layer!, fade);
        }),
    );
  }

  /** The names of the layers that are sounding now. */
  get layered(): string[] {
    return [...this.layers.keys()];
  }

  /** Mixes the layers of the place: 1 is as recorded for the place, 0 is silent. Others stay as they are. */
  mix(levels: Readonly<Record<string, number>>, seconds = 1): void {
    for (const [name, to] of Object.entries(levels)) {
      this.mixture.set(name, to);
      this.level(name, seconds);
    }
  }

  private level(name: string, seconds: number): void {
    const layer = this.layers.get(name);
    if (!layer || !this.graph) return;
    const to = (layer.info.gain ?? 1) * (this.mixture.get(name) ?? 1);
    layer.gain.gain.setTargetAtTime(to, this.graph.ctx.currentTime, Math.max(0.01, seconds / 3));
  }

  // The listener

  /** Where the player stands and looks. Call it whenever the camera moves. */
  listen(at: Vec, look: Vec): void {
    this.ear = { at, look };
    const listener = this.graph?.ctx.listener;
    if (!listener) return;
    const now = this.graph!.ctx.currentTime;
    if (listener.positionX) {
      const glide = (param: AudioParam, to: number) => param.setTargetAtTime(to, now, 0.02);
      glide(listener.positionX, at[0]);
      glide(listener.positionY, at[1]);
      glide(listener.positionZ, at[2]);
      glide(listener.forwardX, look[0]);
      glide(listener.forwardY, look[1]);
      glide(listener.forwardZ, look[2]);
    } else {
      listener.setPosition(...at);
      listener.setOrientation(...look, 0, 1, 0);
    }
  }

  // Inside

  private build(): Graph {
    const ctx = this.options.context?.() ?? new AudioContext({ latencyHint: "interactive" });
    // An iPhone with its ring switch off is silent otherwise.
    const session = (globalThis.navigator as { audioSession?: { type: string } } | undefined)?.audioSession;
    if (session) session.type = "playback";
    const gain = (to: AudioNode) => {
      const node = ctx.createGain();
      node.connect(to);
      return node;
    };
    // A scream next to a siren must not crackle.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -5;
    limiter.knee.value = 4;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.16;
    limiter.connect(ctx.destination);
    const master = gain(limiter);
    const hall = ctx.createConvolver();
    // The echoes are levelled when they are computed, see room.ts.
    hall.normalize = false;
    hall.connect(master);
    const graph: Graph = {
      ctx, master, hall,
      world: gain(master), voices: gain(master), phone: gain(master), ui: gain(master), room: gain(hall),
    };
    this.graph = graph;
    this.furnish("plain");
    this.applyVolume();
    this.listen(this.ear.at, this.ear.look);
    return graph;
  }

  private applyVolume(): void {
    // The ear hears in proportions: the square makes half of the slider half as loud.
    this.graph?.master.gain.setTargetAtTime(this.silent ? 0 : this.loudness ** 2, this.graph.ctx.currentTime, 0.02);
  }

  private furnish(id: PlaceId | "plain"): void {
    const { graph } = this;
    if (!graph) return;
    const room = ROOMS[id];
    const { ctx } = graph;
    const sides = echo(room, ctx.sampleRate);
    const buffer = ctx.createBuffer(2, sides[0].length, ctx.sampleRate);
    sides.forEach((side, i) => buffer.getChannelData(i).set(side));
    graph.hall.buffer = buffer;
    graph.room.gain.setTargetAtTime(room.wet, ctx.currentTime, 0.05);
  }

  /** Puts a sound somewhere: quieter, duller and with more echo the farther it is. */
  private locate(from: AudioNode, at: Vec, to: AudioNode): Position {
    const { ctx, room } = this.graph!;
    const air = ctx.createBiquadFilter();
    air.type = "lowpass";
    air.Q.value = 0.3;
    const panner = ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1.4;
    panner.rolloffFactor = 0.9;
    panner.maxDistance = 400;
    // The echo of a room is almost the same everywhere in it, only the straight sound fades with the distance.
    const send = ctx.createGain();
    from.connect(air).connect(panner).connect(to);
    air.connect(send).connect(room);
    const put = (place: Vec, glide: number) => {
      const now = ctx.currentTime;
      const set = (param: AudioParam, value: number) => {
        if (glide) param.setTargetAtTime(value, now, glide);
        else param.value = value;
      };
      if (panner.positionX) {
        set(panner.positionX, place[0]);
        set(panner.positionY, place[1]);
        set(panner.positionZ, place[2]);
      } else panner.setPosition(...place);
      const far = Math.hypot(...place.map((value, i) => value - this.ear.at[i]!));
      set(air.frequency, dullness(far));
      set(send.gain, 1 / (1 + far / 12));
    };
    put(at, 0);
    return {
      move: put,
      free: () => {
        air.disconnect();
        panner.disconnect();
        send.disconnect();
      },
    };
  }

  private duck(to: number, until: Promise<unknown>): void {
    const { graph } = this;
    if (!graph) return;
    this.ducking++;
    graph.world.gain.setTargetAtTime(to, graph.ctx.currentTime, 0.09);
    void until.then(() => {
      // A breath between two sentences must not make the street jump up.
      setTimeout(() => {
        if (--this.ducking === 0) graph.world.gain.setTargetAtTime(1, graph.ctx.currentTime, 0.35);
      }, 250);
    });
  }

  private effect(id: string): Promise<AudioBuffer | null> {
    const info = SOUNDS[id];
    if (!info || !this.graph) return Promise.resolve(null);
    let found = this.effects.get(id);
    if (!found) {
      found = this.decode(`${this.base}/sound/${info.file}`).then((buffer) => {
        if (!buffer) this.effects.delete(id);
        return buffer && info.loop ? this.round(buffer) : buffer;
      });
      this.effects.set(id, found);
    }
    return found;
  }

  private round(buffer: AudioBuffer): AudioBuffer {
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    const sides = seamless(channels, buffer.sampleRate);
    const out = this.graph!.ctx.createBuffer(sides.length, sides[0]!.length, buffer.sampleRate);
    sides.forEach((side, i) => out.getChannelData(i).set(side));
    return out;
  }

  private async decode(url: string): Promise<AudioBuffer | null> {
    const ctx = this.graph?.ctx;
    if (!ctx) return null;
    try {
      return await ctx.decodeAudioData(await this.load(url));
    } catch {
      return null;
    }
  }

  private tick(at: number, count: number): void {
    // Every tenth beat is a little fuller: a help for counting to thirty.
    this.play(count % 10 === 0 ? "ui/beat-strong" : "ui/beat", { when: at, as: "ui" });
  }
}

/** Air and people in between take the high tones away: 20 kHz next to the ear, 2 kHz at 90 metres. */
export function dullness(metres: number): number {
  return Math.min(20000, Math.max(900, 20000 / (1 + (metres / 16) ** 1.35)));
}

interface Position {
  move(at: Vec, glide: number): void;
  free(): void;
}

class Spoken implements Line {
  speaker = "";
  seconds = 0;
  over = false;
  readonly ended: Promise<Ending>;
  private settle!: (ending: Ending) => void;
  private curve = "";
  private began: number | null = null;
  private now: () => number = () => 0;
  private hands: { move(at: Vec): void; stop(): void } | null = null;

  constructor(readonly id: string, options: SayOptions) {
    this.speaker = options.speaker ?? "";
    this.ended = new Promise((done) => (this.settle = done));
  }

  know(info: LineInfo, speaker: string): void {
    this.speaker = speaker;
    this.seconds = info.s;
    this.curve = info.c;
  }

  begin(at: number, now: () => number, hands: { move(at: Vec): void; stop(): void } | null): void {
    this.began = at;
    this.now = now;
    this.hands = hands;
  }

  finish(ending: Ending): void {
    if (this.over) return;
    this.over = true;
    this.settle(ending);
  }

  time(): number {
    return this.began === null ? 0 : Math.max(0, this.now() - this.began);
  }

  mouth(): number {
    return this.over || this.began === null ? 0 : curveAt(this.curve, this.now() - this.began);
  }

  move(at: Vec): void {
    this.hands?.move(at);
  }

  stop(): void {
    if (this.over) return;
    this.hands?.stop();
    this.finish("cut");
  }
}
