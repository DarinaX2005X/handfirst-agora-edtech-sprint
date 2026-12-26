import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bone } from "../bones";
import type { Person } from "../figure";
import { type Light, type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import type { HandPose, Pose } from "../pose";
import { dialled, phone, rolledTowel } from "../props";
import { Spring, stroke } from "../spring";
import { mouthOf } from "./mouth";
import { dialling, lying, pressing, pressingWithOne } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type Kind = "child" | "baby";
type Part = "found" | "call" | "head" | "breath" | "breaths" | "hands" | "depth" | "thumbs" | "speed" | "round" | "home";

const Q = Math.PI / 2;
const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];
/** The table on which the baby lies. */
const TABLE = 0.62;

const GIRL: Palette = { ...LOOKS.lan, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"], trousers: ["#3FA9E0", "#1E5A9A"], shoe: ["#FF5B5C", "#B3173E"] };
const BABY: Palette = { ...LOOKS.minh, top: ["#FFD27A", "#D9893F"], trim: ["#FFE9B8", "#E0A85C"], trousers: ["#FFD27A", "#D9893F"], shoe: ["#FFD27A", "#D9893F"], sole: ["#FFE9B8", "#E0A85C"] };

/** Height of the chest, place of the head, and how the small body is made from the large one. */
const SIZE = {
  child: { scale: 0.7, head: 1.24, limbs: 0.94, floor: 0, top: 0.172, dent: 0.165, deep: 0.045 },
  baby: { scale: 0.4, head: 1.7, limbs: 0.72, floor: TABLE + 0.035, top: 0.15, dent: 0.15, deep: 0.025 },
} as const;

const VIEWS: Record<Kind, Partial<Record<Part, View>>> = {
  child: {
    found: { from: [-1.0, 1.05, 2.5], at: [0.02, 0.43, -0.1], fov: 28 },
    call: { from: [-1.0, 1.05, 2.6], at: [0.0, 0.56, -0.15], fov: 29 },
    // From the side of the feet: her face, his face and the chest are in one picture.
    breath: { from: [1.37, 0.61, 1.34], at: [-0.12, 0.33, 0.1], fov: 26 },
    breaths: { from: [1.75, 0.78, 1.05], at: [-0.06, 0.28, 0.0], fov: 26 },
    hands: { from: [-0.2, 1.25, 1.0], at: [-0.02, 0.16, -0.03], fov: 27 },
    depth: { from: [-0.33, 0.74, 1.42], at: [0.03, 0.24, -0.08], fov: 23 },
    speed: { from: [-1.0, 0.95, 2.3], at: [0.02, 0.48, -0.12], fov: 28 },
    round: { from: [-0.9, 1.25, 2.6], at: [0.02, 0.42, -0.12], fov: 29 },
  },
  baby: {
    found: { from: [-0.8, 1.6, 2.45], at: [0.06, 1.0, -0.12], fov: 29 },
    call: { from: [-0.8, 1.55, 2.5], at: [0.04, 1.05, -0.14], fov: 29 },
    head: { from: [0.55, 1.25, 1.0], at: [-0.08, 0.78, -0.04], fov: 25 },
    breath: { from: [0.7, 1.21, 1.27], at: [0.02, 0.76, 0.0], fov: 25 },
    breaths: { from: [1.16, 1.33, 1.15], at: [-0.01, 0.85, -0.02], fov: 27 },
    thumbs: { from: [-0.42, 1.5, 0.6], at: [0.02, 0.75, 0.02], fov: 24 },
    depth: { from: [-0.52, 1.5, 0.95], at: [0.06, 0.8, 0.0], fov: 22 },
    speed: { from: [-0.75, 1.35, 1.55], at: [0.1, 0.92, 0], fov: 28 },
    /** The same hold as one practises it: around a rolled towel. */
    home: { from: [-0.62, 1.42, 1.1], at: [0.07, 0.84, 0.0], fov: 26 },
    round: { from: [-0.65, 1.5, 1.95], at: [0.02, 0.92, -0.14], fov: 29 },
  },
};

/** The same pose with everything but the feet higher: for somebody who stands before a table. */
const lifted = (p: Pose, up: number, hands = up): Pose => {
  if (!up) return p;
  const hand = (h: HandPose): HandPose => ({ ...h, at: [h.at[0], h.at[1] + hands, h.at[2]] });
  return {
    ...p,
    hips: [p.hips[0], 0.9, p.hips[2] - 0.02],
    turn: [p.turn[0], p.turn[1] * 0.72, p.turn[2]],
    handL: hand(p.handL),
    handR: hand(p.handR),
    footL: { at: [p.hips[0] + 0.13, 0.085, -0.52], toe: [0.15, 0, 1], sole: [0, -1, 0], knee: [0.1, 0, 1] },
    footR: { at: [p.hips[0] - 0.13, 0.085, -0.62], toe: [-0.15, 0, 1], sole: [0, -1, 0], knee: [-0.1, 0, 1] },
  };
};
const knees = (x: number, z: number): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [x + 0.13, 0.085, z], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
  footR: { at: [x - 0.13, 0.085, z], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
});

/** One hand on the shoulder, the face close to the face. `t` 1: a light tap. */
const touching = (t: number): Pose => ({
  hips: [-0.1, 0.43, -0.52],
  turn: [-0.15, 0.66, 0],
  spine: [0, 0.24, 0],
  chest: [-0.05, 0.16, 0],
  neck: [-0.05, -0.1, 0],
  head: [-0.12, -0.1, 0.06],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.075, 0.18 - t * 0.02, -0.13], fingers: [-0.35, -0.4, 0.85], palm: [-0.1, -1, -0.3], elbow: [1, 0.2, -0.3], bend: [0.2, 0.2, 0.22, 0.24, 0.28], spread: 0.4 },
  handR: { at: [-0.36, 0.1, -0.24], fingers: [0.1, -0.2, 1], palm: [0, -1, -0.1], elbow: [-1, 0.2, -0.2], bend: EASY },
  ...knees(-0.1, -0.84),
});
/** One finger taps the sole of a small foot. */
const tapping = (t: number): Pose => ({
  hips: [0.3, 0.36, -0.44],
  turn: [0.0, 0.86, 0],
  spine: [0, 0.16, 0],
  chest: [0, 0.12, 0],
  neck: [-0.12, 0.05, 0],
  head: [-0.3, 0.08, 0.04],
  shoulders: [0.02, 0.05],
  handL: { at: [0.485 - t * 0.022, 0.105, -0.015], fingers: [-1, -0.12, 0.16], palm: [-0.1, -0.5, -0.86], elbow: [1, 0.4, -0.5], bend: [0.5, 0.04, 0.85, 0.9, 0.95] },
  handR: { at: [0.06, 0.12, -0.2], fingers: [-0.1, -0.2, 0.95], palm: [0, -1, -0.1], elbow: [-1, 0.2, -0.2], bend: EASY },
  ...knees(0.3, -0.84),
});
/** The feet of somebody who stands before the table, below the hips. */
const upright = (x: number): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [x + 0.13, 0.085, -0.52], toe: [0.15, 0, 1], sole: [0, -1, 0], knee: [0.1, 0, 1] },
  footR: { at: [x - 0.13, 0.085, -0.62], toe: [-0.15, 0, 1], sole: [0, -1, 0], knee: [-0.1, 0, 1] },
});
/**
 * The ear just above the mouth, the eyes along the chest. Two fingers lift the bone of the chin and nothing lies on
 * the throat; the other hand is on the forehead. The numbers were fitted to these places on the small body.
 */
const listening: Pose = {
  hips: [-0.282, 0.422, -0.611],
  turn: [0.108, 1.4, 0.139],
  spine: [0.21, 0.3, 0],
  chest: [0.03, 0.348, 0],
  neck: [0.536, -0.295, -0.059],
  head: [0.561, 0, -0.167],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.108, 0.205, -0.17], fingers: [-0.688, -0.065, 0.723], palm: [0.725, -0.1, 0.681], elbow: [1, 0.1, -0.3], bend: [0, 0.21, 0.22, 0.85, 0.85] },
  handR: { at: [-0.37, 0.175, -0.057], fingers: [0, -0.17, 0.985], palm: [0.118, -0.978, -0.17], elbow: [-1, 0.2, -0.3], bend: [0, 0.12, 0.28, 0.29, 0.29], spread: 0.5 },
  ...knees(-0.282, -0.9),
};
/** The same before the table. For a baby one fingertip on the chin is enough. */
const listeningLow: Pose = {
  hips: [-0.149, 0.903, -0.601],
  turn: [0.1, 1.061, 0.02],
  spine: [-0.046, 0.316, 0],
  chest: [0.104, 0.353, 0],
  neck: [0.602, -0.119, 0],
  head: [0.559, -0.043, -0.042],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.054, 0.813, -0.115], fingers: [-0.834, -0.03, 0.551], palm: [0.547, 0.083, 0.833], elbow: [1, 0.1, -0.3], bend: [0, 0.61, 0.68, 0.6, 0.6] },
  handR: { at: [-0.263, 0.852, -0.026], fingers: [0.71, -0.264, 0.653], palm: [-0.314, -0.948, -0.041], elbow: [-1, 0.3, -0.3], bend: [0, 0.4, 0.45, 0.38, 0.38], spread: 0.4 },
  ...upright(-0.149),
};
/** The same two hands on forehead and chin, and she stands upright, so that nothing hides the face it is about. */
const tilting: Pose = {
  ...listeningLow,
  hips: [-0.234, 0.877, -0.625],
  turn: [0.157, 0.547, 0.02],
  spine: [0, 0.129, 0],
  chest: [0, 0, 0],
  neck: [0, -0.105, 0],
  head: [0, 0.35, -0.042],
  shoulders: [0.053, 0.013],
  ...upright(-0.234),
};
/** Mouth on mouth, the nose pinched, the chin held. */
const blowing: Pose = {
  hips: [-0.228, 0.398, -0.5],
  turn: [-0.053, 1.163, 0],
  spine: [0, 0.507, 0],
  chest: [0, 0.308, 0],
  neck: [0.037, 0.011, 0],
  head: [0.009, -0.011, 0.067],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.094, 0.201, -0.17], fingers: [-0.675, -0.114, 0.729], palm: [0.619, 0.45, 0.644], elbow: [1, 0.1, -0.3], bend: [0, 0.03, 0.09, 0.94, 0.94] },
  handR: { at: [-0.329, 0.216, -0.104], fingers: [-0.363, -0.336, 0.869], palm: [0.174, -0.941, -0.292], elbow: [-1, 0.2, -0.3], bend: [-0.3, 0.8, 0.75, 0.63, 0.63], spread: 0.1 },
  ...knees(-0.228, -0.84),
};
/** Both hands around the small chest from the side of the feet, the two thumbs side by side on the lower half of the breastbone. */
const around = (down: number): Pose => ({
  hips: [0, 0.9, -0.58],
  turn: [0, 0.533, 0],
  spine: [0, 0.24, 0],
  chest: [0, 0.18, 0],
  neck: [0, 0.02, 0],
  head: [0, 0.06, 0],
  shoulders: [0.04, 0.04],
  handL: { at: [0.069, 0.777 - down * 0.02, -0.113], fingers: [0.24, -0.258, 0.936], palm: [-0.472, -0.873, -0.119], elbow: [1, 0.4, -0.35], bend: [0.1, 0.27, 0.48, 0.48, 0.48], spread: 0.2 },
  handR: { at: [-0.069, 0.777 - down * 0.02, -0.113], fingers: [-0.24, -0.258, 0.936], palm: [0.472, -0.873, -0.119], elbow: [-1, 0.4, -0.35], bend: [0.1, 0.27, 0.48, 0.48, 0.48], spread: 0.2 },
  ...upright(0),
});
/** Mouth on mouth and nose, for somebody who stands before a table. */
const blowingLow: Pose = {
  hips: [-0.161, 0.903, -0.549],
  turn: [-0.018, 1.109, -0.049],
  spine: [0, 0.399, 0],
  chest: [0, 0.167, 0],
  neck: [0.073, -0.093, 0.069],
  head: [0.067, 0.039, -0.021],
  shoulders: [0.05, 0.05],
  handL: { at: [-0.06, 0.8, -0.111], fingers: [-0.816, -0.324, 0.479], palm: [0.266, 0.526, 0.808], elbow: [1, 0.1, -0.3], bend: [0, 0.66, 0.85, 0.78, 0.78] },
  handR: listeningLow.handR,
  ...upright(-0.161),
};

/** Kneeling back, both hands free. */
const waiting: Pose = {
  hips: [0, 0.43, -0.58],
  turn: [-0.1, 0.24, 0],
  spine: [0, 0.12, 0],
  chest: [0, 0.1, 0],
  neck: [-0.1, 0.08, 0],
  head: [-0.15, 0.14, 0.03],
  shoulders: [0.03, 0.03],
  handL: { at: [0.17, 0.42, -0.26], fingers: [-0.2, -0.1, 1], palm: [0, 1, 0.2], elbow: [1, -0.2, -0.4], bend: EASY },
  handR: { at: [-0.17, 0.42, -0.26], fingers: [0.2, -0.1, 1], palm: [0, 1, 0.2], elbow: [-1, -0.2, -0.4], bend: EASY },
  ...knees(0, -0.9),
};

/** The small body on its back. `tip` turns the head: 0 looks at the ceiling, 1 far back, -1 the chin on the chest. */
const flat = (kind: Kind, tip = 0): Pose =>
  kind === "child"
    ? { ...lying, neck: [0, -0.12 - tip * 0.3, 0], head: [0, -0.16 - tip * 0.3, 0] }
    : {
        ...lying,
        neck: [0, 0.02 - tip * 0.27, 0],
        head: [0, 0.02 - tip * 0.27, 0],
        handL: { at: [-0.12, 0.09, -0.42], fingers: [-0.6, 0.35, -0.5], palm: [0.1, 1, 0.1], elbow: [0.3, -0.2, -1], bend: [0.5, 0.6, 0.6, 0.6, 0.6] },
        handR: { at: [-0.1, 0.09, 0.42], fingers: [-0.6, 0.35, 0.5], palm: [0.1, 1, 0.1], elbow: [0.3, -0.2, 1], bend: [0.5, 0.6, 0.6, 0.6, 0.6] },
        footL: { at: [0.86, 0.12, -0.2], toe: [0.5, 0.8, -0.4], sole: [1, -0.1, 0], knee: [0, 1, -0.9] },
        footR: { at: [0.86, 0.12, 0.2], toe: [0.5, 0.8, 0.4], sole: [1, -0.1, 0], knee: [0, 1, 0.9] },
      };

/** A yard: earth and tiles, a ball, a plant in a large pot. */
function yard(light: Light) {
  const all = new THREE.Group();
  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 36, 24), thingFor("#FF5B5C", "#B3173E", light, 0.6)));
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.1035, 0.011, 12, 48).rotateX(1.1), thingFor("#FFF6F0", "#E3BFB6", light));
  ball.add(belt);
  ball.position.set(0.74, 0.105, 0.42);
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry([[0.0, 0], [0.15, 0], [0.2, 0.26], [0.23, 0.26], [0.23, 0.31], [0.19, 0.31], [0.18, 0.27], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)), 40),
    thingFor("#C9743F", "#7A3427", light),
  );
  const plant = new THREE.Group();
  plant.add(pot);
  const green = thingFor("#39B083", "#136355", light);
  for (let i = 0; i < 11; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.045, 0.2, 0.012).translate(0, 0.2, 0), green);
    leaf.position.y = 0.27;
    leaf.rotation.set(0.3 + (i % 3) * 0.28, (i / 11) * Math.PI * 2, 0, "YXZ");
    leaf.scale.setScalar(0.9 + (i % 4) * 0.16);
    plant.add(leaf);
  }
  plant.position.set(1.12, 0, -0.95);
  all.add(ball, plant);
  return all;
}

/** A table with a thin blanket, and a toy that has fallen over. */
function changing(light: Light) {
  const all = new THREE.Group();
  const wood = thingFor("#FFD9D2", "#D98A8E", light);
  const legs = thingFor("#C9743F", "#7A3427", light);
  all.add(new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.04, 0.7, 4, 0.016).translate(-0.16, TABLE - 0.02, 0), wood));
  for (const x of [-0.72, 0.4]) for (const z of [-0.28, 0.28]) all.add(new THREE.Mesh(new RoundedBoxGeometry(0.05, TABLE - 0.04, 0.05, 3, 0.012).translate(x, (TABLE - 0.04) / 2, z), legs));
  all.add(new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.034, 0.5, 5, 0.016).translate(0.03, TABLE + 0.015, 0), thingFor("#A6F2D9", "#4FA894", light)));
  const toy = new THREE.Group();
  const fur = thingFor("#3FA9E0", "#1E5A9A", light);
  toy.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 18).scale(1, 1.1, 0.92), fur));
  toy.add(new THREE.Mesh(new THREE.SphereGeometry(0.047, 24, 18).translate(0, 0.095, 0), fur));
  for (const s of [-1, 1]) toy.add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10).scale(1, 2.5, 0.6).translate(s * 0.026, 0.165, 0), fur), new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10).scale(1, 1, 1.5).translate(s * 0.045, -0.045, 0.05), fur));
  toy.position.set(-0.56, TABLE + 0.055, -0.16);
  toy.rotation.set(-0.4, 0.7, -1.35);
  all.add(toy);
  return all;
}

const LAND = {
  child: { ground: { deep: "#8A4A2E", mid: "#A65C38", high: "#C1764A", hot: "#FFB13D", dark: "#6B3521" }, wall: { foot: "#1E5A9A", band: "#FFF1E4", shadow: "#12305E" } },
  baby: { ground: { deep: "#1E2F55", mid: "#27396A", high: "#33487E", hot: "#FF8A6A", dark: "#17244A" }, wall: { foot: "#A8143A", band: "#FFD9CF", shadow: "#6B0F29" } },
};

/** The lessons about a child and about a baby: the same help in two sizes. */
export class SmallRoom extends Room implements LessonScene {
  private lan!: Actor;
  private small!: Actor;
  private mouth!: (open: number) => void;
  private readonly held: THREE.Group;
  private readonly mobile: THREE.Group;
  private readonly towel: THREE.Group;
  private readonly how: Record<string, [Pose, Pose]>;
  private readonly heads: Pose[];
  private readonly spring = new Spring(900, 46);
  private readonly up: number;
  private part: Part = "found";
  private hand: string = "touch";
  private tapped = 0;
  private breathing = "none";
  private breathAt = 0;
  private filled = 9;
  private down = 0;
  /** How deep the hands go when they show it: 1 is right. */
  private deep = 1;
  private auto = true;
  private pressed = false;
  private beaten = false;
  /** 0: she stands at the side of the baby. 1: at its feet. */
  private atFeet = 0;
  private readonly spot = { x: 0.055, z: 0.05, tx: 0.055, tz: 0.05 };

  constructor(private readonly kind: Kind) {
    const views = Object.fromEntries(Object.entries(VIEWS[kind]).map(([k, v]) => [`${kind}-${k}`, v]));
    super(views, `${kind}-found`, LAND[kind]);
    const light = this.lamp.light;
    this.up = kind === "baby" ? TABLE + 0.035 : 0;
    this.put(kind === "child" ? yard(light) : changing(light), 0, 0, 0);
    this.mobile = this.put(phone(light, dialled("115")), kind === "child" ? -0.36 : -0.3, this.up + 0.007, kind === "child" ? 0.36 : 0.2);
    this.mobile.rotation.y = 0.45;
    this.held = phone(light, dialled(" "));
    this.towel = this.put(rolledTowel(light, 0.3, 0.055, "#FFB13D", "#D9642C", "#FFF3E6", "#D9A9A0"), 0.02, this.up + 0.055, 0);
    const pair = (a: Pose, b: Pose = a, hands = this.up): [Pose, Pose] => [lifted(a, this.up, hands), lifted(b, this.up, hands)];
    const { top } = SIZE[kind];
    this.how = {
      touch: kind === "child" ? pair(touching(0), touching(1)) : pair(tapping(0), tapping(1)),
      dial: pair(dialling(0), dialling(1), 0.425),
      wait: pair(waiting, waiting, 0.425),
      tilt: [tilting, tilting],
      listen: kind === "baby" ? [listeningLow, listeningLow] : [listening, listening],
      blow: kind === "baby" ? [blowingLow, blowingLow] : [blowing, blowing],
      one: pair(pressingWithOne(0, top, "forehead"), pressingWithOne(1, top, "forehead")),
      two: pair(pressing(0, top), pressing(0.82, top)),
      thumbs: [around(0), around(1)],
    };
    this.heads = [0, 1, -1].map((tip) => flat(kind, tip));
  }

  async load() {
    const [lan, small] = await Promise.all([this.join("lan", LOOKS.lan), this.join(this.kind === "child" ? "mai" : "minh", this.kind === "child" ? GIRL : BABY)]);
    const s = SIZE[this.kind];
    small.mesh.scale.setScalar(s.scale);
    small.mesh.position.set(0, s.floor + (this.kind === "baby" ? 0.018 : 0), this.kind === "baby" ? 0.02 : 0);
    small.bones[bone("head")].scale.setScalar(s.head);
    for (const n of ["thighL", "thighR", "upperL", "upperR"]) small.bones[bone(n)].scale.setScalar(s.limbs);
    this.inHand(lan);
    this.lan = new Actor(lan, this.how.touch[0]);
    this.small = new Actor(small, this.heads[0]);
    this.mouth = mouthOf(small, this.lamp.light);
    this.set(this.picture, true);
    this.tick(0);
  }

  /** The phone lies in her left palm, the screen towards her. */
  private inHand(person: Person) {
    const along = new THREE.Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0);
    const palm = new THREE.Vector3(-Math.SQRT1_2, -Math.SQRT1_2, 0);
    this.held.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), palm, along));
    this.held.position.copy(along).multiplyScalar(0.1).addScaledVector(palm, 0.026);
    this.held.traverse((m) => m.layers.enable(1));
    person.bones[bone("handL")].add(this.held);
  }

  private does(hand: string, atOnce = false) {
    this.hand = hand;
    this.lan.to(...this.how[hand], atOnce);
  }

  protected set(picture: string, atOnce: boolean) {
    this.part = picture.slice(this.kind.length + 1) as Part;
    const p = this.part;
    this.auto = true;
    this.pressed = false;
    this.breathing = "none";
    this.filled = 9;
    this.deep = 1;
    if (atOnce) this.atFeet = this.kind === "baby" && (p === "thumbs" || p === "depth" || p === "speed" || p === "home") ? 1 : 0;
    this.does(
      p === "found" ? "touch" : p === "call" ? "dial" : p === "head" ? "tilt" : p === "breath" ? "listen" : p === "breaths" ? "blow" : p === "round" ? "wait" : this.kind === "baby" ? "thumbs" : "one",
      atOnce,
    );
    this.small.to(this.heads[0], undefined, atOnce);
    Object.assign(this.spot, { x: 0.055, z: 0.05, tx: 0.055, tz: 0.05 });
  }

  states() {
    const all = Object.keys(this.views).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    return [...all, () => this.show(`${this.kind}-found`, true)];
  }

  jolt() {
    this.tapped = 1;
    if (this.part === "breaths") this.filled = 0;
  }

  dial(number: string) {
    for (const p of [this.mobile, this.held]) {
      const glass = p.children[1] as THREE.Mesh;
      (glass.material as THREE.MeshBasicMaterial).map?.dispose();
      glass.material = dialled(number || " ");
    }
    this.tapped = 1;
  }

  breathe(show: string) {
    this.breathing = show;
    this.breathAt = 0;
  }

  picked(i: number) {
    const p = this.part;
    if (p === "hands") {
      this.auto = true;
      this.does(i === 1 ? "two" : "one");
    }
    if (p === "depth") this.deep = [0.22, 1, 1.35][i] ?? 1;
    if (p === "head") this.small.to(this.heads[i] ?? this.heads[0]);
    if (p !== "round") return;
    const now = ["touch", "dial", "listen", "blow", "press", "blow"][i];
    this.does(now === "press" ? (this.kind === "baby" ? "thumbs" : "one") : now);
    const view = ({ listen: "breath", blow: "breaths", press: "speed" } as Record<string, string>)[now];
    this.turnTo(view ? `${this.kind}-${view}` : null);
    this.filled = now === "blow" ? 0 : 9;
    this.tapped = 1;
  }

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

  reach(x: number, y: number) {
    const s = SIZE[this.kind];
    const ray = this.sight(x, y);
    const hit = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(this.up + s.top)), new THREE.Vector3());
    if (hit) this.place(hit.x, hit.z);
  }

  move(x: number, z: number) {
    this.place(this.spot.tx + x * 0.5, this.spot.tz + z * 0.5);
  }

  /** The hands were brought to the right place, and there they stay. */
  snap() {
    this.place(0, 0);
  }

  private place(x: number, z: number) {
    this.spot.tx = Math.min(0.12, Math.max(-0.1, x));
    this.spot.tz = Math.min(0.08, Math.max(-0.06, z));
  }

  /** In centimetres: towards the belly, and to the side. */
  off() {
    return { along: this.spot.tx * 100, across: this.spot.tz * 100 };
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    const p = this.part;
    const ease = (speed: number) => (dt === 0 ? 1 : Math.min(1, dt * speed));
    this.clock += dt;
    this.pulse.tick(dt);
    this.tapped = Math.max(0, this.tapped - dt * 2.6);
    this.filled += dt;
    this.breathAt += dt;

    const pushes = this.hand === "one" || this.hand === "two" || this.hand === "thumbs";
    if (pushes && p !== "thumbs") {
      if (this.auto && !still) {
        const u = ((this.clock * (p === "depth" ? 46 : 110)) / 60) % 1;
        this.down = stroke(u) * (p === "depth" ? this.deep : 1);
        if (u > 0.36 && !this.beaten) this.pulse.beat(0.7);
        this.beaten = u > 0.36;
      } else this.down = Math.min(1.08, Math.max(0, this.spring.step(this.pressed ? 1 : 0, dt)));
    } else this.down *= 1 - ease(12);

    // She goes around the corner of the table to the feet, because only from there both hands reach around the chest.
    const feet = this.hand === "thumbs" ? 1 : 0;
    this.atFeet += (feet - this.atFeet) * ease(5);
    this.lan.person.mesh.rotation.y = -Q * this.atFeet;
    this.lan.person.mesh.position.z = 0.02 * this.atFeet;

    if (p === "thumbs") {
      const s = this.spot;
      s.x += (s.tx - s.x) * ease(14);
      s.z += (s.tz - s.z) * ease(14);
      const base = this.how.thumbs[0];
      const at = (h: HandPose): HandPose => ({ ...h, at: [h.at[0] + s.z, h.at[1], h.at[2] - s.x] });
      this.lan.now({ ...base, handL: at(base.handL), handR: at(base.handR) });
    }
    const press = Math.sin(Math.min(1, this.tapped) * Math.PI);
    this.lan.tick(dt, pushes ? this.down : press);
    this.held.visible = this.hand === "dial";
    this.mobile.visible = p !== "found" && p !== "home" && this.hand !== "dial";
    this.small.person.mesh.visible = p !== "home";
    this.towel.visible = p === "home";
    this.towel.scale.y = 1 - this.down * 0.24;

    this.small.tick(dt);
    const body = this.small.person;
    const u = (body.mesh.material as THREE.ShaderMaterial).uniforms;
    const size = SIZE[this.kind];
    (u.dent.value as THREE.Vector4).set(0, this.up + size.dent, this.kind === "baby" ? 0.02 : 0, pushes ? this.down * size.deep : 0);
    // Air: the breath of the helper lifts the chest, or the body draws it by itself.
    let lift = 0;
    let open = 0;
    if (this.filled < 1.9) lift = 0.03 * Math.sin(Math.min(1, this.filled / 1.9) * Math.PI) ** 0.8;
    else if (this.breathing === "normal") {
      const v = (this.breathAt / (this.kind === "baby" ? 1.7 : 2.6)) % 1;
      lift = 0.026 * (v < 0.42 ? Math.sin((v / 0.42) * Q) ** 2 : v < 0.92 ? Math.cos(((v - 0.42) / 0.5) * Q) ** 2 : 0);
    } else if (this.breathing === "gasps") {
      const v = this.breathAt % 4.6;
      const pull = v > 0.6 && v < 1.5 ? Math.sin(((v - 0.6) / 0.9) * Math.PI) ** 0.7 : 0;
      lift = pull * 0.016;
      open = pull;
      body.bones[bone("neck")].rotateX(-pull * 0.06);
      body.bones[bone("head")].rotateX(-pull * 0.08);
    }
    (u.breath.value as THREE.Vector4).w = lift;
    this.mouth(open);
    if (p === "found" && this.kind === "child") body.bones[bone("head")].rotateY(Math.sin(this.tapped * 14) * 0.08 * this.tapped);
    this.look(dt);
  }
}
