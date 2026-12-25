import * as THREE from "three";
import type { PracticeId } from "@/practice/types";
import { bone } from "../bones";
import { loadFigure, Person } from "../figure";
import { ground, Pulse } from "../ground";
import { clothFor } from "../material";
import { LOOKS } from "../people";
import { pointOn, solve, wayOn, wear, type Pose } from "../pose";
import { chair, cushion, defibrillator, dent, dialled, foldedTowel, pad, phone, rolledTowel } from "../props";
import { CASTS, Lamp, type Shot } from "../studio";
import {
  choking,
  heldAround,
  lying,
  pressing,
  pressingWithOne,
  pressingWithThumbs,
  pulling,
  standingClear,
  striking,
} from "./poses";

export type Place = "person" | "home";
type Solved = ReturnType<typeof solve>;
type Build = { scale: number; head: number; limbs: number };
type View = { from: [number, number, number]; at: [number, number, number]; fov: number };

type Act = {
  helper: [Solved, Solved];
  other: [Solved, Solved] | null;
  build: Build;
  bare: boolean;
  props: string[];
  view: View;
  /** Depth of the movement, 0 to 1, for a moment in seconds. */
  move: (t: number) => number;
  /** Where hands press into something, and how deep at the most. */
  dent: [number, number, number, number] | null;
  /** The moment of each cycle at which the push lands, and the length of the cycle. */
  land: { every: number; at: number } | null;
};

const ADULT: Build = { scale: 1, head: 1, limbs: 1 };
const CHILD: Build = { scale: 0.7, head: 1.24, limbs: 0.94 };
const BABY: Build = { scale: 0.4, head: 1.7, limbs: 0.72 };

const KNEEL: View = { from: [1.25, 0.98, 2.45], at: [0.06, 0.45, 0], fov: 28 };
const HIGH: View = { from: [-1.4, 1.02, 2.6], at: [0.12, 0.54, 0], fov: 28 };
const CLOSE: View = { from: [-1.15, 0.96, 2.05], at: [0.05, 0.45, -0.1], fov: 28 };
const STAND: View = { from: [-1.25, 1.25, 3.5], at: [0.05, 0.8, 0], fov: 29 };

const push = (rate: number) => (t: number) => {
  const u = (t * rate) / 60 - Math.floor((t * rate) / 60);
  return u < 0.42 ? Math.sin((u / 0.42) * (Math.PI / 2)) ** 2 : u < 0.92 ? Math.cos(((u - 0.42) / 0.5) * (Math.PI / 2)) ** 2 : 0;
};
const swing = (every: number) => (t: number) => {
  const u = (t / every) % 1;
  if (u < 0.14) return (u / 0.14) ** 2;
  if (u < 0.26) return 1;
  const back = (u - 0.26) / 0.44;
  return back < 1 ? 1 - back * back * (3 - 2 * back) : 0;
};

/** Two people, and the things from home that stand for one of them, showing any of the skills. */
export class Skills implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  readonly lamp = new Lamp(
    new THREE.Vector3(0.6, 1, 0.62),
    new THREE.Vector3(0.05, 0.6, 0),
    1.5,
    new THREE.Vector3(-0.8, 0.35, -0.5),
    "#A6F2D9",
  );
  private readonly pulse = new Pulse();
  private readonly props = new Map<string, { group: THREE.Object3D; size: number }>();
  private helper!: Person;
  private dressed!: Person;
  private bared!: Person;
  private acts!: Record<PracticeId, Record<Place, Act>>;
  private now!: Act;
  private from: { helper: Solved; other: Solved | null; build: Build; view: View } | null = null;
  private blend = 1;
  private presence = 1;
  private clock = 0;
  private readonly view: View = { from: [...KNEEL.from], at: [...KNEEL.at], fov: KNEEL.fov };

  constructor() {
    this.scene.add(ground(this.lamp, this.pulse, 1.22));
    const light = this.lamp.light;
    const put = (name: string, group: THREE.Object3D, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]) => {
      const holder = new THREE.Group();
      holder.position.set(x, y, z);
      group.rotation.set(...turn);
      holder.add(group);
      holder.traverse((o) => o.layers.enable(CASTS));
      holder.visible = false;
      this.scene.add(holder);
      this.props.set(name, { group: holder, size: 0 });
    };
    put("cushion", cushion(light), 0, 0.075, 0, [0, 0.12, 0]);
    put("small", cushion(light, 0.34, 0.12, "#3FA9E0", "#1E5A9A", "#FFD27A"), 0, 0.06, 0, [0, -0.1, 0]);
    put("roll", rolledTowel(light), 0, 0.058, 0);
    put("blanket", cushion(light, 0.5, 0.07, "#BDF3E1", "#4FA894", "#FFF3E6"), 0.03, 0.03, 0);
    put("aed", defibrillator(light), 0.5, 0, -0.62, [0, -0.35, 0]);
    put("mobile", phone(light, dialled("115")), 0.47, 0.007, -0.38, [0, -0.35, 0]);
    put("sheetA", pad(light, true), -0.1, 0.143, 0.09, [0.12, 0.5, 0.05]);
    put("sheetB", pad(light, true), 0.12, 0.143, -0.08, [-0.1, 0.4, -0.06]);
    put("towel", foldedTowel(light, 0.2, 0.17, true), 0.0, 0.218, 0.09, [0.08, 0.1, 0]);
    put("clean", foldedTowel(light, 0.22, 0.18), 0, 0.135, 0, [0, 0.1, 0]);
    put("chair", chair(light), 0.06, 0, 0);
    put("upright", cushion(light), 0.0, 0.69, 0, [0, 0, Math.PI / 2 - 0.16]);
    put("hugged", cushion(light, 0.42, 0.14), -0.17, 1.0, 0, [0, 0, Math.PI / 2 - 0.1]);
  }

  async load() {
    const [a, b, c] = await Promise.all([loadFigure("lan"), loadFigure("minh"), loadFigure("minh-bare")]);
    const add = (p: Person) => {
      p.mesh.layers.enable(CASTS);
      this.scene.add(p.mesh);
      return p;
    };
    this.helper = add(new Person(a, clothFor(LOOKS.lan, this.lamp.light)));
    this.dressed = add(new Person(b, clothFor(LOOKS.minh, this.lamp.light)));
    this.bared = add(new Person(c, clothFor(LOOKS.minh, this.lamp.light)));
    const padA = pad(this.lamp.light);
    const padB = pad(this.lamp.light);
    // Below the right collarbone, and on the left side under the armpit.
    const chest = this.bared.bones[bone("chest")];
    const at = this.bared.rest[bone("chest")];
    padA.position.set(-0.092 - at.x, 1.292 - at.y, 0.098 - at.z);
    padA.rotation.set(1.32, 0, 0.5);
    padB.position.set(0.128 - at.x, 1.115 - at.y, 0.078 - at.z);
    padB.rotation.set(1.35, -0.2, -0.95);
    chest.add(padA, padB);
    this.acts = this.plan();
    this.now = this.acts.compressions.home;
    this.pose(0);
  }

  /** Changes to another skill, or from a person to the things at home. */
  show(id: PracticeId, place: Place, atOnce = false) {
    if (!this.acts) return;
    const act = this.acts[id][place];
    if (act === this.now) return;
    const depth = this.now.move(this.clock);
    this.from = {
      helper: depth > 0.5 ? this.now.helper[1] : this.now.helper[0],
      other: this.now.other?.[0] ?? null,
      build: this.now.build,
      view: { from: [...this.view.from], at: [...this.view.at], fov: this.view.fov },
    };
    this.now = act;
    this.blend = atOnce ? 1 : 0;
    this.clock = 0;
    if (atOnce) this.pose(0);
  }

  tick(dt: number, still = false) {
    this.pulse.tick(dt);
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / 0.6);
    else if (!still) {
      const before = this.clock;
      this.clock += dt;
      const { land } = this.now;
      if (land) {
        const k = Math.floor((this.clock - land.at) / land.every);
        if (k > Math.floor((before - land.at) / land.every) && k >= 0) this.pulse.beat(0.75);
      }
    }
    this.pose(dt);
  }

  private pose(dt: number) {
    const act = this.now;
    const t = this.blend * this.blend * (3 - 2 * this.blend);
    const depth = this.blend < 1 ? 0 : act.move(this.clock);
    if (t < 1 && this.from) wear(this.helper, this.from.helper, act.helper[0], t);
    else wear(this.helper, act.helper[0], act.helper[1], depth);

    this.presence += ((act.other ? 1 : 0) - this.presence) * Math.min(1, dt * 11 + (this.blend >= 1 && dt === 0 ? 1 : 0));
    const show = act.bare ? this.bared : this.dressed;
    const hide = act.bare ? this.dressed : this.bared;
    hide.mesh.visible = false;
    show.mesh.visible = this.presence > 0.03;
    if (show.mesh.visible) {
      const target = act.other ?? null;
      if (target) {
        if (t < 1 && this.from?.other) wear(show, this.from.other, target[0], t);
        else wear(show, target[0], target[1], depth);
      }
      const a = this.from?.build ?? act.build;
      const mix = (k: keyof Build) => a[k] + (act.build[k] - a[k]) * t;
      show.mesh.scale.setScalar(mix("scale") * Math.max(0.001, this.presence));
      show.mesh.position.set(0, act.build === BABY ? 0.055 * t : 0, act.build === BABY ? 0.02 * t : 0);
      show.bones[bone("head")].scale.setScalar(mix("head"));
      for (const n of ["thighL", "thighR", "upperL", "upperR"]) show.bones[bone(n)].scale.setScalar(mix("limbs"));
      const u = (show.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4;
      if (act.dent && act.other) u.set(act.dent[0], act.dent[1], act.dent[2], act.dent[3] * depth);
      else u.w = 0;
    }

    for (const [name, p] of this.props) {
      const want = act.props.includes(name) ? 1 : 0;
      p.size += (want - p.size) * Math.min(1, dt * 12 + (dt === 0 ? 1 : 0));
      if (Math.abs(want - p.size) < 0.004) p.size = want;
      p.group.visible = p.size > 0.01;
      p.group.scale.setScalar(Math.max(0.001, p.size * (1 + 0.35 * Math.sin(p.size * Math.PI) * want)));
      if (p.group.visible && act.dent && !act.other) dent(p.group, act.dent[0], act.dent[1], act.dent[2], act.dent[3] * depth);
    }

    const c = this.from?.view ?? act.view;
    for (let i = 0; i < 3; i++) {
      this.view.from[i] = c.from[i] + (act.view.from[i] - c.from[i]) * t;
      this.view.at[i] = c.at[i] + (act.view.at[i] - c.at[i]) * t;
    }
    this.view.fov = c.fov + (act.view.fov - c.fov) * t;
    this.camera.position.set(...this.view.from);
    this.camera.fov = this.view.fov;
    this.camera.lookAt(...this.view.at);
  }

  private plan(): Record<PracticeId, Record<Place, Act>> {
    const h = (up: Pose, down: Pose): [Solved, Solved] => [solve(this.helper, up), solve(this.helper, down)];
    const o = (up: Pose, down: Pose = up): [Solved, Solved] => [solve(this.dressed, up), solve(this.dressed, down)];
    const flat = o(lying);
    const beat = { every: 60 / 110, at: (60 / 110) * 0.36 };
    const base = { build: ADULT, bare: false, view: KNEEL, move: push(110), land: beat, props: [] as string[] };

    // The choking man has to be solved twice: first the body, then the hands at his own throat.
    const throat = (jolt: number): Pose => {
      const guess = solve(this.dressed, choking(jolt, [-0.5, 1.2, 0.1]));
      return choking(jolt, pointOn(this.dressed, guess, "neck", [0.125, 1.365, 0.1]));
    };
    const bent = o(throat(0), throat(1));
    const back = pointOn(this.dressed, bent[0], "chest", [0.01, 1.25, -0.125]);
    const into = wayOn(bent[0], "chest", [0, 0, 1]);
    const along = wayOn(bent[0], "chest", [0, 1, 0]);
    const front = pointOn(this.dressed, bent[0], "chest", [-0.02, 1.2, 0.15]);
    const outwards = wayOn(bent[0], "chest", [0, 0, -1]);
    const hold = { at: [front[0] + 0.05, front[1] - 0.03, front[2] - 0.12] as const, palm: outwards };
    const upright = o(heldAround(0), heldAround(1));
    const belly = pointOn(this.dressed, upright[0], "spine", [0, 1.075, 0.12]);

    return {
      compressions: {
        person: { ...base, helper: h(pressing(0), pressing(1)), other: flat, dent: [0, 0.24, 0, 0.055] },
        home: { ...base, helper: h(pressing(0, 0.136), pressing(1, 0.136)), other: null, props: ["cushion"], dent: [0, 0.15, 0, 0.06] },
      },
      "child-compressions": {
        person: { ...base, build: CHILD, view: CLOSE, helper: h(pressingWithOne(0, 0.172, "forehead"), pressingWithOne(1, 0.172, "forehead")), other: flat, dent: [0, 0.165, 0, 0.045] },
        home: { ...base, view: CLOSE, helper: h(pressingWithOne(0, 0.106, "knee"), pressingWithOne(1, 0.106, "knee")), other: null, props: ["small"], dent: [0.02, 0.12, 0, 0.04] },
      },
      "baby-compressions": {
        person: { ...base, build: BABY, view: CLOSE, helper: h(pressingWithThumbs(0, 0.15), pressingWithThumbs(1, 0.15)), other: flat, props: ["blanket"], dent: [0, 0.15, 0.02, 0.025] },
        home: { ...base, view: CLOSE, helper: h(pressingWithThumbs(0, 0.106), pressingWithThumbs(1, 0.106)), other: null, props: ["roll"], dent: [0, 0.12, 0, 0.025] },
      },
      "defibrillator-round": {
        person: {
          ...base,
          bare: true,
          view: HIGH,
          helper: h(standingClear(0, [0.54, 0.1, -0.6]), standingClear(1, [0.54, 0.1, -0.6])),
          other: flat,
          props: ["aed"],
          move: swing(3),
          land: { every: 3, at: 0.42 },
          dent: null,
        },
        home: {
          ...base,
          view: HIGH,
          helper: h(standingClear(0, [0.47, 0.01, -0.36]), standingClear(1, [0.47, 0.01, -0.36])),
          other: null,
          props: ["cushion", "sheetA", "sheetB", "mobile"],
          move: swing(3),
          land: { every: 3, at: 0.42 },
          dent: null,
        },
      },
      "wound-pressure": {
        person: {
          ...base,
          helper: h(pressing(0, 0.265), pressing(0.35, 0.265)),
          other: o({ ...lying, hips: [-0.24, 0.118, 0], head: [-0.5, 0.2, 0], neck: [0, 0.2, 0], handL: { ...lying.handL, at: [-0.27, 0.045, -0.34] }, handR: { ...lying.handR, at: [-0.38, 0.045, 0.42] }, footL: { ...lying.footL, at: [0.58, 0.1, -0.12] }, footR: { ...lying.footR, at: [0.58, 0.1, 0.13] } }),
          props: ["towel"],
          move: (t) => 0.75 + 0.25 * Math.sin(t * 1.7),
          land: null,
          dent: null,
        },
        home: {
          ...base,
          helper: h(pressing(0, 0.18), pressing(0.35, 0.18)),
          other: null,
          props: ["cushion", "clean"],
          move: (t) => 0.75 + 0.25 * Math.sin(t * 1.7),
          land: null,
          dent: null,
        },
      },
      "back-blows": {
        person: { ...base, view: STAND, helper: h(striking(0, back, into, along, hold), striking(1, back, into, along, hold)), other: bent, move: swing(1.25), land: { every: 1.25, at: 0.16 }, dent: null },
        home: {
          ...base,
          view: STAND,
          helper: h(
            striking(0, [0.06, 0.74, 0], [-0.98, -0.16, 0], [-0.16, 0.98, 0], { at: [-0.13, 0.93, -0.15], palm: [0.3, -1, 0] }, [0.5, 0.88, -0.16]),
            striking(1, [0.06, 0.74, 0], [-0.98, -0.16, 0], [-0.16, 0.98, 0], { at: [-0.13, 0.93, -0.15], palm: [0.3, -1, 0] }, [0.5, 0.88, -0.16]),
          ),
          other: null,
          props: ["chair", "upright"],
          move: swing(1.25),
          land: { every: 1.25, at: 0.16 },
          dent: null,
        },
      },
      "abdominal-thrusts": {
        person: { ...base, view: STAND, helper: h(pulling(0, belly), pulling(1, belly)), other: upright, move: swing(1.25), land: { every: 1.25, at: 0.16 }, dent: null },
        home: { ...base, view: STAND, helper: h(pulling(0, [-0.25, 1.0, 0], 0.06), pulling(1, [-0.25, 1.0, 0], 0.06)), other: null, props: ["hugged"], move: swing(1.25), land: { every: 1.25, at: 0.16 }, dent: null },
      },
    };
  }
}
