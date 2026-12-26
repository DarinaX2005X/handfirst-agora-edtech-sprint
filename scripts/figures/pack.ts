/**
 * Packs a figure for the way over the network. Not one number changes: the triangles are put in an order in which
 * neighbours lie beside each other, every number is written as the step from the one before it, and equal kinds of
 * bytes lie together. That leaves little more than half of the file. `src/stage/figure.ts` undoes it.
 *
 *   npx tsx scripts/figures/pack.ts public/game/people/*.bin    packs files that were written in the old form
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer";

export type Arrays = { position: Uint16Array; normal: Int8Array; bones: Uint8Array; weights: Uint8Array; index: Uint32Array };

/** The numbers alone, still without gzip: `unfold` in `src/stage/figure.ts` reads them back. */
export async function folded(count: number, a: Arrays): Promise<Buffer> {
  await MeshoptEncoder.ready;
  const index = a.index.slice();
  const [remap] = MeshoptEncoder.reorderMesh(index, true, true);
  const moved = <T extends Uint16Array | Int8Array | Uint8Array>(from: T): T => {
    const to = from.slice() as T;
    for (let v = 0; v < count; v++) if (remap[v] !== 0xffffffff) for (let k = 0; k < 4; k++) to[remap[v] * 4 + k] = from[v * 4 + k];
    return to;
  };
  const planes: Buffer[] = [];
  const position = moved(a.position);
  for (let k = 0; k < 4; k++) {
    const low = Buffer.alloc(count);
    const high = Buffer.alloc(count);
    let last = 0;
    for (let v = 0; v < count; v++) {
      const step = ((position[v * 4 + k] - last) << 16) >> 16;
      last = position[v * 4 + k];
      const folded = ((step << 1) ^ (step >> 15)) & 0xffff;
      low[v] = folded & 255;
      high[v] = folded >> 8;
    }
    planes.push(low, high);
  }
  const bytes = (from: Int8Array | Uint8Array, steps: boolean) => {
    for (let k = 0; k < 4; k++) {
      const plane = Buffer.alloc(count);
      let last = 0;
      for (let v = 0; v < count; v++) {
        plane[v] = (from[v * 4 + k] - (steps ? last : 0)) & 255;
        last = from[v * 4 + k];
      }
      planes.push(plane);
    }
  };
  bytes(moved(a.normal), true);
  bytes(moved(a.bones), false);
  bytes(moved(a.weights), true);
  // Most corners are points that have come just before: how far back they lie is a small number.
  const three = [0, 1, 2].map(() => Buffer.alloc(index.length));
  let top = 0;
  index.forEach((x, i) => {
    const back = top - x;
    for (let b = 0; b < 3; b++) three[b][i] = (back >> (8 * b)) & 255;
    if (x >= top) top = x + 1;
  });
  return Buffer.concat([...planes, ...three]);
}

/** A whole file with one figure. */
export async function packed(header: Record<string, unknown> & { count: number }, a: Arrays): Promise<Buffer> {
  const text = Buffer.from(JSON.stringify({ ...header, index: a.index.length, planes: 1 }));
  const pad = (4 - ((text.length + 4) % 4)) % 4;
  const head = Buffer.alloc(4);
  head.writeUInt32LE(text.length + pad);
  return gzipSync(Buffer.concat([head, text, Buffer.alloc(pad, 32), await folded(header.count, a)]), { level: 9 });
}

/** Reads the old form. */
function plain(file: Buffer) {
  const raw = gunzipSync(file);
  const length = raw.readUInt32LE(0);
  const header = JSON.parse(raw.subarray(4, 4 + length).toString("utf8"));
  if (header.planes) return null;
  let at = 4 + length;
  const take = (size: number) => raw.buffer.slice(raw.byteOffset + at, raw.byteOffset + (at += size));
  const n = header.count * 4;
  const position = new Uint16Array(take(n * 2));
  const normal = new Int8Array(take(n));
  const bones = new Uint8Array(take(n));
  const weights = new Uint8Array(take(n));
  const index = Uint32Array.from(header.wide ? new Uint32Array(take(header.index * 4)) : new Uint16Array(take(header.index * 2)));
  return { header, arrays: { position, normal, bones, weights, index } };
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("scripts/figures/pack.ts"))
  for (const path of process.argv.slice(2)) {
    const file = readFileSync(path);
    const old = plain(file);
    if (!old) {
      console.log(`${path}: packed already`);
      continue;
    }
    const data = await packed(old.header, old.arrays);
    writeFileSync(path, data);
    console.log(`${path}: ${(file.length / 1024).toFixed(0)} KB, now ${(data.length / 1024).toFixed(0)} KB`);
  }
