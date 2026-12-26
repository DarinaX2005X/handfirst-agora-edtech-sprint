import type { View } from "@/stage/scenes/room";

/** One still for each card of the page of lessons: the room, the picture, what has happened in it, and from where one looks. */
export type Still = { name: string; room: string; picture: string; after?: [method: string, value?: unknown][]; wait?: number; view: View };

export const CARDS: Still[] = [
  { name: "compressions", room: "compressions", picture: "speed", view: { from: [-1.05, 0.95, 2.15], at: [0.02, 0.52, -0.12], fov: 27 } },
  { name: "defibrillator-round", room: "defibrillator-round", picture: "aed-switch-on", view: { from: [-0.1, 1.0, 2.3], at: [0.46, 0.56, 0.05], fov: 29 } },
  { name: "child-compressions", room: "child-compressions", picture: "child-speed", view: { from: [-0.85, 0.95, 2.1], at: [0.04, 0.5, -0.1], fov: 27 } },
  { name: "baby-compressions", room: "baby-compressions", picture: "baby-speed", view: { from: [-0.75, 1.4, 1.65], at: [0.06, 1.06, 0], fov: 31 } },
  { name: "back-blows", room: "back-blows", picture: "choking-blows", view: { from: [-0.6, 1.6, 2.6], at: [-0.12, 1.19, 0], fov: 30 } },
  { name: "abdominal-thrusts", room: "abdominal-thrusts", picture: "thrust-pull", view: { from: [-2.2, 1.4, 1.75], at: [0.0, 1.22, 0.02], fov: 27 } },
  { name: "baby-choking", room: "baby-choking", picture: "baby-blows", view: { from: [-1.6, 1.7, 1.5], at: [0.04, 0.92, 0.16], fov: 27 } },
  { name: "wound-pressure", room: "wound-pressure", picture: "wound-press", after: [["push"]], view: { from: [-0.75, 1.15, 2.2], at: [0.36, 0.64, 0.2], fov: 31 } },
  { name: "recovery-position", room: "recovery-position", picture: "side-roll", after: [["jolt"]], wait: 0.55, view: { from: [0.1, 1.2, 2.4], at: [-0.16, 0.42, -0.1], fov: 29 } },
  { name: "call", room: "call", picture: "call", view: { from: [0.35, 1.4, 2.1], at: [0.02, 1.3, 0], fov: 27 } },
  { name: "together", room: "together", picture: "together", view: { from: [-0.5, 1.0, 2.7], at: [0.34, 0.5, 0], fov: 28 } },
];
