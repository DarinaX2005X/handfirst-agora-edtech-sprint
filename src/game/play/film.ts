import type { Actor } from "../people/actor";
import { SIZE } from "../people/rig";

/** Pictures a second, and the longest run that fits. */
const RATE = 8;
const LONGEST = 420;
/** Positions inside a body stay below four metres, so whole numbers of two bytes are fine enough. */
const FINE = 8000;
const ROOT = 5;
const FACE = 8;

/**
 * Remembers a run so that it can be seen again from outside: where everybody stood and how they held
 * themselves, eight times a second. All memory is taken once, before the first run.
 */
export class Film {
  private readonly most = RATE * LONGEST;
  private readonly bodies: Int16Array;
  private readonly roots: Float32Array;
  private readonly faces: Float32Array;
  /** Blood that moves, as a share of what a healthy heart moves. */
  readonly flow: Float32Array;
  /** The ambulance and the driver's motorbike along the street, and how deep the chest is pushed. */
  private readonly extra: Float32Array;
  readonly times: Float32Array;
  /** Ambulance, driver and depth at the moment that is shown. */
  readonly now = [NaN, NaN, 0];
  length = 0;
  private rest = 0;

  constructor(private readonly actors: readonly Actor[]) {
    const n = this.most * actors.length;
    this.bodies = new Int16Array(n * SIZE);
    this.roots = new Float32Array(n * ROOT);
    this.faces = new Float32Array(n * FACE);
    this.flow = new Float32Array(this.most);
    this.times = new Float32Array(this.most);
    this.extra = new Float32Array(this.most * 3);
  }

  begin() {
    this.length = 0;
    this.rest = 0;
  }

  add(dt: number, now: number, flow: number, ambulance: number, away: number, dent: number) {
    this.rest -= dt;
    if (this.rest > 0 || this.length >= this.most) return;
    this.rest += 1 / RATE;
    const f = this.length++;
    this.times[f] = now;
    this.flow[f] = flow;
    this.extra.set([ambulance, away, dent], f * 3);
    this.actors.forEach((a, k) => {
      const i = f * this.actors.length + k;
      const b = i * SIZE;
      const s = a.outside ?? a.pose;
      for (let j = 0; j < SIZE; j++) this.bodies[b + j] = s[j] * FINE;
      const r = a.root;
      this.roots.set([r.x, r.y, r.z, r.yaw, a.visible ? 1 : 0], i * ROOT);
      const e = a.face;
      this.faces.set([e.jaw, e.blink, e.raise, e.worry, e.gazeX, e.gazeY, e.smile, e.pale], i * FACE);
    });
  }

  /** The place of a moment in the film. */
  find(now: number) {
    let a = 0, b = this.length - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (this.times[m] <= now) a = m;
      else b = m - 1;
    }
    const next = Math.min(this.length - 1, a + 1);
    const span = this.times[next] - this.times[a];
    return a + (span > 0 ? Math.min(1, Math.max(0, (now - this.times[a]) / span)) : 0);
  }

  /** Puts everybody back to where they were. `at` may lie between two pictures. */
  show(at: number) {
    if (!this.length) return;
    const f = Math.min(this.length - 1, Math.floor(at));
    const g = Math.min(this.length - 1, f + 1);
    const n = this.actors.length;
    for (let k = 0; k < 3; k++) {
      const [p, q] = [this.extra[f * 3 + k], this.extra[g * 3 + k]];
      this.now[k] = Number.isNaN(p) || Number.isNaN(q) ? p : p + (q - p) * (at - f);
    }
    this.actors.forEach((a, k) => {
      const i = f * n + k, j = g * n + k;
      const p = this.roots, r = a.root;
      // Whoever steps into another frame between two pictures does not glide there.
      const jump = Math.abs(p[i * ROOT + 3] - p[j * ROOT + 3]) > 0.9 || Math.hypot(p[i * ROOT] - p[j * ROOT], p[i * ROOT + 2] - p[j * ROOT + 2]) > 0.7;
      const u = jump ? 0 : at - f;
      const mix = (m: Float32Array | Int16Array, o: number, q: number) => m[o] + (m[q] - m[o]) * u;
      r.x = mix(p, i * ROOT, j * ROOT);
      r.y = mix(p, i * ROOT + 1, j * ROOT + 1);
      r.z = mix(p, i * ROOT + 2, j * ROOT + 2);
      r.yaw = mix(p, i * ROOT + 3, j * ROOT + 3);
      a.visible = p[i * ROOT + 4] > 0.5;
      for (let s = 0; s < SIZE; s++) a.pose[s] = mix(this.bodies, i * SIZE + s, j * SIZE + s) / FINE;
      const e = i * FACE, h = j * FACE;
      a.face.jaw = mix(this.faces, e, h);
      a.face.blink = mix(this.faces, e + 1, h + 1);
      a.face.raise = mix(this.faces, e + 2, h + 2);
      a.face.worry = mix(this.faces, e + 3, h + 3);
      a.face.gazeX = mix(this.faces, e + 4, h + 4);
      a.face.gazeY = mix(this.faces, e + 5, h + 5);
      a.face.smile = mix(this.faces, e + 6, h + 6);
      a.face.pale = mix(this.faces, e + 7, h + 7);
    });
  }
}
