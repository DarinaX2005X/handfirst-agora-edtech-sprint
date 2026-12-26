import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { thingFor, type Light } from "./material";

/** Things from the home and from the street, all drawn with the same lamp as the people. */

const box = (w: number, h: number, d: number, r: number, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);

/** A square cushion with pulled corners and a cord along the seam. It lies flat, its middle in the origin. */
export function cushion(light: Light, width = 0.44, height = 0.15, face = "#FFB13D", shade = "#D9642C", cord = "#B3173E") {
  const n = 40;
  const half = width / 2;
  const side = (sign: number) => {
    const g = new THREE.PlaneGeometry(2, 2, n, n);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const v = p.getY(i);
      // The sides are drawn in between the corners, as on a filled cover.
      const x = u * half * (1 - 0.1 * (1 - v * v) * u * u);
      const z = v * half * (1 - 0.1 * (1 - u * u) * v * v);
      const full = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.42);
      const wrinkle = 0.0035 * Math.sin((u * v) * 26) * (Math.abs(u * v)) * full;
      p.setXYZ(i, x, sign * ((height / 2) * full + wrinkle), z * -sign);
    }
    g.deleteAttribute("uv");
    const m = mergeVertices(g, 1e-5);
    m.computeVertexNormals();
    return m;
  };
  const cloth = thingFor(face, shade, light);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(side(1), cloth), new THREE.Mesh(side(-1), cloth));
  const line: THREE.Vector3[] = [];
  const m = 30;
  const rim = (u: number, v: number) =>
    new THREE.Vector3(u * half * (1 - 0.1 * (1 - v * v) * u * u), 0, v * half * (1 - 0.1 * (1 - u * u) * v * v));
  for (let i = 0; i < m; i++) line.push(rim(-1 + (2 * i) / m, -1));
  for (let i = 0; i < m; i++) line.push(rim(1, -1 + (2 * i) / m));
  for (let i = 0; i < m; i++) line.push(rim(1 - (2 * i) / m, 1));
  for (let i = 0; i < m; i++) line.push(rim(-1, 1 - (2 * i) / m));
  const seam = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, true, "catmullrom", 0.1), 160, 0.0062, 8, true);
  group.add(new THREE.Mesh(seam, thingFor(cord, "#6B0F2C", light)));
  return group;
}

/** A bath towel rolled up, with its edge showing at the ends. */
export function rolledTowel(light: Light, length = 0.32, radius = 0.062, face = "#BDF3E1", shade = "#4FA894", hem = "#FFF3E6", hemShade = "#8CCDBB") {
  const cloth = thingFor(face, shade, light);
  const group = new THREE.Group();
  const turns: THREE.Vector2[] = [];
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2 * 3.1;
    turns.push(new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(radius * (0.24 + 0.68 * (i / 90))));
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length - radius * 0.5, 6, 32).rotateZ(Math.PI / 2), cloth);
  body.scale.set(1, 0.94, 1);
  group.add(body);
  const edge = thingFor(hem, hemShade, light);
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3(turns.map((t) => new THREE.Vector3(s * (length / 2 + radius * 0.62), t.y, t.x)));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.0045, 6), edge));
  }
  for (const x of [-0.3, 0.3]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.004, 0.0035, 6, 40).rotateY(Math.PI / 2), edge);
    ring.position.x = x * length;
    group.add(ring);
  }
  return group;
}

/** A towel folded thick, in layers. */
export function foldedTowel(light: Light, w = 0.2, d = 0.16, stained = false) {
  const group = new THREE.Group();
  const cloth = thingFor("#FFF3E6", "#D9A9A0", light);
  const fold = thingFor("#BDF3E1", "#4FA894", light);
  for (let i = 0; i < 3; i++) {
    const layer = new THREE.Mesh(box(w - i * 0.004, 0.017, d - i * 0.004, 0.008), i === 1 ? fold : cloth);
    layer.position.y = i * 0.0145;
    layer.rotation.y = (i - 1) * 0.03;
    group.add(layer);
  }
  if (stained) {
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 28).rotateX(-Math.PI / 2).scale(1.3, 1, 0.9), new THREE.MeshBasicMaterial({ color: "#D92E4B" }));
    spot.position.set(0.045, 0.0385, 0.02);
    group.add(spot);
  }
  return group;
}

export function phone(light: Light, screen: THREE.Material) {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(box(0.082, 0.011, 0.165, 0.005), thingFor("#4B2A46", "#22101F", light)),
    new THREE.Mesh(new THREE.PlaneGeometry(0.073, 0.154).rotateX(-Math.PI / 2).translate(0, 0.0062, 0), screen),
  );
  return group;
}

/** The low plastic stool of every street kitchen. It stands on the origin. */
export function stool(light: Light) {
  const plastic = thingFor("#3FA9E0", "#1E5A9A", light, 0.4);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(box(0.29, 0.03, 0.29, 0.014).translate(0, 0.27, 0), plastic));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.275, 12).translate(0, 0.1375, 0), plastic);
    leg.position.set(sx * 0.128, 0, sz * 0.128);
    leg.rotation.set(sz * -0.08, 0, sx * 0.08);
    group.add(leg);
  }
  const bar = box(0.25, 0.03, 0.016, 0.007, 2);
  for (const [x, z, r] of [[0, 0.136, 0], [0, -0.136, 0], [0.136, 0, Math.PI / 2], [-0.136, 0, Math.PI / 2]]) {
    const b = new THREE.Mesh(bar, plastic);
    b.position.set(x, 0.11, z);
    b.rotation.y = r;
    group.add(b);
  }
  return group;
}

/** A wooden chair, its back towards negative x. It stands on the origin. */
export function chair(light: Light) {
  const wood = thingFor("#C9743F", "#7A3427", light);
  const group = new THREE.Group();
  const part = (w: number, h: number, d: number, x: number, y: number, z: number, lean = 0) => {
    const m = new THREE.Mesh(box(w, h, d, 0.009, 2), wood);
    m.position.set(x, y, z);
    m.rotation.z = lean;
    group.add(m);
  };
  part(0.42, 0.035, 0.42, 0, 0.44, 0);
  for (const z of [-0.18, 0.18]) {
    part(0.035, 0.44, 0.035, 0.18, 0.22, z);
    part(0.035, 0.44, 0.035, -0.18, 0.22, z);
    part(0.035, 0.5, 0.035, -0.215, 0.68, z, 0.12);
  }
  part(0.022, 0.09, 0.4, -0.238, 0.86, 0, 0.12);
  part(0.022, 0.06, 0.4, -0.215, 0.7, 0, 0.12);
  return group;
}

/** A defibrillator in its case, the lid standing open, with one button that is lit. */
export function defibrillator(light: Light) {
  const group = new THREE.Group();
  const shell = thingFor("#FFF3E6", "#D9A9A0", light);
  const dark = thingFor("#0C655D", "#06443F", light);
  group.add(new THREE.Mesh(box(0.26, 0.085, 0.24, 0.03).translate(0, 0.043, 0), dark));
  group.add(new THREE.Mesh(box(0.235, 0.02, 0.215, 0.009).translate(0, 0.085, 0), shell));
  const lid = new THREE.Mesh(box(0.26, 0.24, 0.035, 0.016).translate(0, 0.12, 0), dark);
  lid.position.set(0, 0.07, -0.115);
  lid.rotation.x = -0.28;
  group.add(lid);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.016, 28).translate(0, 0.1, 0), thingFor("#FFB13D", "#DB6A2A", light, 0.6));
  button.position.set(0.055, 0, 0.03);
  // A flash on the button that gives the shock, and a second, green one that only switches the machine on.
  const zig = new THREE.Shape([[0.006, 0.022], [-0.013, -0.003], [-0.002, -0.003], [-0.007, -0.022], [0.013, 0.004], [0.002, 0.004]].map(([x, y]) => new THREE.Vector2(x, y)));
  button.add(new THREE.Mesh(new THREE.ShapeGeometry(zig).rotateX(-Math.PI / 2).translate(0, 0.1092, 0), thingFor("#4A0F24", "#3A0A1E", light)));
  group.add(button);
  const power = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.014, 24).translate(0, 0.1, 0), thingFor("#39D098", "#14875E", light, 0.6));
  power.position.set(0.062, 0, -0.058);
  group.add(power);
  group.userData.power = power;
  group.add(new THREE.Mesh(box(0.09, 0.008, 0.06, 0.003, 2).translate(-0.05, 0.097, 0.03), thingFor("#15907F", "#0C655D", light)));
  group.userData.button = button;
  return group;
}

/** One pad of a defibrillator, or the sheet of paper that stands for it at home. */
export function pad(light: Light, paper = false) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(box(0.105, 0.006, 0.075, 0.003, 2), paper ? thingFor("#FFF9F2", "#E3BFB6", light) : thingFor("#FFF3E6", "#D9A9A0", light)));
  if (!paper) group.add(new THREE.Mesh(box(0.082, 0.004, 0.052, 0.0019, 2).translate(0, 0.0035, 0), thingFor("#A6F2D9", "#4FA894", light)));
  return group;
}

export function mandarin(light: Light, r: number, turn: number) {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20).scale(1, 0.9, 1), thingFor("#FFB13D", "#DB6A2A", light, 0.9)),
    new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.62, 14, 8).scale(1, 0.09, 0.42).translate(r * 0.5, r * 0.92, 0),
      thingFor("#39B083", "#136355", light),
    ),
  );
  group.rotation.set(turn * 0.7, turn * 2.1, turn);
  return group;
}

/** Gives every thing in a group the same dent under pressing hands. */
export function dent(group: THREE.Object3D, x: number, y: number, z: number, depth: number) {
  group.traverse((o) => {
    const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.dent;
    if (u) (u.value as THREE.Vector4).set(x, y, z, depth);
  });
}

/** The lit screen of a phone that has dialled a number. */
export function dialled(number: string) {
  const c = document.createElement("canvas");
  c.width = 146;
  c.height = 308;
  const p = c.getContext("2d")!;
  p.fillStyle = "#FFF1E4";
  p.fillRect(0, 0, 146, 308);
  p.fillStyle = "#4A0F24";
  p.textAlign = "center";
  p.font = "800 66px 'Phudu Variable', sans-serif";
  p.fillText(number, 73, 122);
  p.fillStyle = "#15907F";
  p.beginPath();
  p.roundRect(24, 236, 98, 44, 22);
  p.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
}
