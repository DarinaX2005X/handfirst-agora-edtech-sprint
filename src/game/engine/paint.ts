import * as THREE from "three";

const VERTEX = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform vec3 cameraPosition;
`;
const FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  precision highp sampler2DShadow;
  uniform mat4 viewMatrix;
  uniform vec3 cameraPosition;
`;

type Recipe = {
  vertex: string;
  fragment: string;
  uniforms?: Record<string, { value: unknown }>;
  defines?: Record<string, number | string>;
} & Omit<THREE.ShaderMaterialParameters, "vertexShader" | "fragmentShader" | "uniforms" | "defines" | "glslVersion">;

/** Every surface of the game is written by hand; this only adds what all of them need. */
export function paint({ vertex, fragment, uniforms = {}, defines = {}, ...rest }: Recipe) {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX + vertex,
    fragmentShader: FRAGMENT + fragment,
    uniforms,
    defines,
    ...rest,
  });
}

/** One triangle that covers the whole picture. */
export function sheet() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}
