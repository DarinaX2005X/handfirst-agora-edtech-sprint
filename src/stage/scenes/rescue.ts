import * as THREE from "three";
import { bone } from "../bones";
import { loadFigure, Person } from "../figure";
import { clothFor, LIGHT_GLSL } from "../material";
import { LOOKS } from "../people";
import { mandarin, phone, stool } from "../props";
import { solve, wear } from "../pose";
import { CASTS, Lamp, type Shot } from "../studio";
import { lying, pressing } from "./poses";

const WAVES = 6;
const CHEST = new THREE.Vector3(0, 0.24, 0);

type Loose = { mesh: THREE.Object3D; y: number; far: number; hop: number; speed: number; roll: number };

/** Somebody has collapsed in the street, and somebody else is pushing on the chest. */
export class Rescue implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  readonly lamp: Lamp;
  private lan!: Person;
  private minh!: Person;
  private up!: ReturnType<typeof solve>;
  private down!: ReturnType<typeof solve>;
  private flat!: ReturnType<typeof solve>;
  private readonly floor: THREE.ShaderMaterial;
  private readonly waves = Array.from({ length: WAVES }, () => new THREE.Vector2(-10, 0));
  private next = 0;
  private readonly loose: Loose[] = [];
  private time = 0;

  constructor() {
    this.lamp = new Lamp(
      new THREE.Vector3(0.6, 1, 0.62),
      new THREE.Vector3(0.12, 0.35, -0.1),
      1.45,
      new THREE.Vector3(-0.8, 0.35, -0.5),
      "#A6F2D9",
    );
    this.floor = tiles(this.lamp, this.waves);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 9).rotateX(-Math.PI / 2).translate(0, 0, 2.9), this.floor);
    this.scene.add(ground, wall(this.lamp));
    this.things();
  }

  async load() {
    const [a, b] = await Promise.all([loadFigure("lan"), loadFigure("minh")]);
    this.lan = new Person(a, clothFor(LOOKS.lan, this.lamp.light));
    this.minh = new Person(b, clothFor(LOOKS.minh, this.lamp.light));
    for (const p of [this.lan, this.minh]) {
      p.mesh.layers.enable(CASTS);
      this.scene.add(p.mesh);
    }
    this.up = solve(this.lan, pressing(0));
    this.down = solve(this.lan, pressing(1));
    this.flat = solve(this.minh, lying);
    this.press(0);
  }

  /** How far the chest is pressed at this moment, 0 to 1. */
  press(depth: number) {
    if (!this.lan) return;
    wear(this.lan, this.up, this.down, depth);
    const dent = (this.minh.mesh.material as THREE.ShaderMaterial).uniforms.dent.value as THREE.Vector4;
    dent.set(CHEST.x, CHEST.y, CHEST.z, depth * 0.055);
    // The head of the lying person nods a little with each push.
    wear(this.minh, this.flat);
    this.minh.bones[bone("neck")].rotateX(-depth * 0.05);
    this.minh.bones[bone("head")].rotateX(depth * 0.03);
  }

  /** A push has reached its deepest point: the wave leaves the chest. */
  beat(strength = 1) {
    this.waves[this.next].set(this.time, strength);
    this.next = (this.next + 1) % WAVES;
  }

  /** Moves everything that lives by itself. Seconds. */
  tick(dt: number) {
    this.time += dt;
    this.floor.uniforms.time.value = this.time;
    for (const l of this.loose) {
      for (const w of this.waves) {
        const front = (this.time - w.x) * 2.4;
        if (front >= l.far && front - dt * 2.4 < l.far)
          l.speed = Math.max(l.speed, w.y * l.hop * Math.max(0.25, 1 - l.far * 0.32));
      }
      if (l.speed === 0 && l.mesh.position.y <= l.y) continue;
      l.speed -= 9.8 * dt;
      l.mesh.position.y += l.speed * dt;
      l.mesh.rotation.z -= l.roll * dt * Math.max(0, l.mesh.position.y - l.y) * 40;
      if (l.mesh.position.y <= l.y) {
        l.mesh.position.y = l.y;
        l.speed = l.speed < -0.35 ? -l.speed * 0.28 : 0;
      }
    }
  }

  private add(mesh: THREE.Object3D, x: number, y: number, z: number, hop = 0, roll = 0) {
    mesh.position.set(x, y, z);
    mesh.traverse((o) => o.layers.enable(CASTS));
    this.scene.add(mesh);
    if (hop) this.loose.push({ mesh, y, far: Math.hypot(x - CHEST.x, z - CHEST.z), hop, speed: 0, roll });
  }

  private things() {
    const light = this.lamp.light;
    this.add(mandarin(light, 0.043, 0.2), -0.92, 0.039, 0.46, 0.95, 1.6);
    this.add(mandarin(light, 0.041, 2.2), -0.7, 0.037, 0.66, 1.05, -1.2);
    this.add(mandarin(light, 0.044, 4.4), 0.62, 0.04, 0.6, 1, 1.1);
    this.add(mandarin(light, 0.04, 5.6), 0.86, 0.036, 0.42, 0.9, -1.5);
    this.add(mandarin(light, 0.042, 1.2), 0.98, 0.038, 0.78, 1, 1.8);
    // The phone lies on the ground with the speaker on.
    const mobile = phone(light, dialled("115"));
    mobile.rotation.y = 0.5;
    this.add(mobile, -0.36, 0.006, 0.5, 0.35);
    const seat = stool(light);
    seat.rotation.set(0, 2.2, 1.44, "YXZ");
    this.add(seat, 1.22, 0.15, -0.72);
  }
}

/** The lit screen of a phone that has dialled a number. */
export function dialled(number: string) {
  const c = document.createElement("canvas");
  c.width = 146;
  c.height = 308;
  const p = c.getContext("2d")!;
  p.fillStyle = "#FFF1E4";
  p.fillRect(0, 0, 146, 308);
  p.fillStyle = "#4A0F24";
  p.textAlign = "center";
  p.font = "800 66px 'Phudu Variable', sans-serif";
  p.fillText(number, 73, 122);
  p.fillStyle = "#15907F";
  p.beginPath();
  p.roundRect(24, 236, 98, 44, 22);
  p.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
}

const PLAIN = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Cement floor tiles with a flower on each, laid the way it is done in old houses in the south. */
function tiles(lamp: Lamp, waves: THREE.Vector2[]) {
  return new THREE.ShaderMaterial({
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
          float front = (time - waves[i].x) * 2.4 - d;
          light += waves[i].y * smoothstep(0.0, 0.12, front) * exp(-max(front, 0.0) * 2.6) * exp(-d * 0.62);
        }
        vec3 awake = mix(mix(mix(mid, high, 0.55), hot, figure), dark, fill(line) * 0.8);
        col = mix(col, awake, clamp(light, 0.0, 1.0));

        float open = crisp(0.5, lightReaches(vWorld + vec3(0.0, 0.004, 0.0), 0.0015), 0.1);
        col = mix(col * vec3(0.5, 0.4, 0.55), col, open);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    uniforms: {
      ...lamp.light,
      time: { value: 0 },
      waves: { value: waves },
      deep: { value: new THREE.Color("#4F1029") },
      mid: { value: new THREE.Color("#65183A") },
      high: { value: new THREE.Color("#7E2445") },
      hot: { value: new THREE.Color("#FF6A5E") },
      dark: { value: new THREE.Color("#3A0A1E") },
    },
  });
}

/** The wall belongs to the page behind the canvas; only its painted foot and the shadows are drawn here. */
function wall(lamp: Lamp) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    vertexShader: PLAIN,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform vec3 foot;
      uniform vec3 band;
      uniform vec3 shadow;
      ${LIGHT_GLSL}
      void main() {
        float w = fwidth(vWorld.y);
        float low = 1.0 - smoothstep(0.36 - w, 0.36 + w, vWorld.y);
        float line = low * smoothstep(0.33 - w, 0.33 + w, vWorld.y);
        float open = crisp(0.5, lightReaches(vWorld, 0.002), 0.12);
        vec3 col = mix(foot, band, line);
        col = mix(col * 0.62, col, open);
        float a = max(low, (1.0 - open) * 0.42);
        gl_FragColor = vec4(mix(shadow, col, low), 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }`,
    uniforms: {
      ...lamp.light,
      foot: { value: new THREE.Color("#0C655D") },
      band: { value: new THREE.Color("#FFD9CF") },
      shadow: { value: new THREE.Color("#06443F") },
    },
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(14, 6).translate(0, 3, -1.5), material);
}
