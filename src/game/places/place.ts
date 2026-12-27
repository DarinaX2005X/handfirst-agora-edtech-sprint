import type * as THREE from "three";
import type { Air, Mood } from "../engine/air";
import type { Lamp } from "../engine/field";
import type { Floor, Paving } from "../engine/ground";
import type { WorldPaint } from "../engine/world";
import type { FigureName } from "../people/figures";
import type { Look } from "../people/look";
import type { Worn } from "../people/worn";
import type { Tongue } from "../play/words";
import type { Address } from "./address";
import type { Part } from "./saigon.cast";

/** The name of what is only in sight on hard. */
export const SECOND = "second plate";
/** Whatever tells the address. It hangs there only while somebody plays: finding it is the task. */
export const ADDRESSES = "addresses";

export type Rect = { x0: number; z0: number; x1: number; z1: number };

export type PlaceId = "saigon" | "lisbon";
/** Clothes of those who only ride past. */
export type Rider = { figure: FigureName; look: Look; helmet: string; size?: number };

/** A real place: how it looks, where one can walk, who is there, and what is true there. */
export type Place = {
  id: PlaceId;
  /** By day no lamp has a halo, and nothing glows. */
  day: boolean;
  /** The number that brings an ambulance here. */
  number: string;
  /** The defibrillator that hangs on a wall in sight, and where one stands to take it. Null: the next one is farther away. */
  aed: { x: number; y: number; z: number; stand: readonly [number, number] } | null;
  /** Where smoke rises all the time. */
  smokes: readonly [number, number, number] | null;
  cast: Part[];
  /** What is said differently here. */
  tongue: Tongue;
  /** Where this is, as one has to say it on the phone, and what one could mix it up with. */
  address: Address;
  /** What the clock says when something happens here. */
  time: string;
  /** The colour of what one eats here. */
  bite: string;
  /** How the fruit seller carries her wares, and what lies on the ground when she drops them. */
  wares: { worn: Worn; pose: "carrying" | "bearing"; tones: readonly [string, string]; baskets: boolean };
  riders: Rider[];
  /** An old tram that comes by now and then, on the rails at this z. */
  tram: number | null;
  mood: Mood;
  /** The part of the world that has lamps in it. */
  lit: { x: number; z: number; w: number; d: number };
  floors: Floor[];
  paving: Paving;
  /** Drawn on the road; GLSL that raises m at a point p. */
  marks: string;
  lamps: Lamp[];
  /** Where nobody can walk. */
  solid: Rect[];
  /** Where the player and the people may go at all. */
  walk: Rect;
  /** Where meat lies over the coals. */
  sizzles: { x: number; z: number } | null;
  build(to: THREE.Object3D, paint: WorldPaint, air: Air): void;
};
