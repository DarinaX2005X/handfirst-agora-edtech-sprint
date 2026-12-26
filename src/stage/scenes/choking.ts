import * as THREE from "three";
import { bone } from "../bones";
import type { Person } from "../figure";
import { type Light, type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import { type HandPose, pointOn, type Pose, solve } from "../pose";
import { mandarin, stool } from "../props";
import { type Back, backOf } from "./back";
import { inHand } from "./held";
import { BYSTANDERS, choking, heldAround, pulling, striking } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type V = readonly [number, number, number];
type Picture = "choking-found" | "choking-cough" | "choking-lean" | "choking-place" | "choking-blows" | "choking-next";

const VIEWS: Record<Picture, View> = {
  "choking-found": { from: [-0.35, 1.45, 3.5], at: [0.2, 0.98, 0.1], fov: 30 },
  "choking-cough": { from: [0.12, 1.5, 2.1], at: [0, 1.31, 0], fov: 25 },
  // Low and near: only from here one sees both hands, the one under the chest as well.
  "choking-lean": { from: [-0.45, 0.78, 2.15], at: [-0.14, 1.06, -0.05], fov: 37 },
  "choking-place": { from: [0.85, 2.15, 1.55], at: [-0.04, 1.06, -0.02], fov: 26 },
  "choking-blows": { from: [-0.87, 2.08, 2.9], at: [0.1, 0.94, -0.02], fov: 30 },
  "choking-next": { from: [-0.5, 1.5, 3.7], at: [0.12, 0.92, -0.15], fov: 32 },
};

const GUEST: Palette = { ...LOOKS.lan, top: ["#3FA9E0", "#1E5A9A"], trim: ["#8FD0F2", "#3F7FB5"], trousers: ["#6B2145", "#3A0A1E"], shoe: ["#FFD27A", "#D9893F"] };
const COOK: Palette = { ...LOOKS.minh, top: ["#FFF3E6", "#D9A9A0"], trim: ["#FFFFFF", "#E3BFB6"], trousers: ["#4B2A46", "#22101F"] };
/** Red in the face: he coughs with all his strength. */
const RED: Palette = { ...LOOKS.minh, skin: ["#E8825F", "#A33B36"], lips: ["#B0383F", "#7A1F2B"] };
const GIRL: Palette = { ...LOOKS.lan, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"] };
/** No air: the lips are blue, and the skin has lost its colour. */
const BLUE: Palette = { ...LOOKS.minh, top: ["#A6F2D9", "#4FA894"], trim: ["#D5FAEE", "#7CC7B4"], skin: ["#CDA9A0", "#8A5F68"], lips: ["#5B62A6", "#3A3F78"] };

const Q = Math.PI / 2;
const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];

/** The same pose somewhere else in the room, looking another way. 0 looks at the reader. */
export function turned(p: Pose, angle: number, x = 0, z = 0): Pose {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const way = (v: V): V => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  const place = (v: V): V => {
    const w = way(v);
    return [w[0] + x, w[1], w[2] + z];
  };
  const hand = (h: HandPose): HandPose => ({ ...h, at: place(h.at), fingers: way(h.fingers), palm: way(h.palm), elbow: way(h.elbow) });
  const foot = (f: Pose["footL"]): Pose["footL"] => ({ at: place(f.at), toe: way(f.toe), sole: way(f.sole), knee: way(f.knee) });
  return { ...p, hips: place(p.hips), turn: [p.turn[0] + angle, p.turn[1], p.turn[2]], handL: hand(p.handL), handR: hand(p.handR), footL: foot(p.footL), footR: foot(p.footR) };
}

const standing: Pick<Pose, "hips" | "footL" | "footR"> = {
  hips: [0, 0.915, 0],
  footL: { at: [0.11, 0.085, 0.02], toe: [0.22, 0, 1], sole: [0, -1, 0], knee: [0.1, 0, 1] },
  footR: { at: [-0.11, 0.085, -0.02], toe: [-0.22, 0, 1], sole: [0, -1, 0], knee: [-0.1, 0, 1] },
};

/** Both hands at the own throat. `strain` lifts the shoulders and bends the body a little. */
const grasping = (strain: number): Pose => ({
  ...standing,
  turn: [0, 0.06 + strain * 0.1, 0],
  spine: [0, 0.05 + strain * 0.07, 0],
  chest: [0, 0.04 + strain * 0.05, 0],
  neck: [0, -0.06 - strain * 0.08, 0],
  head: [0.05, -0.1 - strain * 0.1, 0.04],
  shoulders: [0.14 + strain * 0.12, 0.14 + strain * 0.12],
  handL: { at: [0.145, 1.36 + strain * 0.01, 0.14 + strain * 0.05], fingers: [-0.85, 0.42, 0.1], palm: [-0.35, -0.1, -1], elbow: [0.8, -1, 0.3], bend: [0.2, 0.3, 0.34, 0.38, 0.42] },
  handR: { at: [-0.145, 1.345 + strain * 0.01, 0.15 + strain * 0.05], fingers: [0.85, 0.42, 0.1], palm: [0.35, -0.1, -1], elbow: [-0.8, -1, 0.3], bend: [0.2, 0.3, 0.34, 0.38, 0.42] },
});

/** Coughing into the fist with the whole body. */
const coughing = (jolt: number): Pose => ({
  ...standing,
  hips: [0, 0.91 - jolt * 0.012, -jolt * 0.04],
  turn: [0, 0.1 + jolt * 0.24, 0],
  spine: [0, 0.08 + jolt * 0.12, 0],
  chest: [0, 0.06 + jolt * 0.1, 0],
  neck: [0, 0.05 + jolt * 0.06, 0],
  head: [0, 0.06 + jolt * 0.12, 0],
  shoulders: [0.08 + jolt * 0.14, 0.08 + jolt * 0.14],
  handL: { at: [0.2, 0.96, 0.24 + jolt * 0.06], fingers: [-0.5, 0.1, 0.8], palm: [-0.4, -0.2, -1], elbow: [1, -0.5, -0.4], bend: EASY },
  handR: { at: [-0.09, 1.36 - jolt * 0.045, 0.25 + jolt * 0.12], fingers: [0.75, 0.65, 0], palm: [0, 0, -1], elbow: [-0.8, -1, 0.3], bend: [0.6, 0.85, 0.9, 0.9, 0.9] },
});

/** The whole upper body coughs, both hands stay at the throat, and nothing can be heard. */
const silent: Pose = {
  ...grasping(1),
  hips: [0, 0.905, -0.035],
  turn: [0, 0.3, 0],
  spine: [0, 0.19, 0],
  chest: [0, 0.15, 0],
  neck: [0, 0.02, 0],
  head: [0.05, 0.04, 0.04],
  shoulders: [0.3, 0.3],
  handL: { ...grasping(1).handL, at: [0.145, 1.32, 0.31] },
  handR: { ...grasping(1).handR, at: [-0.145, 1.305, 0.32] },
};

/** One hand up: it is nothing. */
const fine = (nod: number): Pose => ({
  ...standing,
  turn: [0.05, 0.03, 0],
  spine: [0, 0.04, 0],
  chest: [0, 0.03, 0],
  neck: [0, 0.04 + nod * 0.05, 0],
  head: [0.04, 0.02 + nod * 0.1, 0.06],
  shoulders: [0.06, 0.02],
  handL: { at: [0.27, 1.2 + nod * 0.015, 0.31], fingers: [0.12, 1, 0.1], palm: [0, -0.1, 1], elbow: [0.8, -1, -0.1], bend: [0.05, 0.06, 0.08, 0.1, 0.16], spread: 0.8 },
  handR: { at: [-0.1, 1.2, 0.2], fingers: [0.95, 0.3, 0.05], palm: [0.1, 0, -1], elbow: [-1, -0.7, 0.1], bend: [0.2, 0.1, 0.1, 0.12, 0.14], spread: 0.5 },
});

/** Close to losing the ground under the feet: one hand still at the throat, the other one hangs. */
const fading = (sway: number): Pose => ({
  ...grasping(0.2),
  turn: [0, 0.1, 0.05 + sway * 0.06],
  neck: [0.04, 0.18 + sway * 0.05, 0.06],
  head: [0.08, 0.22 + sway * 0.06, 0.1],
  shoulders: [0.02, 0.1],
  handL: { at: [0.27, 0.8, 0.12], fingers: [0.05, -1, 0.15], palm: [-1, 0, 0], elbow: [1, 0, -0.6], bend: EASY },
});

/** Facing left and leaning on a table with both hands. */
const leaning = (jolt: number): Pose => ({
  ...choking(jolt, [-0.5, 1.2, 0.1]),
  turn: [-Q, 0.62 + jolt * 0.05, 0],
  neck: [0, 0.05, 0],
  head: [0, 0.1 - jolt * 0.1, 0],
  handL: { at: [-0.63, 0.755, 0.16], fingers: [-0.95, -0.15, 0.1], palm: [0, -1, 0], elbow: [0.4, 0.1, 1], bend: [0.1, 0.06, 0.05, 0.08, 0.12], spread: 0.8 },
  handR: { at: [-0.63, 0.755, -0.2], fingers: [-0.95, -0.15, -0.1], palm: [0, -1, 0], elbow: [0.4, 0.1, -1], bend: [0.1, 0.06, 0.05, 0.08, 0.12], spread: 0.8 },
});

/** The same choking person, less or more bent forward. 0: upright, 1: the back almost level. */
const bent = (person: Person, lean: number, jolt: number): Pose => {
  const at = (throat: V): Pose => {
    const p = choking(jolt, throat);
    // Bent forward, both hands rest on the table. They hold the body, and they uncover the hand on the chest.
    const rests = lean > 0.8 ? { handL: { at: [-0.7, 0.755, 0.2], fingers: [-0.95, -0.15, 0.1], palm: [0, -1, 0], elbow: [0.4, 0.1, 1], bend: [0.1, 0.06, 0.05, 0.08, 0.12], spread: 0.8 } as HandPose, handR: { at: [-0.72, 0.755, -0.24], fingers: [-0.95, -0.15, -0.1], palm: [0, -1, 0], elbow: [0.4, 0.1, -1], bend: [0.1, 0.06, 0.05, 0.08, 0.12], spread: 0.8 } as HandPose } : {};
    return { ...p, ...rests, turn: [-Q, 0.06 + lean * 0.62 + jolt * 0.04, 0], spine: [0, 0.05 + lean * 0.2 + jolt * 0.05, 0], chest: [0, 0.04 + lean * 0.15 + jolt * 0.05, 0] };
  };
  return at(pointOn(person, solve(person, at([-0.4, 1.25, 0.1])), "neck", [0.125, 1.365, 0.1]));
};

/** An apron that lies around the body: narrow on the chest, wide from the waist on, with a few folds and a band around the neck. */
function cloth() {
  const wide = 26;
  const high = 40;
  const g = new THREE.PlaneGeometry(2, 1, wide, high);
  const p = g.attributes.position;
  const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i);
    const y = 0.62 + (p.getY(i) + 0.5) * 0.72;
    // Above the chest nothing is left of it but the band.
    const half = 0.165 - 0.075 * smooth(1.0, 1.1, y);
    const x = u * half;
    const below = 1 - smooth(0.72, 1.0, y);
    const fold = below * (0.007 * Math.sin(u * 9 + 0.6) + 0.004 * Math.sin(u * 17));
    p.setXYZ(i, x, y, 0.152 - 2.9 * x * x - 0.012 * smooth(1.15, 1.34, y) + fold);
  }
  g.computeVertexNormals();
  // Cloth that hangs: the light sees it almost as one face, and only its edges turn away.
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i).lerp(new THREE.Vector3(0, 0.2, 1), 0.8).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** The soup shop: a round table, a bowl with chopsticks, low stools. */
export function shop(light: Light) {
  const room = new THREE.Group();
  const top = thingFor("#FFD9D2", "#D98A8E", light);
  const steel = thingFor("#8FD0F2", "#3F7FB5", light, 0.5);
  const table = new THREE.Group();
  table.add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.035, 56).translate(0, 0.715, 0), top));
  table.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 20).translate(0, 0.35, 0), steel));
  table.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 40).translate(0, 0.015, 0), steel));
  const line = [[0.045, 0], [0.05, 0.012], [0.085, 0.03], [0.108, 0.075], [0.102, 0.075], [0.08, 0.036], [0.0, 0.022]].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(line, 44), thingFor("#FFF6F0", "#D9A9A0", light, 0.5));
  bowl.position.set(-0.08, 0.7325, 0.04);
  const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.004, 40), thingFor("#D9642C", "#A8413F", light, 0.6));
  soup.position.set(-0.08, 0.792, 0.04);
  table.add(bowl, soup);
  for (const [z, turn] of [[0.0, 0.5], [0.014, 0.56]]) {
    const one = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0022, 0.24, 8).rotateZ(Q), thingFor("#7A3427", "#3E1712", light));
    one.position.set(0.09, 0.737, 0.13 + z);
    one.rotation.y = turn;
    table.add(one);
  }
  const fruit = mandarin(light, 0.036, 1.4);
  fruit.position.set(-0.02, 0.765, -0.19);
  table.add(fruit);
  room.add(table);
  for (const [x, z, r] of [[-0.62, -0.32, 0.3], [0.05, -0.72, 0.8]]) {
    const seat = stool(light);
    seat.position.set(x, 0, z);
    seat.rotation.y = r;
    room.add(seat);
  }
  return room;
}

const COUGHS = { "loud-cough": 0, "silent-cough": 1, speaks: 2, "blue-lips": 3 } as const;

/** The fourth lesson: a woman chokes at the next table. */
export class ChokingRoom extends Room implements LessonScene {
  private lan!: Actor;
  private guest!: Actor;
  private cook!: Actor;
  /** The phone in the hand of the cook. */
  private his!: THREE.Group;
  /** Four people with four kinds of cough. */
  private row!: Actor[];
  private readonly waves = new THREE.Group();
  private readonly speech: THREE.Mesh;
  private back!: Back;
  private side = new THREE.Vector3();
  private poses!: Record<"up" | "up2" | "down" | "down2" | "held" | "held2", Pose>;
  private help!: Record<"ask" | "beside" | "over" | "raised" | "landed" | "pull" | "pulled", Pose>;
  private readonly spot = { a: -0.13, s: 0.07, ta: -0.13, ts: 0.07 };
  private who = 0;
  private asked = 0;
  private blow = 9;
  private pulling = false;

  constructor() {
    super(VIEWS, "choking-found");
    const light = this.lamp.light;
    this.put(shop(light), -0.98, 0, -0.1);
    const seat = stool(light);
    seat.rotation.set(0, 0.9, 1.44, "YXZ");
    this.put(seat, 0.42, 0.15, -1.25);
    const paper = new THREE.MeshBasicMaterial({ color: "#FFF6F0" });
    for (const r of [0.07, 0.115, 0.16]) this.waves.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.0065, 8, 24, 1.15).rotateZ(-0.575), paper));
    this.scene.add(this.waves);
    this.speech = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ map: bubble(), transparent: true }));
    this.scene.add(this.speech);
  }

  async load() {
    const [lan, mai, nam, a, b, c, d] = await Promise.all([
      this.join("lan", LOOKS.lan),
      this.join("mai", GUEST),
      this.join("nam", COOK),
      this.join("minh", RED),
      this.join("mai", GUEST),
      this.join("lan", GIRL),
      this.join("nam", BLUE),
    ]);
    // The apron of the cook.
    const apron = new THREE.Mesh(cloth(), thingFor("#FFB13D", "#C9562C", this.lamp.light));
    (apron.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
    const spine = nam.rest[bone("spine")];
    apron.position.set(0, -spine.y, -spine.z);
    nam.bones[bone("spine")].add(apron);
    apron.layers.enable(1);

    this.poses = { up: bent(mai, 0, 0), up2: bent(mai, 0, 1), down: bent(mai, 1.22, 0), down2: bent(mai, 1.22, 1), held: heldAround(0), held2: heldAround(1) };
    const straight = backOf(mai, this.poses.up);
    this.back = backOf(mai, this.poses.down);
    this.side.crossVectors(new THREE.Vector3(...this.back.along), new THREE.Vector3(...this.back.into)).normalize();
    const { at, into, along, hold } = this.back;
    // The hand is aimed at the back as it is in the moment of the blow.
    const hit = backOf(mai, this.poses.down2);
    const belly = pointOn(mai, solve(mai, this.poses.held), "spine", [0, 1.075, 0.12]);
    this.help = {
      ask: turned(BYSTANDERS.asking(0.3), -2.05, 0.66, 0.42),
      beside: striking(1, straight.at, straight.into, straight.along, straight.hold),
      over: striking(1, at, into, along, hold),
      raised: striking(0, at, into, along, hold),
      landed: striking(1, hit.at, hit.into, hit.along, hit.hold),
      pull: pulling(0, belly),
      pulled: pulling(1, belly),
    };
    this.lan = new Actor(lan, this.help.ask);
    this.guest = new Actor(mai, turned(grasping(0), 0.5));
    this.his = inHand(nam, "handR", this.lamp.light);
    this.cook = new Actor(nam, turned(BYSTANDERS.asking(0), -0.72, 1.02, -0.62));
    this.row = [
      new Actor(a, coughing(0)),
      new Actor(b, grasping(0.1)),
      new Actor(c, fine(0)),
      new Actor(d, fading(0)),
    ];
    this.row[0].to(coughing(0), coughing(1), true);
    this.row[1].to(grasping(0.1), silent, true);
    this.row[2].to(fine(0), fine(1), true);
    this.row[3].to(fading(0), fading(1), true);
    this.set("choking-found", true);
    this.tick(0);
  }

  private readonly grasp = [turned(grasping(0), 0.5), turned(grasping(1), 0.5)] as const;
  private readonly lean = [leaning(0), leaning(1)] as const;
  private readonly calls = [turned(BYSTANDERS.calling(0), -0.72, 1.02, -0.62), turned(BYSTANDERS.calling(1), -0.72, 1.02, -0.62)] as const;
  private readonly asks = [turned(BYSTANDERS.asking(0), -0.72, 1.02, -0.62), turned(BYSTANDERS.asking(1), -0.72, 1.02, -0.62)] as const;

  protected set(picture: string, atOnce: boolean) {
    const m = picture as Picture;
    const h = this.help;
    const p = this.poses;
    this.asked = 0;
    this.blow = 9;
    this.pulling = false;
    this.who = 0;
    if (m === "choking-found") {
      this.guest.to(...this.grasp, atOnce);
      this.lan.to(h.ask, h.ask, atOnce);
    } else if (m === "choking-lean") {
      this.guest.to(p.up, p.up2, atOnce);
      this.lan.to(h.beside, h.beside, atOnce);
    } else if (m === "choking-next") {
      this.guest.to(...this.lean, atOnce);
      this.lan.to(h.over, h.over, atOnce);
    } else {
      this.guest.to(p.down, p.down2, atOnce);
      this.lan.to(m === "choking-blows" ? h.raised : h.over, m === "choking-blows" ? h.landed : h.over, atOnce);
    }
    this.cook.to(...this.asks, atOnce);
    this.his.visible = false;
    Object.assign(this.spot, { a: -0.13, s: 0.07, ta: -0.13, ts: 0.07 });
  }

  states() {
    const all = (Object.keys(VIEWS) as Picture[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    const kinds = Object.keys(COUGHS).map((k) => () => {
      this.show("choking-cough", true);
      this.breathe(k);
      this.tick(0.05);
    });
    return [...all, ...kinds, () => this.show("choking-found", true)];
  }

  /** She is asked, or bent forward. */
  jolt() {
    this.asked = 1;
    if (this.picture === "choking-lean") {
      this.guest.to(this.poses.down, this.poses.down2);
      this.lan.to(this.help.over);
    }
  }

  breathe(show: string) {
    this.who = COUGHS[show as keyof typeof COUGHS] ?? 0;
    this.clock = 0;
  }

  /** One blow. */
  push() {
    this.blow = 0;
    navigator.vibrate?.(20);
    return true;
  }

  picked(i: number) {
    if (this.picture !== "choking-next") return;
    if (i === 0) {
      this.cook.to(...this.calls);
      this.his.visible = true;
    }
    if (i === 1) {
      this.pulling = true;
      this.guest.to(this.poses.held, this.poses.held2);
      this.lan.to(this.help.pull, this.help.pulled);
    }
  }

  /** The hand on the back follows the pointer. */
  reach(x: number, y: number) {
    const at = new THREE.Vector3(...this.back.at);
    const out = new THREE.Vector3(...this.back.into).negate();
    const hit = this.sight(x, y).intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(out, at), new THREE.Vector3());
    if (!hit) return;
    hit.sub(at);
    this.to(hit.dot(new THREE.Vector3(...this.back.along)), hit.dot(this.side));
  }

  move(x: number, z: number) {
    this.to(this.spot.ta - z, this.spot.ts + x);
  }

  /** The hands were brought to the right place, and there they stay. */
  snap() {
    this.to(0, 0);
  }

  private to(a: number, s: number) {
    this.spot.ta = Math.min(0.17, Math.max(-0.2, a));
    this.spot.ts = Math.min(0.13, Math.max(-0.13, s));
  }

  /** In centimetres: towards the belt, and to the side. */
  off() {
    return { along: -this.spot.ta * 100, across: this.spot.ts * 100 };
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    const m = this.picture as Picture;
    const ease = (speed: number) => (dt === 0 ? 1 : Math.min(1, dt * speed));
    this.clock += dt;
    this.pulse.tick(dt);
    this.asked = Math.max(0, this.asked - dt * 0.9);
    this.blow += dt;

    const close = m === "choking-cough";
    this.lan.person.mesh.visible = this.guest.person.mesh.visible = !close;
    this.cook.person.mesh.visible = m === "choking-next";

    // The body jerks: by itself, under a blow, or under a pull.
    const beat = (this.clock % 1.25) / 1.25;
    const jerk = still ? 0 : Math.max(0, Math.sin(this.clock * 5.2)) ** 6;
    let hand = 0;
    let body = jerk;
    if (m === "choking-blows") {
      hand = this.blow < 0.13 ? (this.blow / 0.13) ** 2 : this.blow < 0.24 ? 1 : Math.max(0, 1 - (this.blow - 0.24) / 0.42);
      // The back gives way as the hand lands, stays down as long as it lies there, and comes up after it.
      body = this.blow < 0.1 || this.blow > 0.8 ? jerk * 0.4 : this.blow < 0.14 ? (this.blow - 0.1) / 0.04 : Math.min(1, Math.exp(-(this.blow - 0.24) * 7));
    }
    if (this.pulling) {
      hand = still ? 0 : beat < 0.12 ? beat / 0.12 : beat < 0.24 ? 1 : Math.max(0, 1 - (beat - 0.24) / 0.3);
      body = hand;
    }

    if (m === "choking-place") {
      const s = this.spot;
      s.a += (s.ta - s.a) * ease(14);
      s.s += (s.ts - s.s) * ease(14);
      const { at, into, along, hold } = this.back;
      const now: V = [at[0] + along[0] * s.a + this.side.x * s.s, at[1] + along[1] * s.a + this.side.y * s.s, at[2] + along[2] * s.a + this.side.z * s.s];
      this.lan.now(striking(1, now, into, along, hold));
    }
    this.lan.tick(dt, hand);
    this.guest.tick(dt, body);
    if (m === "choking-found" && this.asked > 0) {
      // She nods: yes.
      this.guest.person.bones[bone("head")].rotateX(Math.sin(this.asked * 15) * 0.13 * this.asked);
    }
    if (this.cook.person.mesh.visible) this.cook.tick(dt, still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * 1.8));
    this.cough(dt, close, still);
    this.look(dt);
  }

  /** The four people, and what can be heard of them. */
  private cough(dt: number, close: boolean, still: boolean) {
    for (const [i, a] of this.row.entries()) a.person.mesh.visible = close && i === this.who;
    const t = this.clock;
    // Three hard coughs and a breath in between.
    const burst = t % 2.1;
    const hard = still ? 0.6 : burst < 1.5 ? Math.max(0, Math.sin((burst / 0.5) * Math.PI * 2)) ** 1.5 : 0;
    const weak = still ? 0.4 : Math.max(0, Math.sin(t * 7)) ** 2 * (t % 2.4 < 1.6 ? 1 : 0.15);
    const k = [hard, weak, still ? 0.3 : 0.5 + 0.5 * Math.sin(t * 3.4), still ? 0.4 : 0.5 + 0.5 * Math.sin(t * 1.1)][this.who];
    if (close) this.row[this.who].tick(dt, k);
    this.waves.visible = close && this.who === 0 && hard > 0.05;
    this.speech.visible = close && this.who === 2;
    if (!close) return;
    const mouth = this.row[this.who].person.bones[bone("head")].getWorldPosition(new THREE.Vector3());
    this.waves.position.set(mouth.x + 0.13, mouth.y + 0.02, mouth.z + 0.16);
    this.waves.scale.setScalar(0.75 + hard * 0.55);
    this.waves.lookAt(this.camera.position);
    this.speech.position.set(mouth.x + 0.34, mouth.y + 0.2, mouth.z + 0.05);
    this.speech.lookAt(this.camera.position);
  }
}

/** Somebody speaks. What is said stands beside the picture, so that it can be read in every language. */
function bubble() {
  const c = document.createElement("canvas");
  c.width = 340;
  c.height = 200;
  const p = c.getContext("2d")!;
  p.fillStyle = "#FFF6F0";
  p.beginPath();
  p.roundRect(16, 8, 308, 140, 44);
  p.moveTo(70, 130);
  p.lineTo(28, 192);
  p.lineTo(140, 146);
  p.fill();
  p.fillStyle = "#3A0A1E";
  for (const [x, w, y] of [[58, 96, 46], [172, 110, 46], [58, 150, 88]]) {
    p.beginPath();
    p.roundRect(x, y, w, 20, 10);
    p.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
