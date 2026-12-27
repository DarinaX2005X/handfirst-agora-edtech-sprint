import { FLOW } from "../body";
import type { Point } from "../types";

/** Seconds: a drift slower than this is the camera or the person settling. */
const LEAK = 0.14;
/** Seconds over which it is found which parts of the picture move together. */
const AIM = 0.9;
/** Milliseconds of movement that are kept, so that the first pushes can be looked at again. */
const KEEP = 6000;
/** Seconds over which it is found how much the whole picture moves. */
const CALM = 0.8;
/** Below this a cell shows a flat wall, and nothing can be said about it. */
const TEXTURE = 15;
const CELLS = FLOW.columns * FLOW.rows;

/**
 * Finds the part of the picture that goes down and up as one, wherever it is and whatever it
 * shows: a back, two arms, a cushion that gives way. The parts that move together most (the first
 * principal component of all cells) are added up; everything else in the room stays outside.
 */
export class Drift {
  private readonly place = new Float32Array(CELLS);
  private readonly spread = new Float32Array(CELLS * CELLS);
  private weights = new Float32Array(CELLS).fill(1);
  private readonly kept: { t: number; steps: Float32Array }[] = [];
  private last: number | null = null;
  /**
   * How much even the calmest quarter of the picture moves from one picture to the next, in heights.
   * With a camera that stands still it is next to nothing, whatever the person does.
   */
  shake = 0;

  /** The common step down since the last picture, in heights of the picture. */
  push(t: number, flow: number[] | undefined): number | null {
    const dt = this.last === null ? 0 : (t - this.last) / 1000;
    this.last = t;
    if (!flow || dt <= 0 || dt > 0.5) return null;
    const steps = new Float32Array(CELLS);
    for (let i = 0; i < CELLS; i++) steps[i] = flow[i * 2 + 1] > TEXTURE ? flow[i * 2] / 1e5 : 0;
    this.kept.push({ t, steps });
    while (t - this.kept[0].t > KEEP) this.kept.shift();
    const moves = Array.from(steps, Math.abs).filter((_, i) => flow[i * 2 + 1] > TEXTURE).sort((a, c) => a - c);
    if (moves.length > 10) this.shake += (moves[moves.length >> 2] * (0.033 / dt) - this.shake) * (1 - Math.exp(-dt / CALM));
    this.aim(steps, dt);
    return this.along(steps);
  }

  /** Where in the picture the parts lie that move together, from 0 to 1. */
  get where(): Point {
    return this.middle(this.weights);
  }

  /** The parts that belong together now, to ask about them later. */
  get aimed(): Float32Array {
    return this.weights.slice();
  }

  middle(weights: Float32Array): Point {
    let x = 0;
    let y = 0;
    let whole = 0;
    for (let i = 0; i < CELLS; i++) {
      const w = weights[i] ** 2;
      x += w * ((i % FLOW.columns) + 0.5);
      y += w * (Math.floor(i / FLOW.columns) + 0.5);
      whole += w;
    }
    return { x: x / whole / FLOW.columns, y: y / whole / FLOW.rows };
  }

  /** The last seconds once more, with the parts that are known now to belong together, or with those of another moment. */
  again(weights: Float32Array = this.weights): { t: number; step: number }[] {
    return this.kept.map(({ t, steps }) => ({ t, step: this.along(steps, weights) }));
  }

  /** The mean of the parts that belong to it, so that a small person moves as far as a big one. */
  private along(steps: Float32Array, weights: Float32Array = this.weights): number {
    let sum = 0;
    let whole = 0;
    for (let i = 0; i < CELLS; i++) {
      sum += weights[i] * steps[i];
      whole += Math.abs(weights[i]);
    }
    return whole > 0 ? sum / whole : 0;
  }

  private aim(steps: Float32Array, dt: number): void {
    const { place, spread, weights } = this;
    const leak = Math.exp(-dt / LEAK);
    for (let i = 0; i < CELLS; i++) place[i] = place[i] * leak + steps[i];
    const k = 1 - Math.exp(-dt / AIM);
    const next = new Float32Array(CELLS);
    let size = 0;
    let sign = 0;
    for (let i = 0; i < CELLS; i++) {
      const row = i * CELLS;
      let sum = 0;
      for (let j = 0; j < CELLS; j++) {
        spread[row + j] += (place[i] * place[j] - spread[row + j]) * k;
        sum += spread[row + j] * weights[j];
      }
      next[i] = sum;
      size += sum * sum;
      sign += sum;
    }
    size = Math.sqrt(size) * (sign < 0 ? -1 : 1);
    // A trace of every cell stays, so that the aim can still move to another place.
    if (Math.abs(size) > 1e-12) for (let i = 0; i < CELLS; i++) weights[i] = next[i] / size + 0.002;
  }
}
