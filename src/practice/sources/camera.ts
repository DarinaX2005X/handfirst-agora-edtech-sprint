import type { FailureCode, Look, PracticeId } from "../types";
import type { EyeAnswer, EyeOrder, FlowAnswer, FlowOrder } from "./eye";
import { FLOW, median } from "../body";
import { FILES, loadFiles } from "./files";
import type { Source, SourceNews } from "./source";

/** Most practices look at the whole body. For a baby the camera stands close and sees only hands. */
const ONLY_HANDS: PracticeId[] = ["baby-compressions"];
/** Practices that are counted by the movement of the picture, also of those no model has looked at. */
const BY_MOVEMENT: PracticeId[] = ["compressions", "child-compressions", "baby-compressions", "defibrillator-round"];
/** The models look at 256 points anyway; a larger picture only takes time to copy. */
const WIDTH = 480;
/** Pictures from which it is known how fast this device is. */
const TRY = 60;
/** Milliseconds at the beginning that say nothing about it: the graphics are still getting ready. */
const WARM_UP = 15000;
/** Milliseconds from one picture to the next. With fewer than eight pictures a second a fast rhythm cannot be counted. */
const HOPELESS = 150;

type Tell = (news: SourceNews) => void;

/**
 * The camera. The page only hands small pictures to a worker, one at a time: when the worker is
 * still busy the next picture is left out, so a slow device sees fewer pictures and the page
 * stays smooth.
 */
class Camera implements Source {
  stream: MediaStream | null = null;
  private readonly video: HTMLVideoElement;
  private eye: Worker | null = null;
  private flow: Worker | null = null;
  private flowBusy = false;
  /** What the model saw last, until it has been handed on. */
  private fresh: Look | null = null;
  private heard: ((answer: EyeAnswer) => void) | null = null;
  private opening: Promise<void> | null = null;
  private progress: (part: number) => void = () => undefined;
  private closed = false;
  private busy = false;
  private frame = 0;
  private run = 0;
  private took: number[] = [];
  private watched: [number, number, number][] = [];

  constructor(
    private readonly practice: PracticeId,
    video: HTMLVideoElement | null,
    /** Without them only the movement of the picture is known, and nothing has to be loaded. */
    private readonly models: boolean,
  ) {
    this.video = video ?? document.createElement("video");
    this.video.muted = true;
    this.video.playsInline = true;
  }

  async start(tell: Tell): Promise<void> {
    this.pause();
    const run = ++this.run;
    if (!navigator.mediaDevices?.getUserMedia) {
      tell({ type: "failed", failure: window.isSecureContext ? "camera-missing" : "needs-https" });
      return;
    }
    // While the person reads the question of the browser, everything is already on its way.
    let part = 0;
    const opening = this.ready((now) => {
      part = now;
      if (run === this.run && this.stream) tell({ type: "loading", part });
    });
    opening.catch(() => undefined);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
      });
    } catch (error) {
      if (run === this.run) tell({ type: "failed", failure: why(error) });
      return;
    }
    if (run !== this.run) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    this.stream = stream;
    stream.getVideoTracks()[0].addEventListener("ended", () => {
      if (run !== this.run) return;
      // The run ends first: files that are still on their way must not cover the failure.
      this.pause();
      tell({ type: "failed", failure: "camera-busy" });
    });
    this.video.srcObject = stream;
    try {
      const playing = this.video.play();
      // It is waited for below; until then a stop in between must not become a loud error.
      playing.catch(() => undefined);
      if (!this.eye && this.models) tell({ type: "loading", part });
      await playing;
      if (run === this.run) this.follow(run, tell);
      await opening;
    } catch {
      if (run === this.run) {
        this.pause();
        tell({ type: "failed", failure: "not-loaded" });
      }
    }
  }

  watch(places: [number, number, number][]): void {
    this.watched = places;
  }

  pause(): void {
    this.run++;
    this.watched = [];
    this.video.cancelVideoFrameCallback?.(this.frame);
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.busy = false;
    this.flowBusy = false;
    this.fresh = null;
  }

  close(): void {
    this.closed = true;
    this.pause();
    this.eye?.terminate();
    this.eye = null;
    this.flow?.terminate();
    this.flow = null;
  }

  /** Opens the eye once, however often it is asked for. */
  private ready(progress: (part: number) => void): Promise<void> {
    if (this.eye || !this.models) return Promise.resolve();
    this.progress = progress;
    this.opening ??= this.open((part) => this.progress(part)).finally(() => (this.opening = null));
    return this.opening;
  }

  private async open(progress: (part: number) => void): Promise<void> {
    const hands = ONLY_HANDS.includes(this.practice);
    const names = ["vision_wasm_module_internal.wasm", hands ? "hands.task" : "pose_lite.task"];
    const [wasm, model] = await loadFiles(names, (part) => progress(part * 0.9));
    const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
    const order = (delegate: "GPU" | "CPU"): EyeOrder => ({
      type: "open",
      factory: `${location.origin}${FILES}vision_wasm_module_internal.js`,
      wasm: wasmUrl,
      pose: hands ? null : model,
      hands: hands ? model : null,
      delegate,
    });
    // The graphics are twice as fast but need some seconds to get ready the first time. The
    // processor sees at once, and hands over as soon as the graphics can take its place.
    const processor = wake(order("CPU")).then((eye) => this.use(eye, false));
    const graphics = wake(order("GPU")).then((eye) => this.use(eye, true));
    void Promise.allSettled([processor, graphics]).then(() => URL.revokeObjectURL(wasmUrl));
    await Promise.any([processor, graphics]);
    progress(1);
  }

  private use(eye: Worker, better: boolean): void {
    if (this.closed || (this.eye && !better)) return eye.terminate();
    this.eye?.terminate();
    this.eye = eye;
    this.busy = false;
    this.took = [];
    eye.onmessage = ({ data }: MessageEvent<EyeAnswer>) => {
      if (eye === this.eye) this.heard?.(data);
    };
  }

  private follow(run: number, tell: Tell): void {
    const { video } = this;
    const began = performance.now();
    const width = WIDTH;
    const height = Math.round((WIDTH * video.videoHeight) / video.videoWidth);
    tell({ type: "open", aspect: video.videoWidth / video.videoHeight });
    this.heard = (answer) => {
      this.busy = false;
      if (run !== this.run) return;
      if (answer.type === "broken") {
        this.pause();
        this.eye?.terminate();
        this.eye = null;
        tell({ type: "failed", failure: "broken" });
      } else if (answer.type === "look") {
        this.fresh = answer.look;
      }
    };
    const small = { resizeWidth: FLOW.width, resizeHeight: Math.round((FLOW.width * video.videoHeight) / video.videoWidth), resizeQuality: "low" } as const;
    const byMovement = BY_MOVEMENT.includes(this.practice);
    this.took = [];
    this.flow ??= new Worker(new URL("./flow.worker.ts", import.meta.url), { type: "module" });
    this.flow.onmessage = ({ data }: MessageEvent<FlowAnswer>) => {
      this.flowBusy = false;
      if (run !== this.run) return;
      const seen = this.fresh;
      this.fresh = null;
      if (seen) this.tell({ ...seen, ...data }, run, tell);
      else if (byMovement) this.tell({ pose: null, hands: [], looked: false, ...data }, run, tell);
    };
    const move = async (t: number) => {
      if (this.flowBusy) return;
      this.flowBusy = true;
      try {
        const picture = await createImageBitmap(video, small);
        const order: FlowOrder = { picture, t };
        this.flow!.postMessage(order, [picture]);
      } catch {
        this.flowBusy = false;
      }
    };
    const next = async (now: number) => {
      if (run !== this.run) return;
      this.frame = video.requestVideoFrameCallback(next);
      void move(now - began);
      if (this.busy || !this.eye) return;
      this.busy = true;
      try {
        const picture = await createImageBitmap(video, { resizeWidth: width, resizeHeight: height, resizeQuality: "low" });
        const order: EyeOrder = { type: "look", picture, t: now - began, watch: this.watched };
        this.eye.postMessage(order, [picture]);
      } catch {
        this.busy = false;
      }
    };
    this.frame = video.requestVideoFrameCallback(next);
  }

  /** Hands a look on, and gives up only on a device that stays too slow. */
  private tell(look: Look, run: number, tell: Tell): void {
    tell({ type: "look", look });
    if (run !== this.run) return;
    this.took.push(look.t);
    if (this.took.length <= TRY) return;
    this.took.shift();
    const usual = median(this.took.slice(1).map((t, i) => t - this.took[i]))!;
    if (look.t > WARM_UP && usual > HOPELESS) {
      this.pause();
      tell({ type: "failed", failure: "too-slow" });
    }
  }
}

function wake(order: EyeOrder): Promise<Worker> {
  const eye = new Worker(new URL("./eye.worker.ts", import.meta.url), { type: "module" });
  return new Promise<Worker>((ready, broken) => {
    const fail = (why: string) => {
      eye.terminate();
      broken(new Error(why));
    };
    eye.onerror = (e) => fail(e.message);
    eye.onmessage = ({ data }: MessageEvent<EyeAnswer>) => (data.type === "open" ? ready(eye) : fail("why" in data ? data.why : ""));
    eye.postMessage(order);
  });
}

export function cameraSource(practice: PracticeId, video: HTMLVideoElement | null, models = true): Source {
  return new Camera(practice, video, models);
}

function why(error: unknown): FailureCode {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "camera-refused";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "NotSupportedError") return "camera-missing";
  if (name === "NotReadableError" || name === "AbortError") return "camera-busy";
  return "broken";
}
