import type { Rect } from "../places/place";

const CELL = 0.3;

/** Where people can walk, and how they get from one spot to another around tables and motorbikes. */
export class Ways {
  readonly nx: number;
  readonly nz: number;
  private readonly full: Uint8Array;
  /** Where somebody lies on the ground. Nobody walks or stands there. */
  private readonly laid: Uint8Array;
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  private readonly heap: number[] = [];
  private readonly rank: Float32Array;

  constructor(
    readonly area: Rect,
    solid: Rect[],
    margin = 0.24,
  ) {
    this.nx = Math.ceil((area.x1 - area.x0) / CELL);
    this.nz = Math.ceil((area.z1 - area.z0) / CELL);
    const n = this.nx * this.nz;
    this.full = new Uint8Array(n);
    this.laid = new Uint8Array(n);
    this.cost = new Float32Array(n);
    this.from = new Int32Array(n);
    this.rank = new Float32Array(n);
    for (const r of solid)
      for (let k = this.row(r.z0 - margin); k <= this.row(r.z1 + margin); k++)
        for (let i = this.col(r.x0 - margin); i <= this.col(r.x1 + margin); i++) {
          const x = area.x0 + (i + 0.5) * CELL, z = area.z0 + (k + 0.5) * CELL;
          if (x > r.x0 - margin && x < r.x1 + margin && z > r.z0 - margin && z < r.z1 + margin) this.full[i + k * this.nx] = 1;
        }
  }

  /** Whoever lies on the ground now: the chest, and the feet towards +x of each. */
  lay(bodies: readonly { x: number; z: number; yaw: number }[]) {
    this.laid.fill(0);
    for (const b of bodies) {
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      for (let u = -0.95; u <= 1.25; u += CELL / 3)
        for (let v = -0.42; v <= 0.42; v += CELL / 3) this.laid[this.col(b.x + c * u + s * v) + this.row(b.z - s * u + c * v) * this.nx] = 1;
    }
  }
  lies(x: number, z: number) {
    return this.laid[this.col(x) + this.row(z) * this.nx] === 1;
  }

  private col(x: number) {
    return Math.min(this.nx - 1, Math.max(0, Math.floor((x - this.area.x0) / CELL)));
  }
  private row(z: number) {
    return Math.min(this.nz - 1, Math.max(0, Math.floor((z - this.area.z0) / CELL)));
  }

  free(x: number, z: number) {
    const a = this.area;
    const c = this.col(x) + this.row(z) * this.nx;
    return x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && !this.full[c] && !this.laid[c];
  }

  /** The nearest free spot to a point. */
  near(x: number, z: number): [number, number] {
    if (this.free(x, z)) return [x, z];
    const ci = this.col(x), ck = this.row(z);
    let best = -1, far = Infinity;
    for (let r = 1; r < 14 && best < 0; r++)
      for (let k = ck - r; k <= ck + r; k++)
        for (let i = ci - r; i <= ci + r; i++) {
          if (i < 0 || k < 0 || i >= this.nx || k >= this.nz || this.full[i + k * this.nx] || this.laid[i + k * this.nx]) continue;
          const d = (i - ci) ** 2 + (k - ck) ** 2;
          if (d < far) {
            far = d;
            best = i + k * this.nx;
          }
        }
    return best < 0 ? [x, z] : this.spot(best);
  }

  private spot(c: number): [number, number] {
    return [this.area.x0 + ((c % this.nx) + 0.5) * CELL, this.area.z0 + (Math.floor(c / this.nx) + 0.5) * CELL];
  }

  /** Nothing in the way between two points. */
  clear(ax: number, az: number, bx: number, bz: number) {
    const d = Math.hypot(bx - ax, bz - az);
    const n = Math.ceil(d / (CELL * 0.5));
    for (let i = 1; i < n; i++) if (!this.free(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false;
    return true;
  }

  /** Points to walk through, the last one being the goal or the free spot nearest to it. */
  path(ax: number, az: number, bx: number, bz: number): [number, number][] {
    const goal = this.near(bx, bz);
    const begin = this.near(ax, az);
    if (this.clear(begin[0], begin[1], goal[0], goal[1])) return [goal];
    const s = this.col(begin[0]) + this.row(begin[1]) * this.nx;
    const e = this.col(goal[0]) + this.row(goal[1]) * this.nx;
    this.cost.fill(Infinity);
    this.heap.length = 0;
    this.cost[s] = 0;
    this.from[s] = -1;
    this.put(s, 0);
    const ei = e % this.nx, ek = Math.floor(e / this.nx);
    while (this.heap.length) {
      const c = this.take();
      if (c === e) break;
      const ci = c % this.nx, ck = Math.floor(c / this.nx);
      for (let dk = -1; dk <= 1; dk++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dk) continue;
          const i = ci + di, k = ck + dk;
          if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) continue;
          const n = i + k * this.nx;
          const shut = (c: number) => this.full[c] || this.laid[c];
          if (shut(n)) continue;
          if (di && dk && (shut(ci + di + ck * this.nx) || shut(ci + (ck + dk) * this.nx))) continue;
          const g = this.cost[c] + (di && dk ? 1.414 : 1);
          if (g < this.cost[n] - 1e-4) {
            this.cost[n] = g;
            this.from[n] = c;
            this.put(n, g + Math.hypot(i - ei, k - ek));
          }
        }
    }
    if (this.cost[e] === Infinity) return [goal];
    const cells: [number, number][] = [];
    for (let c = e; c >= 0; c = this.from[c]) cells.push(this.spot(c));
    cells.reverse();
    cells[cells.length - 1] = goal;
    // Corners that can be cut are cut.
    const out: [number, number][] = [];
    let at: [number, number] = begin;
    let i = 1;
    while (i < cells.length) {
      let j = cells.length - 1;
      while (j > i && !this.clear(at[0], at[1], cells[j][0], cells[j][1])) j--;
      out.push(cells[j]);
      at = cells[j];
      i = j + 1;
    }
    return out;
  }

  private put(c: number, r: number) {
    const h = this.heap;
    this.rank[c] = r;
    h.push(c);
    let i = h.length - 1;
    while (i) {
      const p = (i - 1) >> 1;
      if (this.rank[h[p]] <= this.rank[h[i]]) break;
      [h[p], h[i]] = [h[i], h[p]];
      i = p;
    }
  }
  private take() {
    const h = this.heap;
    const top = h[0];
    const last = h.pop()!;
    if (h.length) {
      h[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < h.length && this.rank[h[l]] < this.rank[h[m]]) m = l;
        if (r < h.length && this.rank[h[r]] < this.rank[h[m]]) m = r;
        if (m === i) break;
        [h[m], h[i]] = [h[i], h[m]];
        i = m;
      }
    }
    return top;
  }
}
