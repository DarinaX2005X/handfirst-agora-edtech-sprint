import * as THREE from "three";
import { MATERIALS, type Material } from "./bones";

/** Every material is two flat colours: where the lamp reaches, and where it does not. */
export type Palette = Record<Material, readonly [lit: string, shade: string]>;

/** Light shared by everything that stands on one stage. */
export type Light = {
  key: { value: THREE.Vector3 };
  rim: { value: THREE.Vector3 };
  rimColor: { value: THREE.Color };
  shadowMap: { value: THREE.Texture | null };
  shadowMatrix: { value: THREE.Matrix4 };
};

export const LIGHT_GLSL = /* glsl */ `
  uniform vec3 key;
  uniform vec3 rim;
  uniform vec3 rimColor;
  uniform highp sampler2DShadow shadowMap;
  uniform mat4 shadowMatrix;

  /** One look into the shadow picture: the graphics card itself blends the four points around it. */
  float lightReaches(vec3 world, float bias) {
    vec4 q = shadowMatrix * vec4(world, 1.0);
    vec3 p = q.xyz / q.w * 0.5 + 0.5;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
    return texture(shadowMap, vec3(p.xy, p.z - bias));
  }

  float crisp(float edge, float v, float soft) {
    float w = max(fwidth(v), soft);
    return smoothstep(edge - w, edge + w, v);
  }
`;

const vertex = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  attribute vec2 extra;
  uniform vec4 dent;
  uniform vec4 breath;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vShade;
  flat varying int vMat;
  void main() {
    vec3 transformed = position;
    vec3 objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec4 world = modelMatrix * vec4(transformed, 1.0);
    // A breath lifts the chest.
    float around = length((world.xyz - breath.xyz) * vec3(0.8, 0.5, 1.0));
    world.y += breath.w * exp(-around * around * 34.0) * smoothstep(0.05, 0.2, world.y);
    // Where hands press, the body gives way.
    float near = length((world.xyz - dent.xyz) * vec3(1.0, 0.7, 1.0));
    world.y -= dent.w * exp(-near * near * 95.0) * smoothstep(0.02, 0.16, world.y);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * objectNormal);
    vShade = extra.y;
    vMat = int(extra.x + 0.5);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragment = /* glsl */ `
  #include <common>
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vShade;
  flat varying int vMat;
  uniform vec3 lit[${MATERIALS.length}];
  uniform vec3 shade[${MATERIALS.length}];
  ${LIGHT_GLSL}
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 a = lit[vMat];
    vec3 b = shade[vMat];
    bool skin = vMat == 0;
    float ndl = dot(n, key);
    float open = crisp(0.5, lightReaches(vWorld + n * 0.008, 0.002), 0.12);
    float light = crisp(0.1, ndl + (vShade - 0.8) * 0.35, 0.035) * open;
    vec3 col = mix(b, a, light);
    // A second, quieter step inside the light and inside the shade gives the forms their roundness.
    col = mix(col, mix(a, vec3(1.0), 0.16), light * crisp(0.8, ndl, 0.05) * (skin ? 0.75 : 0.5));
    col = mix(col, b * b * 1.1, (1.0 - light) * crisp(0.45, -ndl, 0.08) * 0.35);
    // Where surfaces meet, a dark line of their own colour.
    float crease = 1.0 - smoothstep(0.18, 0.62, vShade);
    col = mix(col, b * 0.55, crease * 0.75);
    float edge = 1.0 - max(dot(n, v), 0.0);
    float glow = crisp(0.62, edge * (0.55 + 0.75 * dot(n, rim)), 0.05);
    col = mix(col, rimColor * (0.45 + a * 0.75), glow * 0.8 * smoothstep(0.4, 0.8, vShade));
    vec3 h = normalize(key + v);
    float s = max(dot(n, h), 0.0);
    if (vMat == 3) col = mix(col, a * 2.2 + 0.05, crisp(0.93, s, 0.03) * open * 0.55);
    if (vMat == 6 || vMat == 7) col = mix(col, vec3(1.0), crisp(0.985, s, 0.004));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function clothFor(palette: Palette, light: Light) {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      ...light,
      dent: { value: new THREE.Vector4(0, 0, 0, 0) },
      breath: { value: new THREE.Vector4(0.06, 0.2, 0, 0) },
      lit: { value: MATERIALS.map((m) => new THREE.Color(palette[m][0])) },
      shade: { value: MATERIALS.map((m) => new THREE.Color(palette[m][1])) },
    },
  });
}

/** A thing on stage: one colour in the light and one in the shade. */
export function thingFor(litColor: string, shadeColor: string, light: Light, gloss = 0) {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      uniform vec4 dent;
      void main() {
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          n = mat3(instanceMatrix) * n;
        #endif
        vec4 world = modelMatrix * p;
        vNormalW = normalize(mat3(modelMatrix) * n);
        vec3 off = (world.xyz - dent.xyz) * vec3(1.0, 0.4, 1.0);
        float give = dent.w * exp(-dot(off, off) * 85.0);
        world.y -= give * smoothstep(0.0, 0.1, world.y);
        vNormalW = normalize(vNormalW + vec3(off.x, 0.0, off.z) * -give * 120.0 * step(0.2, vNormalW.y));
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      uniform vec3 lit;
      uniform vec3 shade;
      uniform float gloss;
      ${LIGHT_GLSL}
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vWorld);
        float ndl = dot(n, key);
        float open = crisp(0.5, lightReaches(vWorld + n * 0.006, 0.002), 0.12);
        float light = crisp(0.1, ndl, 0.03) * open;
        vec3 col = mix(shade, lit, light);
        col = mix(col, mix(lit, vec3(1.0), 0.18), light * crisp(0.8, ndl, 0.05) * 0.6);
        float edge = 1.0 - max(dot(n, v), 0.0);
        col = mix(col, rimColor * (0.45 + lit * 0.75), crisp(0.62, edge * (0.55 + 0.75 * dot(n, rim)), 0.05) * 0.7);
        col = mix(col, vec3(1.0), gloss * crisp(0.985, max(dot(n, normalize(key + v)), 0.0), 0.004) * open);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: {
      ...light,
      dent: { value: new THREE.Vector4(0, 0, 0, 0) },
      lit: { value: new THREE.Color(litColor) },
      shade: { value: new THREE.Color(shadeColor) },
      gloss: { value: gloss },
    },
  });
}

/** Fills only the depth of the shadow picture; no colour is worked out. */
export function depthMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    colorWrite: false,
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      void main() {
        vec3 transformed = position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        #ifdef USE_INSTANCING
          transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
        #endif
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.0);
      }`,
    fragmentShader: "void main() {}",
  });
}
