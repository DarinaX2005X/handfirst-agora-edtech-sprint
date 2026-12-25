import * as THREE from "three";
import { bone } from "../bones";
import { loadFigure, Person } from "../figure";
import { ground, Pulse, wall } from "../ground";
import { clothFor } from "../material";
import { LOOKS } from "../people";
import { cushion, dent, dialled, mandarin, phone, stool } from "../props";
import { solve, wear } from "../pose";
import { CASTS, Lamp, type Shot } from "../studio";
import { lying, pressing } from "./poses";

const CHEST = new THREE.Vector3(0, 0.24, 0);

type Loose = { mesh: THREE.Object3D; y: number; far: number; hop: number; speed: number; roll: number };

/** Somebody has collapsed in the street, and somebody else is pushing on the chest. */
export class Rescue implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  readonly lamp: Lamp;
  private lan!: Person;
  private minh!: Person;
  private up!: ReturnType<typeof solve>;
  private down!: ReturnType<typeof solve>;
  private flat!: ReturnType<typeof solve>;
  private readonly pulse = new Pulse();
  private readonly loose: Loose[] = [];

  private pad: THREE.Object3D | null = null;
  private readonly back: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  /** `after`: the same place later, with a cushion where the man was lying. */
  constructor(private readonly after = false) {
    this.lamp = new Lamp(
      new THREE.Vector3(0.6, 1, 0.62),
      new THREE.Vector3(0.12, 0.35, -0.1),
      1.45,
      new THREE.Vector3(-0.8, 0.35, -0.5),
      "#A6F2D9",
    );
    this.back = wall(this.lamp);
    this.scene.add(ground(this.lamp, this.pulse), this.back);
    this.things();
  }

  /** The height of the painted foot of the wall, in metres. */
  foot(height: number) {
    this.back.material.uniforms.rise.value = height;
  }

  async load() {
    if (this.after) return;
    const [a, b] = await Promise.all([loadFigure("lan"), loadFigure("minh")]);
    this.lan = new Person(a, clothFor(LOOKS.lan, this.lamp.light));
    this.minh = new Person(b, clothFor(LOOKS.minh, this.lamp.light));
    for (const p of [this.lan, this.minh]) {
      p.mesh.layers.enable(CASTS);
      this.scene.add(p.mesh);
    }
    this.up = solve(this.lan, pressing(0));
    this.down = solve(this.lan, pressing(1));
    this.flat = solve(this.minh, lying);
    this.press(0);
  }

  /** How far the chest is pressed at this moment, 0 to 1. */
  press(depth: number) {
    if (this.pad) dent(this.pad, 0, 0.14, 0, depth * 0.07);
    if (!this.lan) return;
    wear(this.lan, this.up, this.down, depth);
    const hollow = (this.minh.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4;
    hollow.set(CHEST.x, CHEST.y, CHEST.z, depth * 0.055);
    // The head of the lying person nods a little with each push.
    wear(this.minh, this.flat);
    this.minh.bones[bone("neck")].rotateX(-depth * 0.05);
    this.minh.bones[bone("head")].rotateX(depth * 0.03);
  }

  /** A push has reached its deepest point: the wave leaves the chest. */
  beat(strength = 1) {
    this.pulse.beat(strength);
  }

  /** Moves everything that lives by itself. Seconds. */
  tick(dt: number) {
    this.pulse.tick(dt);
    for (const l of this.loose) {
      const hit = this.pulse.reaches(l.far, dt);
      if (hit) l.speed = Math.max(l.speed, hit * l.hop * Math.max(0.25, 1 - l.far * 0.32));
      if (l.speed === 0 && l.mesh.position.y <= l.y) continue;
      l.speed -= 9.8 * dt;
      l.mesh.position.y += l.speed * dt;
      l.mesh.rotation.z -= l.roll * dt * Math.max(0, l.mesh.position.y - l.y) * 40;
      if (l.mesh.position.y <= l.y) {
        l.mesh.position.y = l.y;
        l.speed = l.speed < -0.35 ? -l.speed * 0.28 : 0;
      }
    }
  }

  private add(mesh: THREE.Object3D, x: number, y: number, z: number, hop = 0, roll = 0) {
    mesh.position.set(x, y, z);
    mesh.traverse((o) => o.layers.enable(CASTS));
    this.scene.add(mesh);
    if (hop) this.loose.push({ mesh, y, far: Math.hypot(x - CHEST.x, z - CHEST.z), hop, speed: 0, roll });
  }

  private things() {
    const light = this.lamp.light;
    this.add(mandarin(light, 0.043, 0.2), -0.92, 0.039, 0.46, 0.95, 1.6);
    this.add(mandarin(light, 0.041, 2.2), -0.7, 0.037, 0.66, 1.05, -1.2);
    this.add(mandarin(light, 0.044, 4.4), 0.62, 0.04, 0.6, 1, 1.1);
    this.add(mandarin(light, 0.04, 5.6), 0.86, 0.036, 0.42, 0.9, -1.5);
    this.add(mandarin(light, 0.042, 1.2), 0.98, 0.038, 0.78, 1, 1.8);
    // The phone lies on the ground with the speaker on.
    const mobile = phone(light, dialled("115"));
    mobile.rotation.y = 0.5;
    this.add(mobile, -0.36, 0.006, 0.5, 0.35);
    const seat = stool(light);
    if (this.after) {
      this.add(seat, 0.98, 0, -0.72);
      this.pad = cushion(light);
      this.pad.rotation.y = 0.3;
      this.add(this.pad, 0, 0.075, 0);
    } else {
      seat.rotation.set(0, 2.2, 1.44, "YXZ");
      this.add(seat, 1.22, 0.15, -0.72);
    }
  }
}
