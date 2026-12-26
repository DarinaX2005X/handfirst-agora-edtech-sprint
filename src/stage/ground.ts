import * as THREE from "three";
import { LIGHT_GLSL } from "./material";
import type { Lamp } from "./studio";

const WAVES = 6;
/** Metres a second at which a push runs over the floor. */
const SPEED = 2.4;

const PLAIN = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Pushes that run outwards over the floor as rings of light. */
export class Pulse {
  readonly waves = Array.from({ length: WAVES }, () => new THREE.Vector2(-10, 0));
  readonly time = { value: 0 };
  private next = 0;

  beat(strength: number) {
    this.waves[this.next].set(this.time.value, strength);
    this.next = (this.next + 1) % WAVES;
  }

  tick(dt: number) {
    this.time.value += dt;
  }

  /** The strength of a ring that has passed this distance within the last moment, or 0. */
  reaches(far: number, dt: number) {
    let hit = 0;
    for (const w of this.waves) {
      const front = (this.time.value - w.x) * SPEED;
      if (front >= far && front - dt * SPEED < far) hit = Math.max(hit, w.y);
    }
    return hit;
  }
}

/** Cement floor tiles with a flower on each, laid the way it is done in old houses in the south. */
export type FloorColors = { deep: string; mid: string; high: string; hot: string; dark: string };
export const LACQUER: FloorColors = { deep: "#4F1029", mid: "#65183A", high: "#7E2445", hot: "#FF6A5E", dark: "#3A0A1E" };
export const JADE: FloorColors = { deep: "#0C655D", mid: "#117669", high: "#1B8E7C", hot: "#A6F2D9", dark: "#085049" };

export function ground(lamp: Lamp, pulse: Pulse, fade = 0, colors = LACQUER) {
  const material = new THREE.ShaderMaterial({
    vertexShader: PLAIN,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform float time;
      uniform vec2 waves[${WAVES}];
      uniform vec3 deep;
      uniform vec3 mid;
      uniform vec3 high;
      uniform vec3 hot;
      uniform vec3 dark;
      uniform float fade;
      ${LIGHT_GLSL}
      float fill(float d) { float w = fwidth(d) * 0.75; return 1.0 - smoothstep(-w, w, d); }
      void main() {
        const float size = 0.3;
        vec2 p = mat2(0.92388, -0.38268, 0.38268, 0.92388) * vWorld.xz / size;
        vec2 id = floor(p);
        vec2 q = abs(fract(p) - 0.5);
        // Petals are the overlap of two circles; the corners carry a quarter of a ring.
        vec2 c = vec2(max(q.x, q.y), min(q.x, q.y));
        float petal = max(length(c - vec2(0.21, 0.23)), length(c - vec2(0.21, -0.23))) - 0.29;
        float heart = length(q) - 0.055;
        float corner = length(q - 0.5);
        float ring = abs(corner - 0.235) - 0.035;
        float bead = corner - 0.12;
        float line = 0.492 - max(q.x, q.y);
        float figure = max(fill(petal), max(fill(ring), max(fill(heart), fill(bead))));
        vec3 col = mix(deep, mid, max(fill(petal), fill(ring)));
        col = mix(col, high, max(fill(heart), fill(bead)));
        col = mix(col, dark, fill(line) * 0.8);

        // Each tile answers as a whole when the wave of a push reaches it.
        vec2 centre = mat2(0.92388, 0.38268, -0.38268, 0.92388) * (id + 0.5) * size;
        float d = length(centre);
        float light = 0.0;
        for (int i = 0; i < ${WAVES}; i++) {
          float front = (time - waves[i].x) * ${SPEED.toFixed(1)} - d;
          light += waves[i].y * smoothstep(0.0, 0.12, front) * exp(-max(front, 0.0) * 2.6) * exp(-d * 0.62);
        }
        // A piece of floor loses its pattern towards the edges and becomes the ground of the page.
        float near = fade > 0.0 ? 1.0 - smoothstep(fade * 0.45, fade, length(vWorld.xz * vec2(0.72, 1.0))) : 1.0;
        col = mix(deep, col, near);
        light *= near;
        vec3 awake = mix(mix(mix(mid, high, 0.55), hot, figure), dark, fill(line) * 0.8);
        col = mix(col, awake, clamp(light, 0.0, 1.0));

        float open = crisp(0.5, lightReaches(vWorld + vec3(0.0, 0.004, 0.0), 0.0015), 0.1);
        col = mix(col * vec3(0.5, 0.4, 0.55), col, open);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: {
      ...lamp.light,
      fade: { value: fade },
      time: pulse.time,
      waves: { value: pulse.waves },
      deep: { value: new THREE.Color(colors.deep) },
      mid: { value: new THREE.Color(colors.mid) },
      high: { value: new THREE.Color(colors.high) },
      hot: { value: new THREE.Color(colors.hot) },
      dark: { value: new THREE.Color(colors.dark) },
    },
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 9).rotateX(-Math.PI / 2).translate(0, 0, 2.9), material);
  floor.userData.ground = true;
  return floor;
}

/** The wall belongs to the page behind the canvas; only its painted foot and the shadows are drawn here. */
export function wall(lamp: Lamp, colors: { foot: string; band: string; shadow: string; face?: string } = { foot: "#0C655D", band: "#FFD9CF", shadow: "#06443F" }) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    vertexShader: PLAIN,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform vec3 foot;
      uniform vec3 band;
      uniform vec3 shadow;
      uniform vec3 face;
      uniform float solid;
      uniform float rise;
      ${LIGHT_GLSL}
      void main() {
        float w = fwidth(vWorld.y);
        float low = 1.0 - smoothstep(rise - w, rise + w, vWorld.y);
        float line = low * smoothstep(rise - 0.03 - w, rise - 0.03 + w, vWorld.y);
        float open = crisp(0.5, lightReaches(vWorld, 0.002), 0.12);
        vec3 col = mix(foot, band, line);
        col = mix(col * 0.62, col, open);
        float a = max(low, (1.0 - open) * 0.42);
        vec3 high = mix(shadow, mix(shadow, face, open), solid);
        a = max(a, solid);
        gl_FragColor = vec4(mix(high, col, low), 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }`,
    uniforms: {
      ...lamp.light,
      foot: { value: new THREE.Color(colors.foot) },
      band: { value: new THREE.Color(colors.band) },
      shadow: { value: new THREE.Color(colors.shadow) },
      face: { value: new THREE.Color(colors.face ?? "#000000") },
      solid: { value: colors.face ? 1 : 0 },
      rise: { value: 0.36 },
    },
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(44, 6).translate(0, 3, -1.5), material);
  face.userData.ground = true;
  return face;
}
