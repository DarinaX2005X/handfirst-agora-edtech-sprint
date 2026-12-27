import type * as THREE from "three";
import { LAYER } from "../engine/layers";
import { face, type Crowd, type Face } from "./crowd";
import type { Figure } from "./figures";
import type { Look } from "./look";
import { cycle, ease, hold, rebase, stride, type Move } from "./moves";
import { AT, SIZE, stance, type Root, type Stance } from "./rig";
import type { Ways } from "./ways";

/** One thing after another: where a person goes, turns and what the person does there. */
export type Task =
  | { go: readonly [number, number]; speed?: number }
  | { face: number | (() => readonly [number, number]) }
  | { move: Move; for?: number; fade?: number }
  | { run: () => void }
  | { until: () => boolean };

const UP = hold("stand", 0.2);
const TURN = Math.PI * 2;
const near = (a: number, b: number) => {
  let d = (b - a) % TURN;
  if (d > Math.PI) d -= TURN;
  if (d < -Math.PI) d += TURN;
  return d;
};

/** Somebody on stage: a body with a face, a way to go, eyes that look at things, and a mind that is given tasks. */
export class Actor {
  readonly root: Root;
  readonly face: Face = face();
  /** What the body looks like now. */
  readonly pose: Stance = stance();
  private readonly from: Stance = stance();
  private readonly aim: Stance = stance();
  private move: Move;
  private moved = 0;
  private fade = 0.4;
  private fading = 1;
  private way: [number, number][] = [];
  private speed = 0;
  private wish = 1.2;
  private stuck = 0;
  private closest = Infinity;
  private phase = Math.random();
  private tasks: Task[] = [];
  private task: Task | null = null;
  private spent = 0;
  private readonly loop: (() => Task[]) | null;
  /** What to do when nothing has been ordered. */
  rest: Move;
  /** A point in the world that the eyes and the head follow. */
  gaze: { x: number; y: number; z: number } | null = null;
  private gazeYaw = 0;
  private gazePitch = 0;
  /** How strongly the head follows, 0 to 1. */
  attention = 1;
  /** Seconds of speaking that are left. */
  talking = 0;
  private lips = 0;
  private wink = Math.random() * 4;
  fear = 0;
  /** Keeps its colours when all others lose them. */
  keep = 0;
  breath = 0;
  dent = 0;
  chest: [number, number, number] = [0, 1.2, 0];
  visible = true;
  /** How the own body looks to the others, when it holds itself differently for the own eyes. */
  outside: Stance | null = null;
  /** For the body one looks out of: 1 shows both arms, 2 nothing, 3 the right arm. */
  hidden = 0;
  /** The one it is about: the player holds on to him, and he is seen however near he is. */
  held = false;
  /** How far the wound on the left forearm has soaked the cloth, in metres. */
  stain = 0;
  /** Laid over the pose after everything else. */
  over: ((s: Stance, dt: number) => void) | null = null;
  readonly row: number;

  constructor(
    crowd: Crowd,
    public figure: Figure,
    public look: Look,
    at: { x: number; z: number; yaw: number; size?: number; head?: number },
    options: { rest?: Move; loop?: () => Task[] } = {},
  ) {
    this.row = crowd.enter(look);
    this.root = { x: at.x, y: 0, z: at.z, yaw: at.yaw, size: at.size ?? 1, head: at.head ?? 1 };
    this.rest = options.rest ?? hold("stand", 0.2, Math.random());
    this.loop = options.loop ?? null;
    this.move = this.rest;
    this.move.sample(0, this.pose);
  }

  /** Back to the beginning of the evening. */
  reset(at: { x: number; z: number; yaw: number; size?: number; head?: number }, rest: Move | undefined, cheer: number, visible: boolean) {
    Object.assign(this.root, { x: at.x, y: 0, z: at.z, yaw: at.yaw, size: at.size ?? 1, head: at.head ?? 1 });
    if (rest) this.rest = rest;
    this.move = this.rest;
    this.moved = Math.random() * 5;
    this.fading = 1;
    this.stepped = 0;
    this.speed = 0;
    this.order();
    this.gaze = null;
    this.gazeYaw = this.gazePitch = 0;
    this.talking = this.fear = this.keep = this.breath = this.dent = this.eyesShut = this.anger = 0;
    this.mouth = -1;
    this.face.pale = this.stain = 0;
    this.over = null;
    this.held = false;
    this.cheer = cheer;
    this.visible = visible;
    this.move.sample(this.moved, this.pose);
  }

  get walking() {
    return this.way.length > 0;
  }

  get busy() {
    return this.task !== null || this.tasks.length > 0;
  }

  /** Forgets everything and does this instead. */
  order(...tasks: Task[]) {
    this.turnBack = null;
    this.way.length = 0;
    this.task = null;
    this.tasks = tasks;
  }

  play(move: Move, fade = 0.4) {
    this.from.set(this.pose);
    this.move = move;
    this.moved = 0;
    this.fade = fade;
    this.fading = 0;
  }

  /** Goes on in another frame, for instance that of somebody lying on the ground, without a jump. */
  enter(to: { x: number; y?: number; z: number; yaw: number }, move: Move, fade = 0.6) {
    const next: Root = { ...this.root, y: 0, ...to };
    rebase(this.pose, this.root, next);
    Object.assign(this.root, next);
    this.way.length = 0;
    this.play(move, fade);
  }

  /** Back from such a frame onto the own feet. */
  leave(move: Move = this.rest, fade = 0.7) {
    const s = this.pose;
    const c = Math.cos(this.root.yaw), d = Math.sin(this.root.yaw);
    const x = (s[AT.footL] + s[AT.footR]) / 2, z = (s[AT.footL + 2] + s[AT.footR + 2]) / 2;
    this.enter({ x: this.root.x + (c * x + d * z) * this.root.size, z: this.root.z + (c * z - d * x) * this.root.size, yaw: this.root.yaw }, move, fade);
  }

  /** A step or two to the side in the middle of whatever one does, and then turned to the same thing again. */
  stepAside(ways: Ways, x: number, z: number, facing: readonly [number, number]) {
    this.walkTo(ways, x, z, 1.7);
    this.turnBack = facing;
  }
  private turnBack: readonly [number, number] | null = null;

  /** On the own feet, and not sitting, crouching or lying. */
  get upright() {
    return this.pose[1] > 0.74;
  }

  walkTo(ways: Ways, x: number, z: number, speed = 1.25) {
    this.turnBack = null;
    this.way = ways.path(this.root.x, this.root.z, x, z);
    this.wish = speed;
    this.stuck = 0;
    this.closest = Infinity;
  }

  turnTo(yaw: number, dt: number, rate = 5) {
    const d = near(this.root.yaw, yaw);
    this.root.yaw += Math.sign(d) * Math.min(Math.abs(d), rate * dt * Math.min(1, 0.25 + Math.abs(d)));
    return Math.abs(d) < 0.06;
  }

  say(seconds: number) {
    this.talking = seconds;
  }

  private think(ways: Ways, dt: number) {
    if (!this.task) {
      if (!this.tasks.length && this.loop) this.tasks = this.loop();
      this.task = this.tasks.shift() ?? null;
      this.spent = 0;
      const t = this.task;
      if (!t) return;
      if ("go" in t) {
        // Whoever sat or crouched gets up first.
        this.play(UP, 0.45);
        this.walkTo(ways, t.go[0], t.go[1], t.speed);
      }
      else if ("move" in t) this.play(t.move, t.fade);
      else if ("run" in t) t.run();
    }
    // What has just been run may have given new orders: they begin with the next picture.
    const t = this.task;
    if (!t) return;
    this.spent += dt;
    let done = false;
    if ("go" in t) done = !this.walking;
    else if ("face" in t) {
      const goal = typeof t.face === "number" ? t.face : Math.atan2(t.face()[0] - this.root.x, t.face()[1] - this.root.z);
      done = this.turnTo(goal, dt) || this.spent > 2;
    } else if ("move" in t) done = this.spent >= (t.for ?? (t.move.length === Infinity ? 1 : t.move.length));
    else if ("until" in t) done = t.until();
    else done = true;
    if (done) this.task = null;
  }

  /** Goes on to where it was going, by a way that is free now. */
  replan(ways: Ways) {
    const goal = this.way.at(-1);
    if (goal) this.way = ways.path(this.root.x, this.root.z, goal[0], goal[1]);
  }

  update(dt: number, ways: Ways, others: readonly Actor[]) {
    this.think(ways, dt);
    // On the way: towards the next point, around whoever stands there.
    if (this.way.length) {
      const [gx, gz] = this.way[0];
      let dx = gx - this.root.x, dz = gz - this.root.z;
      const d = Math.hypot(dx, dz);
      // Whoever does not get on for a while squeezes through.
      this.stuck = d < this.closest - 0.02 ? Math.max(0, this.stuck - dt * 2) : this.stuck + dt;
      this.closest = Math.min(this.closest, d);
      if (d < (this.way.length > 1 ? 0.35 : 0.12)) {
        this.way.shift();
        this.closest = Infinity;
      } else {
        dx /= d;
        dz /= d;
        for (const o of others) {
          if (o === this || o === this.ignores || !o.visible) continue;
          const ox = this.root.x - o.root.x, oz = this.root.z - o.root.z;
          const r = Math.hypot(ox, oz);
          if (r < 0.75 && r > 0.01 && this.stuck < 0.7) {
            const push = (0.75 - r) * 1.7;
            dx += (ox / r) * push - (oz / r) * push * 0.7;
            dz += (oz / r) * push + (ox / r) * push * 0.7;
          }
        }
        const slow = this.way.length === 1 ? Math.min(1, 0.35 + d * 0.9) : 1;
        const yaw = Math.atan2(dx, dz);
        const off = Math.abs(near(this.root.yaw, yaw));
        this.turnTo(yaw, dt, 7);
        // The player's own legs obey at once, whichever way the body looks.
        this.speed += (this.wish * slow * (this.brisk ? 1 : Math.max(0.15, 1 - off * 0.7)) - this.speed) * Math.min(1, dt * (this.brisk ? 16 : 6));
        const to = this.brisk ? yaw : this.root.yaw;
        const nx = this.root.x + Math.sin(to) * this.speed * dt, nz = this.root.z + Math.cos(to) * this.speed * dt;
        // Nobody steps onto somebody who lies there, however the others push him.
        const onto = (x: number, z: number) => ways.lies(x, z) && !ways.lies(this.root.x, this.root.z);
        if (!onto(nx, nz)) {
          this.root.x = nx;
          this.root.z = nz;
        } else if (!onto(nx, this.root.z)) this.root.x = nx;
        else if (!onto(this.root.x, nz)) this.root.z = nz;
      }
    } else {
      this.speed = Math.max(0, this.speed - dt * 5);
      const to = this.turnBack;
      if (to && this.turnTo(Math.atan2(to[0] - this.root.x, to[1] - this.root.z), dt)) this.turnBack = null;
    }
    const going = this.speed > 0.08;
    const size = this.root.size;
    if (going) {
      this.phase += (this.speed * dt) / cycle(this.speed / size, size);
      stride(this.phase, this.speed / size, size, this.aim);
      if (this.fading >= 1 && this.stepped < 1) this.stepped = Math.min(1, this.stepped + dt * 5);
    } else this.stepped = Math.max(0, this.stepped - dt * 4);
    this.moved += dt;
    this.fading = Math.min(1, this.fading + dt / Math.max(0.01, this.fade));
    this.move.sample(this.moved, this.pose);
    if (this.fading < 1) {
      const u = ease(this.fading);
      for (let i = 0; i < SIZE; i++) this.pose[i] = this.from[i] + (this.pose[i] - this.from[i]) * u;
    }
    if (this.stepped > 0) {
      if (going) this.last.set(this.aim);
      const u = ease(this.stepped);
      for (let i = 0; i < SIZE; i++) this.pose[i] += (this.last[i] - this.pose[i]) * u;
    }
    this.over?.(this.pose, dt);
    this.watch(dt);
    this.live(dt);
  }
  /** Starts and turns without any delay. */
  brisk = false;
  /** Whom this person walks past without giving way. */
  ignores: Actor | null = null;
  private stepped = 0;
  private readonly last: Stance = stance();

  /** Eyes first, then the head, then the shoulders. */
  private watch(dt: number) {
    let yaw = 0, pitch = 0;
    const s = this.pose;
    if (this.gaze) {
      const dx = this.gaze.x - this.root.x, dz = this.gaze.z - this.root.z;
      const eye = (s[1] + 0.62) * this.root.size;
      yaw = near(this.root.yaw + s[AT.turn], Math.atan2(dx, dz));
      pitch = Math.atan2(eye - this.gaze.y, Math.hypot(dx, dz)) - s[AT.turn + 1] - s[AT.spine + 1] - s[AT.chest + 1];
      if (Math.abs(yaw) > 1.9) yaw = pitch = 0;
    }
    yaw = Math.max(-1.25, Math.min(1.25, yaw)) * this.attention;
    pitch = Math.max(-0.5, Math.min(0.85, pitch)) * this.attention;
    const k = Math.min(1, dt * 6);
    this.gazeYaw += (yaw - this.gazeYaw) * k;
    this.gazePitch += (pitch - this.gazePitch) * k;
    const f = this.face;
    const quick = Math.min(1, dt * 16);
    f.gazeX += (Math.max(-1, Math.min(1, (yaw - this.gazeYaw) * 2.2 + this.gazeYaw * 0.3)) - f.gazeX) * quick;
    f.gazeY += (Math.max(-1, Math.min(1, (this.gazePitch - pitch) * 2 - this.gazePitch * 0.4)) - f.gazeY) * quick;
    if (this.gaze || Math.abs(this.gazeYaw) + Math.abs(this.gazePitch) > 0.01) {
      const w = this.gaze ? this.attention : 1;
      s[AT.neck] = s[AT.neck] * (1 - w) + this.gazeYaw * 0.38;
      s[AT.head] = s[AT.head] * (1 - w) + this.gazeYaw * 0.4;
      s[AT.chest] += this.gazeYaw * 0.14;
      s[AT.neck + 1] = s[AT.neck + 1] * (1 - w) + this.gazePitch * 0.45;
      s[AT.head + 1] = s[AT.head + 1] * (1 - w) + this.gazePitch * 0.45;
    }
  }

  /** Blinking, speaking and being afraid. */
  private live(dt: number) {
    const f = this.face;
    this.wink -= dt;
    if (this.wink < 0) this.wink = 1.6 + Math.random() * 4 * (1 - this.fear * 0.6);
    const lid = this.wink < 0.14 ? Math.sin((this.wink / 0.14) * Math.PI) : 0;
    if (this.eyesShut < 0.02) f.blink = lid * 0.98;
    else f.blink += (this.eyesShut - f.blink) * Math.min(1, dt * 9);
    let jaw = 0.02 + this.fear * 0.2 * (0.6 + 0.4 * Math.sin(this.moved * 1.3));
    if (this.talking > 0) {
      this.talking -= dt;
      this.lips += dt * 13;
      jaw = 0.18 + 0.4 * Math.abs(Math.sin(this.lips) * Math.sin(this.lips * 0.43 + 1)) + this.fear * 0.15;
    }
    if (this.mouth >= 0) jaw = this.mouth;
    f.jaw += (jaw - f.jaw) * Math.min(1, dt * 22);
    const k = Math.min(1, dt * 5);
    f.raise += (this.fear * 0.9 - f.raise) * k;
    f.worry += (this.fear - this.anger - f.worry) * k;
    f.smile += (this.cheer - this.fear * 0.7 - f.smile) * k;
  }
  /** Set from outside for somebody who is ill. */
  eyesShut = 0;
  mouth = -1;
  anger = 0;
  cheer = 0.25;

  write(crowd: Crowd) {
    crowd.write(this.row, this.figure, this.pose, this.root, this.face, this.keep, this.breath, this.dent, this.chest, this.hidden, this.stain);
  }

  /** Puts the person into the pictures of this frame, as fine as the distance asks for. */
  show(crowd: Crowd, eye: THREE.Vector3, ahead: THREE.Vector3, centre: THREE.Vector3, light = 0) {
    if (!this.visible) return;
    const dx = this.root.x - eye.x, dz = this.root.z - eye.z;
    const d = Math.hypot(dx, dz);
    // Whoever stands well behind the eyes is not drawn, and nobody is seen from inside.
    if ((d > 0.4 || !this.upright || this.held) && (d < 2.2 || dx * ahead.x + dz * ahead.z > d * 0.12)) {
      crowd.show(this.row, this.figure, light > 1 ? (d < 3.4 && light < 3 ? 1 : 2) : d < 3.4 ? 0 : d < 11 ? 1 : 2, LAYER.eye);
      if (d < 12 && !light) crowd.show(this.row, this.figure, 2, LAYER.mirror);
    }
    if (Math.hypot(this.root.x - centre.x, this.root.z - centre.z) < 7.2) crowd.show(this.row, this.figure, d < 3.4 && light < 2 ? 1 : 2, LAYER.shadow);
  }
}
