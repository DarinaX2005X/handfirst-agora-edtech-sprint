import * as THREE from "three";
import { AIR_GLSL, type Air } from "./air";
import { LAYER } from "./layers";
import type { Mason } from "./mason";
import { noise } from "./noise";
import { paint } from "./paint";

const SWAY = /* glsl */ `
  vec3 swayed(vec3 p, float how) {
    if (how <= 0.0) return p;
    float t = time * 1.3 + dot(p.xz, vec2(0.7, 0.45));
    p.x += how * 0.11 * (sin(t) + 0.5 * sin(t * 2.7 + p.y * 3.0));
    p.z += how * 0.07 * sin(t * 0.8 + 1.3);
    return p;
  }
`;

const vertex = (instanced: boolean) => /* glsl */ `
  in vec3 position;
  in vec4 normal;
  in vec4 color;
  in vec4 kind;
  ${instanced ? "in vec4 row0; in vec4 row1; in vec4 row2; in vec4 tone;" : ""}
  uniform float time;
  ${SWAY}
  out vec3 vWorld;
  out vec3 vNormalW;
  out vec4 vColor;
  out float vAo;
  flat out vec4 vKind;
  vec3 toLinear(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
  void main() {
    vec3 c = toLinear(color.rgb);
    vec4 p = vec4(swayed(position, kind.z / 255.0), 1.0);
    vec3 n = normal.xyz;
    ${
      instanced
        ? `vWorld = vec3(dot(row0, p), dot(row1, p), dot(row2, p));
           vNormalW = vec3(dot(row0.xyz, n), dot(row1.xyz, n), dot(row2.xyz, n));
           // Parts painted in pure magenta take the colour of the single piece.
           if (color.r > 0.99 && color.b > 0.99 && color.g < 0.01) c = tone.rgb;`
        : `vWorld = (modelMatrix * p).xyz;
           vNormalW = mat3(modelMatrix) * n;`
    }
    vColor = vec4(c, color.a);
    vAo = normal.w;
    vKind = kind;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

/** Light, haze and colour of everything that is not a person or the ground. */
const LIT = /* glsl */ `
  vec3 litSurface(vec3 base, vec3 n, vec3 world, float ao, float gloss, float glow) {
    vec3 v = normalize(cameraPosition - world);
    float ndl = dot(n, keyDir);
    float key = crisp(0.08, ndl, 0.05);
    if (key > 0.0) key *= keyReaches(world, n);
    vec3 from;
    vec3 lamps = lampsAt(world, n, from);
    float side = dot(n, from);
    vec3 sky = mix(groundLight, skyLight, n.y * 0.5 + 0.5);
    vec3 col = base * sky * ao;
    col = mix(col, base * keyColor, key * ao);
    col += base * lamps * (smoothstep(-0.25, 0.5, side) * 0.8 + 0.2) * ao;
    if (gloss > 0.0) {
      float s = max(dot(n, normalize(from + v)), 0.0);
      float k = max(dot(n, normalize(keyDir + v)), 0.0);
      col += (lamps * crisp(0.955, s, 0.012) * 1.4 + keyColor * crisp(0.965, k, 0.01) * key) * gloss;
      float edge = 1.0 - max(dot(n, v), 0.0);
      col = mix(col, airOf(reflect(-v, n)) * 0.9, gloss * 0.45 * edge * edge * edge);
    }
    col += base * glow * 5.5;
    return col;
  }
`;

const fragment = /* glsl */ `
  in vec3 vWorld;
  in vec3 vNormalW;
  in vec4 vColor;
  in float vAo;
  flat in vec4 vKind;
  layout(location = 0) out vec4 color;
  uniform sampler2D spots;
  ${AIR_GLSL}
  ${LIT}
  float line(float x, float w) { float f = fwidth(x); float d = abs(fract(x - 0.5) - 0.5); return (1.0 - smoothstep(w, w + f * 1.2, d)) * (1.0 - smoothstep(0.25, 0.7, f)); }
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 base = vColor.rgb;
    int kind = int(vKind.x + 0.5);
    if (kind > 0) {
      vec3 a = abs(n);
      vec2 uv = a.y > 0.6 ? vWorld.xz : a.x > a.z ? vWorld.zy : vWorld.xy;
      float seed = vKind.w / 255.0;
      if (kind == 1) {
        float s = 1.0 / (0.12 + seed * 0.6);
        base *= 1.0 - 0.3 * max(line(uv.x * s, 0.025), line(uv.y * s, 0.025));
        base *= 0.93 + 0.12 * fract(sin(dot(floor(uv * s), vec2(12.98, 78.2))) * 43.7);
      } else if (kind == 2) {
        float u = uv.x * 13.0;
        base *= 1.0 + 0.24 * (1.0 - smoothstep(0.2, 0.6, fwidth(u))) * sin(u * 6.2832);
      } else if (kind == 3) {
        float u = uv.y * 11.0;
        base *= 1.0 - 0.34 * (1.0 - smoothstep(0.2, 0.6, fwidth(u))) * smoothstep(0.62, 0.7, fract(u));
      } else if (kind == 4) {
        float u = uv.x * 6.5;
        base *= 1.0 - 0.35 * line(u, 0.03);
        base *= 0.86 + 0.24 * texture(spots, vec2(floor(u) * 0.137 + uv.x * 0.6, uv.y * 0.11)).b;
      } else if (kind == 5) {
        vec4 s = texture(spots, uv * vec2(0.09, 0.06) + seed);
        float run = texture(spots, vec2(uv.x * 0.35 + seed, uv.y * 0.02)).b;
        base *= 0.8 + 0.3 * smoothstep(0.35, 0.6, s.g * 0.6 + s.b * 0.4);
        base *= 1.0 - 0.2 * smoothstep(0.55, 0.75, run);
      } else if (kind == 6) {
        float s = texture(spots, vWorld.xz * 0.9 + vWorld.y * 0.7).b;
        base *= 0.62 + 0.75 * smoothstep(0.4, 0.56, s);
      } else if (kind == 8) {
        vec2 b = uv * vec2(4.4, 12.0);
        b.x += step(1.0, mod(floor(b.y), 2.0)) * 0.5;
        base *= 1.0 - 0.32 * max(line(b.x, 0.03), line(b.y, 0.07));
        base *= 0.86 + 0.22 * fract(sin(dot(floor(b), vec2(12.98, 78.2))) * 43.7);
      } else if (kind == 12) {
        // Glazed tiles: a figure in the colour of the house on a pale ground, and from afar their mixture.
        vec2 t = uv / 0.3;
        vec2 q = abs(fract(t) - 0.5);
        float f = fwidth(t.x) + fwidth(t.y);
        float soft = 1.0 - smoothstep(0.1, 0.45, f);
        float e = f * 0.6 + 0.004;
        int which = int(seed * 4.0);
        float ink;
        if (which == 0) {
          ink = max(1.0 - smoothstep(0.05, 0.05 + e, abs(q.x + q.y - 0.5)), 1.0 - smoothstep(0.13, 0.13 + e, length(q)));
          ink = max(ink, 1.0 - smoothstep(0.1, 0.1 + e, length(q - 0.5)));
        } else if (which == 1) {
          float ring = length(q - 0.5);
          ink = max(1.0 - smoothstep(0.045, 0.045 + e, abs(ring - 0.36)), 1.0 - smoothstep(0.04, 0.04 + e, abs(q.x - q.y)) * step(0.22, ring));
          ink = max(ink, 1.0 - smoothstep(0.075, 0.075 + e, length(q)));
        } else if (which == 2) {
          vec2 c = vec2(max(q.x, q.y), min(q.x, q.y));
          float petal = max(length(c - vec2(0.2, 0.24)), length(c - vec2(0.2, -0.24)));
          ink = max(1.0 - smoothstep(0.28, 0.28 + e, petal), 1.0 - smoothstep(0.12, 0.12 + e, length(q - 0.5)));
        } else {
          ink = step(0.5, fract((floor(t.x * 2.0) + floor(t.y * 2.0)) * 0.5));
          ink = max(ink * 0.85, 1.0 - smoothstep(0.09, 0.09 + e, length(q)));
        }
        vec3 pale = vec3(0.86, 0.84, 0.79);
        float share = which == 3 ? 0.5 : 0.34;
        base = mix(pale, base, mix(share, ink * 0.92, soft));
        base *= 1.0 - 0.22 * max(line(t.x, 0.012), line(t.y, 0.012));
        base *= 0.93 + 0.12 * fract(sin(dot(floor(t), vec2(12.98, 78.2))) * 43.7);
      } else if (kind == 13) {
        // Clay, laid in rows that run down the roof.
        float u = vWorld.x * 4.6;
        float row = floor(vWorld.z * 2.6);
        float near2 = 1.0 - smoothstep(0.25, 0.7, fwidth(u));
        base *= 1.0 - 0.34 * near2 * smoothstep(0.28, 0.5, abs(fract(u) - 0.5));
        base *= 1.0 - 0.2 * near2 * smoothstep(0.86, 0.94, fract(vWorld.z * 2.6));
        base *= 0.84 + 0.26 * fract(sin(dot(vec2(floor(u), row), vec2(12.98, 78.2))) * 43.7);
      } else if (kind == 10) {
        base *= 0.92 + 0.12 * sin(uv.x * 34.0 + sin(uv.y * 9.0) * 1.4);
      }
    }
    vec3 col = litSurface(base, n, vWorld, vAo, vKind.y / 255.0, vColor.a);
    color = vec4(drained(throughAir(col, vWorld), 0.0), 1.0);
  }
`;

const shadowVertex = (instanced: boolean) => /* glsl */ `
  in vec3 position;
  in vec4 kind;
  ${instanced ? "in vec4 row0; in vec4 row1; in vec4 row2;" : ""}
  uniform float time;
  ${SWAY}
  void main() {
    vec4 p = vec4(swayed(position, kind.z / 255.0), 1.0);
    vec3 w = ${instanced ? "vec3(dot(row0, p), dot(row1, p), dot(row2, p))" : "(modelMatrix * p).xyz"};
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;

type Shown = { shadow?: boolean; mirror?: boolean };

/** The materials of a place: for its solid parts, for repeated things, and for their shadows. */
export class WorldPaint {
  readonly solid: THREE.Material;
  readonly many: THREE.Material;
  private readonly solidShadow: THREE.Material;
  private readonly manyShadow: THREE.Material;

  constructor(air: Air) {
    const uniforms = { ...air.uniforms, spots: { value: noise() } };
    this.solid = paint({ vertex: vertex(false), fragment, uniforms });
    this.many = paint({ vertex: vertex(true), fragment, uniforms });
    this.solidShadow = paint({ vertex: shadowVertex(false), fragment: "void main() {}", uniforms: air.uniforms, side: THREE.DoubleSide, colorWrite: false });
    this.manyShadow = paint({ vertex: shadowVertex(true), fragment: "void main() {}", uniforms: air.uniforms, side: THREE.DoubleSide, colorWrite: false });
  }

  /** Puts what a mason has built into the scene. */
  place(to: THREE.Object3D, from: Mason, { shadow = false, mirror = false }: Shown = {}) {
    const geometry = from.geometry();
    const mesh = new THREE.Mesh(geometry, this.solid);
    if (mirror) mesh.layers.enable(LAYER.mirror);
    to.add(mesh);
    if (shadow) {
      const dark = new THREE.Mesh(geometry, this.solidShadow);
      dark.layers.set(LAYER.shadow);
      mesh.add(dark);
    }
    return mesh;
  }

  /** The same thing many times, each with its own place and colour. */
  herd(to: THREE.Object3D, from: Mason, most: number, { shadow = false, mirror = false }: Shown = {}) {
    const solid = from.geometry();
    const g = new THREE.InstancedBufferGeometry();
    for (const n of ["position", "normal", "color", "kind"]) g.setAttribute(n, solid.getAttribute(n));
    g.setIndex(solid.getIndex());
    const rows = [0, 1, 2].map(() => new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4));
    const tone = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    rows.forEach((r, i) => {
      r.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(`row${i}`, r);
    });
    tone.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("tone", tone);
    g.instanceCount = 0;
    const meshes = [new THREE.Mesh(g, this.many)];
    if (mirror) meshes[0].layers.enable(LAYER.mirror);
    if (shadow) {
      const dark = new THREE.Mesh(g, this.manyShadow);
      dark.layers.set(LAYER.shadow);
      meshes.push(dark);
    }
    for (const m of meshes) {
      m.frustumCulled = false;
      to.add(m);
    }
    return new Herd(g, rows, tone, meshes);
  }
}

export class Herd {
  private readonly shade = new THREE.Color();
  constructor(
    private readonly g: THREE.InstancedBufferGeometry,
    private readonly rows: THREE.InstancedBufferAttribute[],
    private readonly tone: THREE.InstancedBufferAttribute,
    private readonly meshes: THREE.Mesh[],
  ) {}

  begin() {
    this.g.instanceCount = 0;
  }

  add(m: THREE.Matrix4, color?: THREE.ColorRepresentation) {
    const i = this.g.instanceCount++;
    const e = m.elements;
    for (let r = 0; r < 3; r++) this.rows[r].setXYZW(i, e[r], e[r + 4], e[r + 8], e[r + 12]);
    if (color) {
      this.shade.set(color);
      this.tone.setXYZW(i, this.shade.r, this.shade.g, this.shade.b, 1);
    }
  }

  end() {
    for (const m of this.meshes) m.visible = this.g.instanceCount > 0;
    if (!this.g.instanceCount) return;
    for (const r of this.rows) r.needsUpdate = true;
    this.tone.needsUpdate = true;
  }
}

/** Painted signs, posters and screens: one picture for all of them. */
export function signPaint(air: Air, map: THREE.Texture) {
  return paint({
    vertex: /* glsl */ `
      in vec3 position;
      in vec3 normal;
      in vec2 uv;
      in float glow;
      out vec3 vWorld;
      out vec3 vNormalW;
      out vec2 vUv;
      out float vGlow;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        vNormalW = mat3(modelMatrix) * normal;
        vUv = uv;
        vGlow = glow;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragment: /* glsl */ `
      in vec3 vWorld;
      in vec3 vNormalW;
      in vec2 vUv;
      in float vGlow;
      layout(location = 0) out vec4 color;
      uniform sampler2D map;
      ${AIR_GLSL}
      ${LIT}
      void main() {
        vec4 t = texture(map, vUv);
        if (t.a < 0.4) discard;
        vec3 col = litSurface(t.rgb, normalize(vNormalW), vWorld, 1.0, 0.0, 0.0);
        col += t.rgb * vGlow;
        color = vec4(drained(throughAir(col, vWorld), 0.0), 1.0);
      }`,
    uniforms: { ...air.uniforms, map: { value: map } },
  });
}
