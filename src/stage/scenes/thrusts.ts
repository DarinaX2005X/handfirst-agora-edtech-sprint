import * as THREE from "three";
import { bone } from "../bones";
import { type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import { type HandPose, pointOn, type Pose, solve } from "../pose";
import { chair, dialled, phone } from "../props";
import { stroke } from "../spring";
import { shop, turned } from "./choking";
import { backOf } from "./back";
import { BYSTANDERS, choking, dialling, heldAround, lying, pressing, pulling, striking } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type V = readonly [number, number, number];
type Picture = "thrust-who" | "thrust-behind" | "thrust-fist" | "thrust-pull" | "thrust-turns" | "thrust-limp" | "thrust-after";

const VIEWS: Record<Picture | "thrust-blows" | "thrust-phone", View> = {
  "thrust-who": { from: [0.15, 1.4, 3.3], at: [0, 1.03, 0], fov: 28 },
  "thrust-behind": { from: [-2.35, 1.3, 1.85], at: [0.02, 0.95, 0.04], fov: 31 },
  "thrust-fist": { from: [-1.85, 1.3, 0.75], at: [-0.1, 1.1, 0], fov: 25 },
  "thrust-pull": { from: [-2.4, 1.33, 1.65], at: [0.01, 1.04, 0], fov: 28 },
  /** The two halves of the taking turns, and the table with the phone. */
  "thrust-blows": { from: [-0.85, 2.05, 2.9], at: [0.02, 0.95, 0], fov: 30 },
  "thrust-phone": { from: [-1.0, 1.5, 3.4], at: [-0.38, 0.92, -0.1], fov: 31 },
  "thrust-turns": { from: [-0.9, 1.4, 3.6], at: [0.12, 0.92, -0.05], fov: 31 },
  "thrust-limp": { from: [-1.0, 1.35, 3.5], at: [0.1, 0.72, 0], fov: 31 },
  "thrust-after": { from: [-0.55, 1.25, 3.1], at: [0.05, 0.66, 0], fov: 29 },
};

const MAN: Palette = { ...LOOKS.minh, top: ["#FFD27A", "#D9893F"], trim: ["#FFE9B8", "#E0A85C"], trousers: ["#4B2A46", "#22101F"], shoe: ["#FFF3E6", "#D9A9A0"] };
const MOTHER: Palette = { ...LOOKS.lan, top: ["#3FA9E0", "#1E5A9A"], trim: ["#8FD0F2", "#3F7FB5"], trousers: ["#6B2145", "#3A0A1E"] };
const BOY: Palette = { ...LOOKS.minh, top: ["#39B083", "#136355"], trim: ["#7FD6B5", "#2C8468"], trousers: ["#3C5F8A", "#1E2F55"] };
const SMALL: Palette = { ...LOOKS.minh, top: ["#FFF3E6", "#D9A9A0"], trim: ["#FFFFFF", "#E3BFB6"], trousers: ["#FFF3E6", "#D9A9A0"], shoe: ["#FFF3E6", "#D9A9A0"], sole: ["#FFF3E6", "#D9A9A0"] };

const Q = Math.PI / 2;
const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];

/** Standing, looking at the reader, one hand or both at the throat. */
const grasp = (jolt: number, both = true): Pose => ({
  hips: [0, 0.915, 0],
  turn: [0, 0.06 + jolt * 0.06, 0],
  spine: [0, 0.05 + jolt * 0.05, 0],
  chest: [0, 0.04 + jolt * 0.04, 0],
  neck: [0, -0.04 - jolt * 0.05, 0],
  head: [0.05, -0.08 - jolt * 0.06, 0.04],
  shoulders: [0.14, 0.14 + jolt * 0.06],
  handL: both
    ? { at: [0.145, 1.36, 0.15], fingers: [-0.85, 0.42, 0.1], palm: [-0.35, -0.1, -1], elbow: [0.8, -1, 0.3], bend: [0.2, 0.3, 0.34, 0.38, 0.42] }
    : { at: [0.17, 1.02, 0.27], fingers: [-0.9, -0.25, 0.25], palm: [-0.2, -0.2, -1], elbow: [1, -0.4, -0.2], bend: [0.2, 0.16, 0.18, 0.2, 0.24] },
  handR: { at: [-0.145, 1.345, 0.16], fingers: [0.85, 0.42, 0.1], palm: [0.35, -0.1, -1], elbow: [-0.8, -1, 0.3], bend: [0.2, 0.3, 0.34, 0.38, 0.42] },
  footL: { at: [0.11, 0.085, 0.02], toe: [0.22, 0, 1], sole: [0, -1, 0], knee: [0.1, 0, 1] },
  footR: { at: [-0.11, 0.085, -0.02], toe: [-0.22, 0, 1], sole: [0, -1, 0], knee: [-0.1, 0, 1] },
});

/** A mother with a baby on her arm. */
const carrying = (rock: number): Pose => ({
  ...grasp(0),
  turn: [0.1 + rock * 0.03, 0.02, 0],
  neck: [0.1, 0.12, 0],
  head: [0.18, 0.2, 0.06],
  shoulders: [0.06, 0.06],
  handL: { at: [-0.02, 1.03, 0.27], fingers: [-1, 0.1, 0.1], palm: [0, 0.75, -0.7], elbow: [1, -0.7, -0.1], bend: [0.2, 0.3, 0.32, 0.34, 0.36] },
  handR: { at: [-0.08, 1.24, 0.29], fingers: [0.75, 0.3, -0.1], palm: [0.4, 0, -1], elbow: [-1, -0.7, 0], bend: [0.1, 0.2, 0.22, 0.24, 0.28] },
});

/** The baby itself, in its own size: arms and legs drawn up. */
const cradled = (cry: number): Pose => ({
  hips: [0, 0, 0],
  turn: [0, 0.05, 0],
  spine: [0, 0.12, 0],
  chest: [0, 0.08, 0],
  neck: [0, -0.05, 0],
  head: [0.1, -0.05 - cry * 0.12, 0.08],
  shoulders: [0.1, 0.1],
  handL: { at: [0.27, 0.28 + cry * 0.05, 0.3], fingers: [0.1, 0.6, 0.8], palm: [-0.6, -0.2, 0.4], elbow: [1, -0.6, -0.2], bend: [0.5, 0.6, 0.6, 0.6, 0.6] },
  handR: { at: [-0.25, 0.32 - cry * 0.05, 0.3], fingers: [-0.1, 0.6, 0.8], palm: [0.6, -0.2, 0.4], elbow: [-1, -0.6, -0.2], bend: [0.5, 0.6, 0.6, 0.6, 0.6] },
  footL: { at: [0.17, -0.28, 0.42], toe: [0.2, 0.3, 1], sole: [0, -1, 0.3], knee: [0.5, 0.8, 0.6] },
  footR: { at: [-0.17, -0.28, 0.42], toe: [-0.2, 0.3, 1], sole: [0, -1, 0.3], knee: [-0.5, 0.8, 0.6] },
});

/** Hanging in the arms of the helper: the head has dropped, the knees give way. */
const limp: Pose = {
  ...heldAround(0),
  hips: [0.02, 0.7, 0],
  turn: [-Q, 0.28, 0.06],
  spine: [0, 0.3, 0],
  chest: [0, 0.22, 0],
  neck: [0, 0.4, 0.08],
  head: [0.05, 0.4, 0.14],
  shoulders: [-0.05, -0.05],
  handL: { at: [-0.24, 0.55, 0.26], fingers: [-0.1, -1, 0.1], palm: [0, 0, -1], elbow: [0.3, 0, 1], bend: EASY },
  handR: { at: [-0.24, 0.55, -0.26], fingers: [-0.1, -1, -0.1], palm: [0, 0, 1], elbow: [0.3, 0, -1], bend: EASY },
  footL: { at: [0.1, 0.085, 0.13], toe: [-1, 0, 0.3], sole: [0, -1, 0], knee: [-1, 0.1, 0.4] },
  footR: { at: [0.16, 0.085, -0.13], toe: [-1, 0, -0.3], sole: [0, -1, 0], knee: [-1, 0.1, -0.4] },
};
/** The helper who has his whole weight now. */
const bearing: Pose = {
  ...pulling(0, [-0.12, 0.93, 0], 0.33),
  hips: [0.36, 0.78, 0],
  turn: [-Q, 0.3, 0],
  footL: { at: [0.3, 0.085, 0.2], toe: [-1, 0, 0.3], sole: [0, -1, 0], knee: [-1, 0, 0.5] },
  footR: { at: [0.46, 0.085, -0.18], toe: [-1, 0, -0.3], sole: [0, -1, 0], knee: [-1, 0, -0.4] },
};

/** He has slid down along her and sits on the ground, leaning against her. */
const slumped: Pose = {
  ...limp,
  hips: [-0.2, 0.13, 0],
  turn: [-Q, -0.42, 0],
  spine: [0, 0.06, 0],
  chest: [0, 0.04, 0],
  neck: [0, 0.3, 0.1],
  head: [0.05, 0.3, 0.14],
  handL: { at: [-0.34, 0.06, 0.3], fingers: [-0.8, -0.3, 0.3], palm: [0, -1, 0], elbow: [0.4, 0, 1], bend: EASY },
  handR: { at: [-0.34, 0.06, -0.3], fingers: [-0.8, -0.3, -0.3], palm: [0, -1, 0], elbow: [0.4, 0, -1], bend: EASY },
  footL: { at: [-0.92, 0.09, 0.15], toe: [-0.3, 0.92, 0.25], sole: [-1, -0.2, 0], knee: [0, 1, 0.4] },
  footR: { at: [-0.9, 0.09, -0.12], toe: [-0.3, 0.92, -0.25], sole: [-1, -0.2, 0], knee: [0, 1, -0.4] },
};
/** On the back where he has sat, the head where she kneels. */
const laid: Pose = turned(lying, Math.PI, 0, 0);
/** She has gone down with him, her arms still under his. */
const lowering: Pose = {
  hips: [0.36, 0.42, 0],
  turn: [-Q, 0.3, 0],
  spine: [0, 0.2, 0],
  chest: [0, 0.14, 0],
  neck: [0.1, 0.05, 0],
  head: [0.2, 0.1, 0],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.13, 0.4, 0.1], fingers: [-0.1, 0.05, -1], palm: [1, 0, 0], elbow: [0.4, -0.3, 1], bend: [0.3, 0.4, 0.42, 0.44, 0.46] },
  handR: { at: [-0.13, 0.37, -0.1], fingers: [-0.1, 0, 1], palm: [1, 0, 0], elbow: [0.4, -0.3, -1], bend: [0.3, 0.4, 0.42, 0.44, 0.46] },
  footL: { at: [0.7, 0.09, 0.15], toe: [0.6, -0.7, 0.05], sole: [0.75, 0.65, 0], knee: [-1, -0.2, 0.2] },
  footR: { at: [0.7, 0.09, -0.15], toe: [0.6, -0.7, -0.05], sole: [0.75, 0.65, 0], knee: [-1, -0.2, -0.2] },
};
/** And his head last, in both hands. */
const settling: Pose = {
  ...lowering,
  hips: [0.72, 0.4, 0],
  turn: [-Q, 0.75, 0],
  spine: [0, 0.3, 0],
  handL: { at: [0.43, 0.13, 0.13], fingers: [-0.7, -0.35, -0.6], palm: [-0.3, 0.6, -0.8], elbow: [0.4, 0.2, 1], bend: [0.2, 0.22, 0.24, 0.26, 0.3], spread: 0.4 },
  handR: { at: [0.43, 0.13, -0.13], fingers: [-0.7, -0.35, 0.6], palm: [-0.3, 0.6, 0.8], elbow: [0.4, 0.2, -1], bend: [0.2, 0.22, 0.24, 0.26, 0.3], spread: 0.4 },
  footL: { at: [1.06, 0.09, 0.15], toe: [0.6, -0.7, 0.05], sole: [0.75, 0.65, 0], knee: [-1, -0.2, 0.2] },
  footR: { at: [1.06, 0.09, -0.15], toe: [0.6, -0.7, -0.05], sole: [0.75, 0.65, 0], knee: [-1, -0.2, -0.2] },
};

/** Sitting on a chair, breathing hard, one hand on the belly. */
const sitting = (breath: number): Pose => ({
  hips: [0, 0.53, 0.02],
  turn: [0, 0.16 - breath * 0.05, 0],
  spine: [0, 0.14 - breath * 0.05, 0],
  chest: [0, 0.08 - breath * 0.05, 0],
  neck: [0.08, 0.02, 0],
  head: [0.18, -0.02, 0.05],
  shoulders: [0.05 + breath * 0.05, 0.05 + breath * 0.05],
  handL: { at: [0.17, 0.62, 0.42], fingers: [0, -0.25, 1], palm: [0, -1, -0.2], elbow: [1, 0, -0.4], bend: EASY },
  handR: { at: [-0.13, 0.78 + breath * 0.01, 0.23], fingers: [0.95, 0.05, 0.1], palm: [0.1, 0, -1], elbow: [-1, -0.4, 0], bend: [0.1, 0.12, 0.14, 0.16, 0.2] },
  footL: { at: [0.13, 0.085, 0.5], toe: [0.2, 0, 1], sole: [0, -1, 0], knee: [0.15, 1, 0.6] },
  footR: { at: [-0.13, 0.085, 0.46], toe: [-0.2, 0, 1], sole: [0, -1, 0], knee: [-0.15, 1, 0.6] },
});
/** Squatting before somebody, looking up at the face. */
const squatting: Pose = {
  hips: [0, 0.36, 0],
  turn: [0, 0.3, 0],
  spine: [0, 0.1, 0],
  chest: [0, 0.06, 0],
  neck: [0, -0.25, 0],
  head: [0, -0.3, 0.04],
  shoulders: [0.04, 0.04],
  handL: { at: [0.14, 0.62, 0.5], fingers: [-0.1, 0.1, 1], palm: [0, -1, 0], elbow: [1, -0.3, -0.3], bend: EASY },
  handR: { at: [-0.2, 0.5, 0.3], fingers: [0.2, -0.2, 1], palm: [0, -1, 0], elbow: [-1, 0, -0.3], bend: EASY },
  footL: { at: [0.13, 0.085, 0.16], toe: [0.15, 0, 1], sole: [0, -1, 0], knee: [0.3, 0.8, 1] },
  footR: { at: [-0.13, 0.11, -0.12], toe: [-0.1, -0.5, 1], sole: [0, -0.8, -0.5], knee: [-0.3, 0.3, 1] },
};

const WHO = { man: 0, pregnant: 1, boy: 2, baby: 3 } as const;

/** The fifth lesson: thrusts on the belly, and the people who must not get them. */
export class ThrustRoom extends Room implements LessonScene {
  private lan!: Actor;
  private man!: Actor;
  private mother!: Actor;
  private boy!: Actor;
  private baby!: Actor;
  private readonly belly: THREE.Mesh;
  private readonly marks = new THREE.Group();
  private readonly meat: THREE.Group;
  private readonly seat: THREE.Group;
  private readonly mobile: THREE.Group;
  private readonly tables: THREE.Group;
  private at!: V;
  private help!: Record<"ask" | "side" | "raised" | "landed" | "pull" | "pulled" | "press" | "pressed", Pose>;
  private own!: Record<"throat" | "throat2" | "bent" | "bent2" | "held" | "held2", Pose>;
  private readonly spot = { a: -0.12, s: 0.06, ta: -0.12, ts: 0.06 };
  private who = 0;
  private since = 9;
  /** What the two do over and over: nothing, blows, pulls or compressions. */
  /** Seconds since she began to lower him; nine means that nothing of this is going on. */
  private sinks = 9;
  /** Alone, she has called and laid the phone on the table. */
  private called = false;
  private busy: "" | "blows" | "pulls" | "chest" = "";
  private beaten = false;
  private fell = false;

  constructor() {
    super(VIEWS, "thrust-who");
    const light = this.lamp.light;
    this.tables = this.put(shop(light), -1.35, 0, -0.55);
    this.belly = new THREE.Mesh(new THREE.SphereGeometry(0.145, 36, 24).scale(0.92, 1.12, 0.95), thingFor(MOTHER.top[0], MOTHER.top[1], light));
    const navel = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(0.009, 0.012, 0.004), thingFor("#B0702C", "#7A4418", light));
    this.marks.add(navel);
    // Under the shirt: where the ribs meet at the lower end of the breastbone.
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.062, 6, 12), thingFor("#C97E36", "#8F5320", light));
      rib.position.set(side * 0.026, 0.166, 0.004);
      rib.rotation.set(-0.16, 0, side * 0.78);
      this.marks.add(rib);
    }
    this.seat = this.put(chair(light), 0, 0, 0);
    this.meat = new THREE.Group();
    this.meat.add(new THREE.Mesh(new THREE.SphereGeometry(0.024, 18, 12).scale(1.35, 0.7, 1), thingFor("#A8413F", "#6B1F2B", light, 0.5)));
    this.put(this.meat, 0.52, 0.017, 0.72);
    this.mobile = this.put(phone(light, dialled("115")), -0.1, 0.006, 0.55);
    this.mobile.rotation.y = 0.4;
  }

  async load() {
    const [lan, nam, mai, boy, baby] = await Promise.all([this.join("lan", LOOKS.lan), this.join("nam", MAN), this.join("mai", MOTHER), this.join("minh", BOY), this.join("minh", SMALL)]);
    const spine = mai.rest[bone("spine")];
    this.belly.position.set(0, 1.03 - spine.y, 0.085 - spine.z);
    mai.bones[bone("spine")].add(this.belly);
    this.belly.layers.enable(1);
    const waist = nam.rest[bone("spine")];
    this.marks.position.set(0, 0.985 - waist.y, 0.1385 - waist.z);
    nam.bones[bone("spine")].add(this.marks);

    boy.mesh.scale.setScalar(0.72);
    boy.bones[bone("head")].scale.setScalar(1.24);
    baby.mesh.scale.setScalar(0.4);
    baby.bones[bone("head")].scale.setScalar(1.65);
    for (const n of ["thighL", "thighR", "upperL", "upperR"]) baby.bones[bone(n)].scale.setScalar(0.72);

    const held = heldAround(0);
    const s = solve(nam, held);
    // Halfway between the belly button and the lower end of the breastbone.
    this.at = pointOn(nam, s, "spine", [0, 1.075, 0.125]);
    const stoop = (jolt: number): Pose => {
      const of = (throat: V): Pose => ({ ...choking(jolt, throat), turn: [-Q, 0.85, 0], spine: [0, 0.3, 0], chest: [0, 0.22, 0] });
      return of(pointOn(nam, solve(nam, of([-0.4, 1.2, 0.1])), "neck", [0.125, 1.365, 0.1]));
    };
    const upright = (jolt: number): Pose => {
      const of = (throat: V): Pose => ({ ...choking(jolt, throat), turn: [-Q, 0.08 + jolt * 0.04, 0], spine: [0, 0.06, 0], chest: [0, 0.05, 0] });
      return of(pointOn(nam, solve(nam, of([-0.3, 1.3, 0.1])), "neck", [0.125, 1.365, 0.1]));
    };
    this.own = { throat: upright(0), throat2: upright(1), bent: stoop(0), bent2: stoop(1), held, held2: heldAround(1) };
    const { at: back, into, along, hold } = backOf(nam, this.own.bent);
    const hit = backOf(nam, this.own.bent2);
    this.help = {
      ask: turned(BYSTANDERS.asking(0.3), Q + 0.35, -0.62, 0.28),
      side: turned(BYSTANDERS.asking(0), -Q + 0.2, 0.5, 0.16),
      raised: striking(0, back, into, along, hold),
      landed: striking(1, hit.at, hit.into, hit.along, hit.hold),
      pull: pulling(0, this.at),
      pulled: pulling(1, this.at),
      press: pressing(0),
      pressed: pressing(1),
    };
    this.lan = new Actor(lan, this.help.side);
    this.man = new Actor(nam, grasp(0));
    this.mother = new Actor(mai, grasp(0, false));
    this.boy = new Actor(boy, grasp(0));
    this.baby = new Actor(baby, cradled(0));
    this.boy.to(this.standing, this.standing2, true);
    this.baby.to(this.cry, this.cry2, true);
    this.set("thrust-who", true);
    this.tick(0);
  }

  private readonly standing = grasp(0);
  private readonly standing2 = grasp(1);
  private readonly hopeful = grasp(0, false);
  private readonly hopeful2 = grasp(1, false);
  private readonly rock = carrying(0);
  private readonly rock2 = carrying(1);
  private readonly cry = cradled(0);
  private readonly cry2 = cradled(1);
  private readonly rest = turned(sitting(0), -0.35, 0, 0);
  private readonly rest2 = turned(sitting(1), -0.35, 0, 0);
  private readonly squat = turned(squatting, Q + 0.55, -0.72, 0.42);
  private readonly kneels = { ...dialling(0) };

  protected set(picture: string, atOnce: boolean) {
    const m = picture as Picture;
    const h = this.help;
    const o = this.own;
    this.busy = "";
    this.since = 9;
    this.fell = this.called = false;
    this.sinks = 9;
    this.who = 0;
    if (m === "thrust-who") this.man.to(this.standing, this.standing2, atOnce);
    else if (m === "thrust-behind") {
      this.man.to(o.throat, o.throat2, atOnce);
      this.lan.to(h.side, h.side, atOnce);
    } else if (m === "thrust-limp") {
      this.man.to(limp, limp, atOnce);
      this.lan.to(bearing, bearing, atOnce);
    } else if (m === "thrust-after") {
      this.man.to(this.rest, this.rest2, atOnce);
      this.lan.to(this.squat, this.squat, atOnce);
    } else if (m === "thrust-turns") {
      this.man.to(o.throat, o.throat2, atOnce);
      this.lan.to(h.side, h.side, atOnce);
    } else {
      this.man.to(o.held, o.held2, atOnce);
      this.lan.to(h.pull, h.pulled, atOnce);
    }
    Object.assign(this.spot, { a: -0.12, s: 0.06, ta: -0.12, ts: 0.06 });
  }

  states() {
    const all = (Object.keys(VIEWS) as Picture[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    const people = Object.keys(WHO).map((k) => () => {
      this.show("thrust-who", true);
      this.breathe(k);
      this.tick(0.05);
    });
    const down = () => {
      this.show("thrust-limp", true);
      this.picked(0);
      this.tick(0.05);
      // The end of it as well: he lies, and she presses.
      for (let i = 0; i < 24; i++) this.tick(0.1);
    };
    return [...all, ...people, down, () => this.show("thrust-who", true)];
  }

  breathe(show: string) {
    this.who = WHO[show as keyof typeof WHO] ?? 0;
    this.mother.to(...((this.who === 3 ? [this.rock, this.rock2] : [this.hopeful, this.hopeful2]) as [Pose, Pose]), true);
  }

  /** She steps behind him and puts her arms around him. */
  jolt() {
    if (this.picture !== "thrust-behind") return;
    this.man.to(this.own.held, this.own.held2);
    this.lan.to(this.help.pull, this.help.pulled);
  }

  /** One pull. */
  push() {
    this.since = 0;
    navigator.vibrate?.(20);
    return true;
  }

  picked(i: number) {
    const h = this.help;
    const o = this.own;
    if (this.picture === "thrust-turns") {
      if (i === 0) this.lan.to(h.ask);
      if (i === 1 || i === 4) {
        this.busy = "blows";
        this.turnTo("thrust-blows");
        this.man.to(o.bent, o.bent2);
        this.lan.to(h.raised, h.landed);
      }
      if (i === 2) {
        this.busy = "pulls";
        this.turnTo("thrust-pull");
        this.man.to(o.held, o.held2);
        this.lan.to(h.pull, h.pulled);
      }
      if (i === 3) {
        this.busy = "";
        this.man.to(o.throat, o.throat2);
        // The phone lies on the table, on speaker, and both her hands are with him again.
        this.called = true;
        this.turnTo("thrust-phone");
        this.lan.to(h.pull);
      }
    }
    if (this.picture === "thrust-limp" && i === 0 && !this.fell) {
      this.fell = true;
      this.sinks = 0;
    }
  }

  /** Down along her body, the head last, and only then the hands on the chest. */
  private lower(dt: number) {
    if (this.sinks >= 9) return;
    const before = this.sinks;
    this.sinks += dt;
    const at = (t: number) => before <= t && this.sinks > t;
    if (at(0)) {
      this.man.to(slumped);
      this.lan.to(lowering);
    }
    if (at(0.75)) {
      this.man.to(laid);
      this.lan.to(settling);
    }
    if (at(1.55)) {
      this.busy = "chest";
      this.lan.to(this.help.press, this.help.pressed);
      this.sinks = 9;
    }
  }

  /** The fist follows the pointer over the belly. */
  reach(x: number, y: number) {
    const at = new THREE.Vector3(...this.at);
    const hit = this.sight(x, y).intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(-1, 0, 0), at), new THREE.Vector3());
    if (hit) this.to(hit.y - at.y, hit.z - at.z);
  }

  move(x: number, z: number) {
    this.to(this.spot.ta - z, this.spot.ts + x);
  }

  /** The hands were brought to the right place, and there they stay. */
  snap() {
    this.to(0, 0);
  }

  private to(a: number, s: number) {
    this.spot.ta = Math.min(0.15, Math.max(-0.16, a));
    this.spot.ts = Math.min(0.13, Math.max(-0.13, s));
  }

  /** In centimetres: downwards, and to the side. */
  off() {
    return { along: -this.spot.ta * 100, across: this.spot.ts * 100 };
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    const m = this.picture as Picture;
    const ease = (speed: number) => (dt === 0 ? 1 : Math.min(1, dt * speed));
    this.clock += dt;
    this.pulse.tick(dt);
    this.since += dt;
    const line = m === "thrust-who";
    const single = line ? this.who : 0;

    this.lan.person.mesh.visible = !line;
    this.man.person.mesh.visible = single === 0;
    this.mother.person.mesh.visible = line && (single === 1 || single === 3);
    this.belly.visible = single === 1;
    this.boy.person.mesh.visible = single === 2;
    this.baby.person.mesh.visible = single === 3;
    this.marks.visible = m === "thrust-fist";
    this.seat.visible = this.meat.visible = m === "thrust-after";
    this.seat.rotation.y = -Q - 0.35;
    this.seat.position.set(0, 0.06, 0.02);
    this.lower(dt);
    this.mobile.visible = this.called || (m === "thrust-limp" && this.fell);
    if (this.called) this.mobile.position.set(-1.09, 0.7385, -0.4);
    else this.mobile.position.set(-0.1, 0.006, 0.55);
    this.tables.visible = m !== "thrust-fist";

    // One movement: quickly there, a moment of rest, slowly back.
    const swing = (t: number) => (t < 0.12 ? (t / 0.12) ** 2 : t < 0.24 ? 1 : Math.max(0, 1 - (t - 0.24) / 0.4));
    const beat = (this.clock % 1.3) + 0.0001;
    const strain = still ? 0.2 : Math.max(0, Math.sin(this.clock * 5)) ** 5;
    let hand = 0;
    let body = strain * 0.6;
    if (m === "thrust-pull") {
      hand = swing(this.since);
      body = hand;
    } else if (this.busy === "blows" || this.busy === "pulls") {
      hand = still ? 0 : swing(beat);
      body = this.busy === "pulls" ? hand : beat > 0.1 ? Math.exp(-(beat - 0.1) * 7) : 0;
    } else if (this.busy === "chest") {
      const u = ((this.clock * 110) / 60) % 1;
      hand = still ? 0 : stroke(u);
      if (u > 0.36 && !this.beaten && !still) this.pulse.beat(0.8);
      this.beaten = u > 0.36;
      body = 0;
    } else if (m === "thrust-after") body = still ? 0.5 : 0.5 + 0.5 * Math.sin(this.clock * 3);

    if (m === "thrust-fist") {
      const s = this.spot;
      s.a += (s.ta - s.a) * ease(14);
      s.s += (s.ts - s.s) * ease(14);
      // As the fist comes to its place, the other hand closes around it.
      const wraps = 1 - Math.min(1, Math.max(0, (Math.hypot(s.a, s.s) - 0.03) / 0.05));
      this.lan.now(pulling(0, [this.at[0], this.at[1] + s.a, this.at[2] + s.s], undefined, wraps));
      body = 0;
    }
    if (!line) this.lan.tick(dt, hand);
    if (single === 0) {
      this.man.tick(dt, body);
      ((this.man.person.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4).set(0, 0.24, 0, this.busy === "chest" ? hand * 0.055 : 0);
    }
    if (single === 1 || single === 3) this.mother.tick(dt, single === 3 ? 0.5 + 0.5 * Math.sin(this.clock * 1.6) : strain);
    if (single === 2) this.boy.tick(dt, strain);
    if (single === 3) {
      const small = this.baby.person.mesh;
      small.position.set(0.05, 1.12, 0.21);
      small.rotation.set(-0.35, 0.1, -0.5);
      this.baby.tick(dt, strain);
    }
    // The boy is smaller, so the picture comes down to him.
    this.scene.position.y = line && single === 2 ? 0.3 : 0;
    this.look(dt);
  }
}
