import * as THREE from "three";
import { bone } from "@/stage/bones";
import { AIR_GLSL, type Air } from "../engine/air";
import { LAYER } from "../engine/layers";
import { paint } from "../engine/paint";
import type { Figure, FigureName } from "./figures";
import { MATERIAL_ORDER, PRINTS, type Look } from "./look";
import { BONE_COUNT, writeBones, type Root, type Stance } from "./rig";

/** The numbers of the face: every one rests at 0. */
export type Face = {
  /** Mouth from closed to wide open. */
  jaw: number;
  blink: number;
  raise: number;
  worry: number;
  gazeX: number;
  gazeY: number;
  smile: number;
  /** How far the blood has left the skin. */
  pale: number;
};
export const face = (): Face => ({ jaw: 0.1, blink: 0, raise: 0, worry: 0, gazeX: 0, gazeY: 0, smile: 0, pale: 0 });

const MOST = 40;
const COLORS = BONE_COUNT * 3;
const FACE = COLORS + MATERIAL_ORDER.length * 2;
const WIDTH = FACE + 6;

const PULL = /* glsl */ `
  in vec4 position;
  in vec4 normal;
  in vec4 skinIndex;
  in vec4 skinWeight;
  in float who;
  uniform highp sampler2D people;
  uniform vec3 least;
  uniform float span;
  #define COLORS ${COLORS}
  #define FACE ${FACE}
  vec4 person(int x) { return texelFetch(people, ivec2(x, int(who + 0.5)), 0); }
  void bones(out vec4 a, out vec4 b, out vec4 c) {
    a = vec4(0.0); b = vec4(0.0); c = vec4(0.0);
    for (int i = 0; i < BONES; i++) {
      float w = skinWeight[i];
      if (w <= 0.0) continue;
      int k = int(skinIndex[i] + 0.5) * 3;
      a += person(k) * w; b += person(k + 1) * w; c += person(k + 2) * w;
    }
  }
`;

const vertex = /* glsl */ `
  ${PULL}
  out vec3 vWorld;
  out vec3 vNormalW;
  out vec3 vRest;
  out float vShade;
  flat out vec3 vLit;
  flat out vec3 vDark;
  flat out int vMat;
  flat out vec4 vFace0;
  flat out vec4 vFace1;
  flat out vec4 vPrint;
  flat out vec4 vState;
  flat out vec3 vSkinLit;
  flat out vec3 vSkinDark;
  flat out float vStain;

  void main() {
    int mat = int(position.w * 65535.0 + 0.5);
    vec3 p = least + position.xyz * span;
    vRest = p;
    vec4 f0 = person(FACE);
    vec4 f1 = person(FACE + 1);
    #ifdef NEAR
      if (p.y > 1.43 && p.z > 0.0) {
        const float mouth = 1.5088;
        float x = abs(p.x);
        if (mat == 3) {
          // Lashes follow the lid; brows lift and draw together.
          if (p.z > 0.06 && x > 0.008 && x < 0.062) {
            if (p.y < 1.597) p.y -= f0.y * 0.0165;
            else if (p.y < 1.6225) p.y += f0.z * 0.008 + f0.w * (0.034 - x) * 0.3 - max(-f0.w, 0.0) * 0.004;
          }
        } else if (mat == 7) {
          vec2 c = vec2(sign(p.x) * 0.03447, 1.57492);
          p.xy += vec2(f1.x * 0.0062, f1.y * 0.0036);
          vec2 e = (p.xy - c) / vec2(0.01865, 0.01526);
          p.z = 0.0894 + 0.01795 * sqrt(max(0.0, 1.0 - dot(e, e)));
        } else if (mat != 6 || p.y < 1.54) {
          float front = smoothstep(-0.005, 0.05, p.z);
          float low = smoothstep(mouth + 0.001, mouth - 0.007, p.y) * smoothstep(1.41, 1.475, p.y) * front;
          float up = smoothstep(mouth - 0.002, mouth + 0.003, p.y) * smoothstep(mouth + 0.02, mouth + 0.008, p.y) * front;
          if (mat != 6) p.y += low * mix(0.0092, -0.016, f0.x) - up * 0.0032 * (1.0 - f0.x);
          float corner = smoothstep(0.007, 0.024, x) * smoothstep(0.034, 0.024, x) * smoothstep(0.016, 0.0, abs(p.y - mouth)) * smoothstep(0.05, 0.07, p.z);
          p.y += corner * f1.w * 0.0075;
        }
      }
    #endif
    vec4 a, b, c;
    bones(a, b, c);
    vec3 world = vec3(dot(a, vec4(p, 1.0)), dot(b, vec4(p, 1.0)), dot(c, vec4(p, 1.0)));
    vNormalW = vec3(dot(a.xyz, normal.xyz), dot(b.xyz, normal.xyz), dot(c.xyz, normal.xyz));
    vec4 state = person(FACE + 4);
    #ifdef SELF
      // With the own eyes one sees the own arms and nothing else. A sleeve never ends in the picture: from the
      // shoulder on it is drawn out past the lower corner, behind the eyes. Whatever is not seen waits there.
      if (state.x > 0.5) {
        float side = p.x < 0.0 ? -1.0 : 1.0;
        bool unseen = state.x > 1.5 && (state.x < 2.5 || side > 0.0);
        if (unseen || abs(p.x) < 0.2) {
          int k = (side > 0.0 ? ${bone("upperL")} : ${bone("upperR")}) * 3;
          vec4 s = vec4(side * 0.2, 1.301, -0.012, 1.0);
          vec3 ring = world - vec3(dot(person(k), s), dot(person(k + 1), s), dot(person(k + 2), s));
          ring *= min(1.0, 0.055 / max(length(ring), 0.0001));
          world = cameraPosition + transpose(mat3(viewMatrix)) * vec3(side * 0.3, -0.36, 0.3) + ring;
        }
      }
    #endif
    vState = state;
    #ifdef NEAR
      if (state.y > 0.0 || state.z > 0.0) {
        vec4 heart = person(FACE + 5);
        // A breath lifts the chest, and pressing hands push it in.
        vec3 o = world - heart.xyz;
        float r = dot(o * vec3(1.0, 0.7, 1.0), o * vec3(1.0, 0.7, 1.0));
        world += normalize(vNormalW + 0.0001) * state.y * exp(-r * 26.0);
        world.y -= state.z * exp(-r * 80.0) * smoothstep(0.02, 0.14, world.y);
      }
    #endif
    vWorld = world;
    vShade = normal.w;
    vMat = mat;
    vStain = person(FACE + 5).w;
    vLit = person(COLORS + mat * 2).rgb;
    vDark = person(COLORS + mat * 2 + 1).rgb;
    vSkinLit = person(COLORS).rgb;
    vSkinDark = person(COLORS + 1).rgb;
    vFace0 = f0;
    vFace1 = f1;
    vPrint = mat == 1 ? person(FACE + 2) : mat == 2 ? person(FACE + 3) : vec4(0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const fragment = /* glsl */ `
  in vec3 vWorld;
  in vec3 vNormalW;
  in vec3 vRest;
  in float vShade;
  flat in vec3 vLit;
  flat in vec3 vDark;
  flat in int vMat;
  flat in vec4 vFace0;
  flat in vec4 vFace1;
  flat in vec4 vPrint;
  flat in vec4 vState;
  flat in vec3 vSkinLit;
  flat in vec3 vSkinDark;
  flat in float vStain;
  layout(location = 0) out vec4 color;
  ${AIR_GLSL}

  float inkAt(int kind, vec3 p) {
    float u = atan(p.x, p.z + 0.02) * 0.15;
    if (kind == 1) return step(0.52, fract(p.y * 19.0));
    if (kind == 2) { vec2 g = fract(vec2(u, p.y) * 21.0); return max(step(0.62, g.x), step(0.62, g.y)) * 0.55 + step(0.62, g.x) * step(0.62, g.y) * 0.45; }
    if (kind == 3 || kind == 4) {
      vec2 g = vec2(u, p.y) * (kind == 3 ? 17.0 : 24.0);
      g.x += step(1.0, mod(floor(g.y), 2.0)) * 0.5;
      vec2 id = floor(g);
      vec2 q = fract(g) - 0.5;
      if (kind == 4) return 1.0 - smoothstep(0.19, 0.23, length(q));
      q += (fract(sin(vec2(dot(id, vec2(12.9, 78.2)), dot(id, vec2(39.3, 11.1)))) * 437.5) - 0.5) * 0.3;
      float a = atan(q.y, q.x) * 5.0 + id.x;
      return (1.0 - smoothstep(0.02, 0.05, length(q) - 0.23 - 0.1 * cos(a))) * smoothstep(0.06, 0.09, length(q));
    }
    if (kind == 5) return smoothstep(0.052, 0.048, abs(p.y - 1.215));
    if (kind == 6) return max(smoothstep(0.024, 0.021, abs(p.y - 1.17)), max(smoothstep(0.024, 0.021, abs(p.y - 0.98)), smoothstep(0.019, 0.016, abs(abs(p.x) - 0.088)) * step(1.17, p.y)));
    if (kind == 7) {
      float seam = smoothstep(0.0022, 0.0012, abs(abs(p.x) - 0.013)) * step(0.0, p.z);
      vec2 b = vec2(p.x, (fract(p.y * 13.0) - 0.5) / 13.0);
      return max(seam * 0.4, smoothstep(0.0058, 0.0048, length(b)) * step(0.0, p.z));
    }
    return 0.0;
  }

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 lit = vLit;
    vec3 dark = vDark;
    bool skin = vMat == 0;
    float shade = vShade;
    bool lid = false;
    #ifdef NEAR
      if (vRest.y > 1.54 && (vMat == 6 || vMat == 7)) {
        // The lids are painted over the eyeball.
        vec2 e = vec2(abs(vRest.x) - 0.0345, vRest.y - 1.5749);
        float arch = 1.0 - e.x * e.x * 2300.0;
        float top = 0.0115 * arch - vFace0.y * 0.0235 * arch + max(vFace0.z, 0.0) * 0.002;
        float bottom = -0.0105 * arch + max(vFace1.w, 0.0) * 0.003;
        if (e.y > top || e.y < bottom) { lit = vSkinLit; dark = vSkinDark; skin = true; lid = true; }
        shade = 1.0;
      }
    #endif
    if (vPrint.w > 0.5) {
      float ink = inkAt(int(vPrint.w + 0.5), vRest);
      lit = mix(lit, vPrint.rgb, ink);
      dark = mix(dark, vPrint.rgb * mix(vec3(0.36, 0.3, 0.5), vec3(1.0), step(5.5, vPrint.w) * step(vPrint.w, 6.5)), ink);
    }
    #ifdef NEAR
      if (vMat == 0 && vRest.z < 0.1072 - vRest.x * vRest.x * 9.0 && vRest.z > 0.08) {
        vec2 m = vec2(vRest.x / 0.0205, (vRest.y - 1.5065) / 0.0105);
        if (dot(m, m) < 1.0) { lit = vec3(0.09, 0.012, 0.022); dark = lit; skin = false; }
      }
    #endif
    if (vStain > 0.0) {
      // The left forearm. How far the cloth is soaked says how much is lost.
      vec3 o = vRest - vec3(0.455, 1.075, 0.0);
      float edge = vStain * (1.0 + 0.22 * sin(vRest.x * 90.0 + vRest.y * 60.0) + 0.16 * sin(vRest.y * 170.0));
      if (length(o * vec3(1.0, 1.0, 0.8)) < edge) { lit = vec3(0.30, 0.012, 0.03); dark = vec3(0.12, 0.004, 0.022); skin = false; }
    }
    if (skin) {
      float warm = exp(-dot(vec2(abs(vRest.x) - 0.043, vRest.y - 1.545) * 34.0, vec2(abs(vRest.x) - 0.043, vRest.y - 1.545) * 34.0)) * step(0.04, vRest.z) * step(1.5, vRest.y);
      lit = mix(lit, lit * vec3(1.05, 0.78, 0.74), warm * 0.55);
      vec3 grey = vec3(dot(lit, vec3(0.3, 0.6, 0.1))) * vec3(0.92, 1.0, 1.12);
      lit = mix(lit, grey, vFace1.z * 0.78);
      dark = mix(dark, dot(dark, vec3(0.5)) * vec3(0.8, 0.9, 1.25), vFace1.z * 0.7);
    } else if (vMat == 8) lit = mix(lit, vec3(0.24, 0.2, 0.42), vFace1.z * 0.85);

    // A face is lit as if the light stood lower, or the shade under the nose would read as a beard.
    bool head = skin && vRest.y > 1.47;
    float open = keyReaches(vWorld + (head ? n * 0.03 : vec3(0.0)), n);
    float ndl = head ? dot(n, normalize(keyDir * vec3(1.0, 0.25, 1.0))) + 0.16 + (shade - 0.8) * 0.3 : dot(n, keyDir) + (shade - 0.8) * 0.35;
    if (head) dark = mix(dark, lit, 0.24);
    float key = crisp(0.12, ndl, 0.04) * open;
    vec3 from;
    vec3 lamps = lampsAt(vWorld, n, from);
    float side = dot(n, from);
    float lampLit = crisp(0.02, side + (shade - 0.8) * 0.3, 0.05);

    float crease = 1.0 - smoothstep(0.18, 0.62, shade);
    vec3 sky = mix(groundLight, skyLight, n.y * 0.5 + 0.5);
    vec3 col = dark * sky * (1.0 - crease * 0.5);
    // The shade keeps a second, darker step away from the light.
    col *= 1.0 - 0.28 * crisp(0.45, -ndl, 0.08);
    col = mix(col, lit * keyColor, key * (1.0 - crease * 0.6));
    col = mix(col, (lit + (1.0 - lit) * 0.14) * keyColor, key * crisp(0.82, ndl, 0.05) * (skin ? 0.7 : 0.4));
    col += lit * lamps * (lampLit * 0.85 + 0.15) * (1.0 - 0.55 * key) * (1.0 - crease * 0.6);

    float edge = 1.0 - max(dot(n, v), 0.0);
    float rim = crisp(0.6, edge * (0.6 + 0.7 * dot(n, rimDir)), 0.05) * smoothstep(0.4, 0.8, shade);
    col = mix(col, rimColor * (0.4 + lit * 0.8), rim * 0.7);
    if (dot(lamps, vec3(1.0)) > 0.25) {
      float back = crisp(0.6, edge * (0.45 + 0.8 * dot(n, from)), 0.06) * smoothstep(0.4, 0.8, shade);
      col += lamps * (0.12 + lit * 0.5) * back * 0.6;
    }
    vec3 h = normalize(keyDir + v);
    if (vMat == 3) col += (lit * 1.6 + 0.04) * crisp(0.93, dot(n, h), 0.03) * open * 0.5 * keyColor;
    if (!lid && (vMat == 7 || (vMat == 6 && vRest.y > 1.54))) {
      vec2 g = vec2(abs(vRest.x) - 0.0345 + sign(vRest.x) * 0.004, vRest.y - 1.579);
      col = mix(col, vec3(1.4), smoothstep(0.0032, 0.0018, length(g)));
    }
    if (vPrint.w > 5.5 && vPrint.w < 6.5) col += vPrint.rgb * inkAt(6, vRest) * lamps * 1.5;

    color = vec4(drained(throughAir(col, vWorld), vState.w), 1.0);
  }
`;

const shadowVertex = /* glsl */ `
  ${PULL}
  void main() {
    vec3 p = least + position.xyz * span;
    vec4 a, b, c;
    bones(a, b, c);
    vec4 q = vec4(p, 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(dot(a, q), dot(b, q), dot(c, q), 1.0);
  }
`;

interface Sheet {
  mesh: THREE.Mesh;
  geometry: THREE.InstancedBufferGeometry;
  who: THREE.InstancedBufferAttribute;
}

/** Everybody on stage. People who share a figure are drawn in one go. */
export class Crowd {
  private readonly numbers = new Float32Array(WIDTH * MOST * 4);
  private readonly picture = new THREE.DataTexture(this.numbers, WIDTH, MOST, THREE.RGBAFormat, THREE.FloatType);
  private readonly sheets: Sheet[] = [];
  private readonly sheetsOf = new Map<Figure, Sheet[]>();
  private readonly tone = new THREE.Color();
  private used = 0;
  readonly group = new THREE.Group();

  constructor(
    private readonly air: Air,
    private readonly figures: Map<FigureName, Figure>,
  ) {
    this.picture.minFilter = THREE.NearestFilter;
    this.picture.magFilter = THREE.NearestFilter;
    this.picture.needsUpdate = true;
  }

  /** A row of numbers for one more person. */
  enter(look: Look): number {
    const row = this.used++;
    if (row >= MOST) throw new Error("The stage is full");
    this.dress(row, look);
    return row;
  }

  dress(row: number, look: Look) {
    const o = row * WIDTH * 4;
    const put = (x: number, hex: string, a = 0) => {
      this.tone.set(hex);
      this.numbers.set([this.tone.r, this.tone.g, this.tone.b, a], o + x * 4);
    };
    MATERIAL_ORDER.forEach((m, i) => {
      put(COLORS + i * 2, look.colors[m][0]);
      put(COLORS + i * 2 + 1, look.colors[m][1]);
    });
    put(FACE + 2, look.top?.ink ?? "#000000", look.top ? PRINTS.indexOf(look.top.kind) : 0);
    put(FACE + 3, look.trousers?.ink ?? "#000000", look.trousers ? PRINTS.indexOf(look.trousers.kind) : 0);
  }

  /** Writes one person for this frame. `chest` is where breath and pushes act. */
  write(row: number, figure: Figure, s: Stance, root: Root, f: Face, keep: number, breath: number, dent: number, chest: readonly [number, number, number], bare = 0, stain = 0) {
    const n = this.numbers;
    const o = row * WIDTH * 4;
    writeBones(figure.rest, s, root, n, o);
    const e = o + FACE * 4;
    n[e] = f.jaw;
    n[e + 1] = f.blink;
    n[e + 2] = f.raise;
    n[e + 3] = f.worry;
    n[e + 4] = f.gazeX;
    n[e + 5] = f.gazeY;
    n[e + 6] = f.pale;
    n[e + 7] = f.smile;
    n[e + 16] = bare;
    n[e + 17] = breath;
    n[e + 18] = dent;
    n[e + 19] = keep;
    n[e + 20] = chest[0];
    n[e + 21] = chest[1];
    n[e + 22] = chest[2];
    n[e + 23] = stain;
  }

  /** The matrix that carries a point of the resting body to the world, for things worn or held. */
  matrix(row: number, bone: number, out: THREE.Matrix4) {
    const n = this.numbers;
    const o = (row * WIDTH + bone * 3) * 4;
    return out.set(n[o], n[o + 1], n[o + 2], n[o + 3], n[o + 4], n[o + 5], n[o + 6], n[o + 7], n[o + 8], n[o + 9], n[o + 10], n[o + 11], 0, 0, 0, 1);
  }

  private sheet(figure: Figure, level: number, layer: number) {
    let kinds = this.sheetsOf.get(figure);
    if (!kinds) this.sheetsOf.set(figure, (kinds = []));
    const known = kinds[level * 8 + layer];
    if (known) return known;
    const l = figure.levels[level];
    const geometry = new THREE.InstancedBufferGeometry();
    for (const n of ["position", "normal", "skinIndex", "skinWeight"]) geometry.setAttribute(n, l.geometry.getAttribute(n));
    geometry.setIndex(l.geometry.getIndex());
    const who = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
    who.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("who", who);
    geometry.instanceCount = 0;
    const own = { people: { value: this.picture }, least: { value: l.min }, span: { value: l.size } };
    const shadow = layer === LAYER.shadow;
    const material = paint({
      defines: { BONES: level === 0 ? 4 : 2, ...(level === 0 ? { NEAR: 1 } : {}), ...(figure.name === "me" ? { SELF: 1 } : {}) },
      vertex: shadow ? shadowVertex : vertex,
      fragment: shadow ? "void main() {}" : fragment,
      uniforms: shadow ? own : { ...this.air.uniforms, ...own },
      side: shadow || figure.name === "me" ? THREE.DoubleSide : THREE.FrontSide,
      colorWrite: !shadow,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.layers.set(layer);
    mesh.renderOrder = -1;
    this.group.add(mesh);
    const made = { mesh, geometry, who };
    this.sheets.push(made);
    kinds[level * 8 + layer] = made;
    return made;
  }

  /** Builds the drawings of a figure beforehand, so that nothing has to be compiled later. */
  prepare(figure: FigureName) {
    const f = this.figures.get(figure)!;
    for (const level of [0, 1, 2]) this.sheet(f, level, LAYER.eye);
    this.sheet(f, 2, LAYER.mirror);
    for (const level of [1, 2]) this.sheet(f, level, LAYER.shadow);
  }

  begin() {
    for (const s of this.sheets) s.geometry.instanceCount = 0;
  }

  show(row: number, figure: Figure, level: number, layer: number) {
    const s = this.sheet(figure, level, layer);
    s.who.array[s.geometry.instanceCount++] = row;
  }

  end() {
    this.picture.needsUpdate = true;
    for (const s of this.sheets) {
      s.mesh.visible = s.geometry.instanceCount > 0;
      if (s.mesh.visible) s.who.needsUpdate = true;
    }
  }
}
