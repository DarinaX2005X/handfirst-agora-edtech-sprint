/// <reference lib="webworker" />
import { HandLandmarker, PoseLandmarker } from "@mediapipe/tasks-vision";
import { KEPT } from "../body";
import type { Look } from "../types";
import type { EyeAnswer, EyeOrder, EyeWants } from "./eye";

/**
 * Looks at the pictures of the camera beside the page, so that the page stays smooth. A picture
 * comes in, points go out, and the picture is closed at once.
 */
declare const self: DedicatedWorkerGlobalScope;

let pose: PoseLandmarker | null = null;
let hands: HandLandmarker | null = null;
let wants: EyeWants;
let turn = 0;
let last = 1;
let lastHands: Look["hands"] = [];
let small: OffscreenCanvasRenderingContext2D | null = null;
let light = 0.5;
let copy: OffscreenCanvasRenderingContext2D | null = null;

self.onmessage = async ({ data }: MessageEvent<EyeOrder>) => {
  try {
    if (data.type === "open") await open(data);
    else look(data.picture, data.t, data.watch);
  } catch (error) {
    answer({ type: "broken", why: String(error) });
  }
};

function answer(message: EyeAnswer): void {
  self.postMessage(message);
}

async function open(order: Extract<EyeOrder, { type: "open" }>): Promise<void> {
  wants = order.wants;
  // The library forgets its factory after the first model and cannot import the same file twice,
  // so the factory is kept here and given to it anew for each model.
  const { default: factory } = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ order.factory);
  const files = () => {
    (self as unknown as { ModuleFactory: unknown }).ModuleFactory = factory;
    return { wasmLoaderPath: "", wasmBinaryPath: order.wasm };
  };
  const base = (model: ArrayBuffer) => ({ modelAssetBuffer: new Uint8Array(model), delegate: wants.delegate });
  if (order.pose) {
    pose = await PoseLandmarker.createFromOptions(files(), {
      baseOptions: base(order.pose),
      canvas: new OffscreenCanvas(1, 1),
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.75,
      minTrackingConfidence: 0.5,
    });
  }
  if (order.hands) {
    hands = await HandLandmarker.createFromOptions(files(), {
      baseOptions: base(order.hands),
      canvas: new OffscreenCanvas(1, 1),
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.4,
      minHandPresenceConfidence: 0.4,
      minTrackingConfidence: 0.4,
    });
  }
  // The first picture compiles the shaders and is slow, so it is spent on an empty one.
  const blank = new OffscreenCanvas(256, 144);
  blank.getContext("2d")!.fillRect(0, 0, 256, 144);
  pose?.detectForVideo(blank, 1);
  hands?.detectForVideo(blank, 1);
  answer({ type: "open" });
}

function look(picture: ImageBitmap, t: number, watch: [number, number, number][]): void {
  const began = performance.now();
  // MediaPipe stops for good when a time does not grow.
  const at = (last = Math.max(last + 1, t));
  turn++;
  let points: number[] | null = null;
  if (pose) {
    const found = pose.detectForVideo(picture, at).landmarks[0];
    if (found) points = KEPT.flatMap((i) => [fine(found[i].x), fine(found[i].y), rough(found[i].z), rough(found[i].visibility)]);
  }
  if (hands && turn % wants.handsEvery === 0) {
    const found = hands.detectForVideo(picture, at);
    lastHands = found.landmarks.map((p, i) => ({
      side: found.handedness[i][0].categoryName === "Left" ? "left" : "right",
      sure: rough(found.handedness[i][0].score),
      p: p.flatMap((q) => [fine(q.x), fine(q.y), rough(q.z)]),
    }));
  }
  if (turn % 15 === 1) light = brightness(picture);
  const patches = watch.length ? colours(picture, watch) : undefined;
  picture.close();
  const work = performance.now() - began;
  answer({ type: "look", look: { t: Math.round(t), pose: points, hands: lastHands, light, ...(patches ? { patches } : {}), work: Math.round(work * 10) / 10 } });
}

function brightness(picture: ImageBitmap): number {
  small ??= new OffscreenCanvas(16, 9).getContext("2d", { willReadFrequently: true })!;
  small.drawImage(picture, 0, 0, 16, 9);
  const { data } = small.getImageData(0, 0, 16, 9);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
  return rough(sum / (data.length / 4) / 255);
}

/** Mean colour inside circles, read from a small copy of the picture. */
function colours(picture: ImageBitmap, places: [number, number, number][]): number[] {
  const w = 160;
  const h = Math.round((w * picture.height) / picture.width);
  if (!copy || copy.canvas.height !== h) copy = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  copy.drawImage(picture, 0, 0, w, h);
  return places.flatMap(([x, y, r]) => {
    const x0 = Math.max(0, Math.floor(x * w - r * h));
    const y0 = Math.max(0, Math.floor((y - r) * h));
    const x1 = Math.min(w, Math.ceil(x * w + r * h));
    const y1 = Math.min(h, Math.ceil((y + r) * h));
    if (x1 <= x0 || y1 <= y0) return [0, 0, 0];
    const { data } = copy!.getImageData(x0, y0, x1 - x0, y1 - y0);
    const sum = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      const px = x0 + ((i / 4) % (x1 - x0)) + 0.5 - x * w;
      const py = y0 + Math.floor(i / 4 / (x1 - x0)) + 0.5 - y * h;
      if (Math.hypot(px, py) > r * h) continue;
      for (let c = 0; c < 3; c++) sum[c] += data[i + c];
      n++;
    }
    return sum.map((v) => rough(n ? v / n / 255 : 0));
  });
}

function fine(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function rough(n: number): number {
  return Math.round(n * 1000) / 1000;
}
