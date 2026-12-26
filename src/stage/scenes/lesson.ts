import * as THREE from "three";
import { bone } from "../bones";
import { loadFigure, Person } from "../figure";
import { ground, Pulse, wall } from "../ground";
import { clothFor } from "../material";
import { LOOKS } from "../people";
import { solve, wear } from "../pose";
import { defibrillator, dialled, mandarin, phone, stool } from "../props";
import { Spring, stroke } from "../spring";
import { CASTS, Lamp } from "../studio";
import { mouthOf } from "./mouth";
import { BYSTANDERS, dialling, hurrying, lying, pressing, pressingAt, shaking, tilting } from "./poses";
import type { LessonScene } from "./room";

export type Moment = "found" | "answer" | "call" | "breath" | "hands" | "speed" | "goon";
export type Breathing = "normal" | "none" | "gasps";

type Solved = ReturnType<typeof solve>;
type View = { from: [number, number, number]; at: [number, number, number]; fov: number };

const VIEWS: Record<Moment, View> = {
  found: { from: [-1.25, 1.05, 2.9], at: [0.2, 0.36, 0], fov: 27 },
  answer: { from: [-1.25, 1.0, 1.95], at: [-0.1, 0.47, -0.16], fov: 29 },
  call: { from: [-1.1, 0.98, 2.3], at: [0.02, 0.56, -0.12], fov: 29 },
  breath: { from: [-0.5, 0.66, 1.85], at: [-0.12, 0.27, -0.05], fov: 26 },
  hands: { from: [-0.12, 1.5, 1.15], at: [0, 0.2, 0], fov: 26 },
  speed: { from: [-1.35, 0.95, 2.35], at: [0.06, 0.52, -0.1], fov: 26 },
  goon: { from: [1.0, 1.2, 3.3], at: [0.24, 0.74, -0.2], fov: 32 },
};

/** The middle of the lower half of the breastbone of the lying man. */
const TARGET = { x: 0, z: 0 };

/** One room for the whole lesson. The camera moves, and the people change what they do. */
export class LessonRoom implements LessonScene {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  readonly lamp = new Lamp(
    new THREE.Vector3(0.6, 1, 0.62),
    new THREE.Vector3(0.12, 0.35, -0.1),
    1.5,
    new THREE.Vector3(-0.8, 0.35, -0.5),
    "#A6F2D9",
  );
  private readonly pulse = new Pulse();
  private lan!: Person;
  private minh!: Person;
  private mouth!: (open: number) => void;
  private nam!: Person;
  private poses!: Record<"press" | "pressed" | "shakeA" | "shakeB" | "dial" | "tap" | "tilt" | "comes", Solved>;
  private helperA!: Solved;
  private helperB!: Solved;
  private flat!: Solved;
  /** The same man with his head back and the airway open. */
  private open!: Solved;
  private readonly mobile: THREE.Group;
  private readonly held: THREE.Group;
  private readonly aed: THREE.Group;
  private moment: Moment = "found";
  private before: Solved | null = null;
  private blend = 1;
  private readonly view: View = structuredClone(VIEWS.found);
  private fromView: View = structuredClone(VIEWS.found);
  private glide = 1;
  private clock = 0;
  private shake = 0;
  private tapped = 0;
  private breathing: Breathing = "none";
  private breathAt = 0;
  private readonly spring = new Spring(900, 46);
  private readonly spot = { x: -0.16, z: 0.12, tx: -0.16, tz: 0.12 };
  private handsSolved: Solved | null = null;
  private down = 0;
  /** Somebody has been sent for a defibrillator and is back with it. */
  private fetched = false;
  private beaten = false;
  private pressed = false;
  /** She shows the speed by herself until the learner begins to push. */
  private auto = true;

  constructor() {
    const light = this.lamp.light;
    this.scene.add(ground(this.lamp, this.pulse), wall(this.lamp));
    const put = (o: THREE.Object3D, x: number, y: number, z: number) => {
      o.position.set(x, y, z);
      o.traverse((m) => m.layers.enable(CASTS));
      this.scene.add(o);
    };
    const seat = stool(light);
    seat.rotation.set(0, 2.2, 1.44, "YXZ");
    put(seat, 1.22, 0.15, -0.72);
    put(mandarin(light, 0.043, 0.2), -0.92, 0.039, 0.46);
    put(mandarin(light, 0.044, 4.4), 0.62, 0.04, 0.6);
    put(mandarin(light, 0.042, 1.2), 0.98, 0.038, 0.78);
    this.mobile = phone(light, dialled("115"));
    this.mobile.rotation.y = 0.5;
    put(this.mobile, -0.36, 0.006, 0.5);
    this.held = phone(light, dialled(" "));
    this.held.traverse((m) => m.layers.enable(CASTS));
    this.aed = defibrillator(light);
    this.aed.rotation.y = -0.2;
    put(this.aed, 0.72, 0, -0.3);
  }

  async load() {
    const [a, b, c] = await Promise.all([loadFigure("lan"), loadFigure("minh"), loadFigure("nam")]);
    const join = (data: typeof a, look: (typeof LOOKS)["lan"]) => {
      const p = new Person(data, clothFor(look, this.lamp.light));
      p.mesh.layers.enable(CASTS);
      this.scene.add(p.mesh);
      return p;
    };
    this.lan = join(a, LOOKS.lan);
    this.minh = join(b, LOOKS.minh);
    this.mouth = mouthOf(this.minh, this.lamp.light);
    this.nam = join(c, {
      ...LOOKS.minh,
      top: ["#FFB13D", "#C9562C"],
      trim: ["#FFB13D", "#C9562C"],
      trousers: ["#2A6F6C", "#123A40"],
    });
    this.nam.mesh.position.set(0.82, 0, -0.78);
    this.nam.mesh.rotation.y = -0.35;
    // It lies in the palm, the screen towards her, along the fingers.
    const along = new THREE.Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0);
    const palm = new THREE.Vector3(-Math.SQRT1_2, -Math.SQRT1_2, 0);
    this.held.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), palm, along));
    this.held.position.copy(along).multiplyScalar(0.1).addScaledVector(palm, 0.026);
    this.lan.bones[bone("handL")].add(this.held);
    const s = (p: Parameters<typeof solve>[1]) => solve(this.lan, p);
    this.poses = {
      press: s(pressing(0)),
      pressed: s(pressing(1)),
      shakeA: s(shaking(-1)),
      shakeB: s(shaking(1)),
      dial: s(dialling(0)),
      tap: s(dialling(1)),
      tilt: s(tilting),
      comes: s(hurrying),
    };
    this.helperA = solve(this.nam, BYSTANDERS.asking(0));
    this.helperB = solve(this.nam, BYSTANDERS.asking(1));
    this.flat = solve(this.minh, lying);
    this.open = solve(this.minh, { ...lying, neck: [0, -0.32, 0], head: [0, -0.48, 0] });
    this.tick(0);
  }

  show(picture: string, atOnce = false) {
    if (!(picture in VIEWS)) return;
    const moment = picture as Moment;
    if (moment === this.moment && !atOnce) return;
    // Nobody is there at first. She comes in from the side and kneels down.
    this.before = this.moment === "found" ? this.poses.comes : this.stand()[0];
    this.fetched = false;
    this.moment = moment;
    this.fromView = structuredClone(this.view);
    this.blend = this.glide = atOnce ? 1 : 0;
    this.clock = 0;
    this.auto = true;
    if (atOnce) Object.assign(this.view, structuredClone(VIEWS[moment]));
  }

  /** Every picture of the lesson, to be drawn once before it begins. */
  states() {
    const all = (Object.keys(VIEWS) as Moment[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    return [...all, () => this.show("found", true)];
  }

  /** The number on both phones. */
  dial(number: string) {
    for (const p of [this.mobile, this.held]) {
      const glass = p.children[1] as THREE.Mesh;
      (glass.material as THREE.MeshBasicMaterial).map?.dispose();
      glass.material = dialled(number || " ");
    }
    this.tapped = 1;
  }

  /** The learner's own push. Returns false when the hands are down already. */
  push() {
    if (this.pressed) return false;
    this.auto = false;
    this.pressed = true;
    this.pulse.beat(1);
    return true;
  }

  release() {
    this.pressed = false;
  }

  jolt() {
    this.shake = 1;
  }

  picked(i: number) {
    if (this.moment === "goon" && i === 0) this.fetched = true;
  }

  breathe(kind: string) {
    this.breathing = kind as Breathing;
    this.breathAt = 0;
  }

  /** Brings the hands to where the pointer touches the man, 0 to 1 across the picture. */
  reach(x: number, y: number) {
    this.camera.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22), hit)) return;
    this.place(hit.x, hit.z);
  }

  place(x: number, z: number) {
    this.spot.tx = Math.min(0.34, Math.max(-0.26, x));
    this.spot.tz = Math.min(0.17, Math.max(-0.17, z));
  }

  move(x: number, z: number) {
    this.place(this.spot.tx + x, this.spot.tz + z);
  }

  /** The hands were brought to the right place, and there they stay. */
  snap() {
    this.place(TARGET.x, TARGET.z);
  }

  /** How far the hands are from the right place, in centimetres: towards the feet, and towards the viewer. */
  off() {
    return { along: (this.spot.tx - TARGET.x) * 100, across: (this.spot.tz - TARGET.z) * 100 };
  }

  private stand(): [Solved, Solved, number] {
    const p = this.poses;
    switch (this.moment) {
      case "answer":
        return [p.shakeA, p.shakeB, 0.5 + 0.5 * Math.sin(this.clock * 24) * this.shake];
      case "call":
        return [p.dial, p.tap, this.tapped];
      case "found":
        return [p.comes, p.comes, 0];
      case "breath":
        return [p.tilt, p.tilt, 0];
      case "hands":
        return [this.handsSolved ?? p.press, this.handsSolved ?? p.press, 0];
      default:
        return [p.press, p.pressed, this.down];
    }
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    this.pulse.tick(dt);
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt * 1.5);
    this.tapped = Math.max(0, this.tapped - dt * 6);
    const m = this.moment;

    if (m === "hands") {
      const k = Math.min(1, dt * 14);
      this.spot.x += (this.spot.tx - this.spot.x) * k;
      this.spot.z += (this.spot.tz - this.spot.z) * k;
      this.handsSolved = solve(this.lan, pressingAt(this.spot.x, this.spot.z));
    }
    if (m === "speed" || m === "goon") {
      if (this.auto && !still) {
        const u = ((this.clock * 110) / 60) % 1;
        this.down = stroke(u);
        if (u > 0.36 && !this.beaten) this.pulse.beat(0.85);
        this.beaten = u > 0.36;
      } else this.down = Math.min(1.08, Math.max(0, this.spring.step(this.pressed ? 1 : 0, dt)));
    } else this.down = 0;

    this.blend = Math.min(1, this.blend + dt / 0.75);
    const t = this.blend * this.blend * (3 - 2 * this.blend);
    const [a, b, k] = this.stand();
    if (t < 1 && this.before) wear(this.lan, this.before, a, t);
    else wear(this.lan, a, b, k);
    this.lan.mesh.visible = m !== "found";
    this.held.visible = m === "call";
    this.mobile.visible = m !== "found" && m !== "answer" && m !== "call";
    this.nam.mesh.visible = m === "goon";
    this.aed.visible = m === "goon" && this.fetched;
    if (m === "goon") wear(this.nam, this.helperA, this.helperB, still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * 1.8));

    // Only her hands lay his head back, so it begins when they have arrived.
    const back = m === "breath" ? Math.min(1, Math.max(0, (this.clock - 0.7) / 0.9)) : 0;
    wear(this.minh, this.flat, this.open, back * back * (3 - 2 * back));
    const u = (this.minh.mesh.material as THREE.ShaderMaterial).uniforms;
    (u.dent.value as THREE.Vector4).set(0, 0.24, 0, this.down * 0.055);
    const neck = this.minh.bones[bone("neck")];
    const head = this.minh.bones[bone("head")];
    neck.rotateX(-this.down * 0.05);
    head.rotateX(this.down * 0.03);
    if (m === "answer") {
      const s = this.shake * Math.sin(this.clock * 24);
      this.minh.bones[0].rotateY(s * 0.025);
      head.rotateY(s * -0.12);
    }
    this.breathAt += dt;
    let lift = 0;
    let open = 0;
    if (m === "breath") {
      if (this.breathing === "normal") {
        const v = (this.breathAt / 3.6) % 1;
        lift = v < 0.4 ? Math.sin((v / 0.4) * (Math.PI / 2)) ** 2 : v < 0.9 ? Math.cos(((v - 0.4) / 0.5) * (Math.PI / 2)) ** 2 : 0;
        lift *= 0.03;
      } else if (this.breathing === "gasps") {
        // One hard pull of air, and then nothing for a long time.
        const v = this.breathAt % 5.2;
        const pull = v > 0.7 && v < 1.75 ? Math.sin(((v - 0.7) / 1.05) * Math.PI) ** 0.7 : 0;
        // The mouth opens wide for it. The head moves only a little, so that nobody takes it for somebody waking.
        lift = pull * 0.02;
        open = pull;
        neck.rotateX(-pull * 0.07);
        head.rotateX(-pull * 0.09);
      }
    }
    (u.breath.value as THREE.Vector4).w = lift;
    this.mouth(open);

    this.glide = Math.min(1, this.glide + dt / 1.1);
    const g = this.glide < 0.5 ? 4 * this.glide ** 3 : 1 - (-2 * this.glide + 2) ** 3 / 2;
    const to = VIEWS[m];
    for (let i = 0; i < 3; i++) {
      this.view.from[i] = this.fromView.from[i] + (to.from[i] - this.fromView.from[i]) * g;
      this.view.at[i] = this.fromView.at[i] + (to.at[i] - this.fromView.at[i]) * g;
    }
    this.view.fov = this.fromView.fov + (to.fov - this.fromView.fov) * g;
    this.camera.position.set(...this.view.from);
    this.camera.fov = this.view.fov;
    this.camera.lookAt(...this.view.at);
  }
}
