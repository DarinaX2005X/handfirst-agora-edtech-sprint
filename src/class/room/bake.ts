import * as THREE from "three";
import { loadFigure, type FigureName } from "@/game/people/figures";
import { BONES } from "@/stage/bones";
import type { Person } from "@/stage/figure";
import { solve, type Pose } from "@/stage/pose";

type Solved = ReturnType<typeof solve>;

/**
 * A figure whose poses are worked out once. A whole class of people who push needs no skeletons then: the
 * graphics card only blends between surfaces that are already there.
 */
export async function bake(name: FigureName, level: number, poses: { up: Pose; down: Pose; rest: Pose }): Promise<THREE.BufferGeometry> {
  const figure = await loadFigure(name);
  const rest = BONES.map((_, i) => new THREE.Vector3().fromArray(figure.rest, i * 3));
  const { geometry, min, size } = figure.levels[level];
  const P = geometry.attributes.position.array as Uint16Array;
  const N = geometry.attributes.normal.array as Int8Array;
  const I = geometry.attributes.skinIndex.array as Uint8Array;
  const W = geometry.attributes.skinWeight.array as Uint8Array;
  const count = P.length / 4;
  const extra = new Float32Array(count * 2);
  for (let v = 0; v < count; v++) {
    extra[v * 2] = P[v * 4 + 3];
    extra[v * 2 + 1] = N[v * 4 + 3] / 127;
  }
  const out = new THREE.BufferGeometry();
  const skin = (solved: Solved, position: string, normal: string) => {
    const turn = solved.world.map((q) => new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)).elements);
    // Where each bone carries the origin, so that a point costs one product and one sum.
    const move = solved.world.map((q, i) => rest[i].clone().applyQuaternion(q).negate().add(solved.place[i]));
    const p = new Float32Array(count * 3);
    const n = new Int8Array(count * 4);
    for (let v = 0; v < count; v++) {
      const x = min.x + (P[v * 4] / 65535) * size;
      const y = min.y + (P[v * 4 + 1] / 65535) * size;
      const z = min.z + (P[v * 4 + 2] / 65535) * size;
      const nx = N[v * 4];
      const ny = N[v * 4 + 1];
      const nz = N[v * 4 + 2];
      let a = 0;
      let b = 0;
      let c = 0;
      let d = 0;
      let e = 0;
      let f = 0;
      for (let k = 0; k < 4; k++) {
        const w = W[v * 4 + k] / 255;
        if (!w) continue;
        const m = turn[I[v * 4 + k]];
        const o = move[I[v * 4 + k]];
        a += w * (m[0] * x + m[3] * y + m[6] * z + o.x);
        b += w * (m[1] * x + m[4] * y + m[7] * z + o.y);
        c += w * (m[2] * x + m[5] * y + m[8] * z + o.z);
        d += w * (m[0] * nx + m[3] * ny + m[6] * nz);
        e += w * (m[1] * nx + m[4] * ny + m[7] * nz);
        f += w * (m[2] * nx + m[5] * ny + m[8] * nz);
      }
      p.set([a, b, c], v * 3);
      const long = (Math.hypot(d, e, f) || 1) / 127;
      n.set([Math.round(d / long), Math.round(e / long), Math.round(f / long), 0], v * 4);
    }
    out.setAttribute(position, new THREE.BufferAttribute(p, 3));
    out.setAttribute(normal, new THREE.BufferAttribute(n, 4, true));
  };
  // The solver looks at nothing but the resting joints.
  const body = { rest } as unknown as Person;
  skin(solve(body, poses.up), "position", "normal");
  skin(solve(body, poses.down), "downAt", "downNormal");
  skin(solve(body, poses.rest), "restAt", "restNormal");
  out.setAttribute("extra", new THREE.BufferAttribute(extra, 2));
  out.setIndex(geometry.index);
  return out;
}
