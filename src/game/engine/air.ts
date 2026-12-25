import * as THREE from "three";

/** Light and air of a place. Every surface reads the same numbers, so everything stands in one evening. */
export type Mood = {
  /** Where the strongest light comes from, and its colour. */
  keyFrom: [number, number, number];
  key: string;
  keyPower: number;
  /** What the sky and the ground throw into the shade. */
  skyLight: string;
  groundLight: string;
  shadePower: number;
  /** The light behind people that lifts them off the background. */
  rimFrom: [number, number, number];
  rim: string;
  /** Haze towards the glow of the sunset, and away from it. */
  hazeWarm: string;
  hazeCold: string;
  /** What is left of the sun, right above the end of the street. */
  ember: string;
  /** Direction on the ground in which the sky glows. */
  glowTo: [number, number];
  /** Metres after which two thirds are haze. */
  hazeAt: number;
  zenith: string;
  cloudLit: string;
  cloudShade: string;
};

export const SHADOW = 1024;

export class Air {
  readonly uniforms = {
    time: { value: 0 },
    keyDir: { value: new THREE.Vector3(0, 1, 0) },
    keyColor: { value: new THREE.Color() },
    skyLight: { value: new THREE.Color() },
    groundLight: { value: new THREE.Color() },
    rimDir: { value: new THREE.Vector3() },
    rimColor: { value: new THREE.Color() },
    hazeWarm: { value: new THREE.Color() },
    hazeCold: { value: new THREE.Color() },
    ember: { value: new THREE.Color() },
    glowTo: { value: new THREE.Vector2(1, 0) },
    hazeAt: { value: 60 },
    zenith: { value: new THREE.Color() },
    cloudLit: { value: new THREE.Color() },
    cloudShade: { value: new THREE.Color() },
    fieldLight: { value: null as THREE.Texture | null },
    fieldFrom: { value: null as THREE.Texture | null },
    fieldBox: { value: new THREE.Vector4(0, 0, 1, 1) },
    shadowMap: { value: null as THREE.Texture | null },
    shadowMatrix: { value: new THREE.Matrix4() },
    shadowTexel: { value: 1 / SHADOW },
    /** How far the colour has left everything except the one who needs help. */
    drain: { value: 0 },
    /** Rain, 0 to 1. */
    rain: { value: 0 },
    /** The rings that a push sends over the ground: x, z, seconds since, strength. */
    rings: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 99, 0)) },
  };

  constructor(readonly mood: Mood) {
    const u = this.uniforms;
    u.keyDir.value.set(...mood.keyFrom).normalize();
    u.keyColor.value.set(mood.key).multiplyScalar(mood.keyPower);
    u.skyLight.value.set(mood.skyLight).multiplyScalar(mood.shadePower);
    u.groundLight.value.set(mood.groundLight).multiplyScalar(mood.shadePower);
    u.rimDir.value.set(...mood.rimFrom).normalize();
    u.rimColor.value.set(mood.rim);
    u.hazeWarm.value.set(mood.hazeWarm);
    u.hazeCold.value.set(mood.hazeCold);
    u.ember.value.set(mood.ember);
    u.glowTo.value.set(...mood.glowTo).normalize();
    u.hazeAt.value = mood.hazeAt;
    u.zenith.value.set(mood.zenith);
    u.cloudLit.value.set(mood.cloudLit);
    u.cloudShade.value.set(mood.cloudShade);
  }
}

export const AIR_GLSL = /* glsl */ `
  uniform float time;
  uniform vec3 keyDir;
  uniform vec3 keyColor;
  uniform vec3 skyLight;
  uniform vec3 groundLight;
  uniform vec3 rimDir;
  uniform vec3 rimColor;
  uniform vec3 hazeWarm;
  uniform vec3 hazeCold;
  uniform vec3 ember;
  uniform vec2 glowTo;
  uniform float hazeAt;
  uniform sampler2D fieldLight;
  uniform sampler2D fieldFrom;
  uniform vec4 fieldBox;
  uniform highp sampler2DShadow shadowMap;
  uniform mat4 shadowMatrix;
  uniform float shadowTexel;
  uniform float drain;
  uniform float rain;

  float crisp(float edge, float v, float soft) { return smoothstep(edge - soft, edge + soft, v); }

  /** The share of the strongest light that reaches a point, with a clean edge. */
  float keyReaches(vec3 world, vec3 n) {
    vec3 p = (shadowMatrix * vec4(world + n * 0.02, 1.0)).xyz;
    vec3 d = abs(p - 0.5);
    float inside = 1.0 - smoothstep(0.42, 0.495, max(d.x, d.y));
    if (inside <= 0.0) return 1.0;
    float t = shadowTexel * 0.75;
    float z = p.z - 0.0012;
    float s = texture(shadowMap, vec3(p.xy + vec2(-t, -t), z)) + texture(shadowMap, vec3(p.xy + vec2(t, -t), z))
            + texture(shadowMap, vec3(p.xy + vec2(-t, t), z)) + texture(shadowMap, vec3(p.xy + vec2(t, t), z));
    return mix(1.0, smoothstep(0.3, 0.7, s * 0.25), inside);
  }

  /** Light of the lamps, windows and headlights around: colour, and the direction it comes from. */
  vec3 lampsAt(vec3 world, vec3 n, out vec3 from) {
    vec2 uv = (world.xz + n.xz * 0.35 - fieldBox.xy) * fieldBox.zw;
    vec4 o = texture(fieldFrom, uv);
    vec3 l = texture(fieldLight, uv).rgb;
    vec3 d = o.xyz / max(o.w, 0.0001);
    d.y -= world.y;
    from = normalize(d + vec3(0.0, 0.05, 0.0));
    // Above the lamps their light thins out.
    return l * (1.0 - smoothstep(0.0, 5.0, -d.y));
  }

  vec3 airOf(vec3 dir) {
    float to = dot(normalize(dir.xz + 0.0001), glowTo);
    float warm = smoothstep(-0.5, 1.0, to);
    float low = max(0.0, 1.0 - abs(dir.y) / (length(dir) * 0.24 + 0.0001));
    return mix(mix(hazeCold, hazeWarm, warm * warm), ember, pow(max(to, 0.0), 26.0) * low * low * 0.85);
  }

  vec3 throughAir(vec3 col, vec3 world) {
    vec3 to = world - cameraPosition;
    float d = length(to);
    float thick = 1.0 - exp(-d / hazeAt * (1.0 + rain * 0.8));
    thick *= mix(1.0, 0.55, smoothstep(0.0, 26.0, world.y));
    return mix(col, airOf(to), thick);
  }

  /** When everything else falls back, only one person keeps the colour. */
  vec3 drained(vec3 col, float keep) {
    float g = dot(col, vec3(0.24, 0.64, 0.12));
    return mix(col, g * vec3(0.62, 0.78, 1.0) * 0.72, drain * (1.0 - keep));
  }
`;
