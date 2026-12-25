/** Turns the described bodies into compact files the browser can load: npm run figures */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { bone, BONES, MATERIALS } from "../../src/stage/bones";
import { figure, type Build, type Part } from "./body";
import { ORGANS } from "./organs";
import { mesh, normalAt, type Field, type V3 } from "./sdf";

const FIGURES: Build[] = [
  { name: "lan", shoulder: 0.152, chest: 0.92, waist: 0.9, hip: 1.02, limb: 0.92, jaw: 0.92, bust: true, hair: "bun", eyes: "open", mouth: 0.12, sleeve: 0.62 },
  { name: "minh", shoulder: 0.178, chest: 1.08, waist: 1.14, hip: 1.0, limb: 1.08, jaw: 1.08, bust: false, hair: "short", eyes: "closed", mouth: 0.2, sleeve: 0.66 },
  { name: "minh-bare", shoulder: 0.178, chest: 1.08, waist: 1.14, hip: 1.0, limb: 1.08, jaw: 1.08, bust: false, hair: "short", eyes: "closed", mouth: 0.2, sleeve: 0.66, bare: true },
  { name: "nam", shoulder: 0.172, chest: 1.02, waist: 1.0, hip: 0.98, limb: 1.03, jaw: 1.02, bust: false, hair: "grey", eyes: "open", mouth: 0.3, sleeve: 0.7 },
  { name: "mai", shoulder: 0.15, chest: 0.94, waist: 0.95, hip: 1.05, limb: 0.94, jaw: 0.95, bust: true, hair: "bob", eyes: "open", mouth: 0.45, sleeve: 0.45 },
];

const out = path.resolve(import.meta.dirname, "../../public/figures");
mkdirSync(out, { recursive: true });
const mirrors = new WeakSet<Part>();
await MeshoptSimplifier.ready;

const only = process.argv[2];
for (const spec of FIGURES)
  if (!only || only === spec.name) {
    const { joint, parts } = figure(spec);
    build(spec.name, joint, parts.flatMap((p) => (isLeft(p) ? [p, mirror(p)] : [p])));
  }
for (const [name, parts] of Object.entries(ORGANS)) if (!only || only === name) build(name, {}, parts);

// Browsers keep the figures for good; a changed figure gets a new address.
const mark = createHash("sha1");
for (const file of readdirSync(out).sort()) mark.update(readFileSync(path.join(out, file)));
writeFileSync(
  path.resolve(import.meta.dirname, "../../src/stage/figures.version.ts"),
  `/** Written by scripts/figures/build.ts. */\nexport const FIGURES = "${mark.digest("hex").slice(0, 10)}";\n`,
);

function build(name: string, joint: Record<string, V3>, mirrored: Part[]) {
  const started = Date.now();

  // The whole resting body, used to find out how much sky every point sees.
  const fields = mirrored.map((p) => {
    const f = inBody(p);
    const [lo, hi] = bodyBox(p);
    return (x: number, y: number, z: number) => {
      const away = Math.hypot(
        Math.max(lo[0] - x, 0, x - hi[0]),
        Math.max(lo[1] - y, 0, y - hi[1]),
        Math.max(lo[2] - z, 0, z - hi[2]),
      );
      return away > 0.02 ? away : f(x, y, z);
    };
  });
  const all: Field = (x, y, z) => {
    let d = 1e3;
    for (const f of fields) d = Math.min(d, f(x, y, z));
    return d;
  };

  const pos: number[] = [];
  const nor: number[] = [];
  const shade: number[] = [];
  const mat: number[] = [];
  const skinI: number[] = [];
  const skinW: number[] = [];
  const index: number[] = [];

  for (const p of mirrored) {
    const t0 = Date.now();
    const raw = mesh(p.field, p.box, p.step);
    const t1 = Date.now();
    if (!raw.indices.length) {
      console.warn(`${name}: an empty ${p.material} surface`);
      continue;
    }
    const src = new Float32Array(raw.positions);
    const target = Math.floor((raw.indices.length * p.keep * 0.28) / 3) * 3;
    const [kept] = MeshoptSimplifier.simplify(new Uint32Array(raw.indices), src, 3, target, 0.02, []);
    const t2 = Date.now();
    if (process.env.VERBOSE) console.log(p.material, raw.positions.length / 3, 'mesh', t1 - t0, 'simplify', t2 - t1);
    const seen = new Map<number, number>();
    const flip = isMirror(p);
    const place = p.place ?? ((v: V3) => v);
    for (let t = 0; t < kept.length; t += 3) {
      const tri = [kept[t], kept[t + 1], kept[t + 2]].map((v) => {
        const known = seen.get(v);
        if (known !== undefined) return known;
        const local: V3 = [src[v * 3], src[v * 3 + 1], src[v * 3 + 2]];
        const n = normalAt(p.field, ...local);
        const world = place(local);
        const tipW = place([local[0] + n[0], local[1] + n[1], local[2] + n[2]]);
        const nw: V3 = [tipW[0] - world[0], tipW[1] - world[1], tipW[2] - world[2]];
        let ao = 0;
        let sum = 0;
        for (const [d, w] of [[0.008, 1], [0.02, 0.8], [0.045, 0.6], [0.09, 0.4]] as const) {
          const e = all(world[0] + nw[0] * d, world[1] + nw[1] * d, world[2] + nw[2] * d);
          ao += w * Math.min(1, Math.max(0, e / d));
          sum += w;
        }
        const id = pos.length / 3;
        pos.push(...world);
        nor.push(...nw);
        shade.push(ao / sum);
        mat.push(MATERIALS.indexOf(p.material));
        const best = p.prims
          .map((q) => ({ b: q.bone, d: q.f(...local) }))
          .sort((a, b) => a.d - b.d);
        const weights = new Map<number, number>();
        for (const q of best) {
          const w = Math.exp(-(q.d - best[0].d) / p.soft);
          if (w > 0.02) weights.set(q.b, (weights.get(q.b) ?? 0) + w);
        }
        const four = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
        const total = four.reduce((s, [, w]) => s + w, 0);
        for (let i = 0; i < 4; i++) {
          skinI.push(four[i]?.[0] ?? 0);
          skinW.push((four[i]?.[1] ?? 0) / total);
        }
        seen.set(v, id);
        return id;
      });
      if (flip) index.push(tri[0], tri[2], tri[1]);
      else index.push(...tri);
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
  const X = count < 65536 ? new Uint16Array(index) : new Uint32Array(index);
  const header = Buffer.from(
    JSON.stringify({ count, index: index.length, wide: count >= 65536, min, size, joints: BONES.map((n) => (joint[n] ?? [0, 0, 0]).map((v) => +v.toFixed(5))) }),
  );
  const pad = (4 - ((header.length + 4) % 4)) % 4;
  const head = Buffer.alloc(4);
  head.writeUInt32LE(header.length + pad);
  const file = path.join(out, `${name}.bin`);
  const data = gzipSync(
    Buffer.concat([
    head,
    header,
    Buffer.alloc(pad, 32),
    ...[P, N, I, W, X].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)),
    ]),
    { level: 9 },
  );
  writeFileSync(file, data);
  console.log(`${name}: ${count} points, ${index.length / 3} triangles, ${(data.length / 1024).toFixed(0)} KB, ${Date.now() - started} ms`);
}

function isLeft(p: Part) {
  return !!p.place || p.prims.every((q) => BONES[q.bone].endsWith("L"));
}

function isMirror(p: Part) {
  return mirrors.has(p);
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
function inBody(p: Part): Field {
  if (!p.unplace) return p.field;
  const un = p.unplace;
  return (x, y, z) => p.field(...un([x, y, z]));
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
