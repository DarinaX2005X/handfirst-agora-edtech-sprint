import * as THREE from "three";
import { Mason } from "../engine/mason";
import type { Herd, WorldPaint } from "../engine/world";
import * as things from "../places/things";
import type { Actor } from "./actor";
import type { Crowd } from "./crowd";
import { BONE } from "./rig";

const KINDS = {
  helmet: { make: things.helmet, bone: "head" },
  palmHat: { make: things.palmHat, bone: "head" },
  cap: { make: things.cap, bone: "head" },
  glasses: { make: things.glasses, bone: "head" },
  backpack: { make: things.backpack, bone: "chest" },
  baskets: { make: things.shoulderBaskets, bone: "chest" },
  fruitCrate: { make: things.fruitCrate, bone: "chest" },
  phone: { make: things.phone, bone: "handR" },
} as const;
export type Worn = keyof typeof KINDS;

/** Hats, glasses, bags and phones. They go with a bone of whoever wears them. */
export class Wardrobe {
  private readonly herds = {} as Record<Worn, Herd>;
  private readonly m = new THREE.Matrix4();
  private readonly inHand = new Map<string, THREE.Matrix4>();

  constructor(to: THREE.Object3D, paint: WorldPaint) {
    for (const k of Object.keys(KINDS) as Worn[]) {
      const m = new Mason(2048);
      KINDS[k].make(m);
      this.herds[k] = paint.herd(to, m, 20, { shadow: true, mirror: true });
    }
  }

  /** Where a phone lies in the right hand of a resting body, with the screen away from the palm. */
  private palm(a: Actor) {
    let m = this.inHand.get(a.figure.name);
    if (!m) {
      const r = a.figure.rest, i = BONE.handR * 3;
      const f = new THREE.Vector3(-Math.SQRT1_2, -Math.SQRT1_2, 0);
      const p = new THREE.Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0);
      const x = new THREE.Vector3().crossVectors(f, p);
      m = new THREE.Matrix4().makeBasis(x, f, p);
      m.setPosition(new THREE.Vector3(r[i], r[i + 1], r[i + 2]).addScaledVector(f, 0.03).addScaledVector(p, 0.026));
      this.inHand.set(a.figure.name, m);
    }
    return m;
  }

  begin() {
    for (const h of Object.values(this.herds)) h.begin();
  }

  wear(crowd: Crowd, a: Actor, what: Worn, color?: string) {
    if (!a.visible) return;
    crowd.matrix(a.row, BONE[KINDS[what].bone], this.m);
    if (what === "phone") this.m.multiply(this.palm(a));
    this.herds[what].add(this.m, color);
  }

  /** The same thing lying somewhere on its own. */
  lay(what: Worn, m: THREE.Matrix4, color?: string) {
    this.herds[what].add(m, color);
  }

  end() {
    for (const h of Object.values(this.herds)) h.end();
  }
}
