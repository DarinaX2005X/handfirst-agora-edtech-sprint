/// <reference lib="webworker" />
import { FLOW } from "../body";
import type { FlowAnswer, FlowOrder } from "./eye";

/**
 * How the picture moves, without any model. This is there from the first picture on, while the
 * models are still on their way, and it keeps up with the camera on a device whose models do not.
 */
declare const self: DedicatedWorkerGlobalScope;

let grey: OffscreenCanvasRenderingContext2D | null = null;
let before: Float32Array | null = null;

self.onmessage = ({ data: { picture, t } }: MessageEvent<FlowOrder>) => {
  const { flow, light } = look(picture);
  picture.close();
  self.postMessage({ t: Math.round(t), flow, light } satisfies FlowAnswer);
};

/**
 * One step of Lucas and Kanade for every cell of a coarse grid on a small grey copy: hands that
 * hide each other and backs without a face move just as visibly as a body the model has found.
 */
function look(picture: ImageBitmap): { flow?: number[]; light: number } {
  const w = FLOW.width;
  const h = Math.round((w * picture.height) / picture.width);
  if (!grey || grey.canvas.height !== h) {
    grey = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
    before = null;
  }
  grey.drawImage(picture, 0, 0, w, h);
  const { data } = grey.getImageData(0, 0, w, h);
  const now = new Float32Array(w * h);
  for (let i = 0; i < now.length; i++) now[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  const old = before;
  before = now;
  const light = Math.round((now.reduce((sum, v) => sum + v, 0) / now.length / 255) * 1000) / 1000;
  if (!old) return { light };
  const out: number[] = [];
  for (let row = 0; row < FLOW.rows; row++) {
    for (let column = 0; column < FLOW.columns; column++) {
      const x0 = Math.max(1, Math.floor((column * w) / FLOW.columns));
      const x1 = Math.min(w - 1, Math.floor(((column + 1) * w) / FLOW.columns));
      const y0 = Math.max(1, Math.floor((row * h) / FLOW.rows));
      const y1 = Math.min(h - 1, Math.floor(((row + 1) * h) / FLOW.rows));
      let xx = 0;
      let yy = 0;
      let xy = 0;
      let xt = 0;
      let yt = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * w + x;
          const gx = (now[i + 1] - now[i - 1] + old[i + 1] - old[i - 1]) / 4;
          const gy = (now[i + w] - now[i - w] + old[i + w] - old[i - w]) / 4;
          const gt = now[i] - old[i];
          xx += gx * gx;
          yy += gy * gy;
          xy += gx * gy;
          xt += gx * gt;
          yt += gy * gt;
        }
      }
      const n = (x1 - x0) * (y1 - y0);
      // A flat wall has nothing to hold on to: the constant keeps its drift at zero.
      const a = xx / n + FLOW.calm;
      const d = yy / n + FLOW.calm;
      const b = xy / n;
      const det = a * d - b * b;
      const v = -((a * yt) / n - (b * xt) / n) / det;
      out.push(Math.round((v / h) * 1e5), Math.round(Math.sqrt(yy / n) * 10));
    }
  }
  return { flow: out, light };
}
