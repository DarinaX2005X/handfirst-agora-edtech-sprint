import * as THREE from "three";
import { AIR_GLSL, type Air } from "./air";
import { noise } from "./noise";
import { paint } from "./paint";

/** One soft light or puff in the air. */
export type Mote = { x: number; y: number; z: number; size: number; color: THREE.Color; power: number; kind: number; turn: number };

const KIND = { halo: 0, cone: 1, smoke: 2, dust: 3, ring: 4 } as const;
export type GlowKind = keyof typeof KIND;

/**
 * Light that hangs in the damp evening air, smoke over the coals, dust that a fall raises. All of it
 * is one drawing of flat pieces that turn to the eye, painted without any pictures.
 */
export class Glows {
  readonly mesh: THREE.Mesh;
  private readonly g = new THREE.InstancedBufferGeometry();
  private readonly at: THREE.InstancedBufferAttribute;
  private readonly tint: THREE.InstancedBufferAttribute;
  private readonly how: THREE.InstancedBufferAttribute;
  private n = 0;

  constructor(
    air: Air,
    private readonly most = 160,
  ) {
    this.g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    this.g.setIndex([0, 1, 2, 0, 2, 3]);
    const make = () => new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.at = make();
    this.tint = make();
    this.how = make();
    this.g.setAttribute("at", this.at);
    this.g.setAttribute("tint", this.tint);
    this.g.setAttribute("how", this.how);
    this.g.instanceCount = 0;
    const material = paint({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertex: /* glsl */ `
        in vec3 position; in vec4 at; in vec4 tint; in vec4 how;
        out vec2 vUv; out vec3 vWorld; flat out vec4 vTint; flat out vec4 vHow;
        void main() {
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          int kind = int(how.x + 0.5);
          vec2 q = position.xy;
          if (kind == 1) up = vec3(0.0, 1.0, 0.0);
          if (kind == 4) { right = vec3(1.0, 0.0, 0.0); up = vec3(0.0, 0.0, 1.0); }
          if (kind == 2 || kind == 3) { float c = cos(how.y), s = sin(how.y); q = mat2(c, s, -s, c) * q; }
          vWorld = at.xyz + (right * q.x * (kind == 1 ? how.z : 1.0) + up * q.y) * at.w;
          // A light draws nothing when something stands right before the eye.
          vUv = position.xy; vTint = tint; vHow = how;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }`,
      fragment: /* glsl */ `
        in vec2 vUv; in vec3 vWorld; flat in vec4 vTint; flat in vec4 vHow;
        layout(location = 0) out vec4 color;
        uniform sampler2D spots;
        ${AIR_GLSL}
        void main() {
          int kind = int(vHow.x + 0.5);
          float r = length(vUv);
          float near = smoothstep(0.15, 1.1, distance(cameraPosition, vWorld));
          if (kind == 0) {
            float g = max(0.0, 1.0 - r);
            float s = g * g * g * 0.7 + smoothstep(0.32, 0.0, r) * 0.3;
            color = vec4(vTint.rgb * vTint.a * s * near, 0.0);
          } else if (kind == 1) {
            // A cone of light under a street lamp, with the damp drifting through it.
            float h = vUv.y * 0.5 + 0.5;
            float wide = mix(1.0, 0.09, h);
            float side = smoothstep(wide, wide * 0.25, abs(vUv.x));
            float damp = 0.65 + 0.6 * texture(spots, vWorld.xy * 0.11 + vec2(time * 0.012, -time * 0.02)).g;
            color = vec4(vTint.rgb * vTint.a * side * h * h * damp * smoothstep(1.0, 0.94, h) * near, 0.0);
          } else if (kind == 2 || kind == 3) {
            float n = texture(spots, vUv * 0.21 + vHow.w + vec2(0.0, -time * 0.03)).g * 0.6 + texture(spots, vUv * 0.47 - vHow.w).g * 0.4;
            float a = smoothstep(1.0, 0.2, r + (n - 0.5) * 1.1) * vTint.a * near;
            vec3 from;
            vec3 lamps = lampsAt(vWorld, vec3(0.0, 1.0, 0.0), from);
            vec3 c = vTint.rgb * (skyLight * 0.8 + lamps * 0.9 + keyColor * 0.25);
            color = vec4(throughAir(c, vWorld) * a, a);
          } else {
            float a = smoothstep(0.1, 0.0, abs(r - 0.86)) * vTint.a;
            color = vec4(vTint.rgb * a, 0.0);
          }
          color.rgb = drained(color.rgb, 0.0);
        }`,
      uniforms: { ...air.uniforms, spots: { value: noise() } },
    });
    this.mesh = new THREE.Mesh(this.g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }

  begin() {
    this.n = 0;
  }

  /** `wide` is how much narrower than high a cone is; `seed` moves the pattern of smoke. */
  add(kind: GlowKind, x: number, y: number, z: number, size: number, color: THREE.Color, power: number, turn = 0, wide = 1, seed = 0) {
    if (this.n >= this.most || power <= 0.002) return;
    const i = this.n++;
    this.at.setXYZW(i, x, y, z, size);
    this.tint.setXYZW(i, color.r, color.g, color.b, power);
    this.how.setXYZW(i, KIND[kind], turn, wide, seed);
  }

  end() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.at.needsUpdate = this.tint.needsUpdate = this.how.needsUpdate = true;
  }
}

/** Rain as fine lines that fall around the eye, and what is left of them on the ground. */
export function rainfall(air: Air, count = 900) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count * 4; i++) seeds[i] = Math.random();
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
  g.instanceCount = count;
  const mesh = new THREE.Mesh(
    g,
    paint({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertex: /* glsl */ `
        in vec3 position; in vec4 seed;
        uniform float time; uniform float rain;
        out float vA; out vec3 vWorld;
        void main() {
          vec3 box = vec3(13.0, 7.0, 13.0);
          vec3 p = seed.xyz * box;
          p.y -= time * (7.5 + seed.w * 2.5);
          p.x += time * 0.7;
          vec3 base = cameraPosition - box * 0.5;
          p = base + mod(p - base, box);
          vec3 to = normalize(p - cameraPosition);
          vec3 side = normalize(cross(to, vec3(0.08, -1.0, 0.0)));
          vWorld = p + side * position.x * 0.0035 + vec3(-0.03, 0.32, 0.0) * position.y;
          vA = rain * (1.0 - position.y) * step(seed.w, rain * 1.2) * smoothstep(0.4, 1.4, distance(p, cameraPosition)) * step(0.0, vWorld.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }`,
      fragment: /* glsl */ `
        in float vA; in vec3 vWorld;
        layout(location = 0) out vec4 color;
        ${AIR_GLSL}
        void main() {
          vec3 from;
          vec3 l = lampsAt(vWorld, vec3(0.0), from);
          color = vec4((skyLight * 0.35 + l * 0.75 + 0.03) * vA * 0.55, 1.0);
        }`,
      uniforms: air.uniforms,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 21;
  return mesh;
}
