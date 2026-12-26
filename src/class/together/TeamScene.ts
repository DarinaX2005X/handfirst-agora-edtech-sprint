import * as THREE from "three";
import { loadFigure, type FigureName } from "@/game/people/figures";
import { BONES } from "@/stage/bones";
import { type FigureData, Person } from "@/stage/figure";
import { ground, Pulse, wall } from "@/stage/ground";
import { clothFor, type Palette } from "@/stage/material";
import { LOOKS } from "@/stage/people";
import { type Pose, solve, wear } from "@/stage/pose";
import { cushion, defibrillator, dent, dialled, pad, phone, stool } from "@/stage/props";
import { BYSTANDERS, pressing, shaking, standingClear } from "@/stage/scenes/poses";
import { Spring, stroke } from "@/stage/spring";
import { CASTS, Lamp, type Shot } from "@/stage/studio";
import type { Fetch, Job, Now } from "./drill";

type Solved = ReturnType<typeof solve>;
type Pair = readonly [Solved, Solved];
/** Where somebody stands and which way they look. */
type Spot = { x: number; z: number; turn: number };

const TOP = 0.136;
const CAST: { figure: FigureName; top: [string, string]; trousers: [string, string]; skin: [string, string]; hair?: [string, string] }[] = [
  { figure: "bun", top: ["#FF5B5C", "#B3173E"], trousers: ["#2A6F6C", "#123A40"], skin: ["#E8A67C", "#A8503F"] },
  { figure: "man", top: ["#FFEADB", "#DDA3A0"], trousers: ["#3C5F8A", "#1E2F55"], skin: ["#D9956B", "#96463A"] },
  { figure: "student", top: ["#7EC8F2", "#2F6FB0"], trousers: ["#5A3553", "#2C1428"], skin: ["#F0B48C", "#B25C4A"] },
  { figure: "granny", top: ["#F29BA2", "#A8425F"], trousers: ["#4B2A46", "#22101F"], skin: ["#E8A67C", "#A8503F"], hair: ["#E4D9D2", "#9A8A95"] },
  { figure: "elder", top: ["#5B7FC0", "#2B3F7A"], trousers: ["#6E3A52", "#3A1730"], skin: ["#D9956B", "#96463A"], hair: ["#D9CDC6", "#8F7E8A"] },
  { figure: "bob", top: ["#BDF3E1", "#4FA894"], trousers: ["#6E1B3A", "#3A0A1E"], skin: ["#C07C54", "#7A3A32"] },
];

const LEFT: Spot = { x: 0, z: 0, turn: Math.PI / 2 };
const RIGHT: Spot = { x: 0, z: 0, turn: -Math.PI / 2 };
const AED = new THREE.Vector3(0.34, 0, -0.36);

/** Kneeling on the other side, hands already above the hands that push. */
const READY: Pose = (() => {
  const p = pressing(0, 0.33);
  return { ...p, hips: [0, 0.475, -0.47], turn: [0, 0.42, 0], head: [0, -0.3, 0] };
})();

type Member = {
  id: string;
  person: Person;
  poses: Record<"push" | "next" | "call" | "carry" | "lay" | "clear" | "door" | "watch" | "room", Pair>;
  job: Job;
  /** From where and with what this person came to the present place. */
  from: { spot: Spot; stand: Solved };
  spot: Spot;
  now: { x: number; z: number; turn: number };
  walk: number;
  long: number;
};

/** The team around the cushion, as the laptop on the floor would see it. Everybody does what they have to do now. */
export class TeamScene implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
  readonly lamp = new Lamp(new THREE.Vector3(0.55, 1, 0.7), new THREE.Vector3(0, 0.5, -0.4), 2.7, new THREE.Vector3(-0.8, 0.35, -0.5), "#A6F2D9");
  private readonly pulse = new Pulse();
  private readonly back: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly pad: THREE.Group;
  private readonly aed: THREE.Group;
  private readonly sheets: THREE.Group[] = [];
  private readonly mobile: THREE.Group;
  private readonly everybody: Member[] = [];
  /** Those who are in the room now. */
  private all: Member[] = [];
  private fetch: Fetch = "going";
  private pusher = "";
  /** Which side of the cushion the one who pushes kneels on. */
  private side: 1 | -1 = 1;
  private clock = 0;
  private hit = 0;
  private auto = false;
  private beaten = false;
  private readonly spring = new Spring(900, 46);
  private pressed = 0;
  private tone = 0;
  private wanted = 0;

  constructor() {
    const { light } = this.lamp;
    this.back = wall(this.lamp) as typeof this.back;
    this.scene.add(ground(this.lamp, this.pulse), this.back);
    const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, turn = 0) => {
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.traverse((m) => m.layers.enable(CASTS));
      this.scene.add(o);
      return o;
    };
    this.pad = put(cushion(light), 0, 0.075, 0, 0.08);
    this.aed = put(defibrillator(light), AED.x, AED.y, AED.z, -0.3);
    put(stool(light), -2.15, 0, -1.05, 0.5);
    for (const [x, z, turn] of [[-0.09, -0.07, 0.4], [0.1, 0.08, 0.3]]) this.sheets.push(put(pad(light, true), x, 0.147, z, turn));
    this.mobile = phone(light, dialled("115"));
    this.mobile.traverse((m) => m.layers.enable(CASTS));
  }

  /** All six people are made once, with everything they will ever do, so that a round begins without a stop. */
  async load() {
    const bodies = await Promise.all(CAST.map(({ figure }) => body(figure)));
    for (const [i, c] of CAST.entries()) {
      const look: Palette = { ...LOOKS.lan, top: c.top, trim: c.top, trousers: c.trousers, skin: c.skin, ...(c.hair ? { hair: c.hair } : {}) };
      const person = new Person(bodies[i], clothFor(look, this.lamp.light));
      person.mesh.layers.enable(CASTS);
      this.scene.add(person.mesh);
      const s = (p: Pose) => solve(person, p);
      const both = (f: (t: number) => Pose): Pair => [s(f(0)), s(f(1))];
      const button = [AED.x + 0.055 + 0.02, AED.y + 0.1, AED.z + 0.62] as const;
      const poses: Member["poses"] = {
        push: both((t) => pressing(t, TOP)),
        next: both((t) => ({ ...READY, hips: [0, 0.475 + t * 0.01, -0.47] })),
        call: both(BYSTANDERS.calling),
        carry: both(carrying),
        lay: both((t) => shaking(t * 2 - 1)),
        clear: both((t) => standingClear(t, button)),
        door: both(BYSTANDERS.waving),
        watch: both(BYSTANDERS.asking),
        room: both(BYSTANDERS.stepping),
      };
      const spot = { x: (i - 2.5) * 0.9, z: -0.9, turn: 0 };
      this.everybody.push({ id: "", person, poses, job: "room", from: { spot, stand: poses.room[0] }, spot, now: { ...spot }, walk: 1, long: 0 });
      // Working out the poses of one person takes a moment, and the loading screen has to go on moving.
      await new Promise((go) => setTimeout(go, 0));
    }
  }

  /** Who is in the room, in the order in which they push. */
  cast(ids: readonly string[]) {
    this.all = this.everybody.slice(0, ids.length);
    this.everybody.forEach((m, i) => {
      m.id = ids[i] ?? "";
      m.person.mesh.visible = i < ids.length;
    });
    this.pusher = "";
    this.side = 1;
  }

  /** What everybody does from now on. */
  play(now: Pick<Now, "jobs" | "fetch" | "pusher">, atOnce = false) {
    const caller = Object.keys(now.jobs).find((id) => now.jobs[id] === "call");
    const holder = this.all.find((m) => m.id === caller);
    // The phone is in the hand of whoever calls, and lies beside the cushion with its speaker on afterwards.
    if (holder) {
      const hand = BONES.indexOf("handR");
      this.mobile.position.set(-0.045, -0.085, 0.01);
      this.mobile.rotation.set(0, 0.2, 0.8);
      holder.person.bones[hand].add(this.mobile);
    } else {
      this.mobile.position.set(-0.42, 0.007, 0.36);
      this.mobile.rotation.set(0, 0.5, 0);
      this.scene.add(this.mobile);
    }
    if (now.pusher !== this.pusher) {
      if (this.pusher) this.side = this.side === 1 ? -1 : 1;
      this.pusher = now.pusher;
    }
    this.fetch = now.fetch;
    const same = new Map<Job, number>();
    for (const m of this.all) {
      const job = now.jobs[m.id] ?? "room";
      const nth = same.get(job) ?? 0;
      same.set(job, nth + 1);
      const spot = this.spotOf(job, nth);
      if (!atOnce && job === m.job && spot.x === m.spot.x && spot.z === m.spot.z && spot.turn === m.spot.turn) continue;
      m.from = { spot: { ...m.now }, stand: this.standing(m)[0] };
      m.long = Math.hypot(spot.x - m.now.x, spot.z - m.now.z);
      m.job = job;
      m.spot = spot;
      m.walk = atOnce ? 1 : 0;
      if (atOnce) m.now = { ...spot };
    }
    this.aed.visible = now.fetch !== "going";
    for (const s of this.sheets) s.visible = now.fetch === "looking" || now.fetch === "done";
  }

  /** `nth` tells those apart who have the same task. */
  private spotOf(job: Job, nth: number): Spot {
    const here = this.side === 1 ? LEFT : RIGHT;
    const there = this.side === 1 ? RIGHT : LEFT;
    switch (job) {
      case "push":
        return here;
      case "next":
        return there;
      case "call":
        return { x: -1.9, z: -0.1, turn: 0.42 };
      case "fetch":
        return this.fetch === "going" ? { x: 2.35, z: -0.35, turn: 0.95 } : { x: 0.02, z: -0.18, turn: 0 };
      case "door":
        return { x: 2.1, z: -1.0, turn: -0.35 };
      case "watch":
        return { x: -1.18, z: -1.0, turn: 0.42 };
      default:
        return [{ x: 1.12, z: -1.15, turn: -0.3 }, { x: -1.95, z: -1.1, turn: 0.4 }, { x: 0.15, z: -1.42, turn: 0 }][nth % 3];
    }
  }

  private standing(m: Member): Pair {
    if (m.job === "fetch") return this.fetch === "going" ? m.poses.carry : this.fetch === "laying" ? m.poses.lay : m.poses.clear;
    return m.poses[m.job === "push" || m.job === "next" || m.job === "call" || m.job === "door" || m.job === "watch" ? m.job : "room"];
  }

  /** Somebody has really pushed. */
  pushed() {
    this.hit = 0.17;
    this.pulse.beat(0.85);
  }

  /** Pushes by itself at the right speed, where nobody is there to do it. */
  byItself(on: boolean) {
    this.auto = on;
  }

  shocked() {
    this.pressed = 1;
    this.pulse.beat(1.3);
  }

  /** 0: somebody pushes. 1: nobody does. The painted foot of the wall changes together with the page. */
  still(on: boolean) {
    this.wanted = on ? 1 : 0;
  }

  frame(w: number, h: number, box: { x: number; y: number; w: number; h: number }) {
    if (box.w < 20 || box.h < 20) return;
    const { camera } = this;
    const shape = box.w / box.h;
    // Half of the height one sees at the cushion: enough for a raised arm, and for whoever stands at the sides.
    const reach = Math.max(1.17, 2.55 / shape);
    camera.fov = 28;
    const d = reach / Math.tan((14 * Math.PI) / 180);
    camera.position.set(0, 0.98 + d * 0.17, d * 0.985);
    camera.lookAt(0, 0.93, 0);
    camera.setViewOffset(box.w, box.h, -box.x, -box.y, w, h);
    camera.aspect = shape;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** Where the name of each person belongs: at the feet, in parts of the whole picture. */
  cards(w: number, h: number): { id: string; x: number; y: number }[] {
    const v = new THREE.Vector3();
    return this.all.map((m) => {
      const kneels = m.job === "push" || m.job === "next";
      const side = m.job === "push" ? this.side : -this.side;
      // Three people may kneel close together: their names stand below each other's sides and in the middle.
      const middle = m.job === "fetch" && this.fetch !== "going";
      const x = m.now.x + (kneels ? side * -0.66 * m.walk : 0);
      const z = m.now.z + (kneels ? 0.28 : middle ? 0.18 + 0.6 * m.walk : 0.16);
      v.set(x, 0, z).project(this.camera);
      return { id: m.id, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    });
  }

  /** Every job with everybody in it, drawn once before the page opens. */
  states(): (() => void)[] {
    const jobs: Job[] = ["push", "next", "call", "fetch", "door", "watch", "room"];
    return (["going", "laying", "done"] as Fetch[]).map((fetch, k) => () => {
      this.play({ jobs: Object.fromEntries(this.all.map((m, i) => [m.id, jobs[(i + k * 2) % jobs.length]])), fetch, pusher: this.all[0]?.id ?? "" }, true);
      this.tick(0.02);
    });
  }

  tick(dt: number, still = false) {
    this.pulse.tick(dt);
    this.clock += dt;
    this.hit = Math.max(0, this.hit - dt);
    this.pressed = Math.max(0, this.pressed - dt * 2.2);
    let depth: number;
    if (this.auto && !still) {
      const u = (this.clock * 110) / 60;
      const part = u - Math.floor(u);
      depth = stroke(part);
      if (part > 0.36 && !this.beaten) this.pulse.beat(0.7);
      this.beaten = part > 0.36;
    } else depth = Math.min(1.06, Math.max(0, this.spring.step(this.hit > 0 ? 1 : 0, dt)));
    dent(this.pad, 0, 0.145, 0, depth * 0.055);
    const away = this.fetch === "looking";
    for (const m of this.all) {
      // Somebody who walks needs as long as the way is; changing the hands goes quickly.
      m.walk = still ? 1 : Math.min(1, m.walk + dt / Math.max(0.42, m.long * 0.42));
      const t = m.walk * m.walk * (3 - 2 * m.walk);
      const turn = Math.atan2(Math.sin(m.spot.turn - m.from.spot.turn), Math.cos(m.spot.turn - m.from.spot.turn));
      m.now = { x: m.from.spot.x + (m.spot.x - m.from.spot.x) * t, z: m.from.spot.z + (m.spot.z - m.from.spot.z) * t, turn: m.from.spot.turn + turn * t };
      const { mesh } = m.person;
      // While the machine looks, everybody who kneels at the cushion moves back a little.
      const back = away && (m.job === "push" || m.job === "next") ? -0.16 : 0;
      mesh.position.set(m.now.x + Math.sin(m.now.turn) * back, m.long > 0.3 && m.walk < 1 ? Math.abs(Math.sin(m.walk * m.long * 7)) * 0.03 : 0, m.now.z + Math.cos(m.now.turn) * back);
      mesh.rotation.y = m.now.turn;
      const [a, b] = this.standing(m);
      const sway = still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * (m.job === "door" ? 6 : m.job === "call" ? 1.3 : 2.1) + m.id.length);
      if (m.walk < 1) wear(m.person, m.from.stand, a, t);
      else wear(m.person, a, b, m.job === "push" ? (away ? 0 : depth) : m.job === "fetch" && this.fetch === "looking" ? this.pressed : sway);
    }
    this.tone += (this.wanted - this.tone) * Math.min(1, dt * 9);
    const { foot, shadow } = this.back.material.uniforms;
    (foot.value as THREE.Color).set("#0C655D").lerp(new THREE.Color("#C9562C"), this.tone);
    (shadow.value as THREE.Color).set("#06443F").lerp(new THREE.Color("#A33F1C"), this.tone);
  }
}

/** The light figures of the game, in the form in which the site draws people. */
async function body(name: FigureName): Promise<FigureData> {
  const f = await loadFigure(name);
  const { geometry: g, min, size } = f.levels[0];
  const P = g.attributes.position.array as Uint16Array;
  const N = g.attributes.normal.array as Int8Array;
  const n = P.length / 4;
  const position = new Float32Array(n * 3);
  const extra = new Float32Array(n * 2);
  for (let v = 0; v < n; v++) {
    position.set([min.x + (P[v * 4] / 65535) * size, min.y + (P[v * 4 + 1] / 65535) * size, min.z + (P[v * 4 + 2] / 65535) * size], v * 3);
    extra.set([P[v * 4 + 3], N[v * 4 + 3] / 127], v * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", g.attributes.normal);
  geometry.setAttribute("extra", new THREE.BufferAttribute(extra, 2));
  geometry.setAttribute("skinIndex", g.attributes.skinIndex);
  geometry.setAttribute("skinWeight", g.attributes.skinWeight);
  geometry.setIndex(g.index);
  return { geometry, joints: BONES.map((_, i) => new THREE.Vector3().fromArray(f.rest, i * 3)) };
}

/** On the way with the case of the defibrillator held before the body. */
function carrying(t: number): Pose {
  const p = BYSTANDERS.asking(t);
  return {
    ...p,
    turn: [0, 0.1, 0],
    handL: { at: [0.16, 1.02 + t * 0.02, 0.32], fingers: [-0.7, 0.1, 0.5], palm: [-0.2, 0.9, 0.3], elbow: [1, -0.5, -0.3], bend: [0.3, 0.4, 0.45, 0.5, 0.55] },
    handR: { at: [-0.16, 1.02 + t * 0.02, 0.32], fingers: [0.7, 0.1, 0.5], palm: [0.2, 0.9, 0.3], elbow: [-1, -0.5, -0.3], bend: [0.3, 0.4, 0.45, 0.5, 0.55] },
  };
}
