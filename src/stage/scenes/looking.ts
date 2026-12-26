import { readFileSync } from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { ROOMS } from "@/lesson/rooms";
import type { LessonId } from "@/lessons/types";
import { bone } from "../bones";
import type { Person } from "../figure";
import { type Body, bodies, Eye, type Sight } from "../seen";
import type { Look, Point } from "./must-see";
import type { LessonScene } from "./room";

/** Lets the rooms of the lessons be built without a browser: the figures come from the folder, and nothing is painted on canvases. */
export function withoutBrowser() {
  const nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === "width" || k === "height" ? 256 : nothing), apply: () => nothing, set: () => true });
  const g = globalThis as Record<string, unknown>;
  g.document = { createElement: () => ({ width: 256, height: 256, style: {}, getContext: () => nothing }), fonts: { load: async () => [] } };
  g.fetch = async (address: string) => new Response(readFileSync(path.join(process.cwd(), "public", address.split("?")[0])));
  Object.defineProperty(g, "navigator", { value: { vibrate: () => true }, configurable: true });
}

/** The picture beside the words at 1024 by 640, and above them on a phone of 390 by 844, with what covers its edges. */
export const SIZES = {
  laptop: () => ({ w: 659, h: 496, left: 30, bottom: 0 }),
  phone: (picture: string) => ({ w: 390, h: /speed$/.test(picture) ? 253 : /breaths$/.test(picture) ? 287 : 338, left: 0, bottom: 26 }),
};

type Any = Record<string, unknown>;
const rooms = new Map<string, Promise<LessonScene>>();
export function roomOf(id: string): Promise<LessonScene> {
  let r = rooms.get(id);
  if (!r) rooms.set(id, (r = ROOMS[id as LessonId]!().then(async (s) => (await s.load(), s))));
  return r;
}

/** Brings a room into the state in which the learner looks at it. */
export function bring(room: LessonScene, look: Look) {
  const run = (t: number) => {
    for (let left = t; left > 1e-6; left -= 1 / 30) room.tick(Math.min(1 / 30, left));
  };
  room.show(look.picture, true);
  run(0.9);
  for (const [name, value] of look.after ?? []) {
    // The hand is brought to the right place, the way the learner does it.
    if (name === "to-place") {
      for (let i = 0; i < 9; i++) {
        const { along, across } = room.off!();
        const picture = room as unknown as { to?(a: number, s: number): void; spot?: Any };
        if (picture.to) picture.to(0, 0);
        else room.move!(-along / 50, -across / 50);
      }
    } else {
      const act = (room as unknown as Record<string, (v?: unknown) => void>)[name];
      act.call(room, value);
      if (look.after!.length > 1) run(0.5);
    }
  }
  run(look.wait ?? 1.5);
}

const get = (room: object, way: string) => way.split(".").reduce<unknown>((o, k) => (o as Any)[k], room);

function person(room: object, who: string): Person {
  if (who === "baby" && "babies" in room) return (room.babies as { person: Person }[]).find((b) => b.person.mesh.visible)!.person;
  const o = get(room, who) as { person?: Person };
  if (!o) throw new Error(`nobody is called ${who}`);
  return o.person ?? (o as Person);
}

/** Where a point is in the room now. */
export function where(room: object, p: Point): THREE.Vector3 {
  if ("thing" in p) return (get(room, p.thing) as THREE.Object3D).localToWorld(new THREE.Vector3(...(p.at ?? [0, 0, 0])));
  const him = person(room, p.who);
  if ("on" in p) return him.bones[bone(p.on)].localToWorld(new THREE.Vector3(...p.at).sub(him.rest[bone(p.on)]));
  const s = p.hand === "L" ? 1 : -1;
  const along = new THREE.Vector3(s * Math.SQRT1_2, -Math.SQRT1_2, 0);
  const back = new THREE.Vector3(s * Math.SQRT1_2, Math.SQRT1_2, 0);
  if (p.part === "index") return him.bones[bone(`index2${p.hand}`)].localToWorld(along.multiplyScalar(0.018));
  if (p.part === "thumb") return him.bones[bone(`thumb2${p.hand}`)].localToWorld(along.multiplyScalar(0.012));
  const [a, b] = p.part === "heel" ? [0.022, -0.018] : p.part === "palm" ? [0.066, -0.018] : [0.055, 0.016];
  return him.bones[bone(`hand${p.hand}`)].localToWorld(along.multiplyScalar(a).addScaledVector(back, b));
}

/** The names of the people and things of a room, for a message that says what stands in the way. */
export function named(room: object) {
  const known = new Map<THREE.Object3D, string>();
  for (const [key, value] of Object.entries(room)) {
    const each = Array.isArray(value) ? value.map((v, i) => [`${key} ${i}`, v] as const) : [[key, value] as const];
    for (const [name, v] of each) {
      const o = v instanceof THREE.Object3D ? v : ((v as { person?: Person })?.person?.mesh ?? (v as Person)?.mesh);
      if (o instanceof THREE.Object3D && o !== (room as LessonScene).scene) known.set(o, name);
    }
  }
  return (o: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (known.has(p)) return known.get(p)!;
    return "a thing of the room";
  };
}

export const stand = (room: LessonScene): Body[] => bodies(room.scene, named(room));

/** What of a look can be seen at one size. */
export function through(room: LessonScene, look: Look, all: Body[], size: keyof typeof SIZES, camera = room.camera): (Sight & { name: string })[] {
  const { w, h, left, bottom } = SIZES[size](look.picture);
  const eye = new Eye(all, camera, w, h);
  return look.see.map((p) => ({ name: p.name, ...eye.look(where(room, p), p.slack, { left, bottom, all: 6 }, p.wide) }));
}
