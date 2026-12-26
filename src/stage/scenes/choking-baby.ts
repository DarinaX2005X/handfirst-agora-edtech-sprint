import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bone } from "../bones";
import { type Light, type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import type { HandPose, Pose } from "../pose";
import { chair, dialled, phone } from "../props";
import { stroke } from "../spring";
import { turned } from "./choking";
import { BYSTANDERS } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type V = [number, number, number];
type Picture = "baby-choking-found" | "baby-choking-call" | "baby-face-down" | "baby-blows" | "baby-turn" | "baby-pushes" | "baby-limp" | "baby-down" | "baby-choking-round";

const VIEWS: Record<Picture, View> = {
  "baby-choking-found": { from: [-0.35, 1.15, 2.3], at: [0.02, 0.84, 0], fov: 25 },
  "baby-choking-call": { from: [-0.4, 1.45, 3.6], at: [0.28, 0.98, -0.1], fov: 30 },
  "baby-face-down": { from: [-1.15, 1.3, 2.35], at: [0.02, 0.76, 0.14], fov: 27 },
  "baby-blows": { from: [-0.95, 1.55, 1.7], at: [0.02, 0.8, 0.2], fov: 26 },
  "baby-turn": { from: [-1.1, 1.4, 2.2], at: [0.02, 0.76, 0.16], fov: 27 },
  "baby-pushes": { from: [-0.7, 1.65, 1.5], at: [0.02, 0.74, 0.24], fov: 25 },
  "baby-limp": { from: [-1.1, 1.4, 2.35], at: [0.05, 0.74, 0.14], fov: 28 },
  /** After the right answer: on the floor, with two thumbs on the chest. */
  "baby-down": { from: [-1.25, 1.0, 1.75], at: [0.0, 0.34, 0.2], fov: 27 },
  "baby-choking-round": { from: [-1.15, 1.45, 2.6], at: [0.04, 0.78, 0.12], fov: 28 },
};

const BABY: Palette = { ...LOOKS.minh, top: ["#A6F2D9", "#4FA894"], trim: ["#D5FAEE", "#7CC7B4"], trousers: ["#A6F2D9", "#4FA894"], shoe: ["#A6F2D9", "#4FA894"], sole: ["#D5FAEE", "#7CC7B4"] };
const RED: Palette = { ...BABY, skin: ["#E8825F", "#A33B36"], lips: ["#B0383F", "#7A1F2B"] };
const BLUE: Palette = { ...BABY, skin: ["#CDA9A0", "#8A5F68"], lips: ["#5B62A6", "#3A3F78"] };
const FATHER: Palette = { ...LOOKS.minh, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"], trousers: ["#4B2A46", "#22101F"] };

const Q = Math.PI / 2;
const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];
const SCALE = 0.42;

/** Where the small body is, which way its head points and which way it looks. */
type Lie = { chest: V; up: V; front: V };
const LIES = {
  /** Upright in the high chair. */
  seated: { chest: [0, 0.86, 0.02], up: [0, 1, 0.02], front: [0, 0, 1] },
  /** On the arm of the one who has taken it up. */
  carried: { chest: [0.04, 1.2, 0.2], up: [-0.3, 0.95, 0.05], front: [-0.35, 0.05, -0.9] },
  /** The same arm, but she sits. */
  lap: { chest: [0.03, 0.92, 0.17], up: [-0.3, 0.95, 0.05], front: [-0.35, 0.05, -0.9] },
  /** Face down along the forearm, the head lower than the chest. */
  prone: { chest: [0.1, 0.735, 0.27], up: [-0.1, -0.3, 0.95], front: [0.05, -0.95, -0.3] },
  /** On its back on the thighs, the head towards the knees and a little lower. */
  supine: { chest: [0.02, 0.695, 0.285], up: [0, -0.2, 0.98], front: [0, 0.98, 0.2] },
  /** On its back on the floor, the feet towards her. */
  floor: { chest: [0, 0.075, 0.42], up: [0, 0, 1], front: [0, 1, 0] },
} satisfies Record<string, Lie>;

const feet: Pick<Pose, "footL" | "footR"> = {
  footL: { at: [0.14, 0.085, 0.46], toe: [0.15, 0, 1], sole: [0, -1, 0], knee: [0.1, 1, 0.6] },
  footR: { at: [-0.12, 0.085, 0.43], toe: [-0.15, 0, 1], sole: [0, -1, 0], knee: [-0.1, 1, 0.6] },
};
const sits = (lean: number): Pick<Pose, "hips" | "turn" | "spine" | "chest" | "neck" | "head" | "shoulders" | "footL" | "footR"> => ({
  hips: [0, 0.53, -0.06],
  turn: [0, 0.1 + lean * 0.3, 0],
  spine: [0, 0.12 + lean * 0.1, 0],
  chest: [0, 0.08 + lean * 0.08, 0],
  neck: [0, 0.06, 0],
  head: [0.05, 0.14, 0.04],
  shoulders: [0.04, 0.04],
  ...feet,
});
const stands: Pick<Pose, "hips" | "footL" | "footR"> = {
  hips: [0, 0.915, 0],
  footL: { at: [0.11, 0.085, 0.02], toe: [0.22, 0, 1], sole: [0, -1, 0], knee: [0.1, 0, 1] },
  footR: { at: [-0.11, 0.085, -0.02], toe: [-0.22, 0, 1], sole: [0, -1, 0], knee: [-0.1, 0, 1] },
};
/** The baby against the shoulder: one arm under it, one hand on its back. */
const arms = (y: number): Pick<Pose, "handL" | "handR"> => ({
  handL: { at: [-0.06, y - 0.16, 0.25], fingers: [-1, 0.15, 0.05], palm: [0.1, 0.8, -0.6], elbow: [1, -0.7, -0.1], bend: [0.2, 0.3, 0.32, 0.34, 0.36] },
  handR: { at: [-0.13, y + 0.02, 0.28], fingers: [0.75, 0.35, 0.05], palm: [0.35, 0, -1], elbow: [-1, -0.7, 0], bend: [0.1, 0.2, 0.22, 0.24, 0.28] },
});

/** Kneeling at the feet of the baby on the floor, both hands around the chest, the thumbs side by side. */
const kneels = (down: number): Pose => ({
  hips: [0, 0.4, -0.14],
  turn: [0, 0.74, 0],
  spine: [0, 0.24, 0],
  chest: [0, 0.18, 0],
  neck: [0, 0.02, 0],
  head: [0, 0.06, 0],
  shoulders: [0.04, 0.04],
  handL: { at: [0.076, 0.157 - down * 0.02, 0.326], fingers: [0.18, -0.38, 0.91], palm: [-0.47, -0.85, -0.26], elbow: [1, 0.4, -0.35], bend: [0.1, 0.21, 0.42, 0.42, 0.42], spread: 0.2 },
  handR: { at: [-0.076, 0.157 - down * 0.02, 0.326], fingers: [-0.18, -0.38, 0.91], palm: [0.47, -0.85, -0.26], elbow: [-1, 0.4, -0.35], bend: [0.1, 0.21, 0.42, 0.42, 0.42], spread: 0.2 },
  footL: { at: [0.13, 0.085, -0.48], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
  footR: { at: [-0.13, 0.085, -0.48], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
});

export const HER = {
  carries: { ...stands, turn: [0, 0.03, 0], spine: [0, 0.03, 0], chest: [0, 0.02, 0], neck: [0, 0.1, 0], head: [0.12, 0.16, 0.05], shoulders: [0.06, 0.06], ...arms(1.2) } as Pose,
  lap: { ...sits(0), ...arms(0.92) } as Pose,
  /** The baby stays on her left arm, and the right hand holds the phone, on speaker. */
  phones: {
    ...sits(0),
    head: [-0.12, 0.16, 0.02],
    handL: arms(0.92).handL,
    handR: { at: [-0.19, 0.98, 0.33], fingers: [0.35, 0.6, 0.7], palm: [0.3, 0.7, -0.62], elbow: [-1, -0.7, -0.1], bend: [0.3, 0.5, 0.52, 0.54, 0.56] },
  } as Pose,
  kneels: kneels(0),
  kneelsDown: kneels(1),
  /** Her left forearm on her thigh under the baby, its jaw in her hand; the right hand swings back or lies between the shoulder blades. */
  raised: null as unknown as Pose,
  landed: null as unknown as Pose,
  /** Both hands around the chest, the thumbs on the breastbone. `down` 1: pressed. */
  thumbs: null as unknown as Pose,
  pushed: null as unknown as Pose,
  /** The baby no longer reacts: one hand under the head, the other one on the belly, the face free. */
  still: {
    ...sits(0.35),
    head: [-0.06, 0.24, 0.02],
    handL: { at: [0.13, 0.755, 0.17], fingers: [-0.85, -0.25, 0.4], palm: [-0.15, -0.95, 0.1], elbow: [1, -0.1, -0.4], bend: EASY },
    handR: { at: [-0.03, 0.585, 0.345], fingers: [0.3, 0.14, 0.94], palm: [0.2, 0.97, -0.1], elbow: [-1, -0.2, -0.3], bend: [0.2, 0.2, 0.22, 0.24, 0.28], spread: 0.5 },
  } as Pose,
};
/**
 * The heel of the right hand lands between the shoulder blades, the fingers to the side and off the head.
 * The left hand is a fork on the bone of the jaw: mouth and nose stay free, and nothing presses on the throat.
 */
const blow = (land: number): Pose => {
  const away = 1 - land;
  return {
    ...sits(0.75),
    turn: [0, 0.39, 0],
    shoulders: [0.02, 0.05 + away * 0.25],
    handL: { at: [0.089, 0.578, 0.266], fingers: [-0.04, -0.08, 1], palm: [-0.73, 0.69, 0.02], elbow: [1, -0.1, -0.7], bend: [-0.05, 0.55, 0.53, 0.3, 0.36], spread: 0.7 },
    handR: {
      at: [0.069 - away * 0.17, 0.784 + away * 0.33, 0.331 - away * 0.14],
      fingers: [0.65 - away * 0.45, 0.06 + away * 0.9, 0.76 - away * 0.3],
      palm: [-0.06 + away * 0.5, -0.99 + away * 0.65, 0.13 + away * 0.5],
      elbow: [-1, 0.2, -0.3],
      bend: [0.4, 0, 0, 0, 0.08],
      spread: 0.3,
    },
  };
};
/** Both hands around the small chest, the thumbs side by side on the lower half of the breastbone, the fingers around to the back. */
const grip = (down: number): Pose => {
  const y = 0.763 - down * 0.02;
  return {
    ...sits(0.5),
    handL: { at: [0.111, y, 0.217], fingers: [0, -0.53, 0.85], palm: [-0.67, -0.63, -0.39], elbow: [1, 0.3, -0.35], bend: [0.1, 0.15, 0.4, 0.45, 0.45], spread: 0.2 },
    handR: { at: [-0.071, y, 0.217], fingers: [0, -0.53, 0.85], palm: [0.67, -0.63, -0.39], elbow: [-1, 0.3, -0.35], bend: [0.1, 0.15, 0.4, 0.45, 0.45], spread: 0.2 },
  };
};
HER.raised = blow(0);
HER.landed = blow(1);
HER.thumbs = grip(0);
HER.pushed = grip(1);

/** How the left hand holds the jaw, seen from the baby that lies face down. */
const HELD = (() => {
  const { handL } = blow(1);
  const lie = LIES.prone;
  const up = new THREE.Vector3(...lie.up).normalize();
  const front = new THREE.Vector3(...lie.front).addScaledVector(up, -up.dot(new THREE.Vector3(...lie.front))).normalize();
  const back = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(front), up, front)).invert();
  const inside = (v: readonly number[]) => new THREE.Vector3(v[0], v[1], v[2]).applyQuaternion(back);
  return { jaw: handL, at: inside(handL.at.map((x, i) => x - lie.chest[i])), fingers: inside(handL.fingers), palm: inside(handL.palm) };
})();

/** The small body in its own size: 0 relaxed, 1 stiff or straining. */
const small = (strain: number, limp = 0): Pose => ({
  hips: [0, 0.96, 0],
  turn: [0, 0.02, 0],
  spine: [0, 0.05 + strain * 0.05, 0],
  chest: [0, 0.03, 0],
  neck: [0, limp * 0.3 - strain * 0.12, 0],
  head: [0, limp * 0.35 - strain * 0.14, limp * 0.2],
  shoulders: [0.08 + strain * 0.12, 0.08 + strain * 0.12],
  handL: { at: [0.34 + strain * 0.08, 1.16 - limp * 0.3 + strain * 0.12, 0.22 - limp * 0.1], fingers: [0.5, 0.3 - limp, 0.6], palm: [-0.4, -0.5, 0.4], elbow: [1, -0.4, -0.3], bend: strain > 0.4 ? [0, 0, 0, 0, 0] : [0.5, 0.6, 0.6, 0.6, 0.6], spread: strain },
  handR: { at: [-0.34 - strain * 0.08, 1.12 - limp * 0.25 + strain * 0.14, 0.22 - limp * 0.1], fingers: [-0.5, 0.3 - limp, 0.6], palm: [0.4, -0.5, 0.4], elbow: [-1, -0.4, -0.3], bend: strain > 0.4 ? [0, 0, 0, 0, 0] : [0.5, 0.6, 0.6, 0.6, 0.6], spread: strain },
  footL: { at: [0.2, 0.58 - limp * 0.1, 0.42 - limp * 0.15], toe: [0.2, 0.5, 1], sole: [0, -1, 0.4], knee: [0.5, 0.9, 0.7] },
  footR: { at: [-0.2, 0.58 - limp * 0.1, 0.42 - limp * 0.15], toe: [-0.2, 0.5, 1], sole: [0, -1, 0.4], knee: [-0.5, 0.9, 0.7] },
});
const CALM = small(0);
const STIFF = small(1);
const LIMP = small(0, 1);

/** A high chair with a tray, a bowl, a spoon and pieces of fruit. */
function highChair(light: Light) {
  const all = new THREE.Group();
  const wood = thingFor("#FFB13D", "#C9562C", light);
  const white = thingFor("#FFF6F0", "#D9A9A0", light, 0.4);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 14), wood);
      leg.position.set(x * 0.17, 0.31, z * 0.16 - 0.02);
      leg.rotation.set(z * -0.14, 0, x * 0.14);
      all.add(leg);
    }
  all.add(new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.03, 0.3, 4, 0.012).translate(0, 0.63, -0.02), wood));
  all.add(new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.36, 0.028, 4, 0.013).translate(0, 0.82, -0.17), wood));
  all.add(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.022, 0.24, 4, 0.01).translate(0, 0.8, 0.235), white));
  for (const x of [-0.19, 0.19]) all.add(new THREE.Mesh(new RoundedBoxGeometry(0.026, 0.026, 0.34, 3, 0.01).translate(x, 0.79, 0.02), wood));
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.034, 30), thingFor("#3FA9E0", "#1E5A9A", light, 0.5));
  bowl.position.set(0.12, 0.828, 0.25);
  all.add(bowl);
  for (const [x, z] of [[-0.11, 0.27], [-0.065, 0.3], [-0.14, 0.22], [0.02, 0.3]]) {
    const bit = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 14, 10).scale(1.2, 0.8, 1), thingFor("#FF5B5C", "#B3173E", light, 0.6));
    bit.position.set(x, 0.822, z);
    all.add(bit);
  }
  return all;
}

/** A weak cough gets smaller from one to the next while the face is still red. */
const KINDS = { coughs: 0, silent: 1, cries: 2, weak: 3 } as const;

/** A baby has something in its throat, and she holds it on her own forearm and thighs. */
export class ChokingBabyRoom extends Room implements LessonScene {
  private lan!: Actor;
  private father!: Actor;
  /** The same baby in three colours: well, red from coughing, and without air. */
  private babies!: Actor[];
  private readonly seat: THREE.Group;
  private readonly high: THREE.Group;
  private readonly mobile: THREE.Group;
  /** The phone in her own hand. */
  private readonly held: THREE.Group;
  private phoning = false;
  /** Seconds since it began to turn over in her hands; more than one is over. */
  private turning = 9;
  private readonly waves = new THREE.Group();
  private lie: Lie = LIES.seated;
  private readonly place = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private colour = 0;
  private kind = 0;
  private since = 9;
  private busy: "" | "blows" | "pushes" = "";
  private readonly asks = [turned(BYSTANDERS.asking(0), -0.35, 0.95, -0.55), turned(BYSTANDERS.asking(1), -0.35, 0.95, -0.55)] as const;
  private readonly calls = [turned(BYSTANDERS.calling(0), -0.35, 0.95, -0.55), turned(BYSTANDERS.calling(1), -0.35, 0.95, -0.55)] as const;

  constructor() {
    super(VIEWS, "baby-choking-found", {
      ground: { deep: "#1E2F55", mid: "#27396A", high: "#33487E", hot: "#FF8A6A", dark: "#17244A" },
      wall: { foot: "#A8143A", band: "#FFD9CF", shadow: "#6B0F29" },
    });
    const light = this.lamp.light;
    this.high = this.put(highChair(light), 0, 0, 0);
    this.seat = this.put(chair(light), 0, 0.05, -0.1);
    this.seat.rotation.y = -Q;
    this.mobile = this.put(phone(light, dialled("115")), 0.45, 0.006, 0.6);
    this.mobile.rotation.y = -0.4;
    this.held = phone(light, dialled("115"));
    const paper = new THREE.MeshBasicMaterial({ color: "#FFF6F0" });
    for (const r of [0.05, 0.085, 0.12]) this.waves.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 8, 24, 1.15).rotateZ(-0.575), paper));
    this.scene.add(this.waves);
  }

  async load() {
    const [lan, nam, a, b, c] = await Promise.all([this.join("lan", LOOKS.lan), this.join("nam", FATHER), this.join("minh", BABY), this.join("minh", RED), this.join("minh", BLUE)]);
    this.lan = new Actor(lan, HER.carries);
    // In her right palm, the screen towards her.
    const along = new THREE.Vector3(-Math.SQRT1_2, -Math.SQRT1_2, 0);
    const palm = new THREE.Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0);
    this.held.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), palm, along));
    this.held.position.copy(along).multiplyScalar(0.1).addScaledVector(palm, 0.026);
    this.held.traverse((o) => o.layers.enable(1));
    lan.bones[bone("handR")].add(this.held);
    this.father = new Actor(nam, this.asks[0]);
    this.babies = [a, b, c].map((p) => {
      p.mesh.scale.setScalar(SCALE);
      p.bones[bone("head")].scale.setScalar(1.6);
      for (const n of ["thighL", "thighR", "upperL", "upperR"]) p.bones[bone(n)].scale.setScalar(0.74);
      const one = new Actor(p, CALM);
      one.to(CALM, STIFF, true);
      return one;
    });
    this.set("baby-choking-found", true);
    this.tick(0);
  }

  private lays(lie: Lie, body: "calm" | "limp" = "calm") {
    this.lie = lie;
    for (const b of this.babies) b.to(body === "limp" ? LIMP : CALM, body === "limp" ? LIMP : STIFF);
  }

  protected set(picture: string, atOnce: boolean) {
    const m = picture as Picture;
    this.busy = "";
    this.phoning = false;
    this.turning = 9;
    this.since = 9;
    this.kind = 0;
    this.colour = m === "baby-choking-found" ? 1 : 2;
    if (m === "baby-choking-found") this.lays(LIES.seated);
    else if (m === "baby-choking-call") this.lays(LIES.carried);
    else if (m === "baby-face-down" || m === "baby-choking-round") this.lays(LIES.lap);
    else if (m === "baby-blows" || m === "baby-turn") this.lays(LIES.prone);
    else if (m === "baby-down") this.lays(LIES.floor, "limp");
    else this.lays(LIES.supine, m === "baby-limp" ? "limp" : "calm");
    const [a, b] =
      m === "baby-choking-found" || m === "baby-choking-call"
        ? [HER.carries, HER.carries]
        : m === "baby-face-down" || m === "baby-choking-round"
          ? [HER.lap, HER.lap]
          : m === "baby-blows" || m === "baby-turn"
            ? [HER.raised, HER.landed]
            : m === "baby-pushes"
              ? [HER.thumbs, HER.pushed]
              : m === "baby-down"
                ? [HER.kneels, HER.kneelsDown]
                : [HER.still, HER.still];
    this.lan.to(a, b, atOnce);
    this.father.to(...this.asks, atOnce);
    if (atOnce) this.settle(1);
  }

  states() {
    const all = (Object.keys(VIEWS) as Picture[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    const kinds = Object.keys(KINDS).map((k) => () => {
      this.show("baby-choking-found", true);
      this.breathe(k);
      this.tick(0.05);
    });
    return [...all, ...kinds, () => this.show("baby-choking-found", true)];
  }

  breathe(show: string) {
    this.kind = KINDS[show as keyof typeof KINDS] ?? 0;
    this.colour = this.kind === 1 ? 2 : 1;
    this.clock = 0;
  }

  /** Face down along the forearm, or over onto the back. */
  jolt() {
    if (this.picture === "baby-face-down") {
      this.lays(LIES.prone);
      this.lan.to(HER.raised, HER.landed);
    }
    if (this.picture === "baby-turn") this.over();
  }

  /** Her free arm along the back, the hand on the back of the head, the other hand still at the jaw: so it turns between both. */
  private over() {
    this.lays(LIES.supine);
    this.since = 0;
    this.turning = 0;
  }

  /** Both hands go round with the baby, each staying where it holds it. */
  private between(): Pose {
    const at = (v: THREE.Vector3): V => v.applyQuaternion(this.turn).add(this.place).toArray();
    const way = (x: number, y: number, z: number): V => new THREE.Vector3(x, y, z).applyQuaternion(this.turn).toArray();
    return {
      ...sits(0.6),
      turn: [0, 0.32, 0],
      handL: { ...HELD.jaw, at: at(HELD.at.clone()), fingers: at(HELD.fingers.clone()).map((x, i) => x - this.place.getComponent(i)) as V, palm: at(HELD.palm.clone()).map((x, i) => x - this.place.getComponent(i)) as V },
      handR: { at: at(new THREE.Vector3(0, 0.062, -0.082)), fingers: way(0, 1, -0.12), palm: way(0, 0.1, 1), elbow: [-1, -0.1, -0.4], bend: [0.1, 0.12, 0.14, 0.16, 0.2], spread: 0.6 },
    };
  }

  push() {
    this.since = 0;
    navigator.vibrate?.(16);
    return true;
  }

  picked(i: number) {
    if (this.picture === "baby-choking-call" && i === 0) this.father.to(...this.calls);
    // On her knees nobody can give compressions: the baby goes onto something firm.
    if (this.picture === "baby-limp" && i === 0) this.show("baby-down");
    if (this.picture !== "baby-choking-round") return;
    this.busy = i === 1 ? "blows" : i === 3 ? "pushes" : "";
    this.phoning = i === 4;
    this.turning = 9;
    if (i === 4) {
      this.lays(LIES.lap);
      this.lan.to(HER.phones);
    }
    if (i === 0 || i === 1 || i === 5) {
      this.lays(LIES.prone);
      this.lan.to(HER.raised, HER.landed);
    }
    if (i === 2) this.over();
    if (i === 3) this.lan.to(HER.thumbs, HER.pushed);
  }

  /** Moves the baby towards where it has to lie. */
  private settle(k: number) {
    const up = new THREE.Vector3(...this.lie.up).normalize();
    const front = new THREE.Vector3(...this.lie.front).addScaledVector(up, -up.dot(new THREE.Vector3(...this.lie.front))).normalize();
    const to = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(front), up, front));
    this.turn.slerp(to, k);
    this.place.lerp(new THREE.Vector3(...this.lie.chest), k);
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    const m = this.picture as Picture;
    this.clock += dt;
    this.since += dt;
    this.pulse.tick(dt);
    const found = m === "baby-choking-found";
    const upright = found || m === "baby-choking-call";
    this.high.visible = found;
    this.seat.visible = !upright;
    this.lan.person.mesh.visible = !found;
    this.father.person.mesh.visible = m === "baby-choking-call";
    this.held.visible = this.phoning;
    this.mobile.visible = m === "baby-limp" || m === "baby-down" || (m === "baby-choking-round" && !this.phoning);
    // The chair makes room when she goes down to the floor.
    const back = m === "baby-down" ? -0.85 : -0.1;
    this.seat.position.z += (back - this.seat.position.z) * (dt === 0 ? 1 : Math.min(1, dt * 6));

    // Quickly there, a moment of rest, slowly back.
    const swing = (t: number) => (t < 0.1 ? (t / 0.1) ** 2 : t < 0.2 ? 1 : Math.max(0, 1 - (t - 0.2) / 0.36));
    const beat = (this.clock % 1.15) + 0.0001;
    let hand = 0;
    if (m === "baby-blows" || m === "baby-pushes") hand = swing(this.since);
    else if (m === "baby-down") hand = still ? 0 : stroke(((this.clock * 110) / 60) % 1);
    else if (this.busy) hand = still ? 0 : swing(beat);
    if (this.father.person.mesh.visible) this.father.tick(dt, still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * 1.8));

    // Coughing shakes it, silence makes it stiff, crying moves everything.
    const cough = still ? 0.5 : this.clock % 1.9 < 1.3 ? Math.max(0, Math.sin(((this.clock % 1.9) / 0.43) * Math.PI)) ** 1.5 : 0;
    const fades = Math.max(0.2, 1 - this.clock * 0.16);
    const strain = found ? [cough * 0.7, 0.85 + (still ? 0 : 0.15 * Math.sin(this.clock * 9)), still ? 0.4 : 0.35 + 0.35 * Math.sin(this.clock * 5), cough * 0.45 * fades][this.kind] : m === "baby-limp" || m === "baby-down" ? 0 : 0.25 + hand * 0.4;
    this.turning += dt;
    const over = this.turning < 9 && (m === "baby-turn" || m === "baby-choking-round");
    this.settle(dt === 0 ? 1 : Math.min(1, dt * (over ? 3.6 : 5.5)));
    if (over) this.lan.now(this.between());
    if (this.lan.person.mesh.visible) this.lan.tick(dt, over ? 0 : hand);
    for (const [i, b] of this.babies.entries()) {
      const mesh = b.person.mesh;
      mesh.visible = i === this.colour;
      if (!mesh.visible) continue;
      mesh.quaternion.copy(this.turn);
      mesh.position.copy(new THREE.Vector3(0, 1.2 * SCALE, 0).applyQuaternion(this.turn).negate().add(this.place));
      b.tick(dt, strain);
      ((mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4).set(this.place.x, this.place.y + 0.05, this.place.z, m === "baby-pushes" || m === "baby-down" || this.busy === "pushes" ? hand * 0.022 : 0);
    }
    this.waves.visible = found && this.kind !== 1 && (this.kind === 2 || cough > 0.06);
    if (this.waves.visible) {
      const head = this.babies[this.colour].person.bones[bone("head")].getWorldPosition(new THREE.Vector3());
      this.waves.position.set(head.x + 0.12, head.y + 0.05, head.z + 0.08);
      this.waves.scale.setScalar(this.kind === 2 ? 0.9 + 0.15 * Math.sin(this.clock * 7) : (0.75 + cough * 0.5) * (this.kind === 3 ? 0.62 * fades + 0.1 : 1));
      this.waves.lookAt(this.camera.position);
    }
    this.look(dt);
  }
}
