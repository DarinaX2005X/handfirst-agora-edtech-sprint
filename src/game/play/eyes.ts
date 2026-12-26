import * as THREE from "three";
import type { Actor } from "../people/actor";
import type { Crowd } from "../people/crowd";
import { BONE } from "../people/rig";

const near = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The eyes one looks out of: at the height of a person, or bent over somebody who lies on the ground. */
export class Eyes {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.045, 260);
  yaw = -Math.PI / 2;
  pitch = -0.04;
  /** The pointer moves the view a few degrees, so that the place answers before anything is learned. */
  private driftX = 0;
  private driftY = 0;
  private readonly drift = { x: 0, y: 0 };
  /** Something that draws the eyes to itself for a while. */
  private call: { at: THREE.Vector3; left: number; force: number } | null = null;
  private low = 0;
  private bent = false;
  private readonly walkAt = new THREE.Vector3();
  private readonly headAt = new THREE.Vector3();
  readonly ahead = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private jolt = 0;
  private bob = 0;
  private time = 0;
  /** Wider when running, narrower when something holds the attention. */
  zoom = 1;
  private zoomed = 1;
  touched = 0;
  /** How far the pointer lifts the view: with both hands busy it is the only way to look up. */
  reach = 0.06;
  /** A fixed seat for the head, for what is seen best from one spot. */
  private readonly seatAt = new THREE.Vector3();
  private seated = false;
  private share = 0;
  /** Turning with the arrow keys: -1, 0 or 1. */
  spin = 0;

  /** Where the pointer is, from -1 to 1. */
  glance(x: number, y: number) {
    this.drift.x = x;
    this.drift.y = y;
  }

  home() {
    this.yaw = -Math.PI / 2;
    this.pitch = -0.04;
    this.call = this.hold = null;
    this.bent = false;
    this.seated = false;
    this.share = this.lifted = this.up = 0;
    this.low = this.jolt = 0;
    this.zoom = this.zoomed = 1;
  }

  turn(dx: number, dy: number) {
    // Something has happened there: for a moment nobody can look away, however much the hand pulls.
    if (this.call && this.call.force >= 1) return;
    this.yaw -= dx;
    this.pitch = Math.max(-1.35, Math.min(1.15, this.pitch - dy));
    this.touched = this.time;
    this.call = null;
    this.hold = null;
  }

  /** Draws the eyes to a point. A force of 1 cannot be resisted, less is a suggestion. */
  attend(at: THREE.Vector3 | [number, number, number], seconds: number, force = 0.7) {
    this.call = { at: Array.isArray(at) ? new THREE.Vector3(...at) : at.clone(), left: seconds, force };
  }

  /** Turns the eyes to a fixed direction. Needed for what lies right below them. */
  face(yaw: number, pitch: number, seconds: number) {
    this.call = null;
    this.hold = { yaw, pitch, left: seconds };
  }
  private hold: { yaw: number; pitch: number; left: number } | null = null;

  /** A look up to whoever speaks, and back to the hands by itself. */
  lift(seconds: number) {
    this.lifted = seconds;
  }
  private lifted = 0;
  private up = 0;

  shake(strength: number) {
    this.jolt = Math.max(this.jolt, strength);
  }

  seat(at: readonly [number, number, number] | null) {
    this.seated = at !== null;
    if (at) this.seatAt.set(...at);
  }

  bend(down: boolean) {
    this.bent = down;
  }

  /** `walked` is the way since the last frame, in metres. */
  update(dt: number, me: Actor, crowd: Crowd, walked: number, wide: boolean, arms: "none" | "both" | "right") {
    this.time += dt;
    if (this.spin) this.turn(this.spin * dt * 1.7, 0);
    const k = (rate: number) => 1 - Math.exp(-dt * rate);
    this.driftX += (this.drift.x - this.driftX) * k(4);
    this.driftY += (this.drift.y - this.driftY) * k(4);
    if (this.hold) {
      const f = k(5);
      this.yaw += near(this.yaw, this.hold.yaw) * f;
      this.pitch += (this.hold.pitch - this.pitch) * f;
      this.hold.left -= dt;
      if (this.hold.left <= 0) this.hold = null;
    } else if (this.call) {
      const p = this.camera.position;
      const c = this.call;
      const yaw = Math.atan2(c.at.x - p.x, c.at.z - p.z);
      const pitch = Math.atan2(c.at.y - p.y, Math.hypot(c.at.x - p.x, c.at.z - p.z));
      const f = k(3.4 * c.force);
      this.yaw += near(this.yaw, yaw) * f;
      this.pitch += (pitch - this.pitch) * f;
      c.left -= dt;
      if (c.left <= 0) this.call = null;
    }
    this.low = Math.min(1, Math.max(0, this.low + (this.bent ? dt : -dt) / 0.75));

    const pace = dt > 0 ? Math.min(1, walked / dt) : 0;
    this.bob += walked * 4.6;
    const size = me.root.size;
    this.walkAt.set(me.root.x + Math.sin(this.yaw) * 0.06, me.root.y + 1.58 * size + Math.sin(this.bob * 2) * 0.012 * pace, me.root.z + Math.cos(this.yaw) * 0.06);
    // Bent over somebody, the eyes sit where the head of the own body really is.
    crowd.matrix(me.row, BONE.neck, this.m);
    this.headAt.set(0, 1.66, 0.02).applyMatrix4(this.m);
    me.hidden = arms === "right" ? 3 : arms === "both" || this.low > 0.2 ? 1 : 2;
    const cam = this.camera;
    cam.position.lerpVectors(this.walkAt, this.headAt, smooth(this.low));
    this.share = Math.min(1, Math.max(0, this.share + (this.seated ? dt : -dt) / 0.5));
    if (this.share > 0) cam.position.lerp(this.seatAt, smooth(this.share));

    this.lifted -= dt;
    this.up += ((this.lifted > 0 ? 0.42 : 0) - this.up) * k(4);
    this.jolt *= Math.exp(-dt * 5);
    const j = this.jolt * 0.05;
    const yaw = this.yaw - this.driftX * 0.1 + Math.sin(this.time * 31) * j;
    const pitch = this.pitch + this.up + (this.driftY > 0 ? this.driftY * this.reach : this.driftY * 0.06) + Math.sin(this.time * 37 + 1) * j + Math.sin(this.time * 0.9) * 0.0035;
    cam.position.y += Math.sin(this.time * 41) * j * 0.4;
    this.ahead.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    this.m.lookAt(cam.position, this.headAt.copy(cam.position).add(this.ahead), cam.up);
    cam.quaternion.setFromRotationMatrix(this.m);
    cam.rotateZ(Math.sin(this.time * 0.7) * 0.004 + Math.sin(this.bob) * 0.0035 * pace);
    this.zoomed += (this.zoom - this.zoomed) * k(3);
    cam.fov = (wide ? 58 : 70) * this.zoomed * (1 + 0.12 * smooth(this.low));
  }
}
