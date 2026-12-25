/** Small signed-distance toolkit: shapes are functions of a point, bodies are smooth unions of them. */

export type V3 = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;
/** A shape that belongs to a bone, so the finished surface knows what moves it. */
export type Prim = { f: Field; bone: number };

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const smin = (a: number, b: number, k: number) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

export const sphere =
  (c: V3, r: number): Field =>
  (x, y, z) =>
    Math.hypot(x - c[0], y - c[1], z - c[2]) - r;

/** Ellipsoid, optionally turned about the x, then y, then z axis (radians). */
export const ellipsoid = (c: V3, r: V3, rot: V3 = [0, 0, 0]): Field => {
  const m = inverseRotation(rot);
  return (x, y, z) => {
    const px = x - c[0];
    const py = y - c[1];
    const pz = z - c[2];
    const qx = m[0] * px + m[1] * py + m[2] * pz;
    const qy = m[3] * px + m[4] * py + m[5] * pz;
    const qz = m[6] * px + m[7] * py + m[8] * pz;
    const k0 = Math.hypot(qx / r[0], qy / r[1], qz / r[2]);
    if (k0 < 1e-6) return -Math.min(r[0], r[1], r[2]);
    const k1 = Math.hypot(qx / (r[0] * r[0]), qy / (r[1] * r[1]), qz / (r[2] * r[2]));
    return (k0 * (k0 - 1)) / k1;
  };
};

export const roundBox = (c: V3, half: V3, r: number, rot: V3 = [0, 0, 0]): Field => {
  const m = inverseRotation(rot);
  return (x, y, z) => {
    const px = x - c[0];
    const py = y - c[1];
    const pz = z - c[2];
    const qx = Math.abs(m[0] * px + m[1] * py + m[2] * pz) - half[0] + r;
    const qy = Math.abs(m[3] * px + m[4] * py + m[5] * pz) - half[1] + r;
    const qz = Math.abs(m[6] * px + m[7] * py + m[8] * pz) - half[2] + r;
    return (
      Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
      Math.min(Math.max(qx, qy, qz), 0) -
      r
    );
  };
};

/** Capsule whose radius changes from one end to the other. */
export const cone = (a: V3, b: V3, r1: number, r2: number): Field => {
  const ba = sub(b, a);
  const l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2];
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0];
    const py = y - a[1];
    const pz = z - a[2];
    const yy = px * ba[0] + py * ba[1] + pz * ba[2];
    const zz = yy - l2;
    const vx = px * l2 - ba[0] * yy;
    const vy = py * l2 - ba[1] * yy;
    const vz = pz * l2 - ba[2] * yy;
    const x2 = vx * vx + vy * vy + vz * vz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
};

/** A chain of capsules through points with a radius at each. */
export const chain = (points: V3[], radii: number[], k = 0.01): Field => {
  const parts = points.slice(1).map((p, i) => cone(points[i], p, radii[i], radii[i + 1]));
  return (x, y, z) => parts.reduce((d, f) => smin(d, f(x, y, z), k), 1e3);
};

export const union =
  (fields: Field[], k: number): Field =>
  (x, y, z) => {
    let d = 1e3;
    for (const f of fields) d = smin(d, f(x, y, z), k);
    return d;
  };

export const cut =
  (f: Field, hole: Field, k = 0.004): Field =>
  (x, y, z) =>
    smax(f(x, y, z), -hole(x, y, z), k);

export const shift =
  (f: Field, amount: number | Field): Field =>
  (x, y, z) =>
    f(x, y, z) - (typeof amount === "number" ? amount : amount(x, y, z));

function inverseRotation([rx, ry, rz]: V3) {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  // R = Rz * Ry * Rx, returned transposed
  return [
    cz * cy, sz * cy, -sy,
    cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
    cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx,
  ];
}

export type Box = { min: V3; max: V3 };
export type Surface = { positions: number[]; indices: number[] };

/** Naive surface nets: one vertex per cell the surface passes through, quads between neighbours. */
export function mesh(field: Field, box: Box, step: number): Surface {
  const n = box.max.map((v, i) => Math.ceil((v - box.min[i]) / step) + 1) as V3;
  const [nx, ny, nz] = n;
  const values = new Float32Array(nx * ny * nz);
  // Blocks that lie far from the surface are filled with one value instead of being sampled.
  const B = 6;
  const reach = B * step * 0.5 * Math.sqrt(3) * 1.6;
  for (let bz = 0; bz < nz; bz += B)
    for (let by = 0; by < ny; by += B)
      for (let bx = 0; bx < nx; bx += B) {
        const half = (B * step) / 2;
        const mid = field(
          box.min[0] + bx * step + half,
          box.min[1] + by * step + half,
          box.min[2] + bz * step + half,
        );
        const far = Math.abs(mid) > reach;
        for (let k = bz; k < Math.min(nz, bz + B); k++)
          for (let j = by; j < Math.min(ny, by + B); j++)
            for (let l = bx; l < Math.min(nx, bx + B); l++)
              values[l + nx * (j + ny * k)] = far
                ? mid
                : field(box.min[0] + l * step, box.min[1] + j * step, box.min[2] + k * step);
      }

  const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const positions: number[] = [];
  const indices: number[] = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1]);
  const edges: [number, number][] = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) edges.push([a, a | bit]);

  const v = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = values[at(x + corners[c][0], y + corners[c][1], z + corners[c][2])];
          if (v[c] < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          sx += corners[a][0] + (corners[b][0] - corners[a][0]) * t;
          sy += corners[a][1] + (corners[b][1] - corners[a][1]) * t;
          sz += corners[a][2] + (corners[b][2] - corners[a][2]) * t;
          count++;
        }
        cell[at(x, y, z)] = positions.length / 3;
        positions.push(
          box.min[0] + (x + sx / count) * step,
          box.min[1] + (y + sy / count) * step,
          box.min[2] + (z + sz / count) * step,
        );
      }

  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) indices.push(a, c, b, a, d, c);
    else indices.push(a, b, c, a, c, d);
  };
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const here = values[at(x, y, z)] < 0;
        if (here !== values[at(x + 1, y, z)] < 0)
          quad(cell[at(x, y - 1, z - 1)], cell[at(x, y, z - 1)], cell[at(x, y, z)], cell[at(x, y - 1, z)], !here);
        if (here !== values[at(x, y + 1, z)] < 0)
          quad(cell[at(x - 1, y, z - 1)], cell[at(x - 1, y, z)], cell[at(x, y, z)], cell[at(x, y, z - 1)], !here);
        if (here !== values[at(x, y, z + 1)] < 0)
          quad(cell[at(x - 1, y - 1, z)], cell[at(x, y - 1, z)], cell[at(x, y, z)], cell[at(x - 1, y, z)], !here);
      }
  return { positions, indices };
}

export function normalAt(f: Field, x: number, y: number, z: number, e = 0.0012): V3 {
  const nx = f(x + e, y, z) - f(x - e, y, z);
  const ny = f(x, y + e, z) - f(x, y - e, z);
  const nz = f(x, y, z + e) - f(x, y, z - e);
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}
