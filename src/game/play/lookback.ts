import * as THREE from "three";
import type { Actor } from "../people/actor";
import { BONE } from "../people/rig";
import type { Run, Scenery } from "./run";
import type { Entry } from "./types";

/** Seconds in which the whole run flies backwards to its first moment. */
const REWIND = 3.6;
/** How slowly time goes where something went wrong and where it went right, and how fast where nothing changes. */
const LONG = 0.2;
const SHORT = 0.42;
const FAST = 16;

type Shot = { on: "him" | "hands" | "head" | "all"; who?: string; far: number; high: number };

/** From where one sees best what was done. */
function shotOf(e: Entry): Shot {
  if (e.act === "check-safety" || e.act === "clear-space") return { on: "all", far: 4.4, high: 1.5 };
  if (e.act === "hand-over") return { on: "all", far: 3, high: 1.35 };
  if (e.who) return { on: "head", who: e.who, far: 2.1, high: 0.12 };
  if (e.act === "call-ambulance" || e.act === "speaker-on" || e.act === "ask-for-doctor" || e.act === "reassure") return { on: "head", who: "me", far: 1.9, high: 0.1 };
  if (e.act === "shock" || e.act === "stand-clear" || e.act === "recovery-position") return { on: "him", far: 2.3, high: 1.15 };
  return { on: "hands", far: 1.95, high: 0.78 };
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * The run seen again. First time flies backwards to where it began. Then the street has as much colour as he
 * has blood, or air: it turns grey while nobody helps, and every push brings some of it back. At every
 * decision time almost stands still, and the eye goes close to what was done.
 */
export class LookBack {
  at: number;
  playing = true;
  readonly from: number;
  readonly to: number;
  /** 1 while time flies backwards, then 0. */
  rewinding = 1;
  private since = 0;
  private moments: Entry[] = [];
  private shot: { of: Entry | null; angle: number } = { of: null, angle: 0.5 };
  private near = 0;
  /** The side from which one sees him best from afar, where the eye is on its way there, and when to look again. */
  private free = 0.4;
  private round = 0.4;
  private looked = 0;
  private late = 0;
  /** Pictures for which the eye jumps instead of gliding: bones are known one picture late. */
  private cut = 2;
  private readonly eye = new THREE.Vector3();
  private readonly mark = new THREE.Vector3();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly driver = { x: 0, z: 5.3, y: -0.14, yaw: Math.PI / 2, color: "#1F8F7A", siren: false };
  private readonly ambulance = { x: 0, z: 5.5, y: -0.14, yaw: -Math.PI / 2, color: "#F2F6FF", siren: true };

  constructor(readonly run: Run) {
    const f = run.stage.film;
    this.from = f.times[0];
    this.to = f.times[Math.max(0, f.length - 1)];
    this.at = this.to;
    run.stage.outside = true;
    Object.assign(run.stage.feel, { narrow: 0, rush: 0, blur: 0, swim: 0, pulse: 0, flash: 0, dark: 0 });
    run.stage.phoneInHand = false;
    if (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.rewinding = 0;
      this.at = this.from;
    }
  }

  /** The moments at which it should almost stand still, in their order. */
  stopAt(entries: Entry[]) {
    this.moments = entries;
  }

  /** Straight to a moment that somebody has chosen. */
  seek(at: number) {
    this.rewinding = 0;
    this.at = clamp(at, this.from, this.to);
    this.cut = 2;
  }

  play(on = !this.playing) {
    if (on && this.at >= this.to) this.at = this.from;
    this.playing = on;
  }

  /** For a hand that draws along the line of time. */
  move(at: number) {
    this.rewinding = 0;
    this.at = clamp(at, this.from, this.to);
  }

  /** The moment nearest to now, and how far it is in seconds of the run. */
  private nearest() {
    let best: Entry | null = null, far = Infinity;
    for (const e of this.moments) {
      const d = this.run.fallAt + e.at - this.at;
      // What is coming counts from farther away than what has been.
      const w = d >= 0 ? d : -d * 1.35;
      if (w < far) [best, far] = [e, w];
    }
    return { best, far };
  }

  update(dt: number) {
    const { run } = this;
    const { stage, hands } = run;
    const before = this.at;
    this.since += dt;
    const { best, far } = this.nearest();
    if (this.rewinding) {
      const t = clamp(this.since / REWIND);
      const u = t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
      this.at = this.to + (this.from - this.to) * u;
      if (t >= 1) {
        this.rewinding = 0;
        this.cut = 2;
      }
    } else if (this.playing) {
      const slow = best?.verdict === "right" ? SHORT : LONG;
      const speed = clamp(slow + Math.max(0, far - 0.32) * 2.2, slow, FAST);
      this.at = Math.min(this.to, this.at + dt * speed);
      if (this.at >= this.to) this.playing = false;
    }

    const film = stage.film;
    const picture = film.find(this.at);
    film.show(picture);
    let now: Scenery = run.changes[0];
    for (const c of run.changes) if (c.at <= this.at) now = c;
    stage.aed = now.aed;
    stage.padsOn = now.pads;
    stage.phoneAt = now.phone;
    const him = run.him;
    him.figure = now.figure;
    him.dent = film.now[2] * 0.055;
    him.keep = 1;
    stage.visitors.length = 0;
    if (!Number.isNaN(film.now[0])) stage.visitors.push(Object.assign(this.ambulance, { x: film.now[0] }));
    if (!Number.isNaN(film.now[1])) stage.visitors.push(Object.assign(this.driver, { x: film.now[1] }));
    const vital = film.flow[Math.floor(picture)];
    run.restage(this.at, vital);
    if (this.at > before) {
      let waves = 0;
      for (const p of hands.pushes) if (p.at > before && p.at <= this.at && ++waves < 2) stage.wave(him.chest[0], him.chest[2], 0.85);
    }

    // The colour of the street is what still moves in his body.
    const air = stage.air.uniforms;
    const grey = (1 - run.colour(vital)) * 0.94;
    air.drain.value += (grey - air.drain.value) * (1 - Math.exp(-dt * (this.rewinding ? 3 : grey < air.drain.value ? 12 : 3.2)));

    this.film(dt, best, far);
    stage.frame(dt);
  }

  /* ---------------------------------------------------------------- the eye */

  private bone(a: Actor, bone: number, x: number, y: number, z: number, to: THREE.Vector3) {
    return to.set(x, y, z).applyMatrix4(this.run.stage.crowd.matrix(a.row, bone, this.m));
  }

  private target(s: Shot | null, to: THREE.Vector3) {
    const { stage, him } = this.run;
    const [x, , z] = him.chest;
    if (!s || s.on === "all") return to.set(x, 0.35 + Math.max(0, him.pose[1] - 0.2) * 0.7, z);
    if (s.on === "him") return to.set(x, 0.3, z);
    if (s.on === "head") {
      const a = s.who === "me" ? stage.me : stage.actors.get(s.who!);
      return a?.visible ? this.bone(a, BONE.head, 0, 1.56, 0.04, to) : to.set(x, 0.4, z);
    }
    // Between the hands of the one who helps and the chest they work on.
    const r = stage.me.figure.rest, i = BONE.handR * 3;
    this.bone(stage.me, BONE.handR, r[i], r[i + 1], r[i + 2], this.b);
    to.set(x, Math.max(0.2, him.chest[1]), z);
    return this.b.distanceTo(to) < 1.3 ? to.lerp(this.b, 0.55) : to;
  }

  /** How much people stand between the eye and what it wants to see. */
  private hidden(target: THREE.Vector3, s: Shot, angle: number) {
    const { stage, him } = this.run;
    const seen = s.who === "me" ? stage.me : s.who ? stage.actors.get(s.who) : null;
    const dx = Math.sin(angle) * s.far, dz = Math.cos(angle) * s.far, l = dx * dx + dz * dz;
    let much = 0;
    for (const a of stage.all) {
      if (!a.visible || a === him || a === seen || (!s.who && a === stage.me)) continue;
      const t = clamp(((a.root.x - target.x) * dx + (a.root.z - target.z) * dz) / l, 0.12, 1.12);
      const d = Math.hypot(target.x + dx * t - a.root.x, target.z + dz * t - a.root.z);
      if (d < 0.62) much += (0.62 - d) * 6;
    }
    return much;
  }

  /** The side from which nobody stands in the way, and behind which the street is worth seeing. */
  private side(target: THREE.Vector3, s: Shot) {
    let best = 0.4, least = Infinity;
    for (let k = 0; k < 14; k++) {
      const angle = -1.75 + k * 0.27;
      const ez = target.z + Math.cos(angle) * s.far;
      // From the street towards the shops is the best picture; over the wares and through walls there is none.
      const cost = Math.abs(angle - 0.35) * 0.35 + (ez < 1.35 ? (1.35 - ez) * 3 : 0) + (angle === this.shot.angle ? 0.8 : 0) + this.hidden(target, s, angle);
      if (cost < least) [best, least] = [angle, cost];
    }
    return best;
  }

  /** The eye never flies through anybody: it goes around, at an arm's length. */
  private around(eye: THREE.Vector3) {
    if (eye.y > 2) return;
    for (const a of this.run.stage.all) {
      if (!a.visible) continue;
      const lies = a.pose[1] < 0.3;
      const dx = eye.x - a.root.x, dz = eye.z - a.root.z, d = Math.hypot(dx, dz) || 0.01;
      const room = lies ? 0 : 0.72;
      if (d < room) {
        eye.x = a.root.x + (dx / d) * room;
        eye.z = a.root.z + (dz / d) * room;
      }
    }
  }

  private film(dt: number, best: Entry | null, far: number) {
    const { stage } = this.run;
    const { wide, feel } = stage;
    const close = this.rewinding ? 0 : smooth(clamp(1.25 - far / 1.6));
    let s = best ? shotOf(best) : null;
    // Whoever still stands needs more room than somebody on the ground.
    if (s?.on === "hands" && this.run.him.chest[1] > 0.7) s = { on: "hands", far: 2.7, high: 0.32 };
    if (s && best !== this.shot.of && (close > 0 || this.cut)) this.shot = { of: best, angle: this.side(this.target(s, this.a), s) };
    // Somebody has walked into the picture: the next shot from another side.
    this.late -= dt;
    if (s && this.shot.of === best && this.near > 0.45 && this.late < 0 && this.hidden(this.target(s, this.a), s, this.shot.angle) > 1.3) {
      this.shot = { of: best, angle: this.side(this.a, s) };
      this.late = 1.4;
      this.cut = 2;
    }
    this.near = this.cut ? close : this.near + (close - this.near) * (1 - Math.exp(-dt * 3.4));
    const n = this.near;

    // Far: a slow walk around him, to where nobody hides him. Close: at the height of whoever helps.
    const zoom = wide ? 1 : 1.24;
    this.target(null, this.a);
    this.looked -= dt;
    if (this.looked < 0) {
      this.looked = 0.9;
      this.free = this.side(this.a, { on: "all", far: 4.6 * zoom, high: 3 });
    }
    this.round += (this.free - this.round) * (this.cut ? 1 : 1 - Math.exp(-dt * 0.9));
    const turn = this.rewinding ? 0.4 + (1 - clamp(this.since / REWIND)) * 1.1 : this.round + Math.sin(stage.time * 0.11) * 0.14;
    const goal = this.a.clone();
    const R = (this.rewinding ? 5.4 : 4.6) * zoom, H = this.rewinding ? 3.6 : 3.0;
    const eye = this.b.set(this.a.x + Math.sin(turn) * R, H, this.a.z + Math.cos(turn) * R).clone();
    if (s && n > 0.001) {
      const t = this.target(s, this.a);
      // Somebody who lies there is looked at from above.
      if (s.on === "head" && t.y < 0.7) s = { ...s, far: 2.2, high: 0.95 };
      const drift = this.shot.angle + Math.sin(stage.time * 0.23) * 0.05;
      eye.lerp(this.b.set(t.x + Math.sin(drift) * s.far * zoom, Math.max(0.42, t.y + s.high), t.z + Math.cos(drift) * s.far * zoom), n);
      goal.lerp(t, n);
    }
    // The words stand at the lower edge, so what matters stays above the middle.
    goal.y -= (wide ? 0.16 - n * 0.08 : 0.3 - n * 0.08) * eye.distanceTo(goal);
    const k = this.cut ? 1 : 1 - Math.exp(-dt * 4.2);
    this.eye.lerp(eye, k);
    this.around(this.eye);
    this.mark.lerp(goal, k);
    this.cut = Math.max(0, this.cut - 1);

    const cam = stage.eyes.camera;
    cam.position.copy(this.eye);
    cam.lookAt(this.mark);
    stage.eyes.ahead.copy(this.mark).sub(this.eye).normalize();
    cam.fov = (wide ? 47 : 60) - n * 5;
    stage.centre.set(this.mark.x, 0.6, this.mark.z);
    const flies = this.rewinding ? Math.sin(clamp(this.since / REWIND) * Math.PI) : 0;
    feel.rush = flies * 0.5;
    feel.narrow = n * 0.16;
    feel.blur = n * 0.55;
    feel.focus = this.eye.distanceTo(this.a);
    for (const at of this.run.inNeed()) feel.focus = Math.max(feel.focus, this.eye.distanceTo(this.b.set(at.x, 0.4, at.z)));
    feel.pulse *= Math.exp(-dt * 6);
  }
}
