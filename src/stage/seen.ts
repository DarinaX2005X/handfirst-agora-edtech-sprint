import * as THREE from "three";

/**
 * Tells whether the learner can see a point of a picture: it lies inside the picture, and nothing stands in front of
 * it. Everything of a scene is drawn into a small map of distances, by the processor alone, so it works without a
 * browser. Used by the tests of the lessons.
 */
export type Sight = { seen: boolean; x: number; y: number; free: number; by: string };

/** What takes no part: the floor and the wall lie behind everything, and marks are see-through. */
const real = (o: THREE.Object3D): o is THREE.Mesh => {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o.userData.ground) return false;
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  return !(m as THREE.Material).transparent;
};

/** Where the surface of a mesh is in the room, with its bones as they are now. */
export function surface(mesh: THREE.Mesh): Float32Array {
  const p = mesh.geometry.attributes.position;
  const out = new Float32Array(p.count * 3);
  if (!(mesh instanceof THREE.SkinnedMesh)) {
    const e = mesh.matrixWorld.elements;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      for (let a = 0; a < 3; a++) out[i * 3 + a] = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a];
    }
    return out;
  }
  const bones = mesh.skeleton.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix).elements);
  const index = mesh.geometry.attributes.skinIndex;
  const weight = mesh.geometry.attributes.skinWeight;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (let k = 0; k < 4; k++) {
      const w = weight.getComponent(i, k);
      if (!w) continue;
      const e = bones[index.getComponent(i, k)];
      for (let a = 0; a < 3; a++) out[i * 3 + a] += w * (e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a]);
    }
  }
  return out;
}

export type Body = { name: string; at: Float32Array; index: ArrayLike<number> };

/** Every solid thing of a scene as it stands now. */
export function bodies(scene: THREE.Scene, name: (o: THREE.Object3D) => string = (o) => o.name): Body[] {
  scene.updateMatrixWorld(true);
  const all: Body[] = [];
  scene.traverse((o) => {
    if (!real(o)) return;
    const { index, attributes } = o.geometry;
    all.push({ name: name(o), at: surface(o), index: index?.array ?? Uint32Array.from({ length: attributes.position.count }, (_, i) => i) });
  });
  return all;
}

export class Eye {
  private readonly far: Float32Array;
  private readonly who: Uint8Array;
  private readonly see = new THREE.Matrix4();

  constructor(
    private readonly all: Body[],
    private readonly camera: THREE.PerspectiveCamera,
    readonly w: number,
    readonly h: number,
  ) {
    this.far = new Float32Array(w * h).fill(1e9);
    this.who = new Uint8Array(w * h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    this.see.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    all.forEach((b, i) => this.draw(b, i));
  }

  private draw({ at, index }: Body, id: number) {
    const { w, h, far, who } = this;
    const e = this.see.elements;
    const n = at.length / 3;
    const s = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = at[i * 3], y = at[i * 3 + 1], z = at[i * 3 + 2];
      const d = e[3] * x + e[7] * y + e[11] * z + e[15];
      s[i * 3] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / d + 1) * 0.5 * w;
      s[i * 3 + 1] = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / d) * 0.5 * h;
      s[i * 3 + 2] = d;
    }
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
      if (s[a + 2] < 0.05 || s[b + 2] < 0.05 || s[c + 2] < 0.05) continue;
      const x0 = s[a], y0 = s[a + 1], x1 = s[b], y1 = s[b + 1], x2 = s[c], y2 = s[c + 1];
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(area) < 1e-9) continue;
      const left = Math.max(0, Math.floor(Math.min(x0, x1, x2))), right = Math.min(w - 1, Math.ceil(Math.max(x0, x1, x2)));
      const up = Math.max(0, Math.floor(Math.min(y0, y1, y2))), low = Math.min(h - 1, Math.ceil(Math.max(y0, y1, y2)));
      for (let y = up; y <= low; y++)
        for (let x = left; x <= right; x++) {
          const px = x + 0.5, py = y + 0.5;
          const u = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area;
          const v = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area;
          const r = 1 - u - v;
          if (u < 0 || v < 0 || r < 0) continue;
          const d = u * s[a + 2] + v * s[b + 2] + r * s[c + 2];
          if (d < far[y * w + x]) {
            far[y * w + x] = d;
            who[y * w + x] = id;
          }
        }
    }
  }

  /**
   * `slack` is how much may lie before the point: the thickness of the hand that lies on it, for example.
   * `edge` are the pixels at the borders that something else covers.
   */
  look(point: THREE.Vector3, slack = 0.03, edge: { left?: number; bottom?: number; all?: number } = {}, wide = 0.02): Sight {
    const p = point.clone().applyMatrix4(this.see);
    const x = (p.x + 1) * 0.5 * this.w;
    const y = (1 - p.y) * 0.5 * this.h;
    const rim = edge.all ?? 0;
    if (x < rim + (edge.left ?? 0) || x > this.w - rim || y < rim || y > this.h - rim - (edge.bottom ?? 0)) return { seen: false, x, y, free: 0, by: "the edge" };
    const d = point.clone().applyMatrix4(this.camera.matrixWorldInverse).z * -1;
    // It is seen when most of a small disc around it is free: a gap between two fingers is not enough.
    const r = (wide / d) * (this.h / 2 / Math.tan((this.camera.fov * Math.PI) / 360));
    const hides = new Map<number, number>();
    let free = 0;
    for (let i = 0; i < 17; i++) {
      const [far, turn] = i === 0 ? [0, 0] : [i < 9 ? 0.55 : 1, (i * Math.PI) / 4 + (i < 9 ? 0 : 0.39)];
      const px = Math.min(this.w - 1, Math.max(0, Math.floor(x + Math.cos(turn) * r * far)));
      const py = Math.min(this.h - 1, Math.max(0, Math.floor(y + Math.sin(turn) * r * far)));
      const at = py * this.w + px;
      if (this.far[at] > d - slack) free++;
      else hides.set(this.who[at], (hides.get(this.who[at]) ?? 0) + 1);
    }
    const seen = free >= 11;
    const most = [...hides].sort((a, b) => b[1] - a[1])[0];
    return { seen, x, y, free: free / 17, by: seen ? "" : this.all[most[0]].name };
  }
}
