import type { FailureCode, Look, PracticeId } from "../types";
import type { EyeAnswer, EyeOrder, FlowAnswer, FlowOrder } from "./eye";
import { FLOW, median } from "../body";
import { FILES, loadFiles } from "./files";
import type { Source, SourceNews } from "./source";

/** Most practices look at the whole body. For a baby the camera stands close and sees only hands. */
const ONLY_HANDS: PracticeId[] = ["baby-compressions"];
/** Practices that are counted by the movement of the picture, also of those no model has looked at. */
const BY_MOVEMENT: PracticeId[] = ["compressions", "child-compressions", "baby-compressions", "defibrillator-round"];
/**
 * A swing is over in a tenth of a second, so here the models work on the graphics, which are faster. While
 * these get ready they hold up every picture, on a busy laptop for seconds in which no push would be seen.
 * The other practices need only a few looks a second, and the processor gives them without holding up anything.
 */
const BY_GRAPHICS: PracticeId[] = ["back-blows"];
const WASM = "vision_wasm_module_internal.wasm";
/** Milliseconds after the last wish for them in which hands are still looked for. */
const WISHED = 4000;
/** The models look at 256 points anyway; a larger picture only takes time to copy. */
const WIDTH = 480;
/** Pictures from which it is known how fast this device is. */
const TRY = 30;
/** Milliseconds a device may be too slow before it is given up. Until then it may only be busy. */
const PATIENCE = 30000;
/** Slower than this from picture to picture, and the models rest, so that the movement keeps up. */
const TIGHT = 70;
const REST = 200;
/** Two hands take twice as long to find as a body. Twenty looks a second are enough for them. */
const HANDS = 48;
/** Milliseconds from one picture to the next. With fewer than six pictures a second a fast rhythm cannot be counted. */
const HOPELESS = 170;

/** Milliseconds after which a picture that has not come back is lost: small ones, and those for the models. */
const LOST = 1200;
const LOST_LONG = 6000;
/** Milliseconds without any picture after which the learner is told, and after which it is given up. */
const SILENT = 2000;
const GONE = 12000;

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
  private flowBusy = 0;
  /** When the last picture had been looked at. */
  private lately = 0;
  /** When the last picture came through, whether or not a model has looked at it. */
  private pictured = 0;
  /** What the model saw last, until it has been handed on. */
  private fresh: Look | null = null;
  private heard: ((answer: EyeAnswer) => void) | null = null;
  private opening: Promise<void> | null = null;
  private progress: (part: number) => void = () => undefined;
  private closed = false;
  /** Since when the eye has been looking at a picture; 0 when it is free. */
  private busy = 0;
  private frame = 0;
  private run = 0;
  private took: number[] = [];
  /** The usual time from one picture to the next, and since when it has been hopeless. */
  private usual = 33;
  private slowSince: number | null = null;
  private eyeAt = 0;
  private watched: [number, number, number][] = [];
  /** Finds hands without a body. It is only woken when somebody asks for it, and rests when nobody does any more. */
  private helper: Worker | null = null;
  private waking = false;
  private wanted = -Infinity;
  private helperBusy = 0;
  private mostly = false;
  private resting = false;
  private turn = 0;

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
      stream = await ask(() => run === this.run);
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

  rest(): void {
    this.resting = true;
  }

  hands(mostly: boolean): void {
    this.wanted = performance.now();
    this.mostly = mostly;
    if (this.waking || ONLY_HANDS.includes(this.practice) || !this.eye) return;
    this.waking = true;
    // When it does not come, everything goes on as before.
    void this.wakeHelper().catch(() => undefined);
  }

  private async wakeHelper(): Promise<void> {
    const [wasm, hands] = await loadFiles([WASM, "hands.task"], () => undefined);
    const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
    try {
      const helper = await wake({ type: "open", factory: `${location.origin}${FILES}vision_wasm_module_internal.js`, wasm: wasmUrl, pose: null, hands, delegate: "CPU" });
      if (this.closed) return helper.terminate();
      this.helper = helper;
      helper.onmessage = ({ data }: MessageEvent<EyeAnswer>) => {
        this.helperBusy = 0;
        if (this.stream && data.type === "look") this.fresh = { ...data.look, only: "hands" };
      };
    } finally {
      URL.revokeObjectURL(wasmUrl);
    }
  }

  pause(): void {
    this.run++;
    this.watched = [];
    this.video.cancelVideoFrameCallback?.(this.frame);
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.busy = 0;
    this.flowBusy = 0;
    this.helperBusy = 0;
    this.wanted = -Infinity;
    this.resting = false;
    this.fresh = null;
  }

  close(): void {
    this.closed = true;
    this.pause();
    this.eye?.terminate();
    this.eye = null;
    this.helper?.terminate();
    this.helper = null;
    this.dropFlow();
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
    const names = [WASM, hands ? "hands.task" : "pose_lite.task"];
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
    const processor = wake(order("CPU")).then((eye) => this.use(eye, false));
    const graphics = () => wake(order("GPU")).then((eye) => this.use(eye, true));
    // Where the graphics are wanted the processor sees at once, and hands over as soon as they are ready.
    const all = BY_GRAPHICS.includes(this.practice) ? [processor, graphics()] : [processor.catch(graphics)];
    void Promise.allSettled(all).then(() => URL.revokeObjectURL(wasmUrl));
    await Promise.any(all);
    progress(1);
  }

  private use(eye: Worker, better: boolean): void {
    if (this.closed || (this.eye && !better)) return eye.terminate();
    this.eye?.terminate();
    this.eye = eye;
    this.busy = 0;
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
      this.busy = 0;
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
    const onlyHands = ONLY_HANDS.includes(this.practice);
    this.took = [];
    this.usual = 33;
    this.slowSince = null;
    let last = -1;
    const measure = () => {
      const worker = new Worker(new URL("./flow.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = () => this.dropFlow();
      return worker;
    };
    const heard = ({ data }: MessageEvent<FlowAnswer>) => {
      this.flowBusy = 0;
      // An answer that was given up may still arrive, after newer ones.
      if (run !== this.run || data.t <= last) return;
      last = data.t;
      this.pictured = performance.now();
      const seen = this.fresh;
      this.fresh = null;
      // Where only the models can tell something, a picture counts when they have looked at it.
      if (seen || byMovement || !this.eye) this.lately = performance.now();
      if (seen) this.tell({ ...seen, ...data, at: seen.t }, run, tell);
      else if (byMovement) this.tell({ pose: null, hands: [], looked: false, ...data }, run, tell);
    };
    const move = async (now: number, t: number) => {
      // On a busy device a picture can get lost on its way. Nobody waits for it forever.
      if (this.flowBusy && now - this.flowBusy < LOST) return;
      this.flowBusy = now;
      try {
        const picture = await createImageBitmap(video, small);
        this.flow ??= measure();
        this.flow.onmessage = heard;
        const order: FlowOrder = { picture, t };
        this.flow.postMessage(order, [picture]);
      } catch {
        this.flowBusy = 0;
      }
    };
    let taken = 0;
    const next = async (now: number, { captureTime }: VideoFrameCallbackMetadata) => {
      if (run !== this.run) return;
      this.frame = video.requestVideoFrameCallback(next);
      // A busy page shows a picture late, but the hands were there when it was taken.
      taken = Math.max(taken + 1, (captureTime && captureTime <= now && now - captureTime < LOST ? captureTime : now) - began);
      const t = taken;
      void move(now, t);
      if (!this.eye || this.resting || (this.busy && now - this.busy < LOST_LONG)) return;
      if (byMovement && now - this.eyeAt < (this.usual > TIGHT ? REST : onlyHands ? HANDS : 0)) return;
      this.eyeAt = now;
      // Both take turns, so that a second model does not cost a weak device more than one.
      const { helper } = this;
      const helps = helper !== null && now - this.wanted < WISHED && !(this.helperBusy && now - this.helperBusy < LOST_LONG);
      this.turn = helps ? (this.turn + 1) % (this.mostly ? 4 : 2) : 0;
      const eye = this.turn ? helper! : this.eye;
      if (this.turn) this.helperBusy = now;
      else this.busy = now;
      try {
        const picture = await createImageBitmap(video, { resizeWidth: width, resizeHeight: height, resizeQuality: "low" });
        const order: EyeOrder = { type: "look", picture, t, watch: this.watched };
        eye.postMessage(order, [picture]);
      } catch {
        this.busy = this.helperBusy = 0;
      }
    };
    this.frame = video.requestVideoFrameCallback(next);
    this.keepAlive(run, tell, () => {
      video.cancelVideoFrameCallback(this.frame);
      this.frame = video.requestVideoFrameCallback(next);
    });
  }

  /**
   * Somebody on their knees must never wait for a picture that does not come. The browser pauses a
   * video that is moved within the page, and pictures get lost when the device is busy.
   */
  private keepAlive(run: number, tell: Tell, listen: () => void): void {
    const { video } = this;
    let helped = 0;
    this.lately = this.pictured = performance.now();
    const pulse = setInterval(() => {
      if (run !== this.run) return clearInterval(pulse);
      // Nobody looks at a hidden page, and the browser gives it no pictures.
      if (document.hidden) this.lately = performance.now();
      const silent = performance.now() - this.lately;
      if (silent < LOST) {
        helped = 0;
        return;
      }
      const pictures = performance.now() - this.pictured < LOST;
      if (silent > SILENT) tell({ type: "silent", lasts: silent, why: pictures ? "busy" : "no-picture" });
      if (silent > GONE) {
        const taken = this.stream?.getVideoTracks()[0]?.muted;
        this.pause();
        return tell({ type: "failed", failure: taken ? "camera-busy" : pictures ? "too-slow" : "broken" });
      }
      // First the gentle help, then everything anew.
      if (helped === 0 || (helped === 1 && silent > 2 * SILENT)) {
        if (helped) {
          this.dropFlow();
          video.srcObject = null;
          video.srcObject = this.stream;
          if (!BY_MOVEMENT.includes(this.practice)) {
            this.eye?.terminate();
            this.eye = null;
            this.busy = 0;
            this.ready(() => undefined).catch(() => undefined);
          }
        }
        helped++;
        video.play().catch(() => undefined);
        listen();
      }
    }, 300);
  }

  private dropFlow(): void {
    this.flow?.terminate();
    this.flow = null;
    this.flowBusy = 0;
  }

  /** Hands a look on, and gives up only on a device that stays too slow. */
  private tell(look: Look, run: number, tell: Tell): void {
    tell({ type: "look", look });
    if (run !== this.run) return;
    this.took.push(look.t);
    if (this.took.length <= TRY) return;
    this.took.shift();
    this.usual = median(this.took.slice(1).map((t, i) => t - this.took[i]))!;
    this.slowSince = this.usual > HOPELESS ? (this.slowSince ?? look.t) : null;
    if (this.slowSince !== null && look.t - this.slowSince > PATIENCE) {
      this.pause();
      tell({ type: "failed", failure: "too-slow" });
    }
  }
}

const WISH: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
};
/** How often one press asks for the camera at most, and the milliseconds in between. */
const TRIES = 4;
const ANEW = 700;
/** Milliseconds after which a browser that is allowed to use the camera and says nothing will not answer any more. */
const MUTE = 8000;

/**
 * Asks the browser for the camera. On a busy computer the part of the browser that serves it may just have ended.
 * It starts again by itself, but for a moment the browser says that the camera is taken, or that there is none, or
 * it says nothing at all. The learner would believe that. So the same press asks again a little later, as long as
 * he still waits for it.
 */
async function ask(wanted: () => boolean): Promise<MediaStream> {
  const allowed = await (navigator.permissions?.query({ name: "camera" as PermissionName }) ?? Promise.reject()).then(
    (p) => p.state === "granted",
    () => false,
  );
  for (let i = 1; ; i++) {
    try {
      const answer = navigator.mediaDevices.getUserMedia(WISH);
      // Without the permission somebody is still reading the question of the browser, and that may take long.
      return await (allowed ? within(answer) : answer);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      // Only where a camera was allowed before is "there is none" worth a second question.
      const passes = name === "NotReadableError" || name === "AbortError" || name === "TimeoutError" || (allowed && name === "NotFoundError");
      if (!passes || i >= TRIES || !wanted()) throw error;
      await new Promise((go) => setTimeout(go, ANEW * i));
      if (!wanted()) throw error;
    }
  }
}

/** Gives up an answer that does not come, and turns off a camera that is given after that. */
function within(answer: Promise<MediaStream>): Promise<MediaStream> {
  return new Promise((given, not) => {
    let over = false;
    const timer = setTimeout(() => {
      over = true;
      not(new DOMException("The browser did not answer", "TimeoutError"));
    }, MUTE);
    answer.then(
      (stream) => {
        clearTimeout(timer);
        if (over) stream.getTracks().forEach((track) => track.stop());
        else given(stream);
      },
      (error) => {
        clearTimeout(timer);
        if (!over) not(error);
      },
    );
  });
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
  if (name === "NotReadableError" || name === "AbortError" || name === "TimeoutError") return "camera-busy";
  return "broken";
}
