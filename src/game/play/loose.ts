import * as THREE from "three";
import { Mason } from "../engine/mason";
import type { Herd, WorldPaint } from "../engine/world";
import { OWN } from "../places/things";

type Fruit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; turn: number; spin: number; color: string };

const RADIUS = 0.044;
const DRY = new THREE.Color("#FFF6F0");
const SOAKED = new THREE.Color("#8E1F3A");
const KERB = 4.6;

/** Things that roll, soak and lie about: fruit from a basket, a pool, the bag with gauze, a band around an arm. */
export class Loose {
  private readonly fruit: Fruit[] = [];
  private readonly balls: Herd;
  private readonly pools: Herd;
  private readonly bags: Herd;
  private readonly baskets: Herd;
  private readonly bands: Herd;
  private readonly cloths: Herd;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3(1, 1, 1);
  /** A dark pool on the stones: where, and how wide. */
  pool: { x: number; z: number; r: number } | null = null;
  bag: { x: number; z: number; yaw: number } | null = null;
  /** Matrices in the world, set by whoever carries them. */
  band: THREE.Matrix4 | null = null;
  cloth: THREE.Matrix4 | null = null;
  /** A jacket laid over somebody who is cold, in the frame of the one who lies there. */
  cover: THREE.Matrix4 | null = null;
  private readonly covers: Herd;
  /** How much the cloth has taken up, 0 to 1. */
  soaked = 0;
  private readonly clothTone = new THREE.Color();
  basketsAt: { x: number; z: number; tilt: number }[] = [];

  constructor(to: THREE.Object3D, paint: WorldPaint) {
    const ball = new Mason(512);
    ball.use({ color: OWN, gloss: 0.6 });
    ball.ball(0, 0, 0, RADIUS, RADIUS * 0.94, RADIUS, 10, 7);
    ball.use({ color: "#2E9A6B" });
    ball.box(0, RADIUS * 0.86, 0, 0.012, 0.01, 0.012);
    this.balls = paint.herd(to, ball, 40, { shadow: true, mirror: true });

    const pool = new Mason(256);
    pool.use({ color: "#2B0B1E", gloss: 0.12 });
    const c = pool.point(0, 0, 0, 0, 1, 0);
    const n = 40;
    const ring: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 1 + 0.16 * Math.sin(a * 3 + 0.6) + 0.1 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 9);
      ring.push(pool.point(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 1, 0));
      if (i) pool.tri(c, ring[i], ring[i - 1]);
    }
    this.pools = paint.herd(to, pool, 2);

    const bag = new Mason(512);
    bag.use({ color: "#F4FBFA", gloss: 0.3 });
    bag.box(0, 0, 0, 0.3, 0.17, 0.2, 0.03);
    bag.use({ color: "#1FA37A" });
    bag.box(0, 0.05, 0.101, 0.035, 0.09, 0.004);
    bag.box(0, 0.078, 0.101, 0.09, 0.035, 0.004);
    bag.box(0, 0.1695, 0, 0.035, 0.003, 0.09);
    bag.box(0, 0.1695, 0, 0.09, 0.003, 0.035);
    bag.use({ color: "#8E9AD0" });
    bag.tube([[-0.07, 0.17, 0], [-0.05, 0.215, 0], [0.05, 0.215, 0], [0.07, 0.17, 0]], 0.009, 5);
    this.bags = paint.herd(to, bag, 2, { shadow: true, mirror: true });

    const basket = new Mason(512);
    basket.use({ color: "#C99A5A", surface: "bricks" });
    basket.lathe(0, 0, 0, [[0.15, 0], [0.235, 0.1], [0.25, 0.16], [0.235, 0.165], [0.15, 0.03], [0, 0.02]], 18);
    this.baskets = paint.herd(to, basket, 2, { shadow: true, mirror: true });

    // A wide band, a stick through it, its middle in the origin and the arm along y.
    const band = new Mason(512);
    band.use({ color: "#FF8A3D" });
    band.lathe(0, -0.021, 0, [[0.044, 0], [0.055, 0.002], [0.055, 0.04], [0.044, 0.042]], 16);
    band.use({ color: "#2A2440", gloss: 0.4 });
    band.tube([[-0.098, 0, 0.062], [0.098, 0, 0.062]], 0.0085, 6);
    band.box(0, -0.008, 0.05, 0.02, 0.016, 0.02);
    this.bands = paint.herd(to, band, 2);

    const cloth = new Mason(512);
    cloth.use({ color: OWN, surface: "cloth" });
    cloth.box(0, -0.012, 0, 0.13, 0.03, 0.1, 0.012);
    cloth.in(0.01, 0.016, 0.004, 0.3, () => cloth.box(0, 0, 0, 0.115, 0.016, 0.09, 0.007));
    this.cloths = paint.herd(to, cloth, 2);

    // It falls over the chest and the belly, with its edges on the ground.
    const cover = new Mason(1024);
    cover.use({ color: "#E8542F", surface: "cloth" });
    const rows = 11, cols = 12;
    const high = (u: number, v: number) => {
      const across = Math.max(0, 1 - (v * 1.18) ** 2);
      const fold = 0.012 * Math.sin(u * 17 + v * 5) + 0.009 * Math.sin(v * 21 - u * 4);
      return 0.012 + (0.285 - u * 0.05) * Math.sqrt(across) + fold * (0.4 + across);
    };
    const at: number[][] = [];
    for (let i = 0; i <= rows; i++) {
      at.push([]);
      for (let k = 0; k <= cols; k++) {
        const u = i / rows, v = (k / cols) * 2 - 1, e = 0.02;
        const dx = (high(u + e, v) - high(u - e, v)) / (2 * e * 0.98), dz = (high(u, v + e) - high(u, v - e)) / (2 * e * 0.4);
        at[i].push(cover.point(-0.22 + u * 0.98, high(u, v), v * (0.4 + 0.02 * Math.sin(u * 9)), -dx, 1, -dz, 0.75 + 0.25 * Math.min(1, high(u, v) * 5)));
      }
    }
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < cols; k++) {
        cover.tri(at[i][k], at[i][k + 1], at[i + 1][k + 1]);
        cover.tri(at[i][k], at[i + 1][k + 1], at[i + 1][k]);
      }
    this.covers = paint.herd(to, cover, 1, { shadow: true });
  }

  reset() {
    this.fruit.length = 0;
    this.pool = this.bag = this.band = this.cloth = this.cover = null;
    this.basketsAt = [];
    this.soaked = 0;
  }

  /** A basket goes over, and everything in it finds its own way. */
  spill(x: number, z: number, vx: number, vz: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28;
      const s = 0.4 + Math.random() * 1.5;
      this.fruit.push({ x: x + Math.cos(a) * 0.12, y: 0.25 + Math.random() * 0.25, z: z + Math.sin(a) * 0.12, vx: vx * (0.4 + Math.random() * 0.8) + Math.cos(a) * s, vy: 0.6 + Math.random() * 1.6, vz: vz * (0.4 + Math.random() * 0.8) + Math.sin(a) * s, turn: Math.random() * 6, spin: 0, color });
    }
  }

  update(dt: number) {
    for (const f of this.fruit) {
      const ground = (f.z > KERB ? -0.14 : 0) + RADIUS;
      if (f.y > ground + 0.002 || f.vy > 0) f.vy -= 9.8 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;
      if (f.y < ground) {
        f.y = ground;
        f.vy = f.vy < -0.5 ? -f.vy * 0.36 : 0;
        const slow = Math.exp(-dt * 1.5);
        f.vx *= slow;
        f.vz *= slow;
      }
      if (f.z < 0.6 && f.vz < 0) f.vz *= -0.4;
      f.spin = Math.hypot(f.vx, f.vz) / RADIUS;
      f.turn += f.spin * dt;
    }
  }

  draw() {
    this.balls.begin();
    for (const f of this.fruit) {
      const yaw = Math.atan2(f.vx, f.vz);
      this.balls.add(this.m.compose(this.p.set(f.x, f.y, f.z), this.q.setFromEuler(this.e.set(f.turn, yaw, 0, "YXZ")), this.s), f.color);
    }
    this.balls.end();
    this.pools.begin();
    if (this.pool && this.pool.r > 0.02) this.pools.add(this.m.makeScale(this.pool.r, 1, this.pool.r * 0.8).setPosition(this.pool.x, 0.006, this.pool.z));
    this.pools.end();
    this.bags.begin();
    if (this.bag) this.bags.add(this.m.makeRotationY(this.bag.yaw).setPosition(this.bag.x, 0, this.bag.z));
    this.bags.end();
    this.baskets.begin();
    for (const b of this.basketsAt) this.baskets.add(this.m.makeRotationFromEuler(this.e.set(b.tilt, b.x * 3, 0, "YXZ")).setPosition(b.x, Math.abs(Math.sin(b.tilt)) * 0.2, b.z));
    this.baskets.end();
    this.bands.begin();
    if (this.band) this.bands.add(this.band);
    this.bands.end();
    this.cloths.begin();
    if (this.cloth) this.cloths.add(this.cloth, this.clothTone.copy(DRY).lerp(SOAKED, this.soaked));
    this.cloths.end();
    this.covers.begin();
    if (this.cover) this.covers.add(this.cover);
    this.covers.end();
  }

  /** Everything once, for the drawing out of sight. */
  show() {
    this.spill(3, 2.6, 0, 0, "#FFB13D", 2);
    this.pool = { x: 3, z: 2.6, r: 0.3 };
    this.bag = { x: 3, z: 2.2, yaw: 0 };
    this.basketsAt = [{ x: 3.4, z: 2.6, tilt: 1 }];
    this.band = new THREE.Matrix4().setPosition(3, 0.5, 2.6);
    this.cloth = new THREE.Matrix4().setPosition(3, 0.6, 2.4);
    this.cover = new THREE.Matrix4().setPosition(3.4, 0, 2);
  }
}
