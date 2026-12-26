import type { Look } from "../types";

/** What the page and the worker that looks at the pictures say to each other. */
export type EyeOrder =
  | { type: "open"; factory: string; wasm: string; pose: ArrayBuffer | null; hands: ArrayBuffer | null; delegate: "GPU" | "CPU" }
  | { type: "look"; picture: ImageBitmap; t: number; watch: [number, number, number][] };

export type EyeAnswer = { type: "open" } | { type: "look"; look: Look } | { type: "broken"; why: string };

/** The same for the worker that only measures how the picture moves. */
export type FlowOrder = { picture: ImageBitmap; t: number };
export type FlowAnswer = { t: number; flow?: number[]; light: number };
