import { readFileSync } from "node:fs";
import * as THREE from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { bone } from "@/stage/bones";
import type { Person } from "@/stage/figure";
import { type Cue, Drill } from "./drill";
import { apart, type Plate } from "./plates";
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

interface Look {
  w: number;
  h: number;
  top: number;
  foot: number;
  bottom: number;
  panel?: number;
  plate: (job: string) => { w: number; h: number };
}
/** A laptop, a phone, and a phone with nothing but long names, with the size a name plate has there. */
const SCREENS: Look[] = [
  { w: 1024, h: 640, top: 0.36, foot: 148, bottom: 88, plate: (job: string) => ({ w: job === "push" ? 84 : job === "next" ? 108 : 172, h: job === "room" || job === "fetch" ? 77 : 58 }) },
  // The panel with the call covers the upper part of a phone, and then all names have to find room below the people.
  { w: 390, h: 844, top: 0.44, foot: 170, bottom: 118, panel: 510, plate: (job: string) => ({ w: job === "push" ? 64 : job === "next" ? 80 : 95, h: job === "push" || job === "next" ? 42 : 58 }) },
  { w: 390, h: 844, top: 0.44, foot: 170, bottom: 118, panel: 510, plate: (job: string) => ({ w: 95, h: job === "push" || job === "next" ? 42 : 58 }) },
];
function names(s: TeamScene, now: ReturnType<Drill["look"]>, { w, h, top, foot, bottom, plate, panel }: Look): string[] {
  s.frame(w, h, { x: 0, y: h * top, w, h: h * (1 - top) - foot });
  const centre = s.centre(w, h);
  const plates = s.cards(w, h).map((c): Plate => ({ ...c, job: now.jobs[c.id], ...plate(now.jobs[c.id]) }));
  const faces = s.faces(w, h);
  const out = apart(plates, { w, top: h * (w < 760 ? 0.44 : 0.5), bottom: h - bottom }, panel && now.question !== null ? [{ x: w / 2, y: 0, w, h: panel }, centre] : [centre], faces);
  const on = (a: Omit<Plate, "id" | "job">, b: Omit<Plate, "id" | "job">) => Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
  return out.flatMap((p, i) => [
    ...(p.clear ? [] : [`${w}: no room for ${p.job}, ${now.fetch}, ${out.length} people`]),
    ...(faces.some((f) => on(p, f)) ? [`${w}: ${p.job} hides a face, ${now.fetch}, ${out.length} people`] : []),
    ...(on(p, centre) ? [`${w}: ${p.job} lies on the cushion, ${now.fetch}, ${out.length} people`] : []),
    ...out.slice(i + 1).flatMap((q) => (on(p, q) ? [`${w}: ${p.job} and ${q.job}, ${now.fetch}, ${out.length} people`] : [])),
  ]);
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
  let settled = 0;
  const hidden: string[] = [];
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
    settled = key === last ? settled + 1 : 0;
    last = key;
    s.tick(1 / 20);
    // Two seconds after each change: no name on the people at the cushion, on a face or on another name.
    if (settled === 40) for (const look of SCREENS) hidden.push(...names(s, now, look));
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
  expect(hidden).toEqual([]);
}, 30_000);
