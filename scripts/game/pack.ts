/**
 * Packs the people of the game for the way over the network: npx tsx scripts/game/pack.ts public/game/people/*.bin
 * Each of the three finenesses is written as scripts/figures/pack.ts does it, one behind the other. No number changes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { packed, type Arrays } from "../figures/pack";

export type Level = { count: number; index: number; min: number[]; size: number };
export type Head = { joints: number[][]; levels: Level[]; planes?: 1 };

const PAD = 4;
/** A file: the length of the head, the head as JSON, and then the bytes. */
export function file(head: Head, body: Buffer): Buffer {
  const text = Buffer.from(JSON.stringify(head));
  const pad = (PAD - (text.length % PAD)) % PAD;
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length + pad);
  return gzipSync(Buffer.concat([size, text, Buffer.alloc(pad, 32), body]), { level: 9 });
}

export function open(data: Buffer): { head: Head; body: Buffer } {
  const raw = gunzipSync(data), length = raw.readUInt32LE(0);
  return { head: JSON.parse(raw.subarray(4, 4 + length).toString("utf8")) as Head, body: raw.subarray(4 + length) };
}

/** The bytes of one fineness, without the head that belongs to a file of its own. */
export async function planesOf(count: number, arrays: Arrays): Promise<Buffer> {
  const raw = gunzipSync(await packed({ count }, arrays));
  return raw.subarray(4 + raw.readUInt32LE(0));
}

/** The old form: the arrays of each fineness as they are, each ending at a multiple of four bytes. */
function plain({ head, body }: { head: Head; body: Buffer }): Arrays[] {
  let at = 0;
  const take = (bytes: number) => {
    const part = body.buffer.slice(body.byteOffset + at, body.byteOffset + at + bytes) as ArrayBuffer;
    at += Math.ceil(bytes / 4) * 4;
    return part;
  };
  return head.levels.map((l) => ({
    position: new Uint16Array(take(l.count * 8)),
    normal: new Int8Array(take(l.count * 4)),
    bones: new Uint8Array(take(l.count * 4)),
    weights: new Uint8Array(take(l.count * 4)),
    index: Uint32Array.from(new Uint16Array(take(l.index * 2))),
  }));
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("scripts/game/pack.ts"))
  for (const path of process.argv.slice(2)) {
    const data = readFileSync(path), old = open(data);
    if (old.head.planes) {
      console.log(`${path}: packed already`);
      continue;
    }
    const levels = plain(old);
    const body = Buffer.concat(await Promise.all(levels.map((a, i) => planesOf(old.head.levels[i].count, a))));
    const now = file({ ...old.head, planes: 1 }, body);
    writeFileSync(path, now);
    console.log(`${path}: ${(data.length / 1024).toFixed(0)} KB, now ${(now.length / 1024).toFixed(0)} KB`);
  }
