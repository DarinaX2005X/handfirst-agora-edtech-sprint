import type { Lang, PlaceId } from "@/shared/types";

/** Metres in the world of the scene: x to the right, y up, z towards the viewer, as in three.js. */
export type Vec = readonly [x: number, y: number, z: number];

/** One entry of public/voice/<lang>.json. */
export interface LineInfo {
  /** Seconds. */
  readonly s: number;
  /** Loudness for the mouth, see curve.ts. */
  readonly c: string;
  /** Who says it. */
  readonly v: string;
  /** Changes with the recording, so that a browser never keeps an old one. */
  readonly h: string;
  /** 1 if there is also <id>.phone.mp3, the same line through a telephone. */
  readonly p?: 1;
}
export interface LineBook {
  readonly lang: Lang;
  readonly lines: Readonly<Record<string, LineInfo>>;
}

/** One entry of sounds.json. */
export interface SoundInfo {
  /** Below public/sound. */
  readonly file: string;
  readonly seconds: number;
  /** Loudness of the file, LUFS. */
  readonly loudness: number;
  readonly loop: boolean;
  /** Set for the layers of a place. */
  readonly place?: PlaceId;
  readonly layer?: string;
  /** How loud it belongs in the scene, 1 if it is left out. */
  readonly gain?: number;
  /** Where the layer comes from. Without it, it is all around. */
  readonly at?: Vec;
}
export type SoundBook = Readonly<Record<string, SoundInfo>>;

/** done: said to the end. cut: interrupted. missing: there is no such recording. */
export type Ending = "done" | "cut" | "missing";
