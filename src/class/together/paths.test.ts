import { readFileSync } from "node:fs";
import * as THREE from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { bone } from "@/stage/bones";
import type { Person } from "@/stage/figure";
import { type Cue, Drill } from "./drill";
import { TeamScene } from "./TeamScene";

/**
 * Plays whole rounds with two to six people and measures how close any two of them come to each other, on the
 * real figures. When a pose or a place changes, this says who would reach through whom.
 */
type Part = [name: string, a: THREE.Vector3, b: THREE.Vector3, r: number];
const BONES: [string, string, string, number][] = [
  ["torso", "hips", "chest", 0.125],
  ["torso", "chest", "neck", 0.12],
  ...["L", "R"].flatMap((s): [string, string, string, number][] => [
    ["arm", `upper${s}`, `lower${s}`, 0.045],
    ["arm", `lower${s}`, `hand${s}`, 0.035],
    ["leg", `thigh${s}`, `shin${s}`, 0.07],
    ["leg", `shin${s}`, `foot${s}`, 0.05],
  ]),
];
interface Someone {
  person: Person;
  job: string;
  walk: number;
}
const parts = ({ person }: Someone): Part[] => {
  person.mesh.updateMatrixWorld(true);
  const at = (name: string) => new THREE.Vector3().setFromMatrixPosition(person.bones[bone(name)].matrixWorld);
  const head = new THREE.Vector3(0, 0.1, 0.02).applyMatrix4(person.bones[bone("head")].matrixWorld);
  return [["head", head, head, 0.1], ...BONES.map(([name, a, b, r]): Part => [name, at(a), at(b), r])];
};
const point = new THREE.Vector3();
const near = new THREE.Vector3();
function gap([, a, b, r]: Part, [, c, d, s]: Part): number {
  let best = Infinity;
  const way = d.clone().sub(c);
  for (let i = 0; i <= 6; i++) {
    point.lerpVectors(a, b, i / 6);
    const t = Math.min(1, Math.max(0, near.copy(point).sub(c).dot(way) / Math.max(1e-9, way.lengthSq())));
    best = Math.min(best, point.distanceTo(near.copy(c).addScaledVector(way, t)));
  }
  return best - r - s;
}

/** Enough of a canvas for the paint on the props, which nobody looks at here. */
const paper: unknown = new Proxy(() => undefined, {
  get: (_, key) => (key === "width" || key === "height" ? 64 : key === Symbol.toPrimitive ? () => 0 : key === "measureText" ? () => ({ width: 10 }) : paper),
  apply: () => paper,
  set: () => true,
});
const scene: { is?: TeamScene } = {};
beforeAll(async () => {
  vi.stubGlobal("document", { createElement: () => paper, createElementNS: () => paper });
  vi.stubGlobal("fetch", async (path: string) => new Response(readFileSync(`public${path}`)));
  scene.is = new TeamScene();
  await scene.is.load();
}, 30_000);
afterAll(() => vi.unstubAllGlobals());

it.each([2, 3, 4, 5, 6])("lets nobody reach through anybody in a team of %i", (n) => {
  const s = scene.is!;
  const ids = Array.from({ length: n }, (_, i) => `P${i}`);
  const drill = new Drill(ids, { turn: 17_000 });
  const presses: [number, Cue][] = [[4, "said"], [6, "said"], [8, "said"], [10, "said"], [24, "back"], [31, "on"], [35, "shock"]];
  drill.begin(0);
  s.cast(ids);
  let last = "";
  let push = 2;
  const touch: string[] = [];
  for (let t = 0; t < 125; t += 1 / 20) {
    // Somebody pushes all the time, apart from a second at each change and as long as the machine looks.
    if (t >= push) {
      push += 60 / 110;
      if (t % 17 > 1 && drill.look().phase !== "away") drill.push({ at: t * 1000, side: null });
    }
    drill.tick(t * 1000);
    if (presses[0]?.[0] <= t && drill.look().buttons.some((b) => b.cue === presses[0][1])) drill.press(presses.shift()![1], t * 1000);
    const now = drill.look();
    if (now.phase === "over") break;
    const key = JSON.stringify([now.jobs, now.fetch, now.pusher]);
    if (key !== last) s.play(now, !last);
    last = key;
    s.tick(1 / 20);
    const people = (s as unknown as { all: Someone[] }).all;
    const bodies = people.map(parts);
    bodies.forEach((a, i) =>
      bodies.slice(i + 1).forEach((b, k) => {
        const [one, other] = [people[i], people[i + 1 + k]];
        const most = one.walk < 1 || other.walk < 1 ? -0.05 : 0;
        for (const x of a) for (const y of b) if (gap(x, y) < most) touch.push(`${t.toFixed(1)} s: ${x[0]} of "${one.job}", ${y[0]} of "${other.job}", ${(gap(x, y) * 100).toFixed(0)} cm`);
      }),
    );
  }
  expect(presses).toEqual([]);
  expect(touch.slice(0, 8)).toEqual([]);
}, 30_000);
