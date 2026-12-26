import * as THREE from "three";
import { AIR_GLSL, type Air } from "./air";
import { LAYER } from "./layers";
import { noise } from "./noise";
import { paint, sheet } from "./paint";

/** The sky behind everything: a glow over the roofs, drawn clouds, the first stars. */
export function sky(air: Air) {
  const material = paint({
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    vertex: /* glsl */ `
      in vec3 position;
      out vec3 vDir;
      void main() {
        // The corner of the picture, turned back into a direction.
        vec3 v = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
        vDir = transpose(mat3(viewMatrix)) * v;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragment: /* glsl */ `
      in vec3 vDir;
      layout(location = 0) out vec4 color;
      uniform vec3 zenith;
      uniform vec3 cloudLit;
      uniform vec3 cloudShade;
      uniform float stars;
      uniform sampler2D spots;
      ${AIR_GLSL}
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 low = airOf(d);
        vec3 col = mix(low, zenith, smoothstep(0.0, 0.62, h));
        float warm = max(dot(normalize(d.xz + 0.0001), glowTo), 0.0);
        // Clouds lie on a flat ceiling, so they grow narrow towards the horizon.
        vec2 p = d.xz / (h + 0.16);
        vec2 q = p * vec2(0.055, 0.1) + vec2(time * 0.0012, 0.0);
        float n = texture(spots, q).g * 0.6 + texture(spots, q * 2.1 + 0.3).g * 0.28 + texture(spots, q * 5.3).b * 0.12;
        float cloud = smoothstep(0.5, 0.535, n) * smoothstep(0.02, 0.16, h);
        float under = smoothstep(0.56, 0.6, texture(spots, q + vec2(0.012, 0.022)).g * 0.6 + texture(spots, q * 2.1 + 0.33).g * 0.28 + 0.06);
        vec3 c = mix(cloudLit * (0.55 + 0.75 * warm), cloudShade, under);
        col = mix(col, mix(c, low, 0.25 * (1.0 - h)), cloud * 0.85 * (1.0 - rain * 0.3));
        vec2 s = floor(p * 46.0);
        float star = step(0.9965, fract(sin(dot(s, vec2(12.98, 78.23))) * 43758.5)) * smoothstep(0.42, 0.12, length(fract(p * 46.0) - 0.5));
        col += stars * star * 0.55 * smoothstep(0.3, 0.7, h) * (1.0 - cloud) * (1.0 - warm * 0.8) * (1.0 - rain);
        col = drained(col, 0.0);
        color = vec4(col, 1.0);
      }`,
    uniforms: { ...air.uniforms, spots: { value: noise() } },
  });
  const mesh = new THREE.Mesh(sheet(), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.layers.enable(LAYER.mirror);
  return mesh;
}
