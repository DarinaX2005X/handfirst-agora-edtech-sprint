import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** Bend of one finger in degrees: spread sideways, then the three joints from the palm to the tip. */
export type Finger = readonly [spread: number, root: number, middle: number, tip: number];

export interface HandPose {
  thumb: Finger;
  index: Finger;
  middle: Finger;
  ring: Finger;
  little: Finger;
  /** Bend of the wrist: positive lifts the back of the hand, sideways, and turn of the forearm. */
  wrist: readonly [lift: number, side: number, turn: number];
}

const NAMES = ["thumb", "index", "middle", "ring", "little"] as const;
const rad = THREE.MathUtils.degToRad;

export class Hand {
  readonly root = new THREE.Group();
  readonly skin: THREE.SkinnedMesh;
  readonly sleeve: THREE.SkinnedMesh;
  private bones = new Map<string, THREE.Bone>();
  private rest = new Map<string, THREE.Quaternion>();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();

  constructor(
    readonly side: "R" | "L",
    arm: THREE.Object3D,
  ) {
    this.root.add(arm);
    let skin: THREE.SkinnedMesh | null = null;
    let sleeve: THREE.SkinnedMesh | null = null;
    arm.traverse((o) => {
      if ((o as THREE.Bone).isBone) {
        // the loader drops the dot in names such as "wrist.R"
        const name = o.name.replace(/[._]?[RL]$/, "");
        this.bones.set(name, o as THREE.Bone);
        this.rest.set(name, o.quaternion.clone());
      }
      const mesh = o as THREE.SkinnedMesh;
      if (mesh.isSkinnedMesh) {
        mesh.frustumCulled = false;
        if (mesh.name.startsWith("skin")) skin = mesh;
        else sleeve = mesh;
      }
    });
    if (!skin || !sleeve) throw new Error("The hands file has no skin or no sleeve");
    this.skin = skin;
    this.sleeve = sleeve;
  }

  bone(name: string) {
    const b = this.bones.get(name);
    if (!b) throw new Error(`No bone ${name}`);
    return b;
  }

  names() {
    return [...this.bones.keys()];
  }

  private turn(name: string, x: number, y: number, z: number) {
    const b = this.bone(name);
    b.quaternion.copy(this.rest.get(name)!).multiply(this.q.setFromEuler(this.e.set(rad(x), rad(y), rad(z), "XYZ")));
  }

  pose(p: HandPose) {
    const m = this.side === "R" ? 1 : -1;
    NAMES.forEach((n, i) => {
      const [spread, a, b, c] = p[n];
      this.turn(`finger${i + 1}-1`, a, 0, spread * m);
      this.turn(`finger${i + 1}-2`, b, 0, 0);
      this.turn(`finger${i + 1}-3`, c, 0, 0);
    });
    const [lift, side, turn] = p.wrist;
    this.turn("wrist", lift, turn * m, side * m);
  }
}

export async function loadHands(url = "/site/hands.glb"): Promise<{ right: Hand; left: Hand }> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const find = (s: string) => {
    const o = gltf.scene.children.find((c) => c.name.replace(/[._]/g, "-") === `arm-${s}`);
    if (!o) throw new Error(`No arm ${s} in ${gltf.scene.children.map((c) => c.name).join(", ")}`);
    return o;
  };
  const r = find("R");
  const l = find("L");
  return { right: new Hand("R", r), left: new Hand("L", l) };
}
