/** Builds everybody who appears in the game: npx tsx scripts/game/people.ts [name] */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { bone, BONES, MATERIALS } from "../../src/stage/bones";
import { mesh, normalAt, type Field, type V3 } from "../figures/sdf";
import { person, type Part, type Spec } from "./person";

const PEOPLE: Spec[] = [
  { name: "me", shoulder: 0.156, chest: 0.94, waist: 0.92, hip: 1.02, limb: 0.94, jaw: 0.92, bust: true, hair: "none", sleeve: 0.68, legs: "trousers", shoes: "sneaker", headless: true },
  { name: "bun", shoulder: 0.152, chest: 0.92, waist: 0.9, hip: 1.02, limb: 0.92, jaw: 0.9, cheek: 1.02, chin: 0.95, bust: true, hair: "bun", sleeve: 0.62, legs: "trousers", shoes: "sneaker" },
  { name: "man", shoulder: 0.178, chest: 1.08, waist: 1.12, belly: 0.25, hip: 1.0, limb: 1.08, jaw: 1.12, chin: 1.08, nose: 1.1, hair: "short", brow: 1.25, sleeve: 0.72, legs: "trousers", shoes: "sneaker", collar: "shirt" },
  { name: "man-bare", shoulder: 0.178, chest: 1.08, waist: 1.12, belly: 0.25, hip: 1.0, limb: 1.08, jaw: 1.12, chin: 1.08, nose: 1.1, hair: "short", brow: 1.25, sleeve: 0.72, legs: "trousers", shoes: "sneaker", bare: true },
  { name: "elder", shoulder: 0.168, chest: 0.98, waist: 0.98, hip: 0.96, limb: 0.95, jaw: 0.98, chin: 1.16, lips: 0.7, cheek: 0.86, nose: 1.16, hair: "bald", brow: 1.3, sleeve: 1.72, legs: "wide", shoes: "sandal", collar: "shirt" },
  { name: "granny", shoulder: 0.15, chest: 1.0, waist: 1.12, belly: 0.35, hip: 1.1, limb: 0.98, jaw: 1.02, chin: 0.92, lips: 0.75, cheek: 1.06, nose: 1.08, bust: true, hair: "low-bun", brow: 0.75, sleeve: 0.95, legs: "wide", shoes: "sandal" },
  { name: "cook", shoulder: 0.155, chest: 1.0, waist: 1.05, belly: 0.2, hip: 1.12, limb: 1.0, jaw: 1.04, chin: 0.96, lips: 1.15, cheek: 1.1, bust: true, hair: "tail", sleeve: 0.62, legs: "trousers", shoes: "sandal", apron: true },
  { name: "mechanic", shoulder: 0.18, chest: 1.12, waist: 1.02, hip: 0.98, limb: 1.16, jaw: 1.16, chin: 1.12, nose: 1.12, hair: "crop", moustache: true, brow: 1.4, sleeve: 0.15, legs: "shorts", shoes: "sandal" },
  { name: "student", shoulder: 0.147, chest: 0.88, waist: 0.86, hip: 0.96, limb: 0.88, jaw: 0.86, chin: 0.95, cheek: 1.04, nose: 0.92, bust: true, hair: "long", brow: 0.85, sleeve: 0.6, legs: "skirt", shoes: "sneaker", collar: "shirt" },
  { name: "rider", shoulder: 0.172, chest: 1.02, waist: 0.98, hip: 0.97, limb: 1.04, jaw: 0.98, chin: 1.1, lips: 0.9, hair: "short", brow: 1.1, sleeve: 1.76, legs: "trousers", shoes: "sneaker", collar: "shirt" },
  { name: "bob", shoulder: 0.15, chest: 0.94, waist: 0.95, hip: 1.05, limb: 0.94, jaw: 0.94, chin: 0.9, lips: 1.1, cheek: 1.02, bust: true, hair: "bob", sleeve: 1.74, legs: "trousers", shoes: "sneaker", collar: "shirt" },
  { name: "kid", shoulder: 0.142, chest: 0.88, waist: 0.98, belly: 0.15, hip: 0.94, limb: 0.94, jaw: 0.94, chin: 0.82, lips: 0.85, cheek: 1.16, nose: 0.86, hair: "bowl", brow: 0.8, sleeve: 0.8, legs: "shorts", shoes: "sandal" },
];

/** Triangles of a whole person for near, for some steps away, and for shadows, puddles and the far side. */
const LEVELS = [15000, 4200, 1300];

const out = path.resolve(import.meta.dirname, "../../public/game/people");
mkdirSync(out, { recursive: true });
const mirrors = new WeakSet<Part>();
await MeshoptSimplifier.ready;

const only = process.argv[2];
for (const spec of PEOPLE) if (!only || only.split(",").includes(spec.name)) build(spec);

type Raw = { part: Part; src: Float32Array; indices: Uint32Array; weight: number };

function build(spec: Spec) {
  const started = Date.now();
  const { joint, parts } = person(spec);
  const all: Part[] = parts.flatMap((p) => (isLeft(p) ? [p, mirror(p)] : [p]));
  const fields = all.map((p) => {
    const f: Field = p.unplace ? (x, y, z) => p.field(...p.unplace!([x, y, z])) : p.field;
    const [lo, hi] = bodyBox(p);
    return (x: number, y: number, z: number) => {
      const away = Math.hypot(Math.max(lo[0] - x, 0, x - hi[0]), Math.max(lo[1] - y, 0, y - hi[1]), Math.max(lo[2] - z, 0, z - hi[2]));
      return away > 0.02 ? away : f(x, y, z);
    };
  });
  const whole: Field = (x, y, z) => {
    let d = 1e3;
    for (const f of fields) d = Math.min(d, f(x, y, z));
    return d;
  };
  const known = new Map<Field, ReturnType<typeof mesh>>();
  const raws: Raw[] = [];
  for (const p of all) {
    // The right side is the mirrored left one, so its surface is made only once.
    const m = known.get(p.field) ?? mesh(p.field, p.box, p.step);
    known.set(p.field, m);
    if (!m.indices.length) {
      console.warn(`${spec.name}: an empty ${p.material} surface`);
      continue;
    }
    const src = new Float32Array(m.positions);
    const indices = new Uint32Array(m.indices);
    raws.push({ part: p, src, indices, weight: area(src, indices) ** 0.62 * p.keep });
  }
  const sum = raws.reduce((s, r) => s + r.weight, 0);
  const levels = LEVELS.map((budget, level) => {
    // Small things of the face are not worth their triangles from afar.
    const list = level === 2 ? raws.filter((r) => !["iris", "lips", "mouth", "eye"].includes(r.part.material)) : raws;
    return surface(list, budget, sum, level, whole);
  });

  const head: Record<string, unknown> = { joints: BONES.map((n) => joint[n].map((v) => +v.toFixed(5))), levels: [] as unknown[] };
  const blocks: Buffer[] = [];
  for (const s of levels) {
    (head.levels as unknown[]).push({ count: s.count, index: s.index.length, min: s.min, size: s.size });
    for (const a of [s.P, s.N, s.I, s.W, s.index]) {
      blocks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
      const over = a.byteLength % 4;
      if (over) blocks.push(Buffer.alloc(4 - over));
    }
  }
  const text = Buffer.from(JSON.stringify(head));
  const pad = (4 - (text.length % 4)) % 4;
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length + pad);
  const data = gzipSync(Buffer.concat([size, text, Buffer.alloc(pad, 32), ...blocks]), { level: 9 });
  writeFileSync(path.join(out, `${spec.name}.bin`), data);
  console.log(`${spec.name}: ${levels.map((s) => `${s.index.length / 3}`).join(" / ")} triangles, ${(data.length / 1024).toFixed(0)} KB, ${Date.now() - started} ms`);
}

function area(p: Float32Array, idx: Uint32Array) {
  let a = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [i, j, k] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const u = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
    const v = [p[k] - p[i], p[k + 1] - p[i + 1], p[k + 2] - p[i + 2]];
    a += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return a;
}

function surface(raws: Raw[], budget: number, sum: number, level: number, whole: Field) {
  const pos: number[] = [];
  const nor: number[] = [];
  const shade: number[] = [];
  const mat: number[] = [];
  const skinI: number[] = [];
  const skinW: number[] = [];
  const index: number[] = [];
  for (const { part: p, src, indices, weight } of raws) {
    const share = Math.max(level === 2 ? 8 : 20, Math.floor((budget * weight) / sum));
    const [kept] = MeshoptSimplifier.simplify(indices, src, 3, Math.min(indices.length, share * 3), level === 2 ? 0.2 : 0.05, []);
    const seen = new Map<number, number>();
    const flip = mirrors.has(p);
    const place = p.place ?? ((v: V3) => v);
    const point = (v: number) => {
      const known = seen.get(v);
      if (known !== undefined) return known;
      const local: V3 = [src[v * 3], src[v * 3 + 1], src[v * 3 + 2]];
      let n = normalAt(p.field, ...local, level === 0 ? 0.0012 : 0.004);
      if (p.round) {
        const c = p.round.at;
        const o: V3 = [local[0] - c[0], local[1] - c[1], local[2] - c[2]];
        const l = Math.hypot(...o) || 1;
        // The nose keeps its own form, or the face would lose its middle.
        const nose = Math.exp(-(((local[0] / 0.017) ** 2 + ((local[1] - 1.553) / 0.03) ** 2)));
        const share = local[1] > 1.46 ? p.round.share * (1 - 0.8 * nose) : 0;
        n = [n[0] + ((o[0] / l) - n[0]) * share, n[1] + ((o[1] / l) - n[1]) * share, n[2] + ((o[2] / l) - n[2]) * share];
        const m = Math.hypot(...n) || 1;
        n = [n[0] / m, n[1] / m, n[2] / m];
      }
      const world = place(local);
      const tip = place([local[0] + n[0], local[1] + n[1], local[2] + n[2]]);
      const nw: V3 = [tip[0] - world[0], tip[1] - world[1], tip[2] - world[2]];
      let ao = 0;
      let total = 0;
      for (const [d, w] of [[0.008, 1], [0.02, 0.8], [0.045, 0.6], [0.09, 0.4]] as const) {
        const e = whole(world[0] + nw[0] * d, world[1] + nw[1] * d, world[2] + nw[2] * d);
        ao += w * Math.min(1, Math.max(0, e / d));
        total += w;
      }
      const id = pos.length / 3;
      pos.push(...world);
      nor.push(...nw);
      shade.push(ao / total);
      mat.push(MATERIALS.indexOf(p.material));
      const near = p.prims.map((q) => ({ b: q.bone, d: q.f(...local) })).sort((a, b) => a.d - b.d);
      const weights = new Map<number, number>();
      for (const q of near) {
        const w = Math.exp(-(q.d - near[0].d) / p.soft);
        if (w > 0.02) weights.set(q.b, (weights.get(q.b) ?? 0) + w);
      }
      const four = [...weights].sort((a, b) => b[1] - a[1]).slice(0, level ? 2 : 4);
      const w = four.reduce((s, [, x]) => s + x, 0);
      for (let i = 0; i < 4; i++) {
        skinI.push(four[i]?.[0] ?? 0);
        skinW.push((four[i]?.[1] ?? 0) / w);
      }
      seen.set(v, id);
      return id;
    };
    for (let t = 0; t < kept.length; t += 3) {
      const [a, b, c] = [point(kept[t]), point(kept[t + 1]), point(kept[t + 2])];
      if (flip) index.push(a, c, b);
      else index.push(a, b, c);
    }
  }
  const count = pos.length / 3;
  const min: V3 = [Infinity, Infinity, Infinity];
  const max: V3 = [-Infinity, -Infinity, -Infinity];
  pos.forEach((v, i) => {
    min[i % 3] = Math.min(min[i % 3], v);
    max[i % 3] = Math.max(max[i % 3], v);
  });
  const size = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const P = new Uint16Array(count * 4);
  const N = new Int8Array(count * 4);
  const I = new Uint8Array(count * 4);
  const W = new Uint8Array(count * 4);
  for (let v = 0; v < count; v++) {
    for (let a = 0; a < 3; a++) {
      P[v * 4 + a] = Math.round(((pos[v * 3 + a] - min[a]) / size) * 65535);
      N[v * 4 + a] = Math.round(nor[v * 3 + a] * 127);
    }
    P[v * 4 + 3] = mat[v];
    N[v * 4 + 3] = Math.round(shade[v] * 127);
    let rest = 255;
    for (let a = 3; a >= 0; a--) {
      I[v * 4 + a] = skinI[v * 4 + a];
      const w = a === 0 ? rest : Math.round(skinW[v * 4 + a] * 255);
      W[v * 4 + a] = w;
      rest -= w;
    }
  }
  return { count, P, N, I, W, index: new Uint16Array(index), min, size };
}

function isLeft(p: Part) {
  return !!p.place || p.prims.every((q) => BONES[q.bone].endsWith("L"));
}
function mirror(p: Part): Part {
  const place = p.place ?? ((v: V3) => v);
  const unplace = p.unplace ?? ((v: V3) => v);
  const flip = ([x, y, z]: V3): V3 => [-x, y, z];
  const copy: Part = {
    ...p,
    place: (v) => flip(place(v)),
    unplace: (v) => unplace(flip(v)),
    prims: p.prims.map((q) => ({ f: q.f, bone: bone(`${BONES[q.bone].slice(0, -1)}R`) })),
  };
  mirrors.add(copy);
  return copy;
}
function bodyBox(p: Part): [V3, V3] {
  const place = p.place ?? ((v: V3) => v);
  const lo: V3 = [Infinity, Infinity, Infinity];
  const hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (let c = 0; c < 8; c++) {
    const v = place([0, 1, 2].map((a) => ((c >> a) & 1 ? p.box.max[a] : p.box.min[a])) as V3);
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], v[a]);
      hi[a] = Math.max(hi[a], v[a]);
    }
  }
  return [lo, hi];
}
