import * as THREE from "three";

let made: THREE.DataTexture | null = null;

/** A small repeating picture of soft random spots in four sizes, one in each channel. */
export function noise() {
  if (made) return made;
  const n = 128;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out = new Uint8Array(n * n * 4);
  [4, 9, 21, 58].forEach((cells, channel) => {
    const grid = Array.from({ length: cells * cells }, random);
    const at = (x: number, y: number) => grid[(x % cells) + (y % cells) * cells];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x / n) * cells, v = (y / n) * cells;
        const i = Math.floor(u), j = Math.floor(v);
        const f = u - i, g = v - j;
        const a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
        const value = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
        out[(x + y * n) * 4 + channel] = value * 255;
      }
  });
  made = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.magFilter = THREE.LinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}
