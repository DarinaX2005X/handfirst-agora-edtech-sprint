import * as THREE from "three";

export interface Letter {
  char: string;
  /** Middle of the letter along the word, in heights of a capital. */
  x: number;
  width: number;
  geometry: THREE.BufferGeometry;
}

interface Entry {
  char: string;
  x: number;
  width: number;
  vertices: number;
  indices: number;
  at: number;
}

/** The name as meshes. A letter stands on y = 0, is 1 high and centred on its own x and z. */
export async function loadLetters(base = "/site/name"): Promise<{ length: number; letters: Letter[] }> {
  const [meta, blob] = await Promise.all([
    fetch(`${base}.json`).then((r) => r.json() as Promise<{ scale: number; length: number; letters: Entry[] }>),
    fetch(`${base}.bin`).then((r) => r.arrayBuffer()),
  ]);
  return {
    length: meta.length,
    letters: meta.letters.map((e) => {
      const g = new THREE.BufferGeometry();
      const packed = new Int16Array(blob, e.at, e.vertices * 3);
      const position = new Float32Array(packed.length);
      for (let i = 0; i < packed.length; i++) position[i] = packed[i] / meta.scale;
      let at = e.at + e.vertices * 6;
      const normal = new Int8Array(blob, at, e.vertices * 4);
      at += e.vertices * 4;
      if (at % 2) at++;
      g.setAttribute("position", new THREE.BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(normal, 4), 3, 0, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(blob, at, e.indices), 1));
      return { char: e.char, x: e.x, width: e.width, geometry: g };
    }),
  };
}
