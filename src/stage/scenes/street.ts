import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bone } from "../bones";
import { loadFigure, Person, type FigureData } from "../figure";
import { ground, Pulse } from "../ground";
import { clothFor, thingFor, type Palette } from "../material";
import { LOOKS } from "../people";
import { solve, wear, type Pose } from "../pose";
import { mandarin, phone, stool } from "../props";
import { stroke } from "../spring";
import { CASTS, Lamp, type Shot } from "../studio";
import { BYSTANDERS, lying, pressing } from "./poses";

export type Level = "easy" | "medium" | "hard";
const CROWD: Record<Level, number> = { easy: 1, medium: 3, hard: 6 };

type Solved = ReturnType<typeof solve>;
type Bystander = { person: Person; a: Solved; b: Solved; speed: number; phase: number; home: THREE.Vector3; away: THREE.Vector3; here: number };

const coat = (base: Palette, top: [string, string], trousers: [string, string], skin?: [string, string]): Palette => ({
  ...base,
  top,
  trousers,
  trim: top,
  ...(skin ? { skin } : {}),
});

/** An evening street: you kneel at a stranger's side, and the people around you look at what you do. */
export class Street implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  readonly lamp = new Lamp(new THREE.Vector3(-0.7, 1, -0.62), new THREE.Vector3(0, 0.7, 1), 2.6, new THREE.Vector3(0.35, 0.4, 1), "#FFD9A0");
  private readonly pulse = new Pulse();
  private me!: Person;
  private him!: Person;
  private up!: Solved;
  private down!: Solved;
  private flat!: Solved;
  private readonly crowd: Bystander[] = [];
  private count = 3;
  private clock = 0;
  private beats = 0;
  private readonly look = { x: 0, y: 0, tx: 0, ty: 0 };

  constructor() {
    this.scene.add(ground(this.lamp, this.pulse, 0, { deep: "#1E2F55", mid: "#27396A", high: "#33487E", hot: "#FF8A6A", dark: "#17244A" }));
    this.houses();
  }

  async load() {
    const [lan, minh, nam, mai] = await Promise.all([loadFigure("lan"), loadFigure("minh"), loadFigure("nam"), loadFigure("mai")]);
    this.me = this.add(new Person(lan, clothFor(LOOKS.lan, this.lamp.light)));
    this.him = this.add(new Person(minh, clothFor(LOOKS.minh, this.lamp.light)));
    this.up = solve(this.me, pressing(0));
    this.down = solve(this.me, pressing(1));
    this.flat = solve(this.him, lying);
    wear(this.him, this.flat);

    const dark: [string, string] = ["#C07C54", "#7A3A32"];
    const pale: [string, string] = ["#F0B48C", "#B25C4A"];
    const join = (data: FigureData, look: Palette, pose: (t: number) => Pose, x: number, z: number, turn: number, size: number, speed: number) => {
      const person = this.add(new Person(data, clothFor(look, this.lamp.light)));
      person.mesh.rotation.y = Math.PI + turn;
      person.mesh.scale.setScalar(size);
      const home = new THREE.Vector3(x, 0, z);
      this.crowd.push({
        person,
        a: solve(person, pose(0)),
        b: solve(person, pose(1)),
        speed,
        phase: x * 3 + z,
        home,
        away: new THREE.Vector3(x + Math.sign(x || 1) * 3.4, 0, z + 0.6),
        here: 0,
      });
    };
    join(nam, coat(LOOKS.minh, ["#2FB59B", "#0F6A61"], ["#4B2A46", "#22101F"], pale), BYSTANDERS.calling, 0.78, 1.55, 0.35, 1.02, 1.3);
    join(mai, coat(LOOKS.lan, ["#FFB13D", "#C9562C"], ["#6E1B3A", "#3A0A1E"], dark), BYSTANDERS.afraid, -0.72, 1.5, -0.3, 0.97, 2.6);
    join(nam, coat(LOOKS.minh, ["#FFE0D0", "#CF8E8C"], ["#23405F", "#14253F"], dark), BYSTANDERS.asking, 0.06, 1.95, 0.02, 1, 1.7);
    join(lan, coat(LOOKS.lan, ["#7EC8F2", "#2F6FB0"], ["#FFE0D0", "#CF8E8C"], pale), BYSTANDERS.waving, 1.72, 2.3, 0.5, 1, 7);
    join(nam, coat(LOOKS.minh, ["#D92E4B", "#7E0F2E"], ["#1E2F55", "#101B36"], pale), BYSTANDERS.stepping, -1.55, 2.1, -0.5, 1.04, 2.1);
    join(mai, coat(LOOKS.lan, ["#BDF3E1", "#4FA894"], ["#4B2A46", "#22101F"], dark), BYSTANDERS.afraid, -0.45, 2.65, -0.1, 1, 3.1);
    const mobile = phone(this.lamp.light, new THREE.MeshBasicMaterial({ color: "#FFE9DF" }));
    mobile.traverse((o) => o.layers.enable(CASTS));
    const caller = this.crowd[0].person;
    mobile.position.copy(caller.rest[bone("handR")]).sub(caller.rest[bone("handR")]).add(new THREE.Vector3(-0.045, -0.085, 0.01));
    mobile.rotation.set(0, 0.2, 0.8);
    caller.bones[bone("handR")].add(mobile);
    this.crowd.forEach((c, i) => (c.here = i < this.count ? 1 : 0));
    this.tick(0);
  }

  level(level: Level) {
    this.count = CROWD[level];
  }

  /** Turns the eyes a little towards the pointer, -1 to 1. */
  glance(x: number, y: number) {
    this.look.tx = x;
    this.look.ty = y;
  }

  tick(dt: number, still = false) {
    if (!this.me) return;
    this.pulse.tick(dt);
    if (!still) this.clock += dt;
    const u = (this.clock * 110) / 60;
    const depth = still ? 0 : stroke(u % 1);
    if (Math.floor(u - 0.36) > this.beats) {
      this.beats = Math.floor(u - 0.36);
      this.pulse.beat(0.6);
    }
    wear(this.me, this.up, this.down, depth);
    ((this.him.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4).set(0, 0.24, 0, depth * 0.055);
    this.crowd.forEach((c, i) => {
      const goal = i < this.count ? 1 : 0;
      c.here += Math.sign(goal - c.here) * Math.min(Math.abs(goal - c.here), dt * 1.5);
      const t = c.here * c.here * (3 - 2 * c.here);
      c.person.mesh.visible = c.here > 0.01;
      if (!c.person.mesh.visible) return;
      c.person.mesh.position.lerpVectors(c.away, c.home, t);
      const s = still ? 0.4 : 0.5 + 0.5 * Math.sin(this.clock * c.speed + c.phase);
      wear(c.person, c.a, c.b, s);
      // Whoever comes or goes takes steps.
      if (c.here < 1) c.person.mesh.position.y = Math.abs(Math.sin(c.here * 14)) * 0.03;
    });
    this.look.x += (this.look.tx - this.look.x) * Math.min(1, dt * 5);
    this.look.y += (this.look.ty - this.look.y) * Math.min(1, dt * 5);
    const dip = depth * 0.02;
    this.camera.position.set(0.95 + this.look.x * 0.35, 1.42 + this.look.y * 0.12 - dip * 0.3, -2.35);
    this.camera.lookAt(0.12 + this.look.x * 0.12, 0.7, 0.9);
  }

  private add(p: Person) {
    p.mesh.layers.enable(CASTS);
    this.scene.add(p.mesh);
    return p;
  }

  private houses() {
    const light = this.lamp.light;
    const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, casts = false) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      if (casts) o.layers.enable(CASTS);
      this.scene.add(o);
      return o;
    };
    const flat = (color: string) => new THREE.MeshBasicMaterial({ color });
    const Z = 5.2;
    // Three narrow houses, wall to wall, with the lights on.
    const fronts: [number, number, string][] = [[-3.3, 3.1, "#24457E"], [-0.2, 3.1, "#2B5A8C"], [2.9, 3.1, "#223F73"], [6, 3.1, "#2B5A8C"], [-6.4, 3.1, "#2B5A8C"]];
    for (const [x, w, c] of fronts) put(new THREE.PlaneGeometry(w, 7).rotateY(Math.PI), flat(c), x, 3.5, Z);
    const shutter = document.createElement("canvas");
    shutter.width = 8;
    shutter.height = 256;
    const pen = shutter.getContext("2d")!;
    for (let y = 0; y < 256; y += 16) {
      pen.fillStyle = "#3B5C97";
      pen.fillRect(0, y, 8, 16);
      pen.fillStyle = "#2B477D";
      pen.fillRect(0, y + 11, 8, 5);
    }
    const slats = new THREE.CanvasTexture(shutter);
    slats.colorSpace = THREE.SRGBColorSpace;
    put(new THREE.PlaneGeometry(2.3, 2.1).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: slats }), 2.9, 1.05, Z - 0.02);
    // The open kitchen and the lit pharmacy.
    put(new THREE.PlaneGeometry(2.4, 2.1).rotateY(Math.PI), flat("#FFC46B"), -0.2, 1.05, Z - 0.02);
    put(new THREE.PlaneGeometry(2.4, 0.75).rotateY(Math.PI), flat("#F08A4B"), -0.2, 0.375, Z - 0.03);
    put(new THREE.PlaneGeometry(2.3, 2.1).rotateY(Math.PI), flat("#BDF3E1"), -3.3, 1.05, Z - 0.02);
    for (let i = 0; i < 4; i++) put(new THREE.PlaneGeometry(2.1, 0.05).rotateY(Math.PI), flat("#4FA894"), -3.3, 0.45 + i * 0.45, Z - 0.03);
    for (let i = 0; i < 26; i++) {
      const tone = ["#FF6A5E", "#FFF3E6", "#2F6FB0", "#FFB13D"][(i * 7) % 4];
      put(new THREE.PlaneGeometry(0.1, 0.16 + ((i * 5) % 3) * 0.05).rotateY(Math.PI), flat(tone), -4.25 + (i % 9) * 0.235, 0.58 + Math.floor(i / 9) * 0.45, Z - 0.04);
    }
    for (const [x, y] of [[-3.8, 4], [-2.8, 4], [-0.7, 4], [0.3, 4], [2.4, 4], [3.4, 4]])
      put(new THREE.PlaneGeometry(0.62, 1.1).rotateY(Math.PI), flat((x * 10) % 3 === 0 ? "#FFD27A" : "#1A2E5C"), x, y, Z - 0.02);
    const sign = (text: string, back: string, ink: string, x: number, y: number, w: number, h: number) => {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = Math.round((1024 * h) / w);
      const p = c.getContext("2d")!;
      p.fillStyle = back;
      p.fillRect(0, 0, c.width, c.height);
      p.fillStyle = ink;
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.font = `800 ${Math.round(c.height * 0.62)}px 'Phudu Variable', sans-serif`;
      p.fillText(text, 512, c.height * 0.55, 940);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      put(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map }), x, y, Z - 0.1);
    };
    sign("Nhà thuốc", "#15907F", "#FFF6F0", -3.3, 2.62, 2.7, 0.56);
    sign("Cơm tấm Sườn", "#B3173E", "#FFE9DF", -0.2, 2.62, 2.7, 0.56);
    sign("Sửa xe máy", "#FFB13D", "#3A0A1E", 2.9, 2.62, 2.7, 0.56);
    const awning = (x: number, a: string, b: string) => {
      for (let i = 0; i < 9; i++) {
        const strip = put(new THREE.PlaneGeometry(0.3, 1.05).rotateY(Math.PI).rotateX(0.95), flat(i % 2 ? a : b), x - 1.2 + i * 0.3, 2.12, Z - 0.52);
        strip.renderOrder = 1;
      }
    };
    awning(-0.2, "#FF6A5E", "#FFE9DF");
    awning(-3.3, "#2FB59B", "#E6FFF6");
    // Bulbs on a string across the street.
    const bulb = flat("#FFE7A8");
    const wire: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = -4.2 + i * 0.525;
      const y = 2.95 - 0.55 * (1 - ((i - 8) / 8) ** 2);
      wire.push(new THREE.Vector3(x, y, 3.6));
      if (i % 2) put(new THREE.SphereGeometry(0.055, 14, 10), bulb, x, y - 0.07, 3.6);
    }
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 60, 0.008, 5), flat("#101B36"), 0, 0, 0);
    for (const [x, z, r] of [[-1.05, 3.4, 0.4], [0.75, 3.7, 1.1], [1.35, 3.3, 0.2]]) {
      const s = stool(light);
      s.position.set(x, 0, z);
      s.rotation.y = r;
      s.traverse((o) => o.layers.enable(CASTS));
      this.scene.add(s);
    }
    const table = thingFor("#8FB3DE", "#3F5F99", light);
    put(new RoundedBoxGeometry(0.8, 0.04, 0.55, 3, 0.015), table, -0.15, 0.5, 3.6, true);
    for (const [x, z] of [[-0.35, 0.2], [0.35, 0.2], [-0.35, -0.2], [0.35, -0.2]]) put(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), table, -0.15 + x, 0.25, 3.6 + z, true);
    for (const [x, z, t] of [[-0.3, 3.5, 0.2], [-0.2, 3.62, 2], [-0.02, 3.5, 4]]) {
      const f = mandarin(light, 0.045, t);
      f.position.set(x, 0.56, z);
      this.scene.add(f);
    }
  }
}
