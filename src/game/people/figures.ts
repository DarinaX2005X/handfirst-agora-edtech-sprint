import * as THREE from "three";
import { BONES } from "@/stage/bones";
import { unfold } from "@/stage/figure";
import { FIGURES, type FigureName } from "./names";

export { FIGURES, type FigureName };

type Level = { count: number; index: number; min: [number, number, number]; size: number };

/** One surface in three finenesses, and the joints of the resting body. */
export type Figure = {
  name: FigureName;
  /** Three numbers for each bone. */
  rest: Float32Array;
  levels: { geometry: THREE.BufferGeometry; min: THREE.Vector3; size: number; count: number }[];
};

export async function loadFigure(name: FigureName): Promise<Figure> {
  const answer = await fetch(`/game/figures/${name}.bin`);
  if (!answer.ok) throw new Error(`The figure ${name} did not load (${answer.status})`);
  const buffer = await new Response(answer.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const length = new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as { joints: number[][]; levels: Level[] };
  let at = 4 + length;
  const levels = head.levels.map((l) => {
    // Written by scripts/game/pack.ts, one fineness behind the other.
    const { packed, normals, bones, weights, index, length: bytes } = unfold(buffer, at, l);
    at += bytes;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(packed, 4, true));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 4, true));
    geometry.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4));
    geometry.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    return { geometry, min: new THREE.Vector3(...l.min), size: l.size, count: l.index / 3 };
  });
  const rest = new Float32Array(BONES.length * 3);
  head.joints.forEach((j, i) => rest.set(j, i * 3));
  return { name, rest, levels };
}
