import * as THREE from "three";
import { BONES, PARENTS } from "./bones";
import { FIGURES } from "./figures.version";

type Header = {
  count: number;
  index: number;
  wide: boolean;
  min: [number, number, number];
  size: number;
  joints: [number, number, number][];
  /** Written by `scripts/figures/pack.ts`. Without it the numbers lie there as they are. */
  planes?: 1;
};

export type FigureData = { geometry: THREE.BufferGeometry; joints: THREE.Vector3[] };

const loaded = new Map<string, Promise<FigureData>>();

/** Loads a figure once; several people on stage may share its surface. */
export function loadFigure(name: string, base = "/figures/"): Promise<FigureData> {
  const known = loaded.get(name);
  if (known) return known;
  const wait = fetch(`${base}${name}.bin?v=${FIGURES}`)
    .then((r) => {
      if (!r.ok) throw new Error(`The figure ${name} did not load (${r.status})`);
      // The files are stored packed, whatever the server does.
      return new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    })
    .then(readFigure);
  wait.catch(() => loaded.delete(name));
  loaded.set(name, wait);
  return wait;
}

type Arrays = { packed: Uint16Array; normals: Int8Array; bones: Uint8Array; weights: Uint8Array; index: Uint16Array | Uint32Array };

function flat(buffer: ArrayBuffer, at: number, head: Header): Arrays {
  const n = head.count * 4;
  return {
    packed: new Uint16Array(buffer, at, n),
    normals: new Int8Array(buffer, at + n * 2, n),
    bones: new Uint8Array(buffer, at + n * 3, n),
    weights: new Uint8Array(buffer, at + n * 4, n),
    index: head.wide ? new Uint32Array(buffer, at + n * 5, head.index) : new Uint16Array(buffer, at + n * 5, head.index),
  };
}

/**
 * Undoes what `scripts/figures/pack.ts` has done: every number was written as the step from the one before it.
 * `length` is how many bytes that were, so that something else can follow behind them.
 */
export function unfold(buffer: ArrayBuffer, start: number, { count, index: corners }: Pick<Header, "count" | "index">): Arrays & { length: number } {
  const bytes = new Uint8Array(buffer, start);
  let at = 0;
  const packed = new Uint16Array(count * 4);
  for (let k = 0; k < 4; k++, at += count * 2) {
    let last = 0;
    for (let v = 0; v < count; v++) {
      const folded = bytes[at + v] | (bytes[at + count + v] << 8);
      packed[v * 4 + k] = last = (last + ((folded >> 1) ^ -(folded & 1))) & 0xffff;
    }
  }
  const four = (steps: boolean) => {
    const to = new Uint8Array(count * 4);
    for (let k = 0; k < 4; k++, at += count) {
      let last = 0;
      for (let v = 0; v < count; v++) to[v * 4 + k] = last = (bytes[at + v] + (steps ? last : 0)) & 255;
    }
    return to;
  };
  const normals = new Int8Array(four(true).buffer);
  const bones = four(false);
  const weights = four(true);
  const index = count < 65536 ? new Uint16Array(corners) : new Uint32Array(corners);
  let top = 0;
  for (let i = 0; i < corners; i++) {
    const back = bytes[at + i] | (bytes[at + corners + i] << 8) | (bytes[at + corners * 2 + i] << 16);
    index[i] = top - back;
    if (index[i] >= top) top = index[i] + 1;
  }
  return { packed, normals, bones, weights, index, length: at + corners * 3 };
}

export function readFigure(buffer: ArrayBuffer): FigureData {
  const length = new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as Header;
  const at = 4 + length;
  const { packed, normals, bones, weights, index } = head.planes ? unfold(buffer, at, head) : flat(buffer, at, head);

  const position = new Float32Array(head.count * 3);
  const extra = new Float32Array(head.count * 2);
  const scale = head.size / 65535;
  for (let v = 0; v < head.count; v++) {
    for (let a = 0; a < 3; a++) position[v * 3 + a] = head.min[a] + packed[v * 4 + a] * scale;
    extra[v * 2] = packed[v * 4 + 3];
    extra[v * 2 + 1] = normals[v * 4 + 3] / 127;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 4, true));
  geometry.setAttribute("extra", new THREE.BufferAttribute(extra, 2));
  geometry.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4));
  geometry.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4, true));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return { geometry, joints: head.joints.map((j) => new THREE.Vector3(...j)) };
}

/** One person on stage: the shared surface with a skeleton of its own. */
export class Person {
  readonly mesh: THREE.SkinnedMesh;
  readonly bones: THREE.Bone[];
  readonly rest: THREE.Vector3[];

  constructor(data: FigureData, material: THREE.Material) {
    this.rest = data.joints;
    this.bones = BONES.map((name) => {
      const b = new THREE.Bone();
      b.name = name;
      return b;
    });
    this.bones.forEach((b, i) => {
      const parent = PARENTS[i];
      if (parent < 0) b.position.copy(data.joints[i]);
      else {
        b.position.copy(data.joints[i]).sub(data.joints[parent]);
        this.bones[parent].add(b);
      }
    });
    this.mesh = new THREE.SkinnedMesh(data.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.add(this.bones[0]);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones));
  }
}
