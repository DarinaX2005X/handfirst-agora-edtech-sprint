import * as THREE from "three";
import { bone } from "../bones";
import type { Person } from "../figure";
import type { Light } from "../material";
import { dialled, phone } from "../props";

/** A phone that lies in somebody's palm along the fingers, the screen towards the face. */
export function inHand(person: Person, hand: "handL" | "handR", light: Light, number = "115"): THREE.Group {
  const side = hand === "handL" ? 1 : -1;
  const one = phone(light, dialled(number));
  const along = new THREE.Vector3(side * Math.SQRT1_2, -Math.SQRT1_2, 0);
  const palm = new THREE.Vector3(-side * Math.SQRT1_2, -Math.SQRT1_2, 0);
  one.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, side), palm, along));
  one.position.copy(along).multiplyScalar(0.1).addScaledVector(palm, 0.026);
  one.traverse((o) => o.layers.enable(1));
  person.bones[bone(hand)].add(one);
  return one;
}
