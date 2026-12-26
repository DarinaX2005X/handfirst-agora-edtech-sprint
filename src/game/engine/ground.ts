import * as THREE from "three";
import { AIR_GLSL, type Air } from "./air";
import { noise } from "./noise";
import { paint } from "./paint";

export type Floor = {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  kind: "pavement" | "road" | "concrete" | "cobbles";
};

export type Paving = {
  /** Flowered tiles, or small black and white stones laid in waves. */
  pattern: "flowers" | "waves";
  tile: { deep: string; mid: string; high: string; hot: string; dark: string };
  road: string;
  concrete: string;
  paintLine: string;
  /** How wet the ground is before any rain, 0 to 1. */
  wet: number;
};

const KIND = { pavement: 0, road: 1, concrete: 2, cobbles: 3 };

/** Pavement with flowered tiles, the road and its wet patches, in which the lights of the street stand on their heads. */
export function groundOf(air: Air, floors: Floor[], paving: Paving, marks: string, mirror: { map: { value: THREE.Texture | null }; matrix: { value: THREE.Matrix4 }; on: { value: number } }) {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const kind: number[] = [];
  const index: number[] = [];
  for (const f of floors) {
    const i = pos.length / 3;
    pos.push(f.x0, f.y, f.z0, f.x0, f.y, f.z1, f.x1, f.y, f.z1, f.x1, f.y, f.z0);
    for (let k = 0; k < 4; k++) kind.push(KIND[f.kind]);
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("kind", new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(index);
  const color = (c: string) => ({ value: new THREE.Color(c) });
  const material = paint({
    vertex: /* glsl */ `
      in vec3 position;
      in float kind;
      uniform mat4 mirrorMatrix;
      out vec3 vWorld;
      out vec4 vMirror;
      flat out int vKind;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vMirror = mirrorMatrix * w;
        vKind = int(kind + 0.5);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragment: /* glsl */ `
      in vec3 vWorld;
      in vec4 vMirror;
      flat in int vKind;
      layout(location = 0) out vec4 color;
      uniform sampler2D spots;
      uniform sampler2D mirror;
      uniform vec3 deep, mid, high, hot, dark, road, concrete, paintLine;
      uniform float wet;
      uniform float waves;
      uniform float mirrored;
      uniform vec4 rings[4];
      ${AIR_GLSL}
      float fill(float d) { float w = fwidth(d) * 0.75; return 1.0 - smoothstep(-w, w, d); }
      vec3 marked(vec3 col, vec2 p, float worn) {
        float m = 0.0;
        ${marks}
        return mix(col, paintLine, m * worn);
      }
      void main() {
        vec3 to = cameraPosition - vWorld;
        float far = length(to);
        vec3 v = to / far;
        vec2 p = vWorld.xz;
        vec4 big = texture(spots, p * 0.045);
        vec4 fine = texture(spots, p * 0.37);
        vec3 col;
        vec3 awake = vec3(0.0);
        float puddle = smoothstep(0.52, 0.62, big.g * 0.55 + big.b * 0.45 + (wet - 0.5) * 0.35 + rain * 0.22) * smoothstep(0.0, 0.12, wet + rain);
        float damp = clamp(wet * 0.75 + rain * 0.5 + puddle, 0.0, 1.0);
        if (vKind == 0 && waves > 0.5) {
          // Small stones, set by hand into waves that run along the street.
          vec2 t = p / 0.075;
          t += (texture(spots, p * 0.9).rg - 0.5) * 0.7;
          t.x += step(1.0, mod(floor(t.y), 2.0)) * 0.5;
          vec2 id = floor(t);
          vec2 centre = (id + 0.5) * 0.075;
          float soft = 1.0 - smoothstep(0.12, 0.5, fwidth(t.x) + fwidth(t.y));
          vec2 w = mix(p, centre, soft);
          float run = w.y / 0.92 + 0.2 * sin(w.x * 2.05) + 0.045 * sin(w.x * 6.2 + 1.0);
          float d = abs(fract(run) - 0.5) - 0.17;
          float black = mix(1.0 - smoothstep(-0.02, 0.02, d), fill(d), soft);
          float one = fract(sin(dot(id, vec2(12.98, 78.2))) * 43.7);
          col = mix(mix(mid, high, one), deep * (0.8 + 0.5 * one), black);
          float gap = 1.0 - fill(max(abs(fract(t.x) - 0.5), abs(fract(t.y) - 0.5)) - 0.43);
          col = mix(col, dark * (1.0 - 0.45 * black), gap * 0.55 * soft);
          col *= 0.93 + 0.12 * big.b;
          float light = 0.0;
          for (int i = 0; i < 4; i++) {
            float far2 = distance(centre, rings[i].xy);
            float front = rings[i].z * 2.6 - far2;
            light += rings[i].w * smoothstep(0.0, 0.14, front) * exp(-max(front, 0.0) * 2.8) * exp(-far2 * 0.6);
          }
          // By day a wave does not shine: it colours the stones.
          col = mix(col, hot, clamp(light * (0.45 + 0.75 * black), 0.0, 0.92));
        } else if (vKind == 0) {
          const float size = 0.3;
          vec2 t = p / size;
          vec2 id = floor(t);
          vec2 q = abs(fract(t) - 0.5);
          vec2 c = vec2(max(q.x, q.y), min(q.x, q.y));
          float petal = fill(max(length(c - vec2(0.21, 0.23)), length(c - vec2(0.21, -0.23))) - 0.29);
          float corner = length(q - 0.5);
          float ring = fill(abs(corner - 0.235) - 0.035);
          float bead = max(fill(length(q) - 0.055), fill(corner - 0.12));
          float gap = fill(0.492 - max(q.x, q.y));
          float soft = 1.0 - smoothstep(0.12, 0.5, fwidth(t.x) + fwidth(t.y));
          float figure = max(petal, max(ring, bead));
          col = mix(deep, mid, mix(0.34, max(petal, ring), soft));
          col = mix(col, high, bead * soft);
          col *= 0.84 + 0.2 * fract(sin(dot(id, vec2(12.98, 78.2))) * 43.7);
          col = mix(col, dark, gap * 0.8 * soft);
          // Every tile answers as a whole when the wave of a push reaches it.
          vec2 centre = (id + 0.5) * size;
          float light = 0.0;
          for (int i = 0; i < 4; i++) {
            float d = distance(centre, rings[i].xy);
            float front = rings[i].z * 2.6 - d;
            light += rings[i].w * smoothstep(0.0, 0.14, front) * exp(-max(front, 0.0) * 2.8) * exp(-d * 0.6);
          }
          awake = mix(mid * 0.6, hot, figure) * light * (1.0 - gap * 0.7);
        } else if (vKind == 3) {
          vec2 t = p / vec2(0.21, 0.14);
          t.x += step(1.0, mod(floor(t.y), 2.0)) * 0.5 + (fine.a - 0.5) * 0.12;
          float soft = 1.0 - smoothstep(0.12, 0.5, fwidth(t.x) + fwidth(t.y));
          float one = fract(sin(dot(floor(t), vec2(12.98, 78.2))) * 43.7);
          col = road * (0.8 + 0.34 * mix(0.5, one, soft)) * (0.9 + 0.18 * big.b);
          float gap = 1.0 - fill(max(abs(fract(t.x) - 0.5) - 0.44, abs(fract(t.y) - 0.5) - 0.42));
          col *= 1.0 - 0.42 * gap * soft;
          col = marked(col, p, 1.0);
        } else if (vKind == 1) {
          col = road * (0.8 + 0.34 * fine.a) * (0.86 + 0.24 * big.b);
          col = marked(col, p, smoothstep(0.3, 0.5, fine.b * 0.6 + big.b * 0.4) * 0.8);
        } else {
          col = concrete * (0.78 + 0.3 * fine.b) * (0.9 + 0.2 * big.b);
          vec2 s = abs(fract(p / 1.6) - 0.5);
          col *= 1.0 - 0.3 * fill(0.494 - max(s.x, s.y));
        }
        col *= 1.0 - 0.32 * damp;

        vec3 n = vec3(0.0, 1.0, 0.0);
        float key = keyReaches(vWorld, n);
        vec3 from;
        vec3 lamps = lampsAt(vWorld, n, from);
        vec3 lit = col * mix(skyLight, keyColor, key * min(1.0, keyDir.y * 1.5));
        lit += col * lamps * (0.35 + 0.65 * smoothstep(0.0, 0.5, from.y));

        // The street upside down: sharp in the puddles, drawn out and broken on damp stone.
        vec2 ripple = vec2(texture(spots, p * 0.9 + time * 0.02).b, texture(spots, p * 0.9 - time * 0.023 + 0.4).b) - 0.5;
        if (rain > 0.01) {
          vec2 cell = floor(p * 5.0);
          float h = fract(sin(dot(cell, vec2(41.3, 289.1))) * 9173.1);
          float age = fract(time * 1.7 + h);
          float d = length(fract(p * 5.0) - 0.5 - (vec2(h, fract(h * 7.3)) - 0.5) * 0.5);
          ripple += sin((d - age * 0.5) * 60.0) * exp(-abs(d - age * 0.5) * 26.0) * (1.0 - age) * rain * 0.9;
        }
        vec2 uv = vMirror.xy / vMirror.w;
        float rough = mix(1.0, 0.12, puddle);
        uv += ripple * vec2(0.012, 0.05) * (0.35 + rough) + (fine.ba - 0.5) * vec2(0.006, 0.035) * rough;
        vec3 seen = vec3(0.0);
        float reach = 0.055 * rough / (0.4 + far * 0.12);
        for (int i = 0; i < 4; i++) seen += texture(mirror, uv + vec2(0.0, (float(i) - 1.2) * reach)).rgb;
        seen = mix(airOf(reflect(-v, n)), seen * 0.25, mirrored);
        float edge = 1.0 - max(v.y, 0.0);
        float sheen = mix(0.05, 0.92, edge * edge * edge) * mix(0.28, 1.0, puddle) * damp;
        vec3 res = mix(lit, seen, clamp(sheen, 0.0, 0.94));
        res += awake;
        color = vec4(drained(throughAir(res, vWorld), 0.0), 1.0);
      }`,
    uniforms: {
      ...air.uniforms,
      spots: { value: noise() },
      mirror: mirror.map,
      mirrorMatrix: mirror.matrix,
      mirrored: mirror.on,
      deep: color(paving.tile.deep),
      mid: color(paving.tile.mid),
      high: color(paving.tile.high),
      hot: color(paving.tile.hot),
      dark: color(paving.tile.dark),
      road: color(paving.road),
      concrete: color(paving.concrete),
      paintLine: color(paving.paintLine),
      wet: { value: paving.wet },
      waves: { value: paving.pattern === "waves" ? 1 : 0 },
    },
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = 5;
  return mesh;
}
