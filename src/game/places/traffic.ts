import * as THREE from "three";
import type { Field } from "../engine/field";
import { Mason } from "../engine/mason";
import type { Herd, WorldPaint } from "../engine/world";
import { dice } from "./houses";
import { motorbike } from "./things";

export type Ride = { x: number; z: number; y: number; yaw: number; speed: number; wish: number; lane: number; dir: 1 | -1; color: string; bend: number };

const COLORS = ["#D92E4B", "#E9E4F2", "#2F6FB0", "#2A2440", "#FFB13D", "#2FB59B", "#7EC8F2", "#8E2E49"];

/** Motorbikes on their way home. They keep a distance, slow down to stare, and swing around what is in the way. */
export class Traffic {
  readonly rides: Ride[] = [];
  private readonly herd: Herd;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler(0, 0, 0, "YXZ");
  private readonly p = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  /** People on the road slow down here. */
  stare: { x: number; share: number } | null = null;
  /** Somebody stands on the road: the near side stops in front of this point. */
  halt: number | null = null;
  private readonly warm = new THREE.Color("#FFE2AE");
  private readonly red = new THREE.Color("#FF3040");

  constructor(to: THREE.Object3D, paint: WorldPaint, count: number, private readonly road: { near: number; far: number; y: number; from: number; to: number; /** Everybody goes west on the near side, because the far one belongs to the tram. */ oneWay?: boolean }, seed = 4) {
    const m = new Mason(8192);
    motorbike(m);
    this.herd = paint.herd(to, m, count + 2, { mirror: true });
    const r = dice(seed);
    const width = (road.far - road.near) / 2;
    for (let i = 0; i < count; i++) {
      // Traffic keeps to the right: the near side goes west, the far side comes back.
      const dir = i % 2 && !road.oneWay ? 1 : -1;
      const lane = dir < 0 ? road.near + 1.0 + r() * (width - 1.7) : road.near + width + 0.6 + r() * (width - 1.6);
      this.rides.push({ x: road.from + ((road.to - road.from) * (i + r() * 0.7)) / count, z: lane, y: road.y, yaw: dir * (Math.PI / 2), speed: 6, wish: 5 + r() * 3.5, lane, dir, color: COLORS[Math.floor(r() * COLORS.length)], bend: 0 });
    }
  }

  update(dt: number) {
    for (const a of this.rides) {
      let wish = a.wish;
      if (this.stare) {
        const near = Math.exp(-(((a.x - this.stare.x) / 8) ** 2));
        wish *= 1 - near * this.stare.share * (a.dir < 0 ? 0.72 : 0.5);
      }
      if (this.halt !== null && a.dir < 0) {
        const gap = a.x - this.halt;
        if (gap > -0.5 && gap < 14) wish = Math.min(wish, Math.max(0, gap - 2) * 0.9);
      }
      for (const b of this.rides) {
        if (a === b || a.dir !== b.dir || Math.abs(a.z - b.z) > 0.8) continue;
        const gap = (b.x - a.x) * a.dir;
        if (gap > 0 && gap < 6) wish = Math.min(wish, gap < 2.4 ? b.speed * 0.4 : gap < 3.4 ? b.speed * 0.8 : b.speed * 0.98 + 0.05);
      }
      a.speed += (wish - a.speed) * Math.min(1, dt * 1.4);
      a.x += a.speed * a.dir * dt;
      const drift = Math.sin(a.x * 0.11 + a.lane * 3) * 0.28;
      const z = a.lane + drift;
      a.bend += ((z - a.z) * 3 - a.bend) * Math.min(1, dt * 3);
      a.z += (z - a.z) * Math.min(1, dt * 2);
      a.yaw = a.dir * (Math.PI / 2) - a.bend * 0.12 * a.dir;
      if (a.x > this.road.to) a.x = this.road.from;
      if (a.x < this.road.from) a.x = this.road.to;
    }
  }

  /** By day their lamps light nothing. */
  draw(field: Field, day: boolean, extra?: (herd: Herd) => void) {
    this.herd.begin();
    for (const a of this.rides) {
      this.e.set(0, a.yaw, a.bend * 0.1);
      this.herd.add(this.m.compose(this.p.set(a.x, a.y, a.z), this.q.setFromEuler(this.e), this.one), a.color);
      if (!day && Math.abs(a.x) < 32) {
        const c = Math.sin(a.yaw), d = Math.cos(a.yaw);
        field.shine(a.x + c * 0.5, 0.75, a.z + d * 0.5, this.warm, 1.15, 1.5, c, d, 0.55);
        field.shine(a.x - c * 0.9, 0.6, a.z - d * 0.9, this.red, 0.5, 0.45);
      }
    }
    extra?.(this.herd);
    this.herd.end();
  }
}

const STOP = -6;

/** The tram on the far rails. It comes, waits at its stop, and goes on up the hill. */
export class Tram {
  x = -52;
  speed = 0;
  /** How often its bell has rung: each time it sets off again. */
  bells = 0;
  private waits = 0;
  private stopped = false;
  private readonly herd: Herd;
  private readonly m = new THREE.Matrix4();

  constructor(to: THREE.Object3D, paint: WorldPaint, make: (m: Mason) => void, readonly z: number, private readonly y: number) {
    const m = new Mason(8192);
    make(m);
    this.herd = paint.herd(to, m, 1, { shadow: true });
  }

  update(dt: number, stare: { x: number; share: number } | null) {
    let wish = 6.2;
    const ahead = STOP - this.x;
    if (!this.stopped && ahead > -0.2) wish = Math.min(wish, Math.max(0.25, ahead * 0.55));
    if (!this.stopped && ahead < 0.15) {
      this.stopped = true;
      this.waits = 9;
    }
    if (this.waits > 0) {
      this.waits -= dt;
      wish = 0;
      if (this.waits <= 0) this.bells++;
    }
    // Whoever drives it looks across the street as well.
    if (stare && Math.abs(this.x - stare.x) < 9) wish *= 1 - 0.6 * stare.share;
    this.speed += (wish - this.speed) * Math.min(1, dt * 0.9);
    this.x += this.speed * dt;
    if (this.x > 62) {
      this.x = -62 - Math.random() * 60;
      this.stopped = false;
    }
  }

  draw() {
    this.herd.begin();
    if (Math.abs(this.x) < 58) this.herd.add(this.m.makeRotationY(Math.PI / 2).setPosition(this.x, this.y, this.z));
    this.herd.end();
  }
}
