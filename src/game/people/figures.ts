import * as THREE from "three";
import { BONES } from "@/stage/bones";

export const FIGURES = ["me", "bun", "man", "man-bare", "elder", "granny", "cook", "mechanic", "student", "rider", "bob", "kid"] as const;
export type FigureName = (typeof FIGURES)[number];

type Level = { count: number; index: number; min: [number, number, number]; size: number };

/** One surface in three finenesses, and the joints of the resting body. */
export type Figure = {
  name: FigureName;
  /** Three numbers for each bone. */
  rest: Float32Array;
  levels: { geometry: THREE.BufferGeometry; min: THREE.Vector3; size: number; count: number }[];
};

export async function loadFigure(name: FigureName): Promise<Figure> {
  const answer = await fetch(`/game/people/${name}.bin`);
  if (!answer.ok) throw new Error(`The figure ${name} did not load (${answer.status})`);
  const buffer = await new Response(answer.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const length = new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as { joints: number[][]; levels: Level[] };
  let at = 4 + length;
  const take = <T>(make: new (b: ArrayBuffer, o: number, n: number) => T, n: number, bytes: number) => {
    const a = new make(buffer, at, n);
    at += Math.ceil((n * bytes) / 4) * 4;
    return a;
  };
  const levels = head.levels.map((l) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(take(Uint16Array, l.count * 4, 2), 4, true));
    geometry.setAttribute("normal", new THREE.BufferAttribute(take(Int8Array, l.count * 4, 1), 4, true));
    geometry.setAttribute("skinIndex", new THREE.BufferAttribute(take(Uint8Array, l.count * 4, 1), 4));
    geometry.setAttribute("skinWeight", new THREE.BufferAttribute(take(Uint8Array, l.count * 4, 1), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(take(Uint16Array, l.index, 2), 1));
    return { geometry, min: new THREE.Vector3(...l.min), size: l.size, count: l.index / 3 };
  });
  const rest = new Float32Array(BONES.length * 3);
  head.joints.forEach((j, i) => rest.set(j, i * 3));
  return { name, rest, levels };
}
