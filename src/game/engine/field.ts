import * as THREE from "three";
import type { Air } from "./air";

/** Something that lights its surroundings: a street lamp, a window, a headlight. */
export type Lamp = {
  at: [number, number, number];
  color: string;
  power: number;
  /** Metres at which half of the light is left. */
  reach: number;
  /** Windows light only what is in front of them. */
  facing?: [number, number];
};

const MOST = 48;

const SCREEN = /* glsl */ `
  out vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * All lamps of a place in one small picture seen from above. A surface looks up the light at its
 * place once instead of asking forty lamps, and moving lights are painted in anew for every frame.
 */
export class Field {
  private readonly still: THREE.WebGLRenderTarget;
  private readonly live: THREE.WebGLRenderTarget;
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly copy: THREE.Scene;
  private readonly moving: THREE.Scene;
  private readonly spots: THREE.InstancedBufferGeometry;
  private readonly where: THREE.InstancedBufferAttribute;
  private readonly tint: THREE.InstancedBufferAttribute;
  private readonly way: THREE.InstancedBufferAttribute;
  private count = 0;
  private readonly tone = new THREE.Color();

  constructor(
    private readonly air: Air,
    readonly box: { x: number; z: number; w: number; d: number },
    private readonly lamps: Lamp[],
  ) {
    const wide = 256;
    const high = Math.round((wide * box.d) / box.w);
    const make = () =>
      new THREE.WebGLRenderTarget(wide, high, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    this.still = make();
    this.live = make();
    air.uniforms.fieldLight.value = this.live.textures[0];
    air.uniforms.fieldFrom.value = this.live.textures[1];
    air.uniforms.fieldBox.value.set(box.x, box.z, 1 / box.w, 1 / box.d);

    this.copy = new THREE.Scene();
    this.copy.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          depthTest: false,
          depthWrite: false,
          vertexShader: SCREEN,
          fragmentShader: /* glsl */ `
            in vec2 vUv;
            uniform sampler2D a;
            uniform sampler2D b;
            layout(location = 0) out vec4 light;
            layout(location = 1) out vec4 from;
            void main() { light = texture(a, vUv); from = texture(b, vUv); }`,
          uniforms: { a: { value: this.still.textures[0] }, b: { value: this.still.textures[1] } },
        }),
      ),
    );

    this.spots = new THREE.InstancedBufferGeometry();
    this.spots.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    this.spots.setIndex([0, 1, 2, 0, 2, 3]);
    this.where = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    this.way = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    for (const [n, a] of [["where", this.where], ["tint", this.tint], ["way", this.way]] as const) {
      a.setUsage(THREE.DynamicDrawUsage);
      this.spots.setAttribute(n, a);
    }
    this.moving = new THREE.Scene();
    const mesh = new THREE.Mesh(
      this.spots,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        vertexShader: /* glsl */ `
          in vec4 where;
          in vec4 tint;
          in vec4 way;
          uniform vec4 fieldBox;
          out vec2 vAt;
          flat out vec4 vWhere;
          flat out vec4 vTint;
          flat out vec4 vWay;
          void main() {
            float r = where.w * 4.0;
            vAt = where.xz + way.xy * where.w * 1.6 * step(0.01, way.z) + position.xy * r;
            vWhere = where; vTint = tint; vWay = way;
            gl_Position = vec4((vAt - fieldBox.xy) * fieldBox.zw * 2.0 - 1.0, 0.0, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          in vec2 vAt;
          flat in vec4 vWhere;
          flat in vec4 vTint;
          flat in vec4 vWay;
          layout(location = 0) out vec4 light;
          layout(location = 1) out vec4 from;
          void main() {
            vec2 o = vWhere.xz - vAt;
            float d = length(o);
            float s = vWhere.w;
            float w = vTint.a / (1.0 + d * d / (s * s)) * smoothstep(4.0 * s, 1.5 * s, d);
            // Headlights and beacons shine one way.
            if (vWay.z > 0.01) w *= smoothstep(1.0 - vWay.z, 1.0 - vWay.z * 0.45, dot(-o / max(d, 0.01), vWay.xy)) * smoothstep(0.0, 1.0, d);
            light = vec4(vTint.rgb * w, 0.0);
            float l = w * max(vTint.r, max(vTint.g, vTint.b));
            from = vec4(o.x, vWhere.y, o.y, 1.0) * l;
          }`,
        uniforms: { fieldBox: air.uniforms.fieldBox },
      }),
    );
    mesh.frustumCulled = false;
    this.moving.add(mesh);
  }

  /** Paints the lamps that never move. */
  prepare(r: THREE.WebGLRenderer) {
    this.begin();
    r.setRenderTarget(this.still);
    r.setClearColor(0x000000, 0);
    r.clear();
    for (let i = 0; i < this.lamps.length; i += MOST) {
      this.begin();
      for (const l of this.lamps.slice(i, i + MOST)) this.shine(l.at[0], l.at[1], l.at[2], l.color, l.power, l.reach, l.facing?.[0], l.facing?.[1], l.facing ? 1.05 : 0);
      this.flush();
      r.render(this.moving, this.flat);
    }
    this.begin();
  }

  begin() {
    this.count = 0;
  }

  /** A moving light for this frame. `open` is how wide it shines, 0 for all around. */
  shine(x: number, y: number, z: number, color: string | THREE.Color, power: number, reach: number, dx = 0, dz = 0, open = 0) {
    if (this.count >= MOST) return;
    const i = this.count++;
    const c = typeof color === "string" ? this.tone.set(color) : color;
    this.where.setXYZW(i, x, y, z, reach);
    this.tint.setXYZW(i, c.r, c.g, c.b, power);
    this.way.setXYZW(i, dx, dz, open, 0);
  }

  private flush() {
    this.spots.instanceCount = this.count;
    for (const a of [this.where, this.tint, this.way]) a.needsUpdate = true;
  }

  render(r: THREE.WebGLRenderer) {
    this.flush();
    r.setRenderTarget(this.live);
    r.render(this.copy, this.flat);
    if (this.count) r.render(this.moving, this.flat);
  }
}
