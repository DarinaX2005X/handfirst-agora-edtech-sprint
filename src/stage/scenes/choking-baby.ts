import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bone } from "../bones";
import { type Light, type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import type { HandPose, Pose } from "../pose";
import { chair, dialled, phone } from "../props";
import { turned } from "./choking";
import { BYSTANDERS } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type V = [number, number, number];
type Picture = "baby-choking-found" | "baby-choking-call" | "baby-face-down" | "baby-blows" | "baby-turn" | "baby-pushes" | "baby-limp" | "baby-choking-round";

const VIEWS: Record<Picture, View> = {
  "baby-choking-found": { from: [-0.35, 1.15, 2.3], at: [0.02, 0.84, 0], fov: 25 },
  "baby-choking-call": { from: [-0.4, 1.45, 3.6], at: [0.28, 0.98, -0.1], fov: 30 },
  "baby-face-down": { from: [-1.15, 1.3, 2.35], at: [0.02, 0.76, 0.14], fov: 27 },
  "baby-blows": { from: [-0.95, 1.55, 1.7], at: [0.02, 0.8, 0.2], fov: 26 },
  "baby-turn": { from: [-1.1, 1.4, 2.2], at: [0.02, 0.76, 0.16], fov: 27 },
  "baby-pushes": { from: [-0.7, 1.65, 1.5], at: [0.02, 0.74, 0.24], fov: 25 },
  "baby-limp": { from: [-1.1, 1.4, 2.35], at: [0.05, 0.74, 0.14], fov: 28 },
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
  supine: { chest: [0.02, 0.69, 0.3], up: [0, -0.2, 0.98], front: [0, 0.98, 0.2] },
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

const HER = {
  carries: { ...stands, turn: [0, 0.03, 0], spine: [0, 0.03, 0], chest: [0, 0.02, 0], neck: [0, 0.1, 0], head: [0.12, 0.16, 0.05], shoulders: [0.06, 0.06], ...arms(1.2) } as Pose,
  lap: { ...sits(0), ...arms(0.92) } as Pose,
  /** Her left forearm on her thigh under the baby, its jaw in her hand; the right hand swings back or lies between the shoulder blades. */
  raised: null as unknown as Pose,
  landed: null as unknown as Pose,
  /** Both hands around the chest, the thumbs on the breastbone. `down` 1: pressed. */
  thumbs: null as unknown as Pose,
  pushed: null as unknown as Pose,
  /** Holding it between both forearms while it turns over. */
  between: {
    ...sits(0.4),
    handL: { at: [0.11, 0.63, 0.42], fingers: [-0.1, 0.05, 1], palm: [-0.2, 1, 0], elbow: [1, -0.2, -0.6], bend: [0.2, 0.2, 0.22, 0.24, 0.3], spread: 0.5 },
    handR: { at: [0.0, 0.84, 0.36], fingers: [0.15, -0.1, 1], palm: [0.1, -1, 0], elbow: [-1, 0.1, -0.5], bend: [0.2, 0.2, 0.22, 0.24, 0.3], spread: 0.5 },
  } as Pose,
  /** The baby no longer reacts: both hands lie beside it. */
  still: {
    ...sits(0.45),
    handL: { at: [0.13, 0.69, 0.2], fingers: [-0.4, 0.1, 0.9], palm: [-0.8, 0.4, 0], elbow: [1, -0.1, -0.4], bend: EASY },
    handR: { at: [-0.11, 0.7, 0.42], fingers: [0.4, 0.2, 0.9], palm: [0.8, 0.4, 0], elbow: [-1, -0.1, -0.3], bend: EASY },
  } as Pose,
};
const blow = (land: number): Pose => ({
  ...sits(0.75),
  shoulders: [0.02, 0.05 + (1 - land) * 0.25],
  handL: { at: [0.075, 0.625, 0.385], fingers: [-0.12, -0.2, 0.97], palm: [0.05, 0.97, 0.2], elbow: [1, -0.1, -0.7], bend: [0.35, 0.3, 0.34, 0.38, 0.42], spread: 0.7 },
  handR: {
    at: [0.03 - (1 - land) * 0.16, 0.835 + (1 - land) * 0.3, 0.235 - (1 - land) * 0.08],
    fingers: [0.35 - (1 - land) * 0.3, -0.12 + (1 - land) * 1, 0.9 - (1 - land) * 0.4],
    palm: [0.15 + (1 - land) * 0.5, -1 + (1 - land) * 0.7, -0.2 + (1 - land) * 0.6],
    elbow: [-1, 0.2, -0.3],
    bend: [0.1, 0.05, 0.05, 0.07, 0.1],
    spread: 0.3,
  },
});
const grip = (down: number): Pose => {
  const y = 0.735 - down * 0.02;
  return {
    ...sits(0.7),
    handL: { at: [0.125, y, 0.175], fingers: [-0.2, -0.5, 0.86], palm: [-0.94, -0.3, -0.1], elbow: [1, 0.3, -0.35], bend: [0.0, 0.42, 0.46, 0.5, 0.54], spread: 0.2 },
    handR: { at: [-0.085, y, 0.175], fingers: [0.2, -0.5, 0.86], palm: [0.94, -0.3, -0.1], elbow: [-1, 0.3, -0.35], bend: [0.0, 0.42, 0.46, 0.5, 0.54], spread: 0.2 },
  };
};
HER.raised = blow(0);
HER.landed = blow(1);
HER.thumbs = grip(0);
HER.pushed = grip(1);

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

const KINDS = { coughs: 0, silent: 1, cries: 2 } as const;

/** A baby has something in its throat, and she holds it on her own forearm and thighs. */
export class ChokingBabyRoom extends Room implements LessonScene {
  private lan!: Actor;
  private father!: Actor;
  /** The same baby in three colours: well, red from coughing, and without air. */
  private babies!: Actor[];
  private readonly seat: THREE.Group;
  private readonly high: THREE.Group;
  private readonly mobile: THREE.Group;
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
    const paper = new THREE.MeshBasicMaterial({ color: "#FFF6F0" });
    for (const r of [0.05, 0.085, 0.12]) this.waves.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 8, 24, 1.15).rotateZ(-0.575), paper));
    this.scene.add(this.waves);
  }

  async load() {
    const [lan, nam, a, b, c] = await Promise.all([this.join("lan", LOOKS.lan), this.join("nam", FATHER), this.join("minh", BABY), this.join("minh", RED), this.join("minh", BLUE)]);
    this.lan = new Actor(lan, HER.carries);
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
    this.since = 9;
    this.kind = 0;
    this.colour = m === "baby-choking-found" ? 1 : 2;
    if (m === "baby-choking-found") this.lays(LIES.seated);
    else if (m === "baby-choking-call") this.lays(LIES.carried);
    else if (m === "baby-face-down" || m === "baby-choking-round") this.lays(LIES.lap);
    else if (m === "baby-blows" || m === "baby-turn") this.lays(LIES.prone);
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

  private over() {
    this.lays(LIES.supine);
    this.lan.to(HER.between);
    this.since = 0;
  }

  push() {
    this.since = 0;
    navigator.vibrate?.(16);
    return true;
  }

  picked(i: number) {
    if (this.picture === "baby-choking-call" && i === 0) this.father.to(...this.calls);
    if (this.picture !== "baby-choking-round") return;
    this.busy = i === 1 ? "blows" : i === 3 ? "pushes" : "";
    if (i === 0 || i === 1 || i === 4) {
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
    this.mobile.visible = m === "baby-limp" || m === "baby-choking-round";

    // Quickly there, a moment of rest, slowly back.
    const swing = (t: number) => (t < 0.1 ? (t / 0.1) ** 2 : t < 0.2 ? 1 : Math.max(0, 1 - (t - 0.2) / 0.36));
    const beat = (this.clock % 1.15) + 0.0001;
    let hand = 0;
    if (m === "baby-blows" || m === "baby-pushes") hand = swing(this.since);
    else if (this.busy) hand = still ? 0 : swing(beat);
    if (this.lan.person.mesh.visible) this.lan.tick(dt, hand);
    if (this.father.person.mesh.visible) this.father.tick(dt, still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * 1.8));

    // Coughing shakes it, silence makes it stiff, crying moves everything.
    const cough = still ? 0.5 : this.clock % 1.9 < 1.3 ? Math.max(0, Math.sin(((this.clock % 1.9) / 0.43) * Math.PI)) ** 1.5 : 0;
    const strain = found ? [cough * 0.7, 0.85 + (still ? 0 : 0.15 * Math.sin(this.clock * 9)), still ? 0.4 : 0.35 + 0.35 * Math.sin(this.clock * 5)][this.kind] : m === "baby-limp" ? 0 : 0.25 + hand * 0.4;
    this.settle(dt === 0 ? 1 : Math.min(1, dt * 5.5));
    for (const [i, b] of this.babies.entries()) {
      const mesh = b.person.mesh;
      mesh.visible = i === this.colour;
      if (!mesh.visible) continue;
      mesh.quaternion.copy(this.turn);
      mesh.position.copy(new THREE.Vector3(0, 1.2 * SCALE, 0).applyQuaternion(this.turn).negate().add(this.place));
      b.tick(dt, strain);
      ((mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4).set(this.place.x, this.place.y + 0.05, this.place.z, m === "baby-pushes" || this.busy === "pushes" ? hand * 0.022 : 0);
    }
    this.waves.visible = found && this.kind !== 1 && (this.kind === 2 || cough > 0.06);
    if (this.waves.visible) {
      const head = this.babies[this.colour].person.bones[bone("head")].getWorldPosition(new THREE.Vector3());
      this.waves.position.set(head.x + 0.12, head.y + 0.05, head.z + 0.08);
      this.waves.scale.setScalar(this.kind === 2 ? 0.9 + 0.15 * Math.sin(this.clock * 7) : 0.75 + cough * 0.5);
      this.waves.lookAt(this.camera.position);
    }
    this.look(dt);
  }
}
