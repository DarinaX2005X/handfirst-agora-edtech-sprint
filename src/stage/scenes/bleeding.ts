import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bone } from "../bones";
import type { Person } from "../figure";
import { type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import type { HandPose, Pose } from "../pose";
import { foldedTowel, stool } from "../props";
import { inHand } from "./held";
import { BYSTANDERS, lying, pressing } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type Picture = "wounds" | "wound-press" | "wound-call" | "wound-glass" | "wound-soaked" | "wound-pale" | "wound-band";

const VIEWS: Record<Picture, View> = {
  wounds: { from: [0.75, 1.05, 1.7], at: [0.24, 0.26, 0.3], fov: 27 },
  "wound-press": { from: [-0.95, 1.2, 2.6], at: [0.34, 0.46, 0.22], fov: 28 },
  "wound-call": { from: [-0.95, 1.4, 3.3], at: [0.36, 0.72, -0.08], fov: 32 },
  // From across his legs, because only there one sees the glass between her two hands.
  "wound-glass": { from: [0.38, 0.88, -1.12], at: [0.32, 0.36, 0.25], fov: 28 },
  "wound-soaked": { from: [-0.5, 1.15, 1.75], at: [0.34, 0.38, 0.25], fov: 25 },
  "wound-pale": { from: [-0.45, 1.5, 3.1], at: [-0.12, 0.42, -0.1], fov: 32 },
  "wound-band": { from: [0.02, 1.35, 0.62], at: [-0.1, 0.1, -0.42], fov: 29 },
};

const MAN: Palette = { ...LOOKS.minh, top: ["#8FD0F2", "#3F7FB5"], trim: ["#C9E9FA", "#6FA9D0"], trousers: ["#4B2A46", "#22101F"], shoe: ["#FFF3E6", "#D9A9A0"] };
/** Another man, in whose arm a piece of glass sticks. */
const OTHER: Palette = { ...LOOKS.minh, top: ["#FFD27A", "#D9893F"], trim: ["#FFE9B8", "#E0A85C"], trousers: ["#2A6F6C", "#123A40"], shoe: ["#FFF3E6", "#D9A9A0"] };
/** The same man when much blood is missing. */
const PALE: Palette = { ...MAN, skin: ["#E6C6AE", "#A9786A"], lips: ["#A98A86", "#7A5C5C"] };
const WOMAN: Palette = { ...LOOKS.lan, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"], trousers: ["#3C5F8A", "#1E2F55"], shoe: ["#FFF3E6", "#D9A9A0"] };

const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];
const knees = (back = 0): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [0.14, 0.09, -0.34 - back], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.16, -0.2, 1] },
  footR: { at: [-0.14, 0.09, -0.34 - back], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.16, -0.2, 1] },
});

/** Sitting on the floor, the hurt forearm laid on the thigh, so that a weight on it finds something firm below. */
const sitting = (weak = 0): Pose => ({
  hips: [0, 0.13, 0],
  turn: [0, 0.03, 0],
  spine: [0, 0.35, 0],
  chest: [0, 0.12, 0],
  neck: [-0.05, 0.04 + weak * 0.2, 0],
  head: [-0.1, 0.12 + weak * 0.25, -0.06],
  shoulders: [0.02, 0.02],
  handL: { at: [0.3, 0.07, 0.1], fingers: [0.5, -0.35, 0.8], palm: [0, -1, -0.1], elbow: [1, 0.1, -0.7], bend: EASY },
  handR: { at: [-0.171, 0.313, 0.42], fingers: [0.145, 0.017, 0.989], palm: [-0.425, -0.902, 0.078], elbow: [0, 0.342, -0.67], bend: EASY, spread: 0.3 },
  footL: { at: [0.16, 0.09, 0.79], toe: [0.2, 0.92, 0.3], sole: [0, -0.3, 1], knee: [0.3, 1, 0.2] },
  footR: { at: [-0.2, 0.09, 0.763], toe: [-0.2, 0.92, 0.3], sole: [0, -0.3, 1], knee: [-0.42, 1, 0.2] },
});

/** On the back, the hurt arm laid out to the side of the one who presses, the inner side up. */
const OUT: HandPose = { at: [-0.02, 0.05, 0.655], fingers: [0.25, -0.05, 0.95], palm: [0.05, 1, 0.05], elbow: [0.5, -0.6, 0.6], bend: EASY, spread: 0.3 };

/** The hands in the air above the place, before they press. */
const above = (p: Pose): Pose => {
  const up = (h: HandPose): HandPose => ({ ...h, at: [h.at[0], h.at[1] + 0.07, h.at[2] - 0.02] });
  return { ...p, turn: [0, p.turn[1] - 0.14, 0], handL: up(p.handL), handR: up(p.handR) };
};
/** Turned to somebody at her right while the hands stay where they are. */
const calls = (p: Pose): Pose => ({ ...p, neck: [-0.3, -0.12, 0], head: [-0.42, -0.14, 0] });

export const P = {
  sits: sitting(0),
  weak: sitting(1),
  afraid: BYSTANDERS.afraid(0),
  afraid2: BYSTANDERS.afraid(1),
  calling: BYSTANDERS.calling(0),
  calling2: BYSTANDERS.calling(1),
  /** On the back, the legs on a stool. */
  low: {
    ...lying,
    footL: { at: [0.98, 0.4, -0.1], toe: [0.25, 0.92, -0.3], sole: [1, 0.1, 0], knee: [0.1, 1, -0.2] },
    footR: { at: [0.98, 0.4, 0.12], toe: [0.25, 0.92, 0.4], sole: [1, 0.1, 0], knee: [0.1, 1, 0.2] },
    handR: OUT,
  } as Pose,
  flat: { ...lying, handR: OUT } as Pose,
};

/** The wound lies this far down the forearm, the band this far, from the elbow to the wrist. Between both there is a hand's breadth. */
const WOUND = 0.76;
const BAND = 0.26;
/** What lies on the wound is this high; the hands press on top of it. */
const CLOTH = 0.062;

/** Kneeling back with both hands on her own knees, so that the arm can be seen. */
const WAITS: Pose = {
  hips: [0, 0.42, -0.05],
  turn: [0, 0.3, 0],
  spine: [0, 0.18, 0],
  chest: [0, 0.12, 0],
  neck: [0, 0.08, 0],
  head: [0, 0.1, 0],
  shoulders: [0.03, 0.03],
  handL: { at: [0.17, 0.33, 0.22], fingers: [-0.1, -0.5, 0.85], palm: [0, -0.9, -0.5], elbow: [1, 0, -0.4], bend: EASY },
  handR: { at: [-0.17, 0.33, 0.22], fingers: [0.1, -0.5, 0.85], palm: [0, -0.9, -0.5], elbow: [-1, 0, -0.4], bend: EASY },
  ...knees(0.05),
};

/** How she is turned to the one who sits: beside his leg, looking at the arm. */
const KNEELS = -2.18;
/** And beside the arm of the one who lies, on the side of his hand, so that her fingers point away from the band. */
const KNEELS_LOW = Math.PI / 2;
/** Where the second helper kneels, and which way she looks. */
const TIES = new THREE.Vector3(0.47, 0, -0.44);
const TIES_TURN = -1.6;

const RED = ["#C2142F", "#7E0C22"] as const;
/** How many drops can be in the air at once. */
const DROPS = 90;
type Drop = { at: THREE.Vector3; way: THREE.Vector3; alive: boolean };
type Kind = "drops" | "spurts" | "pool";

/** The third lesson: whether it bleeds depends on whether the learner holds on. */
export class BleedingRoom extends Room implements LessonScene {
  private lan!: Actor;
  private mai!: Actor;
  /** The phone in the hand of the one who calls. */
  private hers!: THREE.Group;
  private man!: Actor;
  /** The one with the glass in his arm. */
  private other!: Actor;
  private pale!: Actor;
  private her!: Record<"over" | "press" | "calls" | "deep" | "beside" | "back" | "ties" | "turns" | "waits", Pose>;
  /** For each body where on the forearm things lie. */
  private readonly arms = new Map<Actor, ReturnType<BleedingRoom["arm"]>>();
  /** Where she kneels: before the arm of the one who sits, and beside the one who lies. */
  private readonly place = { sits: new THREE.Vector3(), lies: new THREE.Vector3() };
  private readonly graze = new THREE.Group();
  private readonly cut: THREE.Mesh;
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
    for (const [x, z, r, s] of [[-0.06, 1.12, 0.4, 1], [0.2, 1.28, 2.1, 0.7], [-0.24, 1.36, 1.2, 0.8]]) {
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.075 * s, 0.006, 3), shard);
      piece.rotation.y = r;
      this.put(piece, x, 0.004, z);
    }

    this.cut = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.03, 0.006, 0.01), red);
    // A graze is no cut: a rough red patch with a few small drops.
    const rough = thingFor("#E2674F", "#A33B36", light);
    for (const [x, z, a, r] of [[0, 0, 0.02, 0.3], [-0.021, 0.006, 0.012, 1.1], [0.02, -0.007, 0.013, 2.4], [0.006, 0.012, 0.01, 3.2]]) {
      const patch = new THREE.Mesh(blot(a, a * 0.55, r), rough);
      patch.position.set(x, -0.0035, z);
      this.graze.add(patch);
    }
    for (const [x, z] of [[-0.014, 0.002], [0.004, -0.004], [0.018, 0.004], [0.008, 0.011]]) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 10, 8), red);
      bead.position.set(x, 0.0008, z);
      this.graze.add(bead);
    }
    this.wound.add(this.cut, this.graze);
    this.towel = foldedTowel(light, 0.105, 0.12);
    this.second = foldedTowel(light, 0.1, 0.112);
    this.stain = new THREE.Mesh(blot(0.036, 0.034, 1.7), thingFor(RED[0], RED[1], light));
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
    this.jacket = this.put(new THREE.Mesh(draped(0.56, 0.24, 0.245), thingFor("#FF5B5C", "#B3173E", light)), -0.42, 0, 0.12);
    (this.jacket.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
  }

  async load() {
    const [lan, mai, man, other, pale] = await Promise.all([this.join("lan", LOOKS.lan), this.join("mai", WOMAN), this.join("minh", MAN), this.join("nam", OTHER), this.join("minh", PALE)]);
    this.man = new Actor(man, P.sits);
    this.other = new Actor(other, P.sits);
    this.pale = new Actor(pale, P.low);
    for (const p of [man, other]) {
      p.mesh.position.set(0, 0, 0.1);
      p.mesh.rotation.y = Math.PI / 2;
    }
    // He lies with the head to the right, so that the hurt arm is on the side where she kneels.
    pale.mesh.position.set(-0.1, 0, 0.12);
    pale.mesh.rotation.y = Math.PI;
    for (const who of [this.man, this.other]) this.arms.set(who, this.arm(who, new THREE.Vector3(0, 1, 0.45)));
    this.arms.set(this.pale, this.arm(this.pale, new THREE.Vector3(0, 1, 0.12)));

    // Her hands are laid onto the wounds as they really are: the same straight arms as on a chest, at another height.
    const sits = this.arms.get(this.man)!.world;
    const lies = this.arms.get(this.pale)!.world;
    const press = pressing(0.5, sits.y + CLOTH + 0.0275);
    const deep = pressing(0.5, lies.y + CLOTH + 0.0275);
    this.place.sits.copy(sits);
    this.place.lies.copy(lies);
    this.her = { over: above(press), press, calls: calls(press), deep, beside: this.around(lan, press), back: { ...above(above(press)), neck: [0, -0.1, 0] }, ties: this.tying(mai, 0), turns: this.tying(mai, 1), waits: WAITS };
    this.lan = new Actor(lan, press);
    this.mai = new Actor(mai, P.afraid);
    this.hers = inHand(mai, "handR", this.lamp.light);
    this.set("wounds", true);
    this.tick(0);
  }

  /** Where on the forearm of somebody things lie, measured on him as he sits or lies. `sight` is the side that looks up. */
  private arm(who: Actor, sight: THREE.Vector3) {
    const { mesh, bones } = who.person;
    who.tick(1);
    mesh.updateMatrixWorld(true);
    const elbow = bones[bone("lowerR")];
    const a = elbow.getWorldPosition(new THREE.Vector3());
    const b = bones[bone("handR")].getWorldPosition(new THREE.Vector3());
    const along = b.clone().sub(a).normalize();
    const up = sight.clone().addScaledVector(along, -sight.dot(along)).normalize();
    const inside = elbow.getWorldQuaternion(new THREE.Quaternion()).invert();
    const local = (at: THREE.Vector3) => elbow.worldToLocal(at.clone());
    const basis = (x: THREE.Vector3, y: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))).premultiply(inside);
    const world = a.clone().lerp(b, WOUND).addScaledVector(up, 0.034);
    const ring = a.clone().lerp(b, BAND);
    return { world, ring, along, wound: local(world), turn: basis(along, up), band: local(ring), around: basis(up.clone().cross(along).negate(), along) };
  }

  /** One hand on each side of what stands in the wound, close to its edges, pushing them towards it. */
  private around(lan: Person, press: Pose): Pose {
    const { along } = this.arms.get(this.other)!;
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -KNEELS);
    const way = along.clone().applyQuaternion(turn).setY(0).normalize();
    const y = press.handR.at[1] - 0.026;
    // Across the arm, away from her.
    const over = new THREE.Vector3(-way.z, 0, way.x).multiplyScalar(way.x < 0 ? -1 : 1);
    const hand = (side: 1 | -1, own: HandPose): HandPose => {
      // One hand towards his wrist and one towards his elbow, each with its inner edge close to the wound.
      const s = side * (way.x < 0 ? -1 : 1);
      const at = way.clone().multiplyScalar(0.078 * s).addScaledVector(over, -0.075);
      const f = over.clone().addScaledVector(way, 0.18 * s);
      return { ...own, at: [at.x, y, at.z], fingers: [f.x, -0.14, f.z], palm: [way.x * -0.45 * s, -1, way.z * -0.45 * s - 0.12], bend: [0.1, 0.24, 0.26, 0.28, 0.3], spread: 0.1 };
    };
    return { ...press, turn: [0, press.turn[1] + 0.02, 0], handL: hand(1, press.handL), handR: hand(-1, press.handR) };
  }

  /** The second helper at the arm of the lying man: she ties the band, and then turns the stick. */
  private tying(mai: Person, turned: 0 | 1): Pose {
    const { ring } = this.arms.get(this.pale)!;
    mai.mesh.position.copy(TIES);
    mai.mesh.rotation.y = TIES_TURN;
    mai.mesh.updateMatrixWorld(true);
    const at = mai.mesh.worldToLocal(ring.clone());
    const side = turned ? 0.055 : 0.075;
    return {
      hips: [0, 0.42, 0],
      turn: [0, 0.72, 0],
      spine: [0, 0.24, 0],
      chest: [0, 0.16, 0],
      neck: [0, 0, 0],
      head: [0, 0.04, 0],
      shoulders: [0.05, 0.05],
      handL: { at: [at.x + side, at.y + 0.115, at.z - 0.085], fingers: [-0.35, -0.55, 0.75], palm: [-0.75, -0.5, -0.4], elbow: [1, 0.3, -0.3], bend: [0.45, 0.55, 0.6, 0.65, 0.7] },
      handR: { at: [at.x - side, at.y + 0.115 + turned * 0.02, at.z - 0.085], fingers: [0.35, -0.55, 0.75], palm: [0.75, -0.5, -0.4], elbow: [-1, 0.3, -0.3], bend: [0.45, 0.55, 0.6, 0.65, 0.7] },
      ...knees(),
    };
  }

  /** The things on the wound go to the arm that is seen. */
  private onto(who: Actor) {
    const arm = this.arms.get(who)!;
    who.person.bones[bone("lowerR")].add(this.wound, this.band);
    this.wound.position.copy(arm.wound);
    this.wound.quaternion.copy(arm.turn);
    this.band.position.copy(arm.band);
    this.band.quaternion.copy(arm.around);
    for (const o of [this.wound, this.band]) o.traverse((m) => m.layers.enable(1));
  }

  protected set(picture: string, atOnce: boolean) {
    const m = picture as Picture;
    const lies = m === "wound-pale" || m === "wound-band";
    this.lies = lies;
    this.holding = false;
    this.held = 0;
    this.step = 0;
    this.turned = 0;
    // What was right one step before has been done: he lies, covered, with his legs up.
    this.covered = this.raised = m === "wound-band";
    this.onto(lies ? this.pale : m === "wound-glass" ? this.other : this.man);
    this.kind = m === "wounds" ? "drops" : "pool";
    this.flowTo = m === "wound-press" ? 0.8 : m === "wounds" ? 0.3 : 0;
    this.wideTo = m === "wounds" || m === "wound-glass" ? 0 : m === "wound-band" ? 0.9 : 0.6;
    this.soakedTo = m === "wound-soaked" || m === "wound-band" ? 1 : lies ? 0.6 : 0;
    if (atOnce) {
      this.flow = this.flowTo;
      this.wide = this.wideTo;
      this.soaked = this.soakedTo;
      for (const d of this.fly) d.alive = false;
    }
    const h = this.her;
    this.lan.to(m === "wound-press" ? h.over : m === "wound-call" ? h.calls : m === "wound-glass" ? h.back : lies ? h.deep : h.press, m === "wound-press" ? h.press : undefined, atOnce);
    if (m === "wound-band") this.mai.to(h.waits, h.waits, atOnce);
    else this.mai.to(P.afraid, P.afraid2, atOnce);
    this.hers.visible = false;
    this.pale.to(m === "wound-band" ? P.low : P.flat, undefined, atOnce);
    this.man.to(m === "wound-soaked" ? P.weak : P.sits, undefined, atOnce);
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
    if (m === "wound-call" && i === 0) {
      this.mai.to(P.calling, P.calling2);
      this.hers.visible = true;
    }
    if (m === "wound-glass" && i === 0) this.lan.to(this.her.beside);
    if (m === "wound-soaked" && i === 0) this.step = 1;
    if (m === "wound-pale" && i === 0) {
      this.pale.to(P.low);
      this.raised = true;
    }
    if (m === "wound-pale" && i === 1) this.covered = true;
    if (m !== "wound-band") return;
    this.step = Math.max(this.step, i + 1);
    // She ties and turns; once the stick is fixed and the time is written, her hands leave the arm.
    if (i < 3) this.mai.to(this.her.ties, this.her.turns);
    else this.mai.to(this.her.waits);
    // Only the turning stops the blood.
    if (i === 2) this.wideTo = this.wide;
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

    const glass = m === "wound-glass";
    this.man.person.mesh.visible = !this.lies && !glass;
    this.other.person.mesh.visible = glass;
    // With the glass one looks past where the counter would stand.
    this.counter.visible = !this.lies && !glass;
    this.pale.person.mesh.visible = this.lies;
    (this.lies ? this.pale : glass ? this.other : this.man).tick(dt);

    const lan = this.lan.person.mesh;
    lan.visible = m !== "wounds";
    // The heel of her hand lies three centimetres to her right of the middle.
    lan.rotation.y = this.lies ? KNEELS_LOW : KNEELS;
    lan.position.set(0.03, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), lan.rotation.y).add(this.lies ? this.place.lies : this.place.sits).setY(0);
    const tremble = still ? 0 : Math.sin(this.clock * 2.1) * 0.03;
    this.lan.tick(dt, m === "wound-press" ? Math.min(1, this.held + (this.held > 0.9 ? tremble : 0)) : 0);

    const mai = this.mai.person.mesh;
    const ties = m === "wound-band";
    mai.visible = m === "wound-call" || this.lies;
    if (ties) mai.position.copy(TIES);
    else if (this.lies) mai.position.set(-1.5, 0, -0.55);
    else mai.position.set(0.28, 0, -0.95);
    mai.rotation.y = ties ? TIES_TURN : this.lies ? 0.9 : 0.12;
    if (mai.visible) this.mai.tick(dt, ties ? (this.step >= 3 && this.turned < 0.97 && !still ? 0.5 + 0.5 * Math.sin(this.clock * 9) : 0) : still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * 1.9));

    this.dress(m);
    this.bleed(dt, still);
    this.look(dt);
  }

  /** What lies on the wound and around the arm. */
  private dress(m: Picture) {
    const graze = m === "wounds" && this.kind === "drops";
    const pressed = m !== "wounds" && m !== "wound-glass";
    const towel = pressed && !(m === "wound-press" && this.held < 0.04);
    this.graze.visible = graze;
    this.cut.visible = !graze;
    this.towel.visible = towel || (m === "wounds" && this.kind === "pool");
    this.towel.position.y = 0.006 + (m === "wound-press" ? (1 - this.held) * 0.05 : 0);
    this.second.visible = (m === "wound-soaked" && this.step > 0) || this.lies;
    this.second.position.y = 0.042;
    this.stain.visible = this.towel.visible && this.soaked > 0.03 && (!this.second.visible || m === "wound-band");
    this.stain.position.y = (m === "wound-band" ? this.second.position.y : this.towel.position.y) + 0.0375;
    this.stain.scale.set(0.3 + this.soaked * 1.05, 1, 0.3 + this.soaked * 1.05);
    this.glass.visible = m === "wound-glass";
    this.band.visible = m === "wound-band" && this.step > 0;
    this.stick.visible = this.step > 1;
    this.stick.rotation.z = Math.PI / 2 + this.turned * Math.PI * 3;
    this.tied.visible = this.step > 3;
    this.tag.visible = this.step > 4;
    this.seat.visible = this.lies && this.raised;
    this.seat.position.set(-1.08, 0, 0.12);
    this.jacket.visible = this.lies && this.covered;
    this.pool.visible = m !== "wound-glass" && m !== "wound-pale" && this.wide > 0.02;
    this.pool.scale.set(this.wide, 1, this.wide);
    const under = this.lies ? this.place.lies : this.place.sits;
    this.pool.position.set(under.x + (this.lies ? 0 : 0.06), 0.003, under.z + (this.lies ? -0.02 : 0.2));
  }

  /** For whoever wants no movement: one moment of it, in which the three wounds can be told apart as well. */
  private stands(from: THREE.Vector3) {
    const many = this.flow < 0.05 ? 0 : this.kind === "spurts" ? 15 : this.kind === "pool" ? 5 : 1;
    for (const [i, d] of this.fly.entries()) {
      d.alive = i < many;
      if (!d.alive) continue;
      const t = this.kind === "spurts" ? 0.03 + i * 0.027 : 0.1 + i * 0.035;
      if (this.kind === "spurts") {
        d.at.copy(from);
        d.way.set(0.34, 1.25, 0.36);
      } else {
        d.at.set(from.x + ((i * 7) % 5) * 0.008 - 0.016, from.y - 0.06, from.z + 0.035);
        d.way.set(0, -0.1, 0);
      }
      d.at.addScaledVector(d.way, t).setY(d.at.y - 3.25 * t * t);
      d.way.y -= 6.5 * t;
      if (d.at.y < 0.008) d.alive = false;
    }
  }

  /** The blood that leaves the wound: single drops, a stream, or spurts in time with the heart. */
  private bleed(dt: number, still: boolean) {
    const from = this.wound.getWorldPosition(new THREE.Vector3());
    if (still && !this.lies) this.stands(from);
    if (!still && !this.lies && this.flow > 0.05) {
      const beat = (this.clock * 1.35) % 1;
      const rate = this.kind === "drops" ? 1.3 : this.kind === "spurts" ? (beat < 0.5 ? 44 : 0) : 13 * this.flow;
      this.due += dt * rate;
      while (this.due > 1) {
        this.due--;
        const d = this.fly.find((x) => !x.alive);
        if (!d) break;
        d.alive = true;
        const wild = () => Math.random() - 0.5;
        if (this.kind === "spurts") {
          d.at.copy(from);
          d.way.set(0.34 + wild() * 0.1, 1.15 + (0.3 - beat) * 1.1 + wild() * 0.12, 0.36 + wild() * 0.1);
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
      if (d.alive && !still) {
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
