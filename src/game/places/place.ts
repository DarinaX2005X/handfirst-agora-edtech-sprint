import type * as THREE from "three";
import type { Air, Mood } from "../engine/air";
import type { Lamp } from "../engine/field";
import type { Floor, Paving } from "../engine/ground";
import type { WorldPaint } from "../engine/world";

export type Rect = { x0: number; z0: number; x1: number; z1: number };

/** A real place: how it looks, where one can walk, and what is true there. */
export type Place = {
  id: "saigon";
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
