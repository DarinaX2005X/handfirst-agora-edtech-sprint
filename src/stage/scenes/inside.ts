import * as THREE from "three";
import { bone } from "../bones";
import { loadFigure, Person } from "../figure";
import { ground, JADE, Pulse } from "../ground";
import { clothFor } from "../material";
import { LOOKS } from "../people";
import { pointOn, solve, wear } from "../pose";
import { CASTS, Lamp, type Shot } from "../studio";
import { lying, pressing } from "./poses";

/** The deepest a hand can go in this picture, in centimetres. */
export const DEEPEST = 7;

type V = [number, number, number];

/** What a push does inside the body: the heart is squeezed, and blood runs to the brain. */
export class Inside implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(20, 1, 0.1, 40);
  readonly lamp = new Lamp(new THREE.Vector3(0.35, 1, 0.7), new THREE.Vector3(-0.1, 0.35, 0), 1.2, new THREE.Vector3(-0.7, 0.5, -0.5), "#A6F2D9");
  private readonly pulse = new Pulse();
  private lan!: Person;
  private minh!: Person;
  private up!: ReturnType<typeof solve>;
  private down!: ReturnType<typeof solve>;
  private flat!: ReturnType<typeof solve>;
  private heart!: THREE.Mesh;
  private brain!: THREE.Group;
  private readonly stream = { value: 0 };
  private readonly rush = { value: 0 };
  private readonly fresh = { value: 0.15 };
  private cm = 0;

  async load() {
    this.scene.add(ground(this.lamp, this.pulse, 1.35, { ...JADE, deep: "#06443F", mid: "#0A554E", high: "#0F6A61", dark: "#053A36" }));
    const [a, b, h, br] = await Promise.all([loadFigure("lan"), loadFigure("minh"), loadFigure("heart"), loadFigure("brain")]);
    this.lan = new Person(a, clothFor(LOOKS.lan, this.lamp.light));
    this.minh = new Person(b, clothFor(LOOKS.glass, this.lamp.light));
    for (const p of [this.lan, this.minh]) {
      p.mesh.layers.enable(CASTS);
      this.scene.add(p.mesh);
    }
    this.up = solve(this.lan, pressing(0));
    this.down = solve(this.lan, pressing(1));
    this.flat = solve(this.minh, lying);
    wear(this.minh, this.flat);
    this.organs(h.geometry, br.geometry);
    this.push(0, 0);
  }

  /** Sets how deep the hands are, in centimetres. */
  push(cm: number, dt: number) {
    const before = this.cm;
    this.cm = cm;
    const depth = cm / 5.5;
    wear(this.lan, this.up, this.down, depth);
    ((this.minh.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4).set(0, 0.24, 0, cm / 100);
    const squeeze = Math.min(1, cm / 6);
    const size = this.heart.userData.size as number;
    this.heart.scale.set(size * (1 + squeeze * 0.12), size * (1 - squeeze * 0.44), size * (1 + squeeze * 0.1));
    this.heart.position.y = this.heart.userData.y - squeeze * 0.026;
    if (dt > 0) {
      const speed = Math.max(0, (cm - before) / dt);
      this.rush.value += (Math.min(1, speed / 38) - this.rush.value) * Math.min(1, dt * (speed > 4 ? 22 : 5));
      this.stream.value += this.rush.value * dt * 2.6;
      this.fresh.value += (this.rush.value * 2.6 - 0.36) * dt;
      this.fresh.value = Math.min(1, Math.max(0.08, this.fresh.value));
    }
  }

  beat() {
    this.pulse.beat(0.6);
  }

  tick(dt: number) {
    this.pulse.tick(dt);
  }

  private organs(heart: THREE.BufferGeometry, brainShape: THREE.BufferGeometry) {
    const inside = (b: string, p: V) => new THREE.Vector3(...pointOn(this.minh, this.flat, b, p));
    const heartAt = inside("chest", [0.014, 1.205, 0.022]);

    this.heart = new THREE.Mesh(heart, flesh("#FF5B5C", "#B3173E", this.lamp));
    this.heart.position.copy(heartAt);
    this.heart.userData.y = heartAt.y;
    this.heart.userData.size = 1.12;
    this.heart.renderOrder = 6;
    this.scene.add(this.heart);

    const skull = inside("head", [0, 1.618, 0.0]);
    this.brain = new THREE.Group();
    const brain = new THREE.Mesh(brainShape, flesh("#FFB7B4", "#D9637E", this.lamp, this.fresh));
    brain.scale.setScalar(0.94);
    brain.rotation.z = 0.12;
    brain.renderOrder = 6;
    this.brain.add(brain);
    this.brain.position.copy(skull);
    this.scene.add(this.brain);

    const tube = (points: THREE.Vector3[], r: number, offset: number, back = false) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, r, 10), vessel(this.stream, this.rush, curve.getLength(), offset, back));
      m.renderOrder = back ? 4 : 5;
      this.scene.add(m);
    };
    const arch = inside("chest", [0.0, 1.31, 0.03]);
    for (const s of [1, -1])
      tube(
        [
          heartAt.clone().add(new THREE.Vector3(-0.035, 0.01, s * -0.008)),
          arch.clone().add(new THREE.Vector3(0, 0.012, s * -0.012)),
          inside("neck", [s * 0.026, 1.38, 0.018]),
          inside("neck", [s * 0.03, 1.45, 0.024]),
          inside("head", [s * 0.028, 1.53, 0.02]),
          skull.clone().add(new THREE.Vector3(0.05, 0, s * -0.02)),
        ],
        0.0085,
        s * 0.13,
      );
    // Down to the belly and the legs, thinner and further away.
    tube(
      [
        arch.clone(),
        inside("chest", [0.012, 1.27, -0.03]),
        inside("spine", [0.01, 1.08, -0.03]),
        inside("hips", [0.0, 0.94, -0.02]),
        inside("thighL", [0.06, 0.86, 0.0]),
        inside("thighL", [0.09, 0.62, 0.0]),
      ],
      0.0075,
      0.4,
      true,
    );
    this.minh.bones[bone("head")].updateMatrixWorld();
  }
}

/** Seen through the body, so it is drawn over it. */
function flesh(lit: string, shade: string, lamp: Lamp, fresh?: { value: number }) {
  return new THREE.ShaderMaterial({
    depthTest: true,
    transparent: true,
    vertexShader: /* glsl */ `
      attribute vec2 extra;
      varying vec3 vN;
      varying vec3 vW;
      varying float vShade;
      void main() {
        vShade = extra.y;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
        gl_Position.z = gl_Position.z * 0.02 - gl_Position.w * 0.97;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vW;
      varying float vShade;
      uniform vec3 key;
      uniform vec3 lit;
      uniform vec3 shade;
      uniform vec3 pale;
      uniform float fresh;
      float crisp(float e, float v, float s) { float w = max(fwidth(v), s); return smoothstep(e - w, e + w, v); }
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float d = dot(n, key);
        vec3 a = mix(pale, lit, fresh);
        vec3 b = mix(pale * 0.72, shade, fresh);
        vec3 col = mix(b, a, crisp(0.12, d, 0.03));
        col = mix(col, mix(a, vec3(1.0), 0.35), crisp(0.86, d, 0.03));
        col = mix(col, b * 0.7, crisp(0.72, 1.0 - max(dot(n, v), 0.0), 0.05) * 0.6);
        col = mix(col, b * 0.62, (1.0 - smoothstep(0.55, 0.9, vShade)) * 0.85);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: {
      key: lamp.light.key,
      lit: { value: new THREE.Color(lit) },
      shade: { value: new THREE.Color(shade) },
      pale: { value: new THREE.Color("#6FA9A0") },
      fresh: fresh ?? { value: 1 },
    },
  });
}

/** Blood on its way: bright portions that run while the chest goes down and stand still while it rests. */
function vessel(stream: { value: number }, rush: { value: number }, length: number, offset: number, back: boolean) {
  return new THREE.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      uniform float rush;
      void main() {
        vUv = uv;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position + normal * rush * 0.0022, 1.0);
        gl_Position = projectionMatrix * viewMatrix * w;
        gl_Position.z = gl_Position.z * 0.02 - gl_Position.w * ${back ? "0.955" : "0.965"};
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      uniform float stream;
      uniform float rush;
      uniform float offset;
      uniform float span;
      uniform vec3 wall;
      uniform vec3 blood;
      uniform vec3 bright;
      void main() {
        float s = fract(vUv.x * span - stream * 3.2 + offset);
        float cell = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.5, 0.58, s));
        vec3 col = mix(blood, bright, cell * (0.35 + 0.65 * rush));
        col = mix(wall, col, 0.35 + 0.65 * max(cell, rush));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        gl_FragColor *= 1.0 - smoothstep(0.72, 1.0, vUv.x) * ${back ? "1.0" : "0.0"};
      }`,
    uniforms: {
      stream,
      rush,
      offset: { value: offset },
      span: { value: length * 7 },
      wall: { value: new THREE.Color(back ? "#1C6F66" : "#8E2B4A") },
      blood: { value: new THREE.Color(back ? "#A83A56" : "#D92E4B") },
      bright: { value: new THREE.Color(back ? "#E0626A" : "#FFB0A2") },
    },
  });
}
