import * as THREE from "three";

const known = new Map<THREE.ColorRepresentation, THREE.Color>();

/** A colour by its name. It is read only once: things that move ask for theirs again in every picture. Never change it. */
export function toneOf(name: THREE.ColorRepresentation): THREE.Color {
  if (name instanceof THREE.Color) return name;
  let c = known.get(name);
  if (!c) known.set(name, (c = new THREE.Color(name)));
  return c;
}
