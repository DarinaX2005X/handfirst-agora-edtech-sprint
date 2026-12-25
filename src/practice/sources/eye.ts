import type { Look } from "../types";

/** What the page and the worker that looks at the pictures say to each other. */
export interface EyeWants {
  delegate: "GPU" | "CPU";
  /** Hands are looked for in every n-th picture. */
  handsEvery: number;
}

export type EyeOrder =
  | { type: "open"; factory: string; wasm: string; pose: ArrayBuffer | null; hands: ArrayBuffer | null; wants: EyeWants }
  | { type: "look"; picture: ImageBitmap; t: number; watch: [number, number, number][] };

export type EyeAnswer = { type: "open" } | { type: "look"; look: Look } | { type: "broken"; why: string };
