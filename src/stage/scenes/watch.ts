import * as THREE from "three";
import { bone } from "../bones";
import { loadFigure, Person } from "../figure";
import { ground, JADE, Pulse, wall } from "../ground";
import { clothFor } from "../material";
import { LOOKS } from "../people";
import { solve, wear } from "../pose";
import { cushion, dent, mandarin, stool } from "../props";
import { CASTS, Lamp, type Shot } from "../studio";
import { pressing } from "./poses";

const TOP = 0.155;
type Spot = { x: number; y: number };

/** A learner at home, as the camera of a laptop on the floor sees her. */
export class Watch implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  readonly lamp = new Lamp(new THREE.Vector3(0.6, 1, 0.75), new THREE.Vector3(0.05, 0.45, -0.1), 1.3, new THREE.Vector3(-0.8, 0.35, -0.5), "#FFE1B8");
  private readonly pulse = new Pulse();
  private readonly pad: THREE.Group;
  private lan!: Person;
  private straight!: [ReturnType<typeof solve>, ReturnType<typeof solve>];
  private bent!: [ReturnType<typeof solve>, ReturnType<typeof solve>];

  constructor() {
    const light = this.lamp.light;
    this.scene.add(
      ground(this.lamp, this.pulse, 0, JADE),
      wall(this.lamp, { foot: "#E98A7E", band: "#FFF1E4", shadow: "#D98C84", face: "#FFC3B4" }),
    );
    this.pad = cushion(light);
    this.pad.position.set(0, 0.075, 0);
    this.pad.rotation.y = 0.06;
    const seat = stool(light);
    seat.position.set(1.0, 0, -0.95);
    seat.rotation.y = 0.5;
    const fruit = [mandarin(light, 0.044, 0.3), mandarin(light, 0.042, 2.4), mandarin(light, 0.043, 4.6)];
    fruit[0].position.set(0.95, 0.325, -0.92);
    fruit[1].position.set(1.05, 0.323, -0.98);
    fruit[2].position.set(1.02, 0.325, -0.86);
    for (const o of [this.pad, seat, ...fruit]) {
      o.traverse((m) => m.layers.enable(CASTS));
      this.scene.add(o);
    }
    this.camera.position.set(0.0, 0.5, 2.75);
    this.camera.lookAt(0, 0.5, 0);
  }

  async load() {
    this.lan = new Person(await loadFigure("lan"), clothFor(LOOKS.lan, this.lamp.light));
    this.lan.mesh.layers.enable(CASTS);
    this.scene.add(this.lan.mesh);
    const soft = (down: number) => {
      const p = pressing(down, TOP);
      return {
        ...p,
        hips: [p.hips[0], p.hips[1] - 0.03, p.hips[2] - 0.1] as const,
        handL: { ...p.handL, elbow: [1, 0.1, 0.2] as const },
        handR: { ...p.handR, elbow: [-1, 0.1, 0.2] as const },
      };
    };
    this.straight = [solve(this.lan, pressing(0, TOP)), solve(this.lan, pressing(1, TOP))];
    this.bent = [solve(this.lan, soft(0)), solve(this.lan, soft(1))];
    this.set(0, false);
  }

  /** `depth` 0 to 1; `soft` shows the mistake of bent elbows. */
  set(depth: number, soft: boolean) {
    const [a, b] = soft ? this.bent : this.straight;
    wear(this.lan, a, b, depth);
    dent(this.pad, 0, TOP - 0.01, 0, depth * 0.055);
  }

  beat() {
    this.pulse.beat(0.7);
  }

  tick(dt: number) {
    this.pulse.tick(dt);
  }

  /** Shoulder, elbow and wrist of both arms and the outline of the cushion, 0 to 1 across the picture. */
  sight() {
    this.lan.mesh.updateMatrixWorld(true);
    const on = (v: THREE.Vector3): Spot => {
      v.project(this.camera);
      return { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5 };
    };
    const at = (name: string) => on(new THREE.Vector3().setFromMatrixPosition(this.lan.bones[bone(name)].matrixWorld));
    const corner = (x: number, z: number) => on(new THREE.Vector3(x, 0, z).applyMatrix4(this.pad.matrixWorld));
    this.pad.updateMatrixWorld();
    const r = 0.212;
    return {
      arms: (["R", "L"] as const).map((s) => [at(`upper${s}`), at(`lower${s}`), at(`hand${s}`)]),
      thing: [corner(-r, -r), corner(r, -r), corner(r, r), corner(-r, r)],
    };
  }
}
