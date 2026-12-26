import * as THREE from "three";

/** Drawn-on surfaces that need no pictures: the shader paints them from the place in the world. */
export const SURFACE = { plain: 0, tiles: 1, corrugated: 2, slats: 3, planks: 4, plaster: 5, leaves: 6, room: 7, bricks: 8, mesh: 9, cloth: 10, water: 11, azulejo: 12, roof: 13 } as const;
export type Surface = keyof typeof SURFACE;

export type Finish = {
  color: string;
  /** How strongly it shines by itself, 0 to 1. */
  glow?: number;
  surface?: Surface;
  gloss?: number;
  /** How far the wind moves it, 0 to 1. */
  sway?: number;
  /** One free number for the surface, 0 to 1. */
  seed?: number;
  /** Darker towards the bottom, where it meets something, 0 to 1. */
  foot?: number;
};

type P = readonly [number, number, number];

/** Collects everything solid of a place into a few big surfaces, which a graphics card draws in one go. */
export class Mason {
  private pos: Float32Array;
  private nor: Int8Array;
  private col: Uint8Array;
  private kind: Uint8Array;
  private idx: Uint32Array;
  private v = 0;
  private i = 0;
  private readonly stack: Float64Array[] = [];
  /** Three rows of the present frame. */
  private m: Float64Array = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  private r = 0;
  private g = 0;
  private b = 0;
  private a = 0;
  private f: Required<Omit<Finish, "color">> & { color: string } = { color: "#fff", glow: 0, surface: "plain", gloss: 0, sway: 0, seed: 0, foot: 0 };

  constructor(size = 4096) {
    this.pos = new Float32Array(size * 3);
    this.nor = new Int8Array(size * 4);
    this.col = new Uint8Array(size * 4);
    this.kind = new Uint8Array(size * 4);
    this.idx = new Uint32Array(size * 3);
  }

  get triangles() {
    return this.i / 3;
  }

  /* ------------------------------------------------------------- frames */

  /** Everything built inside stands in its own frame. */
  in(x: number, y: number, z: number, yaw: number, build: () => void, size = 1, pitch = 0, roll = 0) {
    this.stack.push(this.m.slice());
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cx = Math.cos(pitch), sx = Math.sin(pitch);
    const cz = Math.cos(roll), sz = Math.sin(roll);
    const l = [
      (cy * cz + sy * sx * sz) * size, (sy * sx * cz - cy * sz) * size, sy * cx * size, x,
      cx * sz * size, cx * cz * size, -sx * size, y,
      (cy * sx * sz - sy * cz) * size, (sy * sz + cy * sx * cz) * size, cy * cx * size, z,
    ];
    const o = this.m;
    const n = new Float64Array(12);
    for (let row = 0; row < 3; row++)
      for (let c = 0; c < 4; c++)
        n[row * 4 + c] = o[row * 4] * l[c] + o[row * 4 + 1] * l[4 + c] + o[row * 4 + 2] * l[8 + c] + (c === 3 ? o[row * 4 + 3] : 0);
    this.m = n;
    build();
    this.m = this.stack.pop()!;
    return this;
  }

  use(f: Finish | string) {
    const full = typeof f === "string" ? { color: f } : f;
    this.f = { glow: 0, surface: "plain", gloss: 0, sway: 0, seed: 0, foot: 0, ...full };
    const n = parseInt(full.color.slice(1), 16);
    this.r = (n >> 16) & 255;
    this.g = (n >> 8) & 255;
    this.b = n & 255;
    this.a = Math.round((full.glow ?? 0) * 255);
    return this;
  }

  /* ------------------------------------------------------------- points */

  private grow() {
    const bigger = <T extends Float32Array | Int8Array | Uint8Array | Uint32Array>(a: T): T => {
      const n = new (a.constructor as new (n: number) => T)(a.length * 2);
      n.set(a as never);
      return n;
    };
    if ((this.v + 64) * 3 > this.pos.length) {
      this.pos = bigger(this.pos);
      this.nor = bigger(this.nor);
      this.col = bigger(this.col);
      this.kind = bigger(this.kind);
    }
    if (this.i + 256 > this.idx.length) this.idx = bigger(this.idx);
  }

  point(x: number, y: number, z: number, nx: number, ny: number, nz: number, ao = 1): number {
    this.grow();
    const m = this.m;
    const v = this.v++;
    this.pos[v * 3] = m[0] * x + m[1] * y + m[2] * z + m[3];
    this.pos[v * 3 + 1] = m[4] * x + m[5] * y + m[6] * z + m[7];
    this.pos[v * 3 + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    const wx = m[0] * nx + m[1] * ny + m[2] * nz;
    const wy = m[4] * nx + m[5] * ny + m[6] * nz;
    const wz = m[8] * nx + m[9] * ny + m[10] * nz;
    const l = 127 / (Math.hypot(wx, wy, wz) || 1);
    this.nor[v * 4] = wx * l;
    this.nor[v * 4 + 1] = wy * l;
    this.nor[v * 4 + 2] = wz * l;
    this.nor[v * 4 + 3] = Math.max(0, Math.min(1, ao)) * 127;
    this.col[v * 4] = this.r;
    this.col[v * 4 + 1] = this.g;
    this.col[v * 4 + 2] = this.b;
    this.col[v * 4 + 3] = this.a;
    this.kind[v * 4] = SURFACE[this.f.surface];
    this.kind[v * 4 + 1] = this.f.gloss * 255;
    this.kind[v * 4 + 2] = this.f.sway * 255;
    this.kind[v * 4 + 3] = this.f.seed * 255;
    return v;
  }

  tri(a: number, b: number, c: number) {
    this.grow();
    this.idx[this.i++] = a;
    this.idx[this.i++] = b;
    this.idx[this.i++] = c;
  }

  /** Four corners, seen anticlockwise from the front. */
  quad(a: P, b: P, c: P, d: P, ao: readonly [number, number, number, number] = [1, 1, 1, 1]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const i = this.point(...a, nx, ny, nz, ao[0]);
    this.point(...b, nx, ny, nz, ao[1]);
    this.point(...c, nx, ny, nz, ao[2]);
    this.point(...d, nx, ny, nz, ao[3]);
    this.tri(i, i + 1, i + 2);
    this.tri(i, i + 2, i + 3);
    return this;
  }

  /* ------------------------------------------------------------- shapes */

  /** A box whose underside has its middle in x, y, z. `bevel` breaks the edges, so that they catch light. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0) {
    const f = 1 - this.f.foot;
    const X = w / 2, Z = d / 2;
    const b = Math.min(bevel, X * 0.9, Z * 0.9, h * 0.45);
    if (b <= 0) {
      const x0 = x - X, x1 = x + X, y0 = y, y1 = y + h, z0 = z - Z, z1 = z + Z;
      const side = [f, f, 1, 1] as const;
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], side);
      this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], side);
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], side);
      this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], side);
      this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [f, f, f, f]);
      return this;
    }
    // Rings from the bottom to the top, drawn in at both ends.
    const ring = (inset: number, yy: number) => {
      const xi = X - inset, zi = Z - inset;
      return [
        [x + xi, yy, z - zi + b], [x + xi, yy, z + zi - b], [x + xi - b, yy, z + zi], [x - xi + b, yy, z + zi],
        [x - xi, yy, z + zi - b], [x - xi, yy, z - zi + b], [x - xi + b, yy, z - zi], [x + xi - b, yy, z - zi],
      ] as P[];
    };
    const rings = [ring(b, y), ring(0, y + b), ring(0, y + h - b), ring(b, y + h)];
    const ao = [f, f, 1, 1];
    for (let k = 0; k < 3; k++)
      for (let s = 0; s < 8; s++) {
        const t = (s + 1) % 8;
        this.quad(rings[k][t], rings[k][s], rings[k + 1][s], rings[k + 1][t], [ao[k], ao[k], ao[k + 1], ao[k + 1]]);
      }
    for (const [k, up] of [[0, -1], [3, 1]] as const) {
      const c = rings[k].map((p) => this.point(p[0], p[1], p[2], 0, up, 0, ao[k]));
      for (let s = 1; s < 7; s++) if (up > 0) this.tri(c[0], c[s + 1], c[s]);
      else this.tri(c[0], c[s], c[s + 1]);
    }
    return this;
  }

  /** A round body that stands on x, y, z; `r2` is the radius at the top. */
  cylinder(x: number, y: number, z: number, r: number, h: number, r2 = r, seg = 12, caps = true) {
    const f = 1 - this.f.foot;
    const start = this.v;
    const slope = (r - r2) / h;
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      const c = Math.cos(a), n = Math.sin(a);
      this.point(x + c * r, y, z + n * r, c, slope, n, f);
      this.point(x + c * r2, y + h, z + n * r2, c, slope, n, 1);
    }
    for (let s = 0; s < seg; s++) {
      const i = start + s * 2;
      this.tri(i, i + 1, i + 3);
      this.tri(i, i + 3, i + 2);
    }
    if (caps) {
      if (r2 > 0.001) this.disc(x, y + h, z, r2, seg, 1);
      if (r > 0.001) this.disc(x, y, z, r, seg, -1);
    }
    return this;
  }

  disc(x: number, y: number, z: number, r: number, seg = 12, up: 1 | -1 = 1, sz = 1) {
    const f = up > 0 ? 1 : 1 - this.f.foot;
    const c = this.point(x, y, z, 0, up, 0, f);
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      this.point(x + Math.cos(a) * r, y, z + Math.sin(a) * r * sz, 0, up, 0, f);
      if (s) {
        if (up > 0) this.tri(c, c + s + 1, c + s);
        else this.tri(c, c + s, c + s + 1);
      }
    }
    return this;
  }

  /** A round body with the given outline of [radius, height] pairs. */
  lathe(x: number, y: number, z: number, outline: readonly (readonly [number, number])[], seg = 16, squash = 1) {
    const start = this.v;
    const n = outline.length;
    for (let k = 0; k < n; k++) {
      const [r, h] = outline[k];
      const [r0, h0] = outline[Math.max(0, k - 1)];
      const [r1, h1] = outline[Math.min(n - 1, k + 1)];
      const nr = h1 - h0;
      const nh = r0 - r1;
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        this.point(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r * squash, Math.cos(a) * nr, nh, Math.sin(a) * nr, 1 - this.f.foot * (1 - k / (n - 1)));
      }
    }
    for (let k = 0; k < n - 1; k++)
      for (let s = 0; s < seg; s++) {
        const i = start + k * (seg + 1) + s;
        this.tri(i, i + seg + 1, i + seg + 2);
        this.tri(i, i + seg + 2, i + 1);
      }
    return this;
  }

  ball(x: number, y: number, z: number, rx: number, ry = rx, rz = rx, seg = 12, rows = 8) {
    const start = this.v;
    for (let k = 0; k <= rows; k++) {
      const t = (k / rows) * Math.PI;
      const c = -Math.cos(t), s0 = Math.sin(t);
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        const nx = Math.cos(a) * s0, nz = Math.sin(a) * s0;
        this.point(x + nx * rx, y + c * ry, z + nz * rz, nx / rx, c / ry, nz / rz, 1 - this.f.foot * (0.5 - c * 0.5));
      }
    }
    for (let k = 0; k < rows; k++)
      for (let s = 0; s < seg; s++) {
        const i = start + k * (seg + 1) + s;
        this.tri(i, i + seg + 1, i + seg + 2);
        this.tri(i, i + seg + 2, i + 1);
      }
    return this;
  }

  /** A pipe or a cable through points. `hang` lets every piece sag between its ends. */
  tube(points: readonly P[], r: number, seg = 6, hang = 0, steps = hang ? 10 : 1) {
    const path: P[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]];
      for (let s = i ? 1 : 0; s <= steps; s++) {
        const t = s / steps;
        path.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - hang * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
      }
    }
    const start = this.v;
    let ux = 0, uy = 0, uz = 0;
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l; dy /= l; dz /= l;
      if (i === 0) {
        if (Math.abs(dy) < 0.9) [ux, uy, uz] = [0, 1, 0];
        else [ux, uy, uz] = [1, 0, 0];
      }
      const dot = ux * dx + uy * dy + uz * dz;
      ux -= dx * dot; uy -= dy * dot; uz -= dz * dot;
      const m = Math.hypot(ux, uy, uz) || 1;
      ux /= m; uy /= m; uz /= m;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      for (let s = 0; s <= seg; s++) {
        const t = (s / seg) * Math.PI * 2;
        const c = Math.cos(t), n = Math.sin(t);
        const nx = ux * c + vx * n, ny = uy * c + vy * n, nz = uz * c + vz * n;
        this.point(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz);
      }
    });
    for (let k = 0; k < path.length - 1; k++)
      for (let s = 0; s < seg; s++) {
        const i = start + k * (seg + 1) + s;
        this.tri(i, i + seg + 2, i + seg + 1);
        this.tri(i, i + 1, i + seg + 2);
      }
    return this;
  }

  /** A flat outline in x and y, given a thickness along z. Anticlockwise. */
  slab(outline: readonly (readonly [number, number])[], z0: number, z1: number) {
    const n = outline.length;
    const faces = THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [z, s] of [[z1, 1], [z0, -1]] as const) {
      const o = outline.map(([x, y]) => this.point(x, y, z, 0, 0, s));
      for (const [a, b, c] of faces) if (s > 0) this.tri(o[a], o[b], o[c]);
      else this.tri(o[a], o[c], o[b]);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [outline[i], outline[(i + 1) % n]];
      this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]);
    }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos.slice(0, this.v * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor.slice(0, this.v * 4), 4, true));
    g.setAttribute("color", new THREE.BufferAttribute(this.col.slice(0, this.v * 4), 4, true));
    g.setAttribute("kind", new THREE.BufferAttribute(this.kind.slice(0, this.v * 4), 4));
    const index = this.v < 65536 ? new Uint16Array(this.idx.subarray(0, this.i)) : this.idx.slice(0, this.i);
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
