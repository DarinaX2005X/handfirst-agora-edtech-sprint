import type { FailureCode, Look, Move } from "../types";

/** Where the numbers come from. A source knows nothing of first aid. */
export interface Source {
  readonly stream: MediaStream | null;
  start(tell: (news: SourceNews) => void): Promise<void>;
  /** The judge wants to know the colour at these places from now on. */
  watch?(places: [number, number, number][]): void;
  /** Nobody is seen making the movement: look for hands alone as well, for as long as this is asked for. */
  hands?(mostly: boolean): void;
  /** No more looks of the models in this run. */
  rest?(): void;
  /** Stops giving numbers and lets the camera go; what has been loaded stays. */
  pause(): void;
  close(): void;
}

export type SourceNews =
  | { type: "loading"; part: number }
  | { type: "open"; aspect: number }
  | { type: "look"; look: Look }
  | { type: "moves"; moves: Move[] }
  /**
   * Nothing to judge has come for this many milliseconds, although the camera is on: there are no pictures,
   * or the models do not get through with them.
   */
  | { type: "silent"; lasts: number; why: "no-picture" | "busy" }
  | { type: "failed"; failure: FailureCode }
  /** Only a recording ends by itself. */
  | { type: "end" };
