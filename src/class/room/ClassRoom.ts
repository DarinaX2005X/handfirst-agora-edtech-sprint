import * as THREE from "three";
import type { FigureName } from "@/game/people/figures";
import { MATERIALS, type Material } from "@/stage/bones";
import { ground, Pulse, wall } from "@/stage/ground";
import { LOOKS } from "@/stage/people";
import type { Pose } from "@/stage/pose";
import { cushion, stool } from "@/stage/props";
import { pressing, watching } from "@/stage/scenes/poses";
import { stroke } from "@/stage/spring";
import { CASTS, Lamp, type Shot } from "@/stage/studio";
import { bake } from "./bake";
import { crowdPaint, cushionPaint, ringPaint, WIDE } from "./paint";

/** One place in the room. A cushion lies there for everybody, and the person comes with the first practice. */
export interface Seat {
  id: string;
  /** `away`: only the cushion. `pushing`: has practised lately. `resting`: has practised, but long ago. */
  is: "away" | "pushing" | "resting";
  /** The speed at which this person really pushed. */
  rate: number | null;
  /** Was the last practice right? Null when nothing in it can be measured: then there is no ring. */
  good: boolean | null;
}

type Placed = Seat & {
  figure: number;
  x: number;
  z: number;
  size: number;
  phase: number;
  /** How far the person has arrived, sits back and is looked at, 0 to 1. */
  here: number;
  rest: number;
  look: number;
  /** Time since the last push and depth of this one, 0 to 1. */
  since: number;
  depth: number;
};

export type Box = { x: number; y: number; w: number; h: number };

const MOST = 26;
const PEOPLE: FigureName[] = ["bun", "man", "bob", "student", "granny", "elder"];
/** The old ones have white hair, the others black or brown. */
const OLD = 4;
/** Height of the hands on the cushion. */
const TOP = 0.136;
/** Sitting back on the heels, looking at the trainer. */
const RESTING: Pose = {
  ...watching,
  hips: [0, 0.42, -0.6],
  turn: [0, 0.2, 0],
  neck: [0, 0.02, 0],
  head: [0, 0.04, 0],
  handL: { ...watching.handL, at: [0.13, 0.4, -0.34] },
  handR: { ...watching.handR, at: [-0.13, 0.4, -0.32] },
  footL: { ...watching.footL, at: [0.13, 0.09, -0.93] },
  footR: { ...watching.footR, at: [-0.13, 0.09, -0.93] },
};
const POSES = { up: pressing(0, TOP), down: pressing(1, TOP), rest: RESTING };

type Pair = [string, string];
const TOPS: Pair[] = [
  ["#2FB59B", "#0F6A61"],
  ["#FFE0D0", "#CF8E8C"],
  ["#7EC8F2", "#2F6FB0"],
  ["#FFB13D", "#C9562C"],
  ["#BDF3E1", "#4FA894"],
  ["#F29BA2", "#A8425F"],
  ["#FFF3E6", "#D9A9A0"],
  ["#5B7FC0", "#2B3F7A"],
];
const TROUSERS: Pair[] = [
  ["#5A3553", "#2C1428"],
  ["#3C5F8A", "#1E2F55"],
  ["#2A6F6C", "#123A40"],
  ["#7A4460", "#421B36"],
];
const HAIR: Pair[] = [
  ["#33202F", "#160A15"],
  ["#5A3527", "#2A1518"],
  ["#3A1F30", "#190B17"],
];
const WHITE: Pair = ["#D9CDC6", "#8F7E8A"];
const SKINS: Pair[] = [
  ["#F0B48C", "#B25C4A"],
  ["#E8A67C", "#A8503F"],
  ["#D9956B", "#96463A"],
  ["#C07C54", "#7A3A32"],
];

/** The same person looks the same on every visit, whoever comes or goes. */
const chance = (id: string) => {
  let h = 2166136261;
  for (const letter of id) h = Math.imul(h ^ letter.charCodeAt(0), 16777619);
  return (n: number) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h ^= h >>> 13;
    return (h >>> 0) % n;
  };
};

const ACROSS = 1;
const DEEP = 1.42;

/** The room of a class, seen from where the trainer stands: everybody who has practised kneels there and pushes. */
export class ClassRoom implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  readonly lamp = new Lamp(new THREE.Vector3(0.62, 1, 0.66), new THREE.Vector3(0, 0.3, -1.6), 4.4, new THREE.Vector3(-0.8, 0.35, -0.5), "#A6F2D9");
  private readonly pulse = new Pulse();
  private readonly colors = new THREE.DataTexture(new Float32Array(WIDE * MOST * 4), WIDE, MOST, THREE.RGBAFormat, THREE.FloatType);
  private crowds: { mesh: THREE.InstancedMesh; now: THREE.InstancedBufferAttribute }[] = [];
  private readonly cushions: THREE.InstancedMesh[] = [];
  private readonly give = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private readonly rings: THREE.InstancedMesh;
  private readonly ring = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private readonly back: THREE.Object3D;
  private readonly floor: THREE.Object3D;
  private readonly stool: THREE.Group;
  private placed: Placed[] = [];
  private clock = 0;
  private looked: string | null = null;
  private box: Box = { x: 0, y: 0, w: 2, h: 1 };
  private size = { w: 2, h: 1 };

  constructor() {
    const { light } = this.lamp;
    this.floor = ground(this.lamp, this.pulse);
    this.floor.scale.set(2.4, 1, 2);
    this.back = wall(this.lamp);
    this.back.scale.x = 2.4;
    this.scene.add(this.floor, this.back);
    const paints = [cushionPaint(light, "#FFB13D", "#D9642C"), cushionPaint(light, "#B3173E", "#6B0F2C")];
    cushion(light).children.forEach((part, i) => {
      const { geometry } = part as THREE.Mesh;
      geometry.setAttribute("now", this.give);
      this.cushions.push(this.add(new THREE.InstancedMesh(geometry, paints[i === 2 ? 1 : 0], MOST), true));
    });
    const plate = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    plate.setAttribute("ring", this.ring);
    this.rings = this.add(new THREE.InstancedMesh(plate, ringPaint(), MOST), false);
    this.stool = stool(light);
    this.stool.traverse((o) => o.layers.enable(CASTS));
    this.scene.add(this.stool);
  }

  private add(mesh: THREE.InstancedMesh, casts: boolean) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    if (casts) mesh.layers.enable(CASTS);
    this.scene.add(mesh);
    return mesh;
  }

  async load(level = 1) {
    const paint = crowdPaint(this.lamp.light, this.colors);
    const bodies = await Promise.all(PEOPLE.map((name) => bake(name, level, POSES)));
    this.crowds = bodies.map((geometry) => {
      const now = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
      geometry.setAttribute("now", now);
      return { mesh: this.add(new THREE.InstancedMesh(geometry, paint, MOST), true), now };
    });
  }

  /** Who is in the room. Those who were there already stay as they are, and new ones arrive. */
  fill(seats: Seat[], atOnce = false) {
    const before = new Map(this.placed.map((p) => [p.id, p]));
    this.placed = seats.slice(0, MOST).map((s) => {
      const pick = chance(s.id);
      const now = { here: s.is === "away" ? 0 : 1, rest: s.is === "resting" ? 1 : 0 };
      const fresh = { figure: pick(PEOPLE.length), x: 0, z: 0, size: 0.96 + pick(8) / 100, phase: pick(100) / 100, look: 0, since: 0, depth: 0, here: 0, rest: now.rest };
      return { ...fresh, ...before.get(s.id), ...s, ...(atOnce ? now : {}) };
    });
    this.placed.forEach((p, row) => this.dress(p.id, row, p.figure >= OLD));
    this.colors.needsUpdate = true;
    this.arrange();
  }

  private dress(id: string, row: number, old: boolean) {
    const pick = chance(`${id} clothes`);
    const top = TOPS[pick(TOPS.length)];
    const own: Partial<Record<Material, Pair>> = { top, trim: top, trousers: TROUSERS[pick(TROUSERS.length)], skin: SKINS[pick(SKINS.length)], hair: old ? WHITE : HAIR[pick(HAIR.length)] };
    const data = this.colors.image.data as Float32Array;
    MATERIALS.forEach((m, i) =>
      (own[m] ?? LOOKS.lan[m]).forEach((c, k) => {
        const { r, g, b } = new THREE.Color(c);
        data.set([r, g, b, 1], (row * WIDE + i * 2 + k) * 4);
      }),
    );
  }

  /** Whom the pointer or the keyboard has reached. */
  lookAt(id: string | null) {
    this.looked = id;
  }

  /** The part of the picture in which the people should be, in pixels, inside a picture of w by h. */
  frame(w: number, h: number, box: Box) {
    // A page that is just being laid out has no height yet.
    if (box.w < 20 || box.h < 20) return;
    this.size = { w, h };
    this.box = box;
    this.arrange();
  }

  /** Puts everybody into rows that suit the shape of the picture, and stands so that all can be seen. */
  private arrange() {
    const { camera, box } = this;
    const n = Math.max(1, this.placed.length);
    const shape = box.w / box.h;
    const best = Math.min(n, Math.max(2, Math.min(shape > 2.2 ? 9 : shape > 1.5 ? 7 : 5, Math.round(Math.sqrt(n * shape * 1.35)))));
    // Nobody is left alone in the last row.
    let wide = best;
    while (n % wide && n % wide < wide / 2 && wide < best + 3) wide++;
    const rows = Math.ceil(n / wide);
    this.placed.forEach((p, i) => {
      const row = Math.floor(i / wide);
      // Every second row stands in the gaps of the one before it, also when it is not full.
      const free = Math.floor((wide - Math.min(wide, n - row * wide)) / 2);
      const shift = rows > 1 ? (row % 2 ? 0.25 : -0.25) : 0;
      p.x = (i - row * wide + free - (wide - 1) / 2 + shift) * ACROSS;
      p.z = -row * DEEP;
    });
    const last = -(rows - 1) * DEEP;
    // The wall stands behind the last row; its mesh lies 1.5 metres behind its own origin.
    this.back.position.z = last - 0.1;
    // The floor begins 1.6 metres behind its own origin, twice as far because it is stretched.
    this.floor.position.z = this.back.position.z - 1.5 + 3.2;
    this.stool.position.set(-(wide / 2) * ACROSS - 0.45, 0, last - 0.9);
    this.stool.rotation.y = 0.5;

    // Far enough away for everybody, and never nearer than one would stand.
    const pitch = rows > 2 ? 0.42 : rows > 1 ? 0.36 : 0.2;
    const middle = new THREE.Vector3(0, 0.42, last / 2);
    const edge = (this.placed.length ? this.placed : [{ x: 0, z: 0 }]).flatMap((p) =>
      [[-0.42, 0, 0.36], [0.42, 0, 0.36], [-0.3, 1.02, -0.2], [0.3, 1.02, -0.2]].map(([dx, y, dz]) => new THREE.Vector3(p.x + dx, y, p.z + dz)),
    );
    const plain = new THREE.PerspectiveCamera(camera.fov, shape, 0.1, 60);
    const v = new THREE.Vector3();
    for (let d = 3.4; d < 26; d += 0.1) {
      plain.position.set(0, middle.y + Math.sin(pitch) * d, middle.z + Math.cos(pitch) * d);
      plain.lookAt(middle);
      plain.updateMatrixWorld();
      if (edge.every((e) => Math.max(Math.abs(v.copy(e).project(plain).x), Math.abs(v.y)) < 0.98)) break;
    }
    camera.position.copy(plain.position);
    camera.quaternion.copy(plain.quaternion);
    camera.setViewOffset(box.w, box.h, -box.x, -box.y, this.size.w, this.size.h);
    camera.aspect = shape;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.write();
  }

  /** Where the name card before each cushion belongs, in pixels, and how much room it has. */
  cards(): { id: string; x: number; y: number; wide: number }[] {
    const v = new THREE.Vector3();
    const on = (x: number, z: number) => {
      v.set(x, 0.02, z).project(this.camera);
      return [((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h];
    };
    return this.placed.map((p) => {
      const [x, y] = on(p.x, p.z + 0.36);
      return { id: p.id, x, y, wide: on(p.x + 0.47, p.z + 0.36)[0] - on(p.x - 0.47, p.z + 0.36)[0] };
    });
  }

  /** The height in the picture at which the wall ends and its painted foot begins, in pixels. */
  foot(): number {
    return ((1 - new THREE.Vector3(0, 0.36, this.back.position.z - 1.5).project(this.camera).y) / 2) * this.size.h;
  }

  /** Everything the page can show later: everybody pushing, everybody resting, and who is really here. */
  states(): (() => void)[] {
    const real: Seat[] = this.placed.map(({ id, is, rate, good }) => ({ id, is, rate, good }));
    const all = (is: Seat["is"]) => () => {
      this.fill(PEOPLE.map((name, i) => ({ id: `${name} ${i}`, is, rate: 110, good: i % 2 === 0 })), true);
      this.placed.forEach((p, i) => (p.figure = i));
      this.tick(0.1);
    };
    return [
      all("pushing"),
      all("resting"),
      () => {
        this.fill(real, true);
        this.tick(0.01);
      },
    ];
  }

  tick(dt: number, still = false) {
    if (!still) this.clock += dt;
    this.pulse.tick(dt);
    const near = (from: number, to: number, speed: number) => (still ? to : from + (to - from) * Math.min(1, dt * speed));
    for (const p of this.placed) {
      p.here = near(p.here, p.is === "away" ? 0 : 1, 6);
      p.rest = near(p.rest, p.is === "resting" ? 1 : 0, 5);
      p.look = near(p.look, this.looked === p.id ? 1 : 0, 14);
      const u = still ? 0 : (this.clock * (p.rate ?? 110)) / 60 + p.phase;
      const part = u - Math.floor(u);
      p.depth = p.is === "pushing" ? stroke(part) * (1 - p.rest) : 0;
      // The ring leaves at the deepest point of the push.
      p.since = (part + 0.58) % 1;
    }
    this.write();
  }

  private write() {
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    const size = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const counts = this.crowds.map(() => 0);
    this.placed.forEach((p, i) => {
      turn.setFromAxisAngle(up, (p.phase - 0.5) * 0.3);
      m.compose(at.set(p.x, 0.075, p.z), turn, size.setScalar(1));
      for (const c of this.cushions) c.setMatrixAt(i, m);
      this.give.setXYZW(i, 0, p.depth * p.here, 0, 0);
      m.compose(at.set(p.x, 0.004, p.z), turn, size.setScalar(1.5));
      this.rings.setMatrixAt(i, m);
      this.ring.setXYZW(i, p.good ? 0 : 1, p.since, p.is === "pushing" && p.good !== null ? p.here : 0, p.look);
      const crowd = this.crowds[p.figure];
      if (!crowd || p.here < 0.01) return;
      const k = counts[p.figure]++;
      m.compose(at.set(p.x, 0, p.z), turn, size.set(p.size, p.size * (0.2 + 0.8 * p.here), p.size));
      crowd.mesh.setMatrixAt(k, m);
      crowd.now.setXYZW(k, i, p.depth, p.rest, p.look);
    });
    for (const mesh of [...this.cushions, this.rings]) {
      mesh.count = this.placed.length;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.give.needsUpdate = this.ring.needsUpdate = true;
    this.crowds.forEach((c, i) => {
      c.mesh.count = counts[i];
      c.mesh.instanceMatrix.needsUpdate = c.now.needsUpdate = true;
    });
  }
}
