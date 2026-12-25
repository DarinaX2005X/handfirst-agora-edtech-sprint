import type { FailureCode, PracticeId } from "../types";
import type { EyeAnswer, EyeOrder } from "./eye";
import { FILES, loadFiles } from "./files";
import type { Source, SourceNews } from "./source";

/** Which models a practice needs. */
const NEEDS: Partial<Record<PracticeId, { hands: boolean }>> = {};
/** The models look at 256 points anyway; a larger picture only takes time to copy. */
const WIDTH = 480;
/** Pictures after which it is known how fast this device is. */
const TRY = 45;
/** Milliseconds for one picture. With fewer than eight pictures a second a fast rhythm cannot be counted. */
const HOPELESS = 125;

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
  private heard: ((answer: EyeAnswer) => void) | null = null;
  private busy = false;
  private frame = 0;
  private run = 0;
  private took: number[] = [];
  private watched: [number, number, number][] = [];

  constructor(
    private readonly practice: PracticeId,
    video: HTMLVideoElement | null,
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
    stream.getVideoTracks()[0].addEventListener("ended", () => run === this.run && tell({ type: "failed", failure: "camera-busy" }));
    this.video.srcObject = stream;
    try {
      const playing = this.video.play();
      if (!this.eye) await this.open((part) => run === this.run && tell({ type: "loading", part }));
      await playing;
    } catch {
      if (run === this.run) {
        this.pause();
        tell({ type: "failed", failure: "not-loaded" });
      }
      return;
    }
    if (run === this.run) this.follow(run, tell);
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
  }

  close(): void {
    this.pause();
    this.eye?.terminate();
    this.eye = null;
  }

  private async open(progress: (part: number) => void): Promise<void> {
    const hands = NEEDS[this.practice]?.hands ?? false;
    const names = ["vision_wasm_module_internal.wasm", "pose_lite.task", ...(hands ? ["hands.task"] : [])];
    const [wasm, pose, hand] = await loadFiles(names, (part) => progress(part * 0.95));
    const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
    const order = (delegate: "GPU" | "CPU"): EyeOrder => ({
      type: "open",
      factory: `${location.origin}${FILES}vision_wasm_module_internal.js`,
      wasm: wasmUrl,
      pose,
      hands: hand ?? null,
      wants: { delegate, handsEvery: 1 },
    });
    try {
      // Some machines have no graphics that a worker may use. The processor does the same, slower.
      this.eye = await wake(order("GPU")).catch(() => wake(order("CPU")));
    } finally {
      URL.revokeObjectURL(wasmUrl);
    }
    this.took = [];
    this.eye.onmessage = ({ data }: MessageEvent<EyeAnswer>) => this.heard?.(data);
    progress(1);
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
        this.close();
        tell({ type: "failed", failure: "broken" });
      } else if (answer.type === "look") {
        tell({ type: "look", look: answer.look });
        this.judgeSpeed(answer.look.work ?? 0, run, tell);
      }
    };
    const next = async (now: number) => {
      if (run !== this.run) return;
      this.frame = video.requestVideoFrameCallback(next);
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

  /** The first pictures show how fast the device is. */
  private judgeSpeed(work: number, run: number, tell: Tell): void {
    if (this.took.length >= TRY) return;
    this.took.push(work);
    if (this.took.length < TRY) return;
    const usual = this.took.slice(10).sort((a, b) => a - b)[(TRY - 10) >> 1];
    if (usual > HOPELESS && run === this.run) {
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

export function cameraSource(practice: PracticeId, video: HTMLVideoElement | null): Source {
  return new Camera(practice, video);
}

function why(error: unknown): FailureCode {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "camera-refused";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "camera-missing";
  if (name === "NotReadableError" || name === "AbortError") return "camera-busy";
  return "broken";
}
