import { PRACTICES } from "./info";
import { judgeFor } from "./judges";
import type { Judge, JudgeSettings } from "./judges/judge";
import { cameraSource } from "./sources/camera";
import { ledSource } from "./sources/led";
import { phoneSource } from "./sources/phone";
import { replaySource } from "./sources/replay";
import type { Source, SourceNews } from "./sources/source";
import type { Practice, PracticeEvent, PracticeId, PracticeInfo, PracticeOptions, PracticeResult, PracticeState, Recording, Sight, Way } from "./types";

/**
 * Milliseconds for which a start may hang behind the words "one moment". A device that gets the graphics
 * ready hangs for two or three seconds, and that is no trouble. After this the screen says what is wrong.
 */
const HANGS = 4000;

const FRESH: PracticeState = {
  stage: "idle",
  loading: 0,
  failure: null,
  trouble: [],
  hint: null,
  elapsed: 0,
  readings: [],
  step: null,
  result: null,
};

/** Joins a source of numbers (camera, phone, recording) with the judge of the practice. */
export class Session implements Practice {
  readonly info: PracticeInfo;
  state: PracticeState = FRESH;
  private readonly way: Way;
  private source: Source | null = null;
  private judge: Judge | null = null;
  private kept: Recording | null = null;
  private now = 0;
  /** The models have looked at least once. */
  private looked = false;
  /** Since when the start hangs, and whether the screen has said so. */
  private hangs: number | null = null;
  private hung = false;
  private readonly states = new Set<(s: PracticeState) => void>();
  private readonly happenings = new Set<(e: PracticeEvent) => void>();
  private readonly sights = new Set<(s: Sight) => void>();

  constructor(
    id: PracticeId,
    private readonly options: PracticeOptions = {},
    /** Another way to judge the same source, whether it needs the models at all, and another source. */
    private readonly other: { judge?: (settings: JudgeSettings) => Judge; models?: boolean; source?: Source } = {},
  ) {
    const info = PRACTICES[id];
    if (!info) throw new Error(`There is no practice called ${id} yet`);
    this.info = info;
    const { replay, way } = options;
    this.way = replay?.way ?? (way && info.ways.includes(way) ? way : info.ways[0]);
  }

  get stream(): MediaStream | null {
    return this.source?.stream ?? null;
  }

  async start(): Promise<void> {
    // Without waiting for anything first: an iPhone asks for the sensor only straight after a touch.
    this.source ??= this.other.source ?? this.makeSource();
    await this.run();
  }

  async again(): Promise<void> {
    this.source?.pause();
    await this.start();
  }

  stop(): PracticeResult {
    return this.finish();
  }

  close(): void {
    this.source?.close();
    this.source = null;
  }

  onState(listener: (s: PracticeState) => void): () => void {
    this.states.add(listener);
    return () => this.states.delete(listener);
  }

  onEvent(listener: (e: PracticeEvent) => void): () => void {
    this.happenings.add(listener);
    return () => this.happenings.delete(listener);
  }

  onSight(listener: (s: Sight) => void): () => void {
    this.sights.add(listener);
    return () => this.sights.delete(listener);
  }

  recording(): Recording | null {
    return this.kept;
  }

  private makeSource(): Source {
    const { replay, replaySpeed, video } = this.options;
    if (replay) return replaySource(replay, replaySpeed ?? 1);
    if (this.way === "phone") return phoneSource();
    if (this.way === "led") return ledSource();
    return cameraSource(this.info.id, video ?? null, this.other.models ?? true);
  }

  private async run(): Promise<void> {
    this.judge = null;
    this.now = 0;
    this.looked = false;
    this.hangs = null;
    this.hung = false;
    this.set({ ...FRESH, stage: "asking" });
    await this.source!.start((news) => this.take(news));
  }

  private begin(aspect: number): void {
    const { target, length, replay, record } = this.options;
    const settings: JudgeSettings = {
      aspect,
      target: target === undefined ? this.info.target : target,
      length: length === undefined ? this.info.length : length,
    };
    this.judge = this.other.judge?.(settings) ?? judgeFor(this.info.id, this.way, settings);
    if (record && !replay) {
      this.kept = { format: 1, practice: this.info.id, way: this.way, from: "person", aspect, ...(this.way === "phone" ? { moves: [] } : { looks: [] }) };
    }
    this.set({ ...FRESH, stage: this.state.loading < 1 && this.state.stage === "loading" ? "loading" : "placing", loading: this.state.loading, readings: this.judge.now.readings, trouble: this.judge.now.trouble, step: this.judge.now.step });
  }

  private take(news: SourceNews): void {
    if (news.type === "loading") {
      // Who is already pushing, or knows what is wrong, is not sent back to waiting.
      const { stage } = this.state;
      this.set({ ...this.state, stage: stage === "doing" || stage === "finished" || this.hung ? stage : "loading", loading: news.part });
    }
    else if (news.type === "failed") this.set({ ...FRESH, stage: "failed", failure: news.failure });
    else if (news.type === "open") this.begin(news.aspect);
    else if (!this.judge || this.state.stage === "finished") return;
    else if (news.type === "end") this.finish();
    else if (news.type === "silent") {
      const { stage } = this.state;
      if (stage === "loading" && news.lasts < HANGS) return;
      this.hung ||= stage === "loading";
      this.set({ ...this.state, stage: stage === "loading" ? "placing" : stage, trouble: [news.why], hint: null });
    }
    else {
      if (news.type === "look") {
        this.now = news.look.t;
        this.looked ||= news.look.looked !== false;
        this.kept?.looks?.push(news.look);
        this.judge.look?.(news.look);
      } else {
        this.now = news.moves[news.moves.length - 1].t;
        for (const move of news.moves) {
          this.kept?.moves?.push(move);
          this.judge.move?.(move);
        }
      }
      this.show();
    }
  }

  private show(): void {
    const { now } = this.judge!;
    this.source?.watch?.(now.watch ?? []);
    if (now.rest) this.source?.rest?.();
    if (now.hands && this.other.models !== false) this.source?.hands?.(now.hands === "mostly");
    if (now.sight) for (const l of this.sights) l(now.sight);
    for (const e of this.judge!.takeEvents()) for (const l of this.happenings) l(e);
    const waits = this.way === "camera" && !this.looked && this.other.models !== false;
    // Behind "one moment" nobody would learn that the device does not keep up.
    const stuck = waits && (now.trouble.length > 0 || this.state.loading === 1);
    this.hangs = stuck ? (this.hangs ?? this.now) : null;
    if (this.hangs !== null && this.now - this.hangs > HANGS) this.hung = true;
    const covered = waits && !this.hung;
    const stage = now.began !== null ? "doing" : covered ? "loading" : now.enough && !waits ? "ready" : "placing";
    this.set({
      ...this.state,
      stage,
      loading: waits ? this.state.loading : 1,
      // Pictures come, the models are there, and still nobody has looked: that is the device as well.
      trouble: waits && this.hung && !now.trouble.length ? ["busy"] : now.trouble,
      hint: now.hint,
      elapsed: now.began === null ? 0 : this.now - now.began,
      readings: now.readings,
      step: now.step,
    });
    if (now.over) this.finish();
  }

  private finish(): PracticeResult {
    if (this.state.result) return this.state.result;
    this.source?.pause();
    const result: PracticeResult = this.judge?.finish() ?? {
      practice: this.info.id,
      way: this.way,
      lasted: 0,
      findings: [],
      notMeasured: [],
      reps: [],
      pauses: [],
      seen: 0,
      next: null,
      ask: null,
    };
    this.set({ ...this.state, stage: "finished", hint: null, result });
    for (const l of this.happenings) l({ type: "finished", at: this.now, result });
    return result;
  }

  /** Listeners hear only of a change that a screen can show. */
  private set(next: PracticeState): void {
    if (same(this.state, next)) return;
    this.state = next;
    for (const l of this.states) l(next);
  }
}

function same(a: PracticeState, b: PracticeState): boolean {
  return (
    a.stage === b.stage &&
    a.loading === b.loading &&
    a.failure === b.failure &&
    a.hint === b.hint &&
    a.step === b.step &&
    a.result === b.result &&
    Math.floor(a.elapsed / 100) === Math.floor(b.elapsed / 100) &&
    a.trouble.join() === b.trouble.join() &&
    a.readings.length === b.readings.length &&
    a.readings.every((r, i) => r.value === b.readings[i].value && r.stands === b.readings[i].stands)
  );
}
