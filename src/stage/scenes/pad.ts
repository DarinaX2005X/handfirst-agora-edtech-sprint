import * as THREE from "three";
import { ground, JADE, Pulse } from "../ground";
import { cushion, dent } from "../props";
import { CASTS, Lamp, type Shot } from "../studio";

/** One cushion, close, that gives way exactly where it is touched. */
export class Pad implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  readonly lamp = new Lamp(new THREE.Vector3(0.55, 1, 0.5), new THREE.Vector3(0, 0.1, 0), 0.8, new THREE.Vector3(-0.8, 0.35, -0.5), "#A6F2D9");
  private readonly pulse = new Pulse();
  private readonly body: THREE.Group;
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.13);
  private readonly ray = new THREE.Raycaster();
  private readonly spot = new THREE.Vector3();

  constructor() {
    this.scene.add(ground(this.lamp, this.pulse, 1.05, { ...JADE, deep: "#15907F", mid: "#1D9D8B", high: "#2BAF9B", dark: "#128372" }));
    this.body = cushion(this.lamp.light, 0.62, 0.2);
    this.body.position.y = 0.1;
    this.body.rotation.y = 0.32;
    this.body.traverse((o) => o.layers.enable(CASTS));
    this.scene.add(this.body);
    this.camera.position.set(-0.35, 1.02, 1.5);
    this.camera.lookAt(0, 0.04, 0);
  }

  /** Where the finger is, 0 to 1 across the picture. Returns false beside the cushion. */
  touch(x: number, y: number) {
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    if (!this.ray.ray.intersectPlane(this.plane, this.spot)) return false;
    const inside = Math.hypot(this.spot.x, this.spot.z) < 0.36;
    const far = Math.hypot(this.spot.x, this.spot.z);
    if (far > 0.17) this.spot.multiplyScalar(0.17 / far);
    return inside;
  }

  centre() {
    this.spot.set(0, 0, 0);
  }

  press(depth: number) {
    dent(this.body, this.spot.x, 0.19, this.spot.z, depth * 0.1);
    const squash = 1 - depth * 0.07;
    this.body.scale.set(1 + depth * 0.025, squash, 1 + depth * 0.025);
    this.body.position.y = 0.1 * squash;
  }

  beat() {
    this.pulse.beat(1);
  }

  tick(dt: number) {
    this.pulse.tick(dt);
  }
}
