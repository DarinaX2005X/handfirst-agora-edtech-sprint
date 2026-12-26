import * as THREE from "three";
import { loadFigure, type FigureName } from "@/game/people/figures";
import { bone, BONES } from "@/stage/bones";
import { type FigureData, Person } from "@/stage/figure";
import { ground, Pulse, wall } from "@/stage/ground";
import { clothFor, type Palette } from "@/stage/material";
import { LOOKS } from "@/stage/people";
import { type Pose, solve, wear } from "@/stage/pose";
import { cushion, defibrillator, dent, dialled, pad, phone, stool } from "@/stage/props";
import { BYSTANDERS, pressing, standingClear } from "@/stage/scenes/poses";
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

/** Left and right of the cushion, as the laptop sees it. */
type Side = -1 | 1;
const AED = new THREE.Vector3(0.34, 0, -0.36);
/** Where the button is once the case stands there, a little turned. */
const BUTTON = [0.384, 0.1, -0.315] as const;

/** Whoever pushes kneels at the cushion. Whoever takes over kneels so far back that both faces stay free. */
const APART = 0.34;
const kneeling = (side: Side, back = 0): Spot => ({ x: side * back, z: 0, turn: (-side * Math.PI) / 2 });
/** Behind the cushion, opposite the laptop: from there the sheets are laid without reaching through anybody. */
const BEHIND: Spot = { x: 0.03, z: -0.62, turn: 0 };
const OUTSIDE: Spot = { x: 4.6, z: -0.62, turn: 1.35 };
/** Where the others stand on each side. The first place is nearest to the laptop, and whoever calls stands there. */
const PLACES: Spot[] = [
  { x: 2.1, z: 0.04, turn: -0.42 },
  { x: 1.36, z: -1.18, turn: -0.42 },
  { x: 2.18, z: -1.22, turn: -0.4 },
];
/** The way to the last place leads between the two others. */
const BETWEEN = { x: 1.76, z: -0.52 };
/** Whoever has to change sides goes around the feet of the one who pushes, and past the laptop. */
const AROUND = [{ x: 1.56, z: 0.1 }, { x: 1, z: 0.88 }];

/** Kneeling on the other side, bent forward a little, the hands ready before the hands that push. */
const READY: Pose = (() => {
  const p = pressing(0, 0.33);
  return { ...p, hips: [0, 0.475, -0.47], turn: [0, 0.36, 0], head: [0, -0.26, 0] };
})();

/** Looking down at the hands that push and counting along with one hand. The arms stay close, because others pass by. */
function watching(t: number): Pose {
  const p = BYSTANDERS.asking(0);
  return {
    ...p,
    turn: [0.06, 0.16, 0],
    neck: [0, 0.14, 0],
    head: [0, 0.18 + t * 0.05, 0.03],
    handL: { at: [0.17, 1.02 + t * 0.05, 0.27], fingers: [-0.25, 0.35, 0.9], palm: [-0.9, -0.1, -0.2], elbow: [0.8, -0.8, -0.4], bend: [0.3, 0.1, 0.7, 0.8, 0.85], spread: 0.3 },
  };
}

/** Kneeling behind the cushion with a sheet in each hand, the arms stretched, the head away from the others. */
function laying(t: number): Pose {
  const p = standingClear(0, BUTTON);
  const y = 0.2 + t * 0.035;
  return {
    ...p,
    hips: [0, 0.475, -0.42],
    turn: [0, 0.42, 0],
    spine: [0, 0.16, 0],
    chest: [0, 0.1, 0],
    neck: [0, 0.02, 0],
    head: [0, 0.16, 0],
    shoulders: [0.12, 0.12],
    handL: { at: [0.13, y, 0.36], fingers: [-0.2, -0.3, 0.93], palm: [-0.1, -0.93, -0.32], elbow: [1, 0.1, -0.3], bend: [0.25, 0.2, 0.22, 0.24, 0.28] },
    handR: { at: [-0.13, y, 0.36], fingers: [0.2, -0.3, 0.93], palm: [0.1, -0.93, -0.32], elbow: [-1, 0.1, -0.3], bend: [0.25, 0.2, 0.22, 0.24, 0.28] },
  };
}

type Member = {
  id: string;
  person: Person;
  poses: Record<"push" | "next" | "call" | "carry" | "lay" | "clear" | "door" | "watch" | "room", Pair>;
  job: Job;
  /** From where and with what this person came to the present place. */
  from: { spot: Spot; stand: Solved; behind?: boolean };
  spot: Spot;
  /** The corners of the way there, the first and the last one included. */
  way: { x: number; z: number }[];
  now: { x: number; z: number; turn: number };
  walk: number;
  long: number;
  /** Seconds until this person begins to move: hands arrive when the others have gone. */
  wait: number;
  /** The side on which this person waits and kneels, and the place there while standing. */
  side: Side;
  place: number | null;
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
  private side: Side = -1;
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
      const button = [BUTTON[0] - BEHIND.x, BUTTON[1], BUTTON[2] - BEHIND.z] as const;
      const poses: Member["poses"] = {
        push: both((t) => pressing(t, TOP)),
        next: both((t) => ({ ...READY, hips: [0, 0.475 + t * 0.01, -0.47] })),
        call: both(BYSTANDERS.calling),
        carry: both(carrying),
        lay: both(laying),
        clear: both((t) => standingClear(t, button)),
        door: both(BYSTANDERS.waving),
        watch: both(watching),
        room: both(BYSTANDERS.stepping),
      };
      const spot = { x: (i - 2.5) * 0.9, z: -0.9, turn: 0 };
      this.everybody.push({ id: "", person, poses, job: "room", from: { spot, stand: poses.room[0] }, spot, way: [], now: { ...spot }, walk: 1, long: 0, wait: 0, side: -1, place: null });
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
      // The sides change at every turn, so with an even number nobody ever has to cross over.
      m.side = i % 2 ? 1 : -1;
      m.place = null;
    });
    this.pusher = "";
    this.side = -1;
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
      if (this.pusher) this.side = -this.side as Side;
      this.pusher = now.pusher;
    }
    this.fetch = now.fetch;
    for (const m of this.all) {
      const job = now.jobs[m.id] ?? "room";
      const spot = this.spotOf(m, job);
      const taking = job === "push" && m.job !== "push";
      if (!atOnce && job === m.job && spot.x === m.spot.x && spot.z === m.spot.z && spot.turn === m.spot.turn) continue;
      m.from = { spot: { ...m.now }, stand: this.standing(m)[0], behind: m.job === "fetch" && m.spot === BEHIND && job !== "fetch" };
      m.way = way(m.now, spot);
      m.long = m.way.reduce((sum, p, i) => sum + (i ? Math.hypot(p.x - m.way[i - 1].x, p.z - m.way[i - 1].z) : 0), 0);
      m.job = job;
      m.spot = spot;
      m.walk = atOnce ? 1 : 0;
      // Whoever comes from behind the cushion lets the one who has pushed go first.
      m.wait = atOnce ? 0 : taking ? 0.38 : m.from.behind ? 1 : 0;
      if (atOnce) m.now = { ...spot };
    }
    this.aed.visible = now.fetch !== "going";
    for (const s of this.sheets) s.visible = now.fetch === "looking" || now.fetch === "done";
  }

  private spotOf(m: Member, job: Job): Spot {
    if (job === "push" || job === "next") {
      m.side = job === "push" ? this.side : (-this.side as Side);
      m.place = null;
      return kneeling(m.side, job === "next" ? APART : 0);
    }
    if (job === "fetch") {
      m.place = null;
      return this.fetch === "going" ? OUTSIDE : BEHIND;
    }
    // Whoever stands somewhere stays there, whatever the task is called.
    if (m.place === null) {
      const free = (side: Side) => (job === "call" || m.job === "fetch" ? [0, 1, 2] : [1, 0, 2]).find((k) => !this.all.some((o) => o !== m && o.side === side && o.place === k));
      const here = free(m.side);
      if (here === undefined) m.side = -m.side as Side;
      m.place = here ?? free(m.side) ?? 1;
    }
    const { x, z, turn } = PLACES[m.place];
    return { x: x * m.side, z, turn: turn * m.side };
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
    return this.all.map((m) => {
      // Those at the cushion have their names in one row below it: outwards on both sides, and between them
      // whoever kneels behind it.
      const kneels = m.job === "push" || m.job === "next";
      const behind = m.job === "fetch" && this.fetch !== "going";
      const x = m.now.x + (kneels ? m.side * (m.job === "push" ? 0.82 : 0.68) * m.walk : 0);
      const z = m.now.z + (kneels ? 0.3 : behind ? 0.16 + 0.76 * m.walk : 0.16);
      return { id: m.id, ...this.onScreen(x, 0, z, w, h) };
    });
  }

  /** Where the people at the cushion are in the picture. No name may lie on them. */
  centre(w: number, h: number): { x: number; y: number; w: number; h: number } {
    const from = this.onScreen(-0.98, 0.98, 0, w, h);
    const to = this.onScreen(0.98, 0, 0.12, w, h);
    return { x: (from.x + to.x) / 2, y: from.y, w: to.x - from.x, h: to.y - from.y };
  }

  /** The faces in the picture, so that no name hides one. */
  faces(w: number, h: number): { x: number; y: number; w: number; h: number }[] {
    return this.all.map((m) => {
      const at = new THREE.Vector3(0, 0.1, 0.02).applyMatrix4(m.person.bones[bone("head")].matrixWorld);
      const from = this.onScreen(at.x - 0.11, at.y + 0.14, at.z, w, h);
      const to = this.onScreen(at.x + 0.11, at.y - 0.12, at.z, w, h);
      return { x: (from.x + to.x) / 2, y: from.y, w: to.x - from.x, h: to.y - from.y };
    });
  }

  private onScreen(x: number, y: number, z: number, w: number, h: number) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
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
      if (m.wait > 0 && !still) m.wait -= dt;
      else m.walk = still ? 1 : Math.min(1, m.walk + dt / Math.max(0.42, m.long * 0.42));
      const t = m.walk * m.walk * (3 - 2 * m.walk);
      const turn = Math.atan2(Math.sin(m.spot.turn - m.from.spot.turn), Math.cos(m.spot.turn - m.from.spot.turn));
      m.now = m.walk < 1 ? { ...along(m.way, t * m.long), turn: m.from.spot.turn + turn * t } : { ...m.spot };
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

/** From one place to another without going through the cushion or through anybody who is there. */
function way(from: Spot, to: Spot): { x: number; z: number }[] {
  // Where the body is: whoever kneels is half a metre beside the point from which the hands are measured.
  const at = (s: Spot) => s.x - Math.sin(s.turn) * (Math.abs(s.x) < 0.5 && Math.abs(s.turn) > 1.2 ? 0.45 : 0);
  const [a, b] = [Math.sign(at(from)), Math.sign(at(to))];
  const last = (s: Spot) => Math.abs(Math.abs(s.x) - PLACES[2].x) < 0.02 && Math.abs(s.z - PLACES[2].z) < 0.02;
  const across = Math.abs(at(from)) > 0.3 && Math.abs(at(to)) > 0.3 && a !== b;
  const out: { x: number; z: number }[] = [from];
  if (last(from)) out.push({ x: BETWEEN.x * a, z: BETWEEN.z });
  if (across) {
    for (const p of AROUND) out.push({ x: p.x * a, z: p.z });
    for (const p of [...AROUND].reverse()) if (p.z > 0.5 || Math.abs(to.x) > 0.5) out.push({ x: p.x * b, z: p.z });
  }
  if (last(to)) out.push({ x: BETWEEN.x * b, z: BETWEEN.z });
  return [...out, to];
}

function along(points: { x: number; z: number }[], far: number): { x: number; z: number } {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    if (far <= long || i === points.length - 1) {
      const t = long ? Math.min(1, far / long) : 1;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    }
    far -= long;
  }
  return points[0];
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
