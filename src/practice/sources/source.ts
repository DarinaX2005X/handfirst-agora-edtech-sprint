import type { FailureCode, Look, Move } from "../types";

/** Where the numbers come from. A source knows nothing of first aid. */
export interface Source {
  readonly stream: MediaStream | null;
  start(tell: (news: SourceNews) => void): Promise<void>;
  /** The judge wants to know the colour at these places from now on. */
  watch?(places: [number, number, number][]): void;
  /** Stops giving numbers and lets the camera go; what has been loaded stays. */
  pause(): void;
  close(): void;
}

export type SourceNews =
  | { type: "loading"; part: number }
  | { type: "open"; aspect: number }
  | { type: "look"; look: Look }
  | { type: "moves"; moves: Move[] }
  /** Nothing has come from the camera for a while, although it is on. */
  | { type: "silent" }
  | { type: "failed"; failure: FailureCode }
  /** Only a recording ends by itself. */
  | { type: "end" };
