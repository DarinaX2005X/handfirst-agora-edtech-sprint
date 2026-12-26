import * as THREE from "three";
import { bone } from "../bones";
import type { Person } from "../figure";
import { type Light, thingFor } from "../material";

/**
 * A mouth that can open: a gasp is one short breath with the mouth wide open, and whoever sees only a chest that
 * rises takes it for breathing. The dark of the mouth lies just under the lips and grows out between them.
 */
export function mouthOf(person: Person, light: Light): (open: number) => void {
  const dark = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), thingFor("#4A0F1C", "#2A0615", light));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 12, 32), thingFor("#B5525A", "#7C2B38", light));
  const mouth = new THREE.Group();
  mouth.add(dark, rim);
  dark.scale.set(1, 1, 0.42);
  const head = person.rest[bone("head")];
  mouth.position.set(0, 1.5055 - head.y, 0.1085 - head.z);
  mouth.rotation.x = 0.16;
  person.bones[bone("head")].add(mouth);
  mouth.visible = false;
  return (open) => {
    mouth.visible = open > 0.04;
    mouth.scale.set(0.009 + 0.0055 * open, 0.002 + 0.0165 * open, 0.0135);
  };
}
