/// <reference lib="webworker" />
import { FLOW } from "../body";
import type { FlowAnswer, FlowOrder } from "./eye";
import { shift } from "./shift";

/**
 * How the picture moves, without any model. This is there from the first picture on, while the
 * models are still on their way, and it keeps up with the camera on a device whose models do not.
 */
declare const self: DedicatedWorkerGlobalScope;

/** Milliseconds from picture to picture after which the hands have moved further than one step of `shift` can see. */
const SELDOM = 45;

let grey: OffscreenCanvasRenderingContext2D | null = null;
let before: { t: number; points: Float32Array } | null = null;

self.onmessage = ({ data: { picture, t } }: MessageEvent<FlowOrder>) => {
  const { flow, light } = look(picture, t);
  picture.close();
  self.postMessage({ t: Math.round(t), flow, light } satisfies FlowAnswer);
};

function look(picture: ImageBitmap, t: number): { flow?: number[]; light: number } {
  const w = FLOW.width;
  const h = Math.round((w * picture.height) / picture.width);
  if (!grey || grey.canvas.height !== h) {
    grey = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
    before = null;
  }
  grey.drawImage(picture, 0, 0, w, h);
  const { data } = grey.getImageData(0, 0, w, h);
  const points = new Float32Array(w * h);
  for (let i = 0; i < points.length; i++) points[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  const old = before;
  before = { t, points };
  const light = Math.round((points.reduce((sum, v) => sum + v, 0) / points.length / 255) * 1000) / 1000;
  return old ? { flow: shift(old.points, points, w, h, t - old.t > SELDOM), light } : { light };
}
