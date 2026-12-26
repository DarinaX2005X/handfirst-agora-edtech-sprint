import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bone } from "../bones";
import type { Person } from "../figure";
import { type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import type { HandPose, Pose } from "../pose";
import { foldedTowel, stool } from "../props";
import { BYSTANDERS, lying } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type Picture = "wounds" | "wound-press" | "wound-call" | "wound-glass" | "wound-soaked" | "wound-pale" | "wound-band";

const VIEWS: Record<Picture, View> = {
  wounds: { from: [0.75, 1.05, 1.7], at: [0.24, 0.26, 0.3], fov: 27 },
  "wound-press": { from: [0.45, 1.1, 3.0], at: [0.32, 0.5, 0.1], fov: 29 },
  "wound-call": { from: [0.5, 1.35, 3.7], at: [0.34, 0.74, -0.1], fov: 31 },
  "wound-glass": { from: [0.35, 1.25, 1.35], at: [0.3, 0.38, 0.36], fov: 24 },
  "wound-soaked": { from: [0.4, 1.15, 1.75], at: [0.32, 0.42, 0.3], fov: 25 },
  "wound-pale": { from: [-0.45, 1.5, 3.1], at: [-0.12, 0.42, -0.1], fov: 32 },
  "wound-band": { from: [0.42, 1.1, 1.45], at: [0.2, 0.37, 0.36], fov: 24 },
};

const MAN: Palette = { ...LOOKS.minh, top: ["#8FD0F2", "#3F7FB5"], trim: ["#C9E9FA", "#6FA9D0"], trousers: ["#4B2A46", "#22101F"], shoe: ["#FFF3E6", "#D9A9A0"] };
/** The same man when much blood is missing. */
const PALE: Palette = { ...MAN, skin: ["#E6C6AE", "#A9786A"], lips: ["#A98A86", "#7A5C5C"] };
const WOMAN: Palette = { ...LOOKS.lan, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"], trousers: ["#3C5F8A", "#1E2F55"], shoe: ["#FFF3E6", "#D9A9A0"] };

const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];
const FLAT: HandPose["bend"] = [0.15, 0.04, 0.02, 0.04, 0.08];
const knees = (back = 0): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [0.14, 0.09, -0.34 - back], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.16, -0.2, 1] },
  footR: { at: [-0.14, 0.09, -0.34 - back], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.16, -0.2, 1] },
});

/** Sitting on the floor against something, the hurt forearm held out at the side of the viewer. */
const sitting = (weak = 0): Pose => ({
  hips: [0, 0.13, 0],
  turn: [0, -0.3, 0],
  spine: [0, 0.16, 0],
  chest: [0, 0.1, 0],
  neck: [-0.05, 0.14 + weak * 0.2, 0],
  head: [-0.1, 0.22 + weak * 0.25, -0.06],
  shoulders: [0.02, 0.02],
  handL: { at: [0.32, 0.07, 0.14], fingers: [0.5, -0.35, 0.8], palm: [0, -1, -0.1], elbow: [1, 0.1, -0.7], bend: EASY },
  handR: { at: [-0.29, 0.39, 0.41], fingers: [0.12, -0.12, 1], palm: [0.1, -1, 0], elbow: [-1, -0.5, -0.5], bend: EASY, spread: 0.3 },
  footL: { at: [0.13, 0.09, 0.86], toe: [0.2, 0.92, 0.3], sole: [0, -0.3, 1], knee: [0.15, 1, 0.2] },
  footR: { at: [-0.12, 0.09, 0.8], toe: [-0.2, 0.92, 0.3], sole: [0, -0.3, 1], knee: [-0.1, 1, 0.2] },
});

/** Kneeling before him, both hands on the wound, the weight above them. `press` 0: just above it, 1: all the weight. */
const pressing = (press: number, glance = 0): Pose => {
  const y = 0.55 - press * 0.075;
  return {
    hips: [0, 0.47 + press * 0.01, 0.12],
    turn: [glance * 0.12, 0.5 + press * 0.08, 0],
    spine: [0, 0.14, 0],
    chest: [glance * 0.1, 0.08, 0],
    neck: [glance * 0.5, -0.1 - Math.abs(glance) * 0.22, 0],
    head: [glance * 0.7, -0.06 - Math.abs(glance) * 0.3, 0],
    shoulders: [0.08, 0.08],
    handL: { at: [0.085, y + 0.035, 0.64], fingers: [-0.88, -0.2, 0.42], palm: [-0.05, -1, -0.1], elbow: [1, 0, -0.35], bend: [0.3, 0.3, 0.32, 0.34, 0.36], spread: 0.4 },
    handR: { at: [-0.05, y, 0.64], fingers: [0.86, -0.18, 0.48], palm: [0.05, -1, -0.1], elbow: [-1, 0, -0.35], bend: FLAT, spread: 0.4 },
    ...knees(),
  };
};

/** One hand on each side of what stands in the wound. */
const beside: Pose = {
  ...pressing(0.7),
  handL: { at: [0.13, 0.5, 0.5], fingers: [-0.28, -0.42, 0.86], palm: [-0.8, -0.6, 0], elbow: [1, 0.1, -0.35], bend: [0.35, 0.2, 0.22, 0.26, 0.3], spread: 0.3 },
  handR: { at: [-0.12, 0.5, 0.5], fingers: [0.28, -0.42, 0.86], palm: [0.8, -0.6, 0], elbow: [-1, 0.1, -0.35], bend: [0.35, 0.2, 0.22, 0.26, 0.3], spread: 0.3 },
};
const back: Pose = {
  ...pressing(0),
  turn: [0, 0.3, 0],
  handL: { at: [0.26, 0.6, 0.3], fingers: [-0.3, -0.2, 0.9], palm: [-0.3, -1, 0], elbow: [1, 0, -0.35], bend: EASY },
  handR: { at: [-0.26, 0.6, 0.3], fingers: [0.3, -0.2, 0.9], palm: [0.3, -1, 0], elbow: [-1, 0, -0.35], bend: EASY },
};

const P = {
  sits: sitting(0),
  weak: sitting(1),
  over: pressing(0),
  press: pressing(1),
  up: pressing(1, -0.55),
  /** The same weight on an arm that lies low beside him. */
  deep: (() => {
    const p = pressing(1);
    const sink = (h: HandPose): HandPose => ({ ...h, at: [h.at[0], h.at[1] - 0.2, h.at[2] - 0.02] });
    return { ...p, turn: [0, 0.72, 0], spine: [0, 0.2, 0], handL: sink(p.handL), handR: sink(p.handR) } as Pose;
  })(),
  beside,
  back,
  afraid: BYSTANDERS.afraid(0),
  afraid2: BYSTANDERS.afraid(1),
  calling: BYSTANDERS.calling(0),
  calling2: BYSTANDERS.calling(1),
  /** On the back, the legs on a stool. */
  low: {
    ...lying,
    footL: { at: [0.98, 0.4, -0.1], toe: [0.25, 0.92, -0.3], sole: [1, 0.1, 0], knee: [0.1, 1, -0.2] },
    footR: { at: [0.98, 0.4, 0.12], toe: [0.25, 0.92, 0.4], sole: [1, 0.1, 0], knee: [0.1, 1, 0.2] },
    handR: { at: [0.13, 0.2, 0.3], fingers: [0.9, 0.05, 0.1], palm: [0, -1, 0.1], elbow: [-0.3, -0.1, 1], bend: EASY },
  } as Pose,
  flat: { ...lying, handR: { at: [0.13, 0.2, 0.3], fingers: [0.9, 0.05, 0.1], palm: [0, -1, 0.1], elbow: [-0.3, -0.1, 1], bend: EASY } } as Pose,
};

const RED = ["#C2142F", "#7E0C22"] as const;
/** How many drops can be in the air at once. */
const DROPS = 90;
type Drop = { at: THREE.Vector3; way: THREE.Vector3; alive: boolean };
type Kind = "drops" | "spurts" | "pool";

/** The third lesson: whether it bleeds depends on whether the learner holds on. */
export class BleedingRoom extends Room implements LessonScene {
  private lan!: Actor;
  private mai!: Actor;
  private man!: Actor;
  private pale!: Actor;
  private readonly wound = new THREE.Group();
  private readonly towel: THREE.Group;
  private readonly second: THREE.Group;
  private readonly stain: THREE.Mesh;
  private readonly glass: THREE.Mesh;
  private readonly band = new THREE.Group();
  private readonly stick = new THREE.Group();
  private readonly tied: THREE.Mesh;
  private readonly tag: THREE.Mesh;
  private readonly pool: THREE.Mesh;
  private readonly drops: THREE.InstancedMesh;
  private readonly seat: THREE.Group;
  private readonly jacket: THREE.Mesh;
  /** The towel on the arm of the lying man. */
  private readonly other: THREE.Group;
  private readonly counter = new THREE.Group();
  private readonly fly: Drop[] = Array.from({ length: DROPS }, () => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), alive: false }));

  private kind: Kind = "drops";
  /** How strongly it bleeds, and where that is going. */
  private flow = 0;
  private flowTo = 0;
  private due = 0;
  private wide = 0;
  private wideTo = 0;
  private soaked = 0;
  private soakedTo = 0;
  private held = 0;
  private holding = false;
  private step = 0;
  private turned = 0;
  private lies = false;
  private covered = false;
  private raised = false;

  constructor() {
    super(VIEWS, "wounds");
    const light = this.lamp.light;
    const red = thingFor(RED[0], RED[1], light, 0.5);
    const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r);

    // The counter of the shop against which he sits, and pieces of the broken window.
    const front = new THREE.Mesh(box(0.34, 0.92, 1.9, 0.02), thingFor("#1E5A9A", "#12305E", light));
    front.position.y = 0.46;
    const top = new THREE.Mesh(box(0.42, 0.05, 2.0, 0.02), thingFor("#FFD9D2", "#D98A8E", light));
    top.position.y = 0.94;
    this.counter.add(front, top);
    this.put(this.counter, -0.42, 0, -0.25);
    const shard = thingFor("#C9F1F7", "#6FB9CC", light, 0.8);
    for (const [x, z, r, s] of [[0.95, 0.75, 0.4, 1], [0.72, 0.9, 2.1, 0.7], [1.25, 0.5, 1.2, 0.8]]) {
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.075 * s, 0.006, 3), shard);
      piece.rotation.y = r;
      this.put(piece, x, 0.004, z);
    }

    const cut = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.034, 0.006, 0.011), red);
    this.wound.add(cut);
    this.towel = foldedTowel(light, 0.17, 0.12);
    this.second = foldedTowel(light, 0.15, 0.11);
    this.stain = new THREE.Mesh(blot(0.05, 0.036, 1.7), thingFor(RED[0], RED[1], light));
    this.glass = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.03, 0.13, 3).scale(1, 1, 0.3), shard);
    this.glass.position.set(0, 0.055, 0);
    this.glass.rotation.set(0.12, 0.3, -0.2);
    this.wound.add(this.towel, this.second, this.stain, this.glass);

    const cloth = thingFor("#FFB13D", "#D9642C", light);
    this.band.add(new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.05, 0.045, 28, 1, true), cloth), new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12).translate(0, 0, 0.052), cloth));
    this.stick.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.16, 12), thingFor("#7A3427", "#3E1712", light)));
    this.stick.position.z = 0.068;
    this.tied = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 10, 24), cloth);
    this.tied.position.set(0, 0.062, 0.062);
    this.tag = new THREE.Mesh(box(0.05, 0.034, 0.003, 0.0014), new THREE.MeshBasicMaterial({ map: note() }));
    this.tag.position.set(0, -0.047, 0.05);
    this.tag.rotation.set(0, 0, Math.PI / 2);
    this.band.add(this.stick, this.tied, this.tag);

    this.pool = this.put(new THREE.Mesh(blot(0.24, 0.16, 0.4), red), 0.33, 0.003, 0.46);
    this.drops = this.put(new THREE.InstancedMesh(new THREE.SphereGeometry(0.0052, 10, 8), thingFor(RED[0], RED[1], light), DROPS), 0, 0, 0);
    this.drops.frustumCulled = false;
    this.seat = this.put(stool(light), 0.98, 0, 0);
    this.jacket = this.put(new THREE.Mesh(draped(0.6, 0.3, 0.245), thingFor("#FF5B5C", "#B3173E", light)), -0.2, 0, 0.12);
    (this.jacket.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
    this.other = this.put(foldedTowel(light, 0.16, 0.12), -0.25, 0.235, -0.165);
  }

  async load() {
    const [lan, mai, man, pale] = await Promise.all([this.join("lan", LOOKS.lan), this.join("mai", WOMAN), this.join("minh", MAN), this.join("minh", PALE)]);
    this.lan = new Actor(lan, P.press);
    this.mai = new Actor(mai, P.afraid);
    this.man = new Actor(man, P.sits);
    this.pale = new Actor(pale, P.low);
    const arm = this.arm(man);
    man.bones[bone("lowerR")].add(this.wound, this.band);
    // The wound lies in the middle of the forearm, on the side that looks up; the band above it, towards the elbow.
    this.wound.position.copy(arm.wound);
    this.wound.quaternion.copy(arm.turn);
    this.band.position.copy(arm.band);
    this.band.quaternion.copy(arm.around);
    for (const o of [this.wound, this.band]) o.traverse((m) => m.layers.enable(1));
    this.set("wounds", true);
    this.tick(0);
  }

  /** Where on the forearm things lie, measured on the man as he sits. */
  private arm(man: Person) {
    const seat = man.mesh;
    seat.position.set(0, 0, 0.1);
    seat.rotation.y = Math.PI / 2;
    this.man.tick(1);
    seat.updateMatrixWorld(true);
    const elbow = man.bones[bone("lowerR")];
    const a = elbow.getWorldPosition(new THREE.Vector3());
    const b = man.bones[bone("handR")].getWorldPosition(new THREE.Vector3());
    const along = b.clone().sub(a).normalize();
    const up = new THREE.Vector3(0, 1, 0.55).normalize();
    up.addScaledVector(along, -up.dot(along)).normalize();
    const inside = elbow.getWorldQuaternion(new THREE.Quaternion()).invert();
    const local = (at: THREE.Vector3) => elbow.worldToLocal(at.clone());
    const basis = (x: THREE.Vector3, y: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))).premultiply(inside);
    return {
      wound: local(a.clone().lerp(b, 0.6).addScaledVector(up, 0.036)),
      turn: basis(along, up),
      band: local(a.clone().lerp(b, 0.2)),
      around: basis(up.clone().cross(along).negate(), along),
    };
  }

  protected set(picture: string, atOnce: boolean) {
    const m = picture as Picture;
    const lies = m === "wound-pale";
    this.lies = lies;
    this.holding = false;
    this.held = 0;
    this.step = 0;
    this.turned = 0;
    this.covered = this.raised = false;
    this.kind = m === "wounds" ? "drops" : "pool";
    this.flowTo = m === "wound-band" ? 0.9 : m === "wound-press" ? 0.8 : m === "wounds" ? 0.3 : 0;
    this.wideTo = m === "wounds" || m === "wound-glass" ? 0 : m === "wound-band" ? 0.9 : 0.6;
    this.soakedTo = m === "wound-soaked" || m === "wound-band" ? 1 : lies ? 0.6 : 0;
    if (atOnce) {
      this.flow = this.flowTo;
      this.wide = this.wideTo;
      this.soaked = this.soakedTo;
      for (const d of this.fly) d.alive = false;
    }
    this.lan.to(m === "wound-press" ? P.over : m === "wound-call" ? P.up : m === "wound-glass" ? P.back : lies ? P.deep : P.press, m === "wound-press" ? P.press : undefined, atOnce);
    this.mai.to(P.afraid, P.afraid2, atOnce);
    this.pale.to(P.flat, undefined, atOnce);
    this.man.to(m === "wound-band" || m === "wound-soaked" ? P.weak : P.sits, undefined, atOnce);
  }

  states() {
    const all = (Object.keys(VIEWS) as Picture[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    const more = [
      () => {
        this.show("wound-band", true);
        for (let i = 0; i < 5; i++) this.picked(i);
        this.tick(0.05);
      },
      () => {
        this.show("wound-pale", true);
        this.picked(0);
        this.picked(1);
        this.tick(0.05);
      },
    ];
    return [...all, ...more, () => this.show("wounds", true)];
  }

  /** One of the three wounds to tell apart. */
  breathe(show: string) {
    this.kind = show as Kind;
    this.flowTo = show === "drops" ? 0.3 : 1;
    this.wide = 0;
    this.wideTo = show === "pool" ? 1 : 0;
    this.soaked = this.soakedTo = show === "pool" ? 1 : 0;
    for (const d of this.fly) d.alive = false;
  }

  /** The learner presses, and holds. */
  push() {
    if (this.holding) return false;
    this.holding = true;
    this.pulse.beat(0.6);
    return true;
  }

  release() {
    this.holding = false;
  }

  picked(i: number) {
    const m = this.picture as Picture;
    if (m === "wound-call" && i === 0) this.mai.to(P.calling, P.calling2);
    if (m === "wound-glass" && i === 0) this.lan.to(P.beside);
    if (m === "wound-soaked" && i === 0) this.step = 1;
    if (m === "wound-pale" && i === 0) {
      this.pale.to(P.low);
      this.raised = true;
    }
    if (m === "wound-pale" && i === 1) this.covered = true;
    if (m !== "wound-band") return;
    this.step = Math.max(this.step, i + 1);
    // Only the turning stops the blood.
    if (i === 2) this.flowTo = 0;
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    const m = this.picture as Picture;
    const ease = (speed: number) => (dt === 0 ? 1 : Math.min(1, dt * speed));
    this.clock += dt;
    this.pulse.tick(dt);

    // Under the hands it stops, and begins again as soon as they let go.
    if (m === "wound-press") {
      this.held += ((this.holding ? 1 : 0) - this.held) * ease(9);
      this.flowTo = this.holding ? 0 : 0.8;
      this.soakedTo = Math.min(0.75, this.soakedTo + (this.holding ? 0.01 : 0.05) * dt);
    }
    this.flow += (this.flowTo - this.flow) * ease(this.flowTo < this.flow ? 2.4 : 5);
    this.wide += (this.wideTo - this.wide) * ease(this.kind === "pool" ? 0.9 : 3);
    this.soaked += (this.soakedTo - this.soaked) * ease(1.2);
    this.turned += ((this.step >= 3 ? 1 : 0) - this.turned) * ease(1.6);

    const seated = this.man.person.mesh;
    const low = this.pale.person.mesh;
    seated.visible = this.counter.visible = !this.lies;
    low.visible = this.lies;
    this.man.tick(dt);
    if (this.lies) {
      // He lies with the head to the right, so that the hurt arm is on the side where she kneels.
      low.rotation.y = Math.PI;
      low.position.set(-0.1, 0, 0.12);
      this.pale.tick(dt);
    }

    const lan = this.lan.person.mesh;
    const alone = m === "wounds" || m === "wound-band";
    lan.visible = !alone;
    if (this.lies) {
      lan.position.set(-0.13, 0, -0.78);
      lan.rotation.y = 0;
    } else {
      lan.position.set(0.97, 0, 0.4);
      lan.rotation.y = -Math.PI / 2;
    }
    const tremble = still ? 0 : Math.sin(this.clock * 2.1) * 0.03;
    this.lan.tick(dt, m === "wound-press" ? Math.min(1, this.held + (this.held > 0.9 ? tremble : 0)) : 0);

    const mai = this.mai.person.mesh;
    mai.visible = m === "wound-call" || this.lies;
    if (this.lies) mai.position.set(-1.5, 0, -0.55);
    else mai.position.set(0.28, 0, -0.95);
    mai.rotation.y = this.lies ? 0.9 : 0.12;
    if (mai.visible) this.mai.tick(dt, still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * 1.9));

    this.dress(m);
    this.bleed(dt, still);
    this.look(dt);
  }

  /** What lies on the wound and around the arm. */
  private dress(m: Picture) {
    const pressed = m !== "wounds" && m !== "wound-glass";
    const towel = pressed && !(m === "wound-press" && this.held < 0.04);
    this.wound.visible = !this.lies;
    this.towel.visible = towel || (m === "wounds" && this.kind === "pool");
    this.towel.position.y = 0.006 + (m === "wound-press" ? (1 - this.held) * 0.05 : 0);
    this.second.visible = m === "wound-soaked" && this.step > 0;
    this.second.position.y = 0.042;
    this.stain.visible = this.towel.visible && !this.second.visible && this.soaked > 0.03;
    this.stain.position.y = this.towel.position.y + 0.0375;
    this.stain.scale.set(0.3 + this.soaked * 1.05, 1, 0.3 + this.soaked * 1.05);
    this.glass.visible = m === "wound-glass";
    this.band.visible = m === "wound-band" && this.step > 0;
    this.stick.visible = this.step > 1;
    this.stick.rotation.z = Math.PI / 2 + this.turned * Math.PI * 3;
    this.tied.visible = this.step > 3;
    this.tag.visible = this.step > 4;
    this.other.visible = this.lies;
    this.seat.visible = this.lies && this.raised;
    this.seat.position.set(-1.08, 0, 0.12);
    this.jacket.visible = this.lies && this.covered;
    this.pool.visible = !this.lies && this.wide > 0.02;
    this.pool.scale.set(this.wide, 1, this.wide);
  }

  /** The blood that leaves the wound: single drops, a stream, or spurts in time with the heart. */
  private bleed(dt: number, still: boolean) {
    const from = this.wound.getWorldPosition(new THREE.Vector3());
    if (!still && !this.lies && this.flow > 0.05) {
      const beat = (this.clock * 1.35) % 1;
      const rate = this.kind === "drops" ? 1.3 : this.kind === "spurts" ? (beat < 0.3 ? 62 : 0) : 13 * this.flow;
      this.due += dt * rate;
      while (this.due > 1) {
        this.due--;
        const d = this.fly.find((x) => !x.alive);
        if (!d) break;
        d.alive = true;
        const wild = () => Math.random() - 0.5;
        if (this.kind === "spurts") {
          d.at.copy(from);
          d.way.set(0.34 + wild() * 0.1, 1.15 + (0.3 - beat) * 1.6 + wild() * 0.12, 0.36 + wild() * 0.1);
        } else {
          // It runs around the arm and falls from its lowest edge.
          d.at.set(from.x + wild() * 0.045, from.y - 0.06, from.z + 0.035 + wild() * 0.012);
          d.way.set(0, -0.1, 0);
        }
      }
    }
    const m = new THREE.Matrix4();
    const gone = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const [i, d] of this.fly.entries()) {
      if (d.alive) {
        d.way.y -= 6.5 * dt;
        d.at.addScaledVector(d.way, dt);
        if (d.at.y < 0.008) d.alive = false;
      }
      this.drops.setMatrixAt(i, d.alive ? m.makeScale(1, 1 + Math.min(1.6, Math.abs(d.way.y) * 0.55), 1).setPosition(d.at) : gone);
    }
    this.drops.instanceMatrix.needsUpdate = true;
    this.drops.visible = !this.lies;
  }
}

/** The note on the band: the time at which it was tightened. */
function note() {
  const c = document.createElement("canvas");
  c.width = 200;
  c.height = 136;
  const p = c.getContext("2d")!;
  p.fillStyle = "#FFF6F0";
  p.fillRect(0, 0, 200, 136);
  p.fillStyle = "#3A0A1E";
  p.textAlign = "center";
  p.textBaseline = "middle";
  p.font = "800 76px 'Phudu Variable', sans-serif";
  p.fillText("18:40", 100, 74);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** A piece of cloth that lies over somebody: it follows the body and ends on the floor on both sides. */
function draped(length: number, wide: number, high: number) {
  const g = new THREE.PlaneGeometry(length, 1, 40, 60);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const v = p.getY(i) * 2;
    const turn = v * 1.72;
    const fold = 0.006 * Math.sin(x * 21 + v * 5) + 0.004 * Math.sin(x * 34 - v * 6);
    const y = Math.cos(turn) * (high + fold) + 0.035;
    p.setXYZ(i, x + 0.012 * Math.sin(v * 9), Math.max(0.006, y), Math.sin(turn) * (wide + fold) + Math.sign(v) * Math.max(0, Math.abs(v) - 0.85) * 0.25);
  }
  // Its outer side is the one that is seen.
  g.setIndex([...g.index!.array].reverse());
  g.computeVertexNormals();
  return g;
}

/** A flat stain with an outline that no compass has drawn. */
function blot(wide: number, deep: number, seed: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 - seed * 2) + 0.03 * Math.sin(a * 8 + seed * 3);
    if (i) shape.lineTo(Math.cos(a) * r * wide, Math.sin(a) * r * deep);
    else shape.moveTo(r * wide, 0);
  }
  return new THREE.ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
}
