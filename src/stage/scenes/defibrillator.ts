import * as THREE from "three";
import { bone } from "../bones";
import type { Person } from "../figure";
import type { Palette } from "../material";
import { LOOKS } from "../people";
import type { HandPose, Pose } from "../pose";
import { defibrillator, pad } from "../props";
import { stroke } from "../spring";
import { lying, pressing } from "./poses";
import { Actor, type Carry, type LessonScene, Room, type View } from "./room";

type Picture = "aed-arrives" | "aed-switch-on" | "aed-bare-chest" | "aed-pads" | "aed-clear" | "aed-after-shock" | "aed-no-shock" | "aed-round";

const VIEWS: Record<Picture, View> = {
  "aed-arrives": { from: [-0.7, 1.2, 3.7], at: [0.24, 0.74, -0.1], fov: 31 },
  "aed-switch-on": { from: [-0.45, 1.05, 2.55], at: [0.4, 0.5, 0.02], fov: 31 },
  "aed-bare-chest": { from: [-0.4, 1.3, 2.3], at: [0.24, 0.45, 0], fov: 31 },
  "aed-pads": { from: [0.42, 1.62, 0.92], at: [0.06, 0.15, 0.03], fov: 27 },
  "aed-clear": { from: [-0.2, 1.6, 2.85], at: [0.04, 0.5, -0.1], fov: 33 },
  "aed-after-shock": { from: [-0.3, 1.45, 2.3], at: [0.12, 0.47, -0.1], fov: 31 },
  "aed-no-shock": { from: [-0.27, 1.05, 1.85], at: [0.42, 0.22, 0.1], fov: 28 },
  "aed-round": { from: [0.05, 2.1, 2.7], at: [0.14, 0.4, 0.0], fov: 33 },
};

const MAI: Palette = { ...LOOKS.lan, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"], trousers: ["#3C5F8A", "#1E2F55"], shoe: ["#FFF3E6", "#D9A9A0"] };
const WIFE: Palette = { ...LOOKS.lan, top: ["#3FA9E0", "#1E5A9A"], trim: ["#8FD0F2", "#3F7FB5"], trousers: ["#6B2145", "#3A0A1E"], shoe: ["#FFD27A", "#D9893F"] };

const kneel = (back = 0): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [0.13, 0.09, -0.32 - back], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.14, -0.2, 1] },
  footR: { at: [-0.13, 0.09, -0.32 - back], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.14, -0.2, 1] },
});
const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];
const OPEN: HandPose["bend"] = [0.02, 0.04, 0.03, 0.05, 0.1];

/** Running, the machine in the left hand. */
const run = (step: 1 | -1): Pose => ({
  hips: [0, 0.89, 0],
  turn: [step * 0.12, 0.2, 0],
  spine: [step * -0.1, 0.1, 0],
  chest: [step * -0.12, 0.06, 0],
  neck: [0, -0.1, 0],
  head: [0, -0.12, 0],
  shoulders: [0.05, -0.02],
  handL: { at: [0.31, 0.8, 0.06], fingers: [0, -1, 0.12], palm: [-1, 0, 0], elbow: [0.6, 0, -1], bend: [0.5, 0.8, 0.85, 0.85, 0.85] },
  handR: { at: [-0.27, 1.04, step > 0 ? 0.36 : -0.05], fingers: [0.2, 0.5, 1], palm: [1, 0, 0], elbow: [-0.5, -0.4, -1], bend: [0.4, 0.6, 0.62, 0.64, 0.66] },
  footL: { at: step > 0 ? [0.08, 0.1, 0.4] : [0.08, 0.34, -0.42], toe: step > 0 ? [0, 0.15, 1] : [0, -0.9, 0.3], sole: step > 0 ? [0, -1, 0.15] : [0, -0.3, -1], knee: [0.05, 0.1, 1] },
  footR: { at: step > 0 ? [-0.08, 0.34, -0.42] : [-0.08, 0.1, 0.4], toe: step > 0 ? [0, -0.9, 0.3] : [0, 0.15, 1], sole: step > 0 ? [0, -0.3, -1] : [0, -1, 0.15], knee: [-0.05, 0.1, 1] },
});

/** Where the wrist is while the finger stands above a button and while it lies on it. */
const BUTTONS = {
  power: [[-0.081, 0.322, 0.237], [-0.065, 0.279, 0.251]],
  shock: [[0.02, 0.326, 0.274], [0.036, 0.283, 0.288]],
} as const;

/** Kneeling before the machine, one finger above one of its buttons. `down` 1: pressed. */
const reaching = (down: 0 | 1, button: keyof typeof BUTTONS): Pose => ({
  hips: [0, 0.42, -0.05],
  turn: [0, button === "shock" ? 0.5 : 0.42, 0],
  spine: [0, 0.2, 0],
  chest: [0, 0.12, 0],
  neck: [0, 0.02, 0],
  head: [0, 0.06, 0],
  shoulders: [0.06, 0.06],
  handL: { at: [0.27, 0.36, 0.2], fingers: [-0.1, -0.5, 0.8], palm: [0, -1, -0.3], elbow: [1, 0, -0.4], bend: EASY },
  handR: { at: BUTTONS[button][down], fingers: [0.11, -0.79, 0.61], palm: [-0.1, -0.61, -0.78], elbow: [-1, 0.4, -0.4], bend: [0.5, 0, 0.9, 0.95, 1] },
  ...kneel(0.06),
});

const push = pressing(0);
const raised = (h: HandPose): HandPose => ({ ...h, at: [h.at[0], h.at[1] + 0.17, h.at[2] - 0.03] });

const P = {
  push,
  pushed: pressing(1),
  /** The hands in the air above the chest, ready to go on. */
  ready: { ...push, turn: [0, 0.42, 0], handL: raised(push.handL), handR: raised(push.handR) } as Pose,
  /** Kneeling back, both palms in the air. */
  away: {
    hips: [0, 0.46, -0.6],
    turn: [0, -0.02, 0],
    spine: [0, 0.02, 0],
    chest: [0, 0.02, 0],
    neck: [0, 0.16, 0],
    head: [0, 0.18, 0],
    shoulders: [0.12, 0.12],
    handL: { at: [0.3, 1.0, -0.36], fingers: [0.2, 1, 0.1], palm: [-0.1, -0.1, 1], elbow: [1, -0.9, -0.1], bend: OPEN, spread: 0.9 },
    handR: { at: [-0.3, 1.0, -0.36], fingers: [-0.2, 1, 0.1], palm: [0.1, -0.1, 1], elbow: [-1, -0.9, -0.1], bend: OPEN, spread: 0.9 },
    footL: { at: [0.13, 0.09, -0.94], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.14, -0.2, 1] },
    footR: { at: [-0.13, 0.09, -0.94], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.14, -0.2, 1] },
  } as Pose,
  runA: run(1),
  runB: run(-1),
  point: reaching(0, "power"),
  press: reaching(1, "power"),
  aim: reaching(0, "shock"),
  fire: reaching(1, "shock"),
  /** At his head, far enough from the one who pushes, both hands at the collar of the shirt. */
  bare: {
    hips: [0, 0.44, 0.02],
    turn: [0, 0.6, 0],
    spine: [0, 0.22, 0],
    chest: [0, 0.14, 0],
    neck: [0, -0.02, 0],
    head: [0, 0.04, 0],
    shoulders: [0.08, 0.08],
    handL: { at: [0.13, 0.3, 0.62], fingers: [-0.3, -0.45, 0.85], palm: [-0.4, -0.8, -0.2], elbow: [1, 0.2, -0.3], bend: [0.5, 0.5, 0.55, 0.6, 0.65] },
    handR: { at: [-0.12, 0.31, 0.63], fingers: [0.3, -0.45, 0.85], palm: [0.4, -0.8, -0.2], elbow: [-1, 0.2, -0.3], bend: [0.5, 0.5, 0.55, 0.6, 0.65] },
    ...kneel(-0.02),
  } as Pose,
  /** Somebody who holds the hand of the man on the ground. */
  hold: {
    hips: [0, 0.4, 0],
    turn: [0, 0.4, 0],
    spine: [0, 0.2, 0],
    chest: [0, 0.14, 0],
    neck: [0.1, 0.05, 0],
    head: [0.35, 0.1, 0.05],
    shoulders: [0.08, 0.08],
    handL: { at: [0.08, 0.27, 0.36], fingers: [-0.6, -0.1, 0.7], palm: [-0.3, -1, 0], elbow: [1, 0, -0.3], bend: [0.3, 0.5, 0.52, 0.54, 0.56] },
    handR: { at: [-0.05, 0.2, 0.36], fingers: [0.6, 0, 0.7], palm: [0.2, 1, 0], elbow: [-1, 0, -0.3], bend: [0.3, 0.45, 0.48, 0.5, 0.52] },
    ...kneel(),
  } as Pose,
  /** She has let go and moved back, her hands at her own chest. */
  gone: {
    hips: [0, 0.42, -0.34],
    turn: [0, -0.04, 0],
    spine: [0, 0.04, 0],
    chest: [0, 0.04, 0],
    neck: [0.1, 0.12, 0],
    head: [0.3, 0.14, 0],
    shoulders: [0.16, 0.16],
    handL: { at: [0.13, 0.86, -0.1], fingers: [-0.5, 1, 0], palm: [-0.3, 0, -1], elbow: [1, -1, 0], bend: EASY },
    handR: { at: [-0.13, 0.84, -0.1], fingers: [0.5, 1, 0], palm: [0.3, 0, -1], elbow: [-1, -1, 0], bend: EASY },
    ...kneel(0.34),
  } as Pose,
  /** His arms close to the body, so that floor can be seen between him and everybody. */
  flat: lying,
  close: { ...lying, handL: { ...lying.handL, at: [0.34, 0.045, -0.3] }, handR: { ...lying.handR, at: [0.34, 0.045, 0.3], fingers: [0.95, -0.05, 0.1] } } as Pose,
  /** His hand lies in the hands of his wife. */
  held: { ...lying, handL: { ...lying.handL, at: [0.34, 0.045, -0.3] }, handR: { at: [0.36, 0.215, 0.36], fingers: [0.85, 0.2, 0.45], palm: [0.1, 0.9, -0.3], elbow: [0, -0.4, 1], bend: [0.3, 0.4, 0.45, 0.5, 0.55] } } as Pose,
};

type Sign = "off" | "on" | "shock" | "none";
type Line = [number, number][];
const BEAT: Line = [[26, 88], [78, 88], [100, 40], [132, 134], [156, 88], [214, 88]];
const FLASH: Line = [[136, 14], [82, 92], [116, 92], [102, 154], [160, 72], [124, 72]];

/** What stands on the small screen of the machine: signs, so that nobody has to read. */
function sign(kind: Sign) {
  const c = document.createElement("canvas");
  c.width = 240;
  c.height = 168;
  const p = c.getContext("2d")!;
  const line = (points: Line) => {
    p.beginPath();
    points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  };
  p.fillStyle = kind === "off" ? "#06443F" : "#A6F2D9";
  p.fillRect(0, 0, 240, 168);
  p.fillStyle = p.strokeStyle = "#3A0A1E";
  p.lineCap = p.lineJoin = "round";
  if (kind === "on") {
    p.lineWidth = 13;
    line(BEAT);
    p.stroke();
  }
  if (kind === "shock" || kind === "none") {
    line(FLASH);
    p.fill();
  }
  if (kind === "none") {
    p.strokeStyle = "#D6233F";
    p.lineWidth = 18;
    line([[52, 24], [188, 144]]);
    p.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

/** On each pad stands a small body, and on it the place where this pad belongs. */
function drawing(which: number) {
  const c = document.createElement("canvas");
  c.width = 246;
  c.height = 156;
  const p = c.getContext("2d")!;
  p.fillStyle = "#A6F2D9";
  p.fillRect(0, 0, 246, 156);
  p.fillStyle = "#0C655D";
  p.beginPath();
  p.arc(123, 27, 19, 0, 7);
  p.roundRect(76, 52, 94, 100, [30, 30, 8, 8]);
  p.roundRect(50, 56, 20, 86, 10);
  p.roundRect(176, 56, 20, 86, 10);
  p.fill();
  p.fillStyle = "#FF5B5C";
  p.beginPath();
  if (which === 0) p.roundRect(82, 60, 30, 24, 5);
  else p.roundRect(144, 92, 24, 32, 5);
  p.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.052).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map }));
  face.position.y = 0.0062;
  return face;
}

/** A pad may lie this far from its place and is still right, in metres. */
const NEAR = 0.05;
/** Where the pad waits for the hand of the learner. */
const WAITING = new THREE.Vector3(-0.16, 0.36, 0.4);
/**
 * Where the two pads belong on the standing figure: under the right collarbone, and on the left side of the
 * chest under the armpit. With each place the way the skin looks there, and the way the long side runs.
 */
const PLACES = [
  { at: [-0.098, 1.305, 0.104], skin: [-0.28, 0.42, 0.86], long: [0.72, -0.62, 0.3] },
  { at: [0.15, 1.155, 0.045], skin: [0.84, 0.02, 0.54], long: [0.12, 1, -0.1] },
] as const;

/** The second lesson: a helper brings a machine, and the pushing goes on around it. */
export class DefibrillatorRoom extends Room implements LessonScene {
  private lan!: Actor;
  private mai!: Actor;
  private wife!: Actor;
  private dressed!: Actor;
  private bared!: Actor;
  private readonly machine: THREE.Group;
  private readonly lid: THREE.Object3D;
  private readonly screen: THREE.Mesh;
  private readonly signs = new Map<Sign, THREE.Material>();
  private readonly pads: THREE.Group[] = [];
  private readonly marks: THREE.Mesh[] = [];
  private readonly spots: { at: THREE.Vector3; turn: THREE.Quaternion }[] = [];
  /** For each pad: the place it sticks to, or null while it is loose. */
  private stuck: (number | null)[] = [null, null];
  private readonly loose = WAITING.clone();
  private readonly wanted = WAITING.clone();
  private carrying = false;
  /** How far each place is from where the pointer looks, in metres. */
  private readonly far = [1, 1];
  private missed = false;
  private bare = false;
  private pushing = true;
  private running = false;
  private tapped = 0;
  private flash = 0;
  private open = 1;
  private lidAt = 1;
  private came = 1;
  private down = 0;
  private beaten = false;

  constructor() {
    super(VIEWS, "aed-arrives");
    this.machine = this.put(defibrillator(this.lamp.light), 0.52, 0, 0.36);
    this.machine.scale.setScalar(1.12);
    this.lid = this.machine.children[2];
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.0735).rotateX(-Math.PI / 2));
    this.screen.position.set(-0.05, 0.1025, 0.025);
    this.machine.add(this.screen);
  }

  async load() {
    const [lan, mai, wife, dressed, bared] = await Promise.all([
      this.join("lan", LOOKS.lan),
      this.join("mai", MAI),
      this.join("mai", WIFE),
      this.join("minh", LOOKS.minh),
      this.join("minh-bare", LOOKS.minh),
    ]);
    this.lan = new Actor(lan, P.push);
    this.mai = new Actor(mai, P.runA);
    this.wife = new Actor(wife, P.hold);
    this.dressed = new Actor(dressed, P.flat);
    this.bared = new Actor(bared, P.flat);
    // He lies the other way round than in the first lesson, so that both places for the pads can be seen.
    dressed.mesh.rotation.y = bared.mesh.rotation.y = Math.PI;
    wife.mesh.position.set(-0.72, 0, -0.62);
    wife.mesh.rotation.y = 0.75;
    for (const kind of ["off", "on", "shock", "none"] as const) this.signs.set(kind, sign(kind));
    this.places(bared);
    this.set("aed-arrives", true);
    this.tick(0);
  }

  /** Below the right collarbone, and on the left side under the armpit. */
  private places(man: Person) {
    const chest = man.bones[bone("chest")];
    const rest = man.rest[bone("chest")];
    this.bared.tick(1);
    man.mesh.updateMatrixWorld(true);
    for (const { at, skin, long } of PLACES) {
      const up = new THREE.Vector3(...skin).normalize();
      const along = new THREE.Vector3(...long).addScaledVector(up, -up.dot(new THREE.Vector3(...long))).normalize();
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.003, 0.088), new THREE.MeshBasicMaterial({ color: "#FFB13D", transparent: true, opacity: 0 }));
      mark.position.set(at[0] - rest.x, at[1] - rest.y, at[2] - rest.z);
      mark.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, up, along.clone().cross(up)));
      chest.add(mark);
      mark.updateWorldMatrix(true, false);
      this.marks.push(mark);
      this.spots.push({ at: mark.getWorldPosition(new THREE.Vector3()), turn: mark.getWorldQuaternion(new THREE.Quaternion()) });
      const one = pad(this.lamp.light);
      one.add(drawing(this.pads.length));
      this.pads.push(this.put(one, 0, 0, 0));
    }
  }

  private says(kind: Sign) {
    this.screen.material = this.signs.get(kind)!;
  }

  protected set(picture: string, atOnce: boolean) {
    const m = picture as Picture;
    const late = m === "aed-clear" || m === "aed-after-shock" || m === "aed-no-shock";
    this.flash = 0;
    this.missed = this.carrying = false;
    this.running = m === "aed-arrives";
    this.came = this.running && !atOnce ? 0 : 1;
    this.bare = late || m === "aed-pads";
    this.stuck = late ? [0, 1] : [null, null];
    this.open = this.running || m === "aed-round" ? 0 : 1;
    if (atOnce) this.lidAt = this.open;
    this.loose.copy(WAITING);
    this.wanted.copy(WAITING);
    if (m === "aed-no-shock") this.says("none");
    else if (m === "aed-clear") this.says("shock");
    else this.says(m === "aed-arrives" || m === "aed-switch-on" || m === "aed-round" ? "off" : "on");

    this.work(m !== "aed-clear" && m !== "aed-after-shock", atOnce);
    if (m === "aed-after-shock") this.lan.to(P.ready, P.ready, atOnce);
    if (this.running) this.mai.to(P.runA, P.runB, atOnce);
    else if (m === "aed-bare-chest") this.mai.to(P.bare, P.bare, atOnce);
    else if (late) this.mai.to(P.aim, P.fire, atOnce);
    else this.mai.to(P.point, P.press, atOnce);
    this.wife.to(P.hold, P.hold, atOnce);
    this.bared.to(m === "aed-clear" ? P.held : late ? P.close : P.flat, undefined, atOnce);
  }

  private work(on: boolean, atOnce = false) {
    this.pushing = on;
    if (on) this.lan.to(P.push, P.pushed, atOnce);
    else this.lan.to(P.away, P.away, atOnce);
  }

  states() {
    const all = (Object.keys(VIEWS) as Picture[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    const whole = () => {
      this.show("aed-round", true);
      for (let i = 0; i < 6; i++) this.picked(i);
      this.tick(0.05);
    };
    return [...all, whole, () => this.show("aed-arrives", true)];
  }

  jolt() {
    this.tapped = 1;
    if (this.picture === "aed-switch-on") this.says("on");
  }

  /** The two scenes before the shock. */
  breathe(show: string) {
    const holds = show === "relative-holds-hand";
    this.wife.to(holds ? P.hold : P.gone);
    this.bared.to(holds ? P.held : P.close);
  }

  /** The right answer happens at once in the picture. In the last step the round grows with the order the learner finds. */
  picked(i: number) {
    if (this.picture === "aed-bare-chest" && i === 0) this.bare = true;
    if (this.picture === "aed-after-shock" && i === 0) this.work(true);
    if (this.picture === "aed-clear") this.shock();
    if (this.picture !== "aed-round") return;
    if (i === 0) {
      this.open = 1;
      this.tapped = 1;
      this.says("on");
    }
    if (i === 1) this.bare = true;
    if (i === 2) this.stuck = [0, 1];
    if (i === 3) {
      this.work(false);
      this.bared.to(P.close);
      this.mai.to(P.aim, P.fire);
    }
    if (i === 4) this.shock();
    if (i === 5) this.work(true);
  }

  private shock() {
    this.flash = 1;
    this.tapped = 1;
    this.pulse.beat(1);
  }

  readonly carry: Carry = {
    to: (x, y) => {
      const ray = this.sight(x, y);
      // What counts is what the learner sees: how far the place lies from the line of sight, not from a height above it.
      this.spots.forEach((s, i) => (this.far[i] = ray.distanceToPoint(s.at)));
      const near = this.far[0] < this.far[1] ? 0 : 1;
      const sinks = Math.min(1, Math.max(0, (0.2 - this.far[near]) / 0.14));
      const height = 0.29 + (this.spots[near].at.y + 0.02 - 0.29) * sinks;
      const hit = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
      if (!hit) return;
      this.carrying = true;
      this.wanted.set(Math.min(0.5, Math.max(-0.55, hit.x)), height, Math.min(0.5, Math.max(-0.3, hit.z)));
    },
    drop: () => {
      this.carrying = false;
      const next = this.stuck.indexOf(null);
      if (next < 0) return null;
      const best = [0, 1].filter((i) => !this.stuck.includes(i)).sort((a, b) => this.far[a] - this.far[b])[0];
      if (this.far[best] > NEAR) {
        this.missed = true;
        return Math.round(this.far[best] * 100);
      }
      this.stick(next, best);
      return null;
    },
    put: () => {
      const next = this.stuck.indexOf(null);
      if (next >= 0) this.stick(next, this.stuck.includes(0) ? 1 : 0);
    },
  };

  private stick(which: number, spot: number) {
    this.stuck[which] = spot;
    this.missed = false;
    this.loose.copy(WAITING);
    this.wanted.copy(WAITING);
    navigator.vibrate?.(14);
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    this.clock += dt;
    this.pulse.tick(dt);
    this.tapped = Math.max(0, this.tapped - dt * 3);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    const m = this.picture as Picture;
    const ease = (speed: number) => (dt === 0 ? 1 : Math.min(1, dt * speed));

    if (this.pushing && !still) {
      const u = ((this.clock * 110) / 60) % 1;
      this.down = stroke(u);
      if (u > 0.36 && !this.beaten) this.pulse.beat(0.8);
      this.beaten = u > 0.36;
    } else this.down *= 1 - ease(12);
    // Hands off means a whole step back, and not only the hands.
    const back = this.pushing || m === "aed-after-shock" ? 0 : -0.34;
    const lan = this.lan.person.mesh.position;
    lan.z += (back - lan.z) * ease(6);
    this.lan.tick(dt, this.down);
    this.helper(dt, still, ease);

    this.wife.person.mesh.visible = m === "aed-clear";
    if (m === "aed-clear") this.wife.tick(dt);

    this.dressed.person.mesh.visible = !this.bare;
    this.bared.person.mesh.visible = this.bare;
    const man = this.bare ? this.bared : this.dressed;
    man.tick(dt);
    ((man.person.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4).set(0, 0.24, 0, this.down * 0.055);
    if (this.flash > 0) {
      // The muscles pull together once, for a moment.
      const pull = Math.sin(Math.min(1, this.flash * 1.4) * Math.PI);
      man.person.bones[bone("chest")].rotateX(-pull * 0.07);
      man.person.bones[bone("neck")].rotateX(-pull * 0.1);
    }
    this.lay(still, ease);
    this.look(dt);
  }

  /** The helper and her machine: running in with it, or kneeling before it. */
  private helper(dt: number, still: boolean, ease: (speed: number) => number) {
    const m = this.picture as Picture;
    const mai = this.mai.person.mesh;
    this.came = Math.min(1, this.came + dt / 1.5);
    const runs = this.running && this.came < 1;
    if (this.running) mai.position.set(2.7 - (1 - (1 - this.came) ** 2) * 1.45, runs ? Math.abs(Math.sin(this.clock * 9)) * 0.03 : 0, 0.12);
    else {
      // While the learner brings the pads, nobody stands in the way of the light and the view.
      mai.position.x += ((m === "aed-pads" ? 1.3 : 0.95) - mai.position.x) * ease(6);
      mai.position.z += ((m === "aed-bare-chest" ? 0.02 : 0.42) - mai.position.z) * ease(6);
      mai.position.y = 0;
    }
    mai.rotation.y = this.running || m === "aed-bare-chest" ? -Math.PI / 2 : -1.78;
    const press = this.tapped > 0 ? Math.sin(this.tapped * Math.PI) : 0;
    this.mai.tick(dt, this.running ? (runs && !still ? 0.5 + 0.5 * Math.sin(this.clock * 9) : 0) : press);

    this.lidAt += (this.open - this.lidAt) * ease(7);
    this.lid.rotation.x = Math.PI / 2 - this.lidAt * (Math.PI / 2 + 0.28);
    if (this.running) {
      // In her left hand, the handle upwards.
      mai.updateMatrixWorld(true);
      const hand = this.mai.person.bones[bone("handL")].getWorldPosition(new THREE.Vector3());
      this.machine.position.set(hand.x, hand.y - 0.24, hand.z + 0.02);
      this.machine.rotation.set(Math.PI / 2, Math.PI, Math.PI / 2, "YXZ");
    } else {
      this.machine.position.set(0.52, 0, 0.36);
      this.machine.rotation.set(0, -0.5, 0);
    }
  }

  /** The pads: stuck to the chest, in the hand of the learner, or waiting for it. */
  private lay(still: boolean, ease: (speed: number) => number) {
    const asked = this.picture === "aed-pads";
    const next = this.stuck.indexOf(null);
    this.loose.lerp(this.wanted, ease(this.carrying ? 26 : 10));
    this.bared.person.mesh.updateMatrixWorld(true);
    const far = (i: number) => Math.hypot(this.spots[i].at.x - this.loose.x, this.spots[i].at.z - this.loose.z);
    for (const [i, one] of this.pads.entries()) {
      const spot = this.stuck[i];
      one.visible = this.bare && (spot !== null || (asked && i === next));
      if (spot !== null) {
        this.marks[spot].getWorldPosition(one.position);
        this.marks[spot].getWorldQuaternion(one.quaternion);
      } else if (one.visible) {
        one.position.copy(this.loose);
        if (!this.carrying && !still) one.position.y += Math.sin(this.clock * 2.4) * 0.008;
        // Close to the chest it already turns the way it will lie.
        const near = far(0) < far(1) ? 0 : 1;
        one.quaternion.identity().slerp(this.spots[near].turn, Math.max(0, 1 - far(near) / 0.16));
      }
    }
    // After a miss the right places light up.
    for (const [i, mark] of this.marks.entries()) {
      const look = mark.material as THREE.MeshBasicMaterial;
      const wanted = asked && this.missed && !this.stuck.includes(i) ? 0.55 + 0.25 * Math.sin(this.clock * 5) : 0;
      look.opacity += (wanted - look.opacity) * ease(8);
      mark.visible = look.opacity > 0.02;
    }
  }
}
