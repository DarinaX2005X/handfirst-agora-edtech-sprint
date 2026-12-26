import * as THREE from "three";
import { MATERIALS } from "@/stage/bones";
import { LIGHT_GLSL, type Light } from "@/stage/material";

/** The colours of one person: two dots for each material, in one row of a small picture. */
export const WIDE = MATERIALS.length * 2;

/** The same two flat colours as everybody on the site, for many people drawn at once. */
export function crowdPaint(light: Light, colors: THREE.DataTexture) {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec3 downAt;
      attribute vec3 restAt;
      attribute vec4 downNormal;
      attribute vec4 restNormal;
      attribute vec2 extra;
      /** Row of colours; how deep the hands are; how far the person sits back; how much they are looked at. */
      attribute vec4 now;
      uniform highp sampler2D colors;
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying float vShade;
      varying float vLook;
      flat varying int vMat;
      flat varying vec3 vLit;
      flat varying vec3 vDark;
      void main() {
        vec3 p = mix(mix(position, downAt, now.y), restAt, now.z);
        vec3 n = mix(mix(normal, downNormal.xyz, now.y), restNormal.xyz, now.z);
        vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        vNormalW = normalize(mat3(instanceMatrix) * n);
        vShade = extra.y;
        vLook = now.w;
        vMat = int(extra.x + 0.5);
        int row = int(now.x + 0.5);
        vLit = texelFetch(colors, ivec2(vMat * 2, row), 0).rgb;
        vDark = texelFetch(colors, ivec2(vMat * 2 + 1, row), 0).rgb;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying float vShade;
      varying float vLook;
      flat varying int vMat;
      flat varying vec3 vLit;
      flat varying vec3 vDark;
      ${LIGHT_GLSL}
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vWorld);
        float ndl = dot(n, key);
        float open = crisp(0.5, lightReaches(vWorld + n * 0.02, 0.003), 0.12);
        float light = crisp(0.1, ndl + (vShade - 0.8) * 0.35, 0.035) * open;
        vec3 col = mix(vDark, vLit, light);
        col = mix(col, mix(vLit, vec3(1.0), 0.16), light * crisp(0.8, ndl, 0.05) * (vMat == 0 ? 0.75 : 0.5));
        col = mix(col, vDark * vDark * 1.1, (1.0 - light) * crisp(0.45, -ndl, 0.08) * 0.35);
        float crease = 1.0 - smoothstep(0.18, 0.62, vShade);
        col = mix(col, vDark * 0.55, crease * 0.75);
        float edge = 1.0 - max(dot(n, v), 0.0);
        float glow = crisp(0.62, edge * (0.55 + 0.75 * dot(n, rim)), 0.05);
        col = mix(col, rimColor * (0.45 + vLit * 0.75), glow * 0.8 * smoothstep(0.4, 0.8, vShade));
        // Whoever is looked at gets a pale line all around.
        col = mix(col, vec3(1.0, 0.95, 0.9), vLook * crisp(0.6, edge, 0.05));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: { ...light, colors: { value: colors } },
  });
}

/** Cushions that give way each at its own moment. `now.y` is the depth of the push. */
export function cushionPaint(light: Light, lit: string, shade: string) {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec4 now;
      varying vec3 vWorld;
      varying vec3 vNormalW;
      void main() {
        vec3 p = position;
        float give = now.y * 0.06 * exp(-dot(p.xz, p.xz) * 60.0) * step(0.0, p.y);
        p.y -= give;
        vec3 n = normalize(normal + vec3(p.x, 0.0, p.z) * give * -120.0 * step(0.2, normal.y));
        vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        vNormalW = normalize(mat3(instanceMatrix) * n);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      uniform vec3 lit;
      uniform vec3 shade;
      ${LIGHT_GLSL}
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vWorld);
        float ndl = dot(n, key);
        float open = crisp(0.5, lightReaches(vWorld + n * 0.02, 0.003), 0.12);
        float light = crisp(0.1, ndl, 0.03) * open;
        vec3 col = mix(shade, lit, light);
        col = mix(col, mix(lit, vec3(1.0), 0.18), light * crisp(0.8, ndl, 0.05) * 0.6);
        float edge = 1.0 - max(dot(n, v), 0.0);
        col = mix(col, rimColor * (0.45 + lit * 0.75), crisp(0.62, edge * (0.55 + 0.75 * dot(n, rim)), 0.05) * 0.7);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: { ...light, lit: { value: new THREE.Color(lit) }, shade: { value: new THREE.Color(shade) } },
  });
}

/**
 * The floor answers each push with a ring: closed and leaf where the last practice was right, broken and
 * fruit where something is not right yet. Whoever cannot tell the colours apart sees it by the shape.
 */
export function ringPaint() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      /** 0 right or 1 not yet; time since the push, 0 to 1; strength; how much it is looked at. */
      attribute vec4 ring;
      varying vec2 vAt;
      flat varying vec4 vRing;
      void main() {
        vAt = position.xz * 2.0;
        vRing = ring;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      flat varying vec4 vRing;
      uniform vec3 good;
      uniform vec3 yet;
      void main() {
        float d = length(vAt);
        float w = fwidth(d);
        // It gets thinner instead of paler, so that its colour stays the colour that means something.
        float r = mix(0.5, 0.94, vRing.y);
        float wide = 0.07 * (1.0 - vRing.y) * vRing.z;
        float a = smoothstep(wide + w, wide - w, abs(d - r)) * step(0.004, wide);
        float held = smoothstep(0.022 + w, 0.022 - w, abs(d - 0.52)) * vRing.w;
        // Eight pieces with gaps between them.
        float turn = fract(atan(vAt.y, vAt.x) / 6.2831853 * 8.0);
        float gap = smoothstep(0.0, 0.04, turn - 0.32) * smoothstep(0.0, 0.04, 1.0 - turn);
        float whole = mix(1.0, gap, vRing.x);
        gl_FragColor = vec4(mix(good, yet, vRing.x), max(a, held) * whole);
        #include <colorspace_fragment>
      }`,
    uniforms: { good: { value: new THREE.Color("#A6F2D9") }, yet: { value: new THREE.Color("#FFB13D") } },
  });
}
