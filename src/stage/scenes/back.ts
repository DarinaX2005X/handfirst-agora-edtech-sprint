import type { Person } from "../figure";
import { type Pose, pointOn, solve, wayOn } from "../pose";

type V = readonly [number, number, number];

/** What a helper has to know about somebody's back: the place between the shoulder blades, the ways into it and up to the neck, and where to hold the chest. */
export type Back = { at: V; into: V; along: V; hold: { at: V } };

export function backOf(person: Person, pose: Pose): Back {
  const s = solve(person, pose);
  return {
    at: pointOn(person, s, "chest", [0, 1.275, -0.117]),
    into: wayOn(s, "chest", [0, 0, 1]),
    along: wayOn(s, "chest", [0, 1, 0]),
    hold: { at: pointOn(person, s, "chest", [-0.04, 1.27, 0.135]) },
  };
}
