import * as THREE from "three";
import { Studio } from "@/stage/studio";
import { SHADOW, type Air } from "./air";
import { CardClock } from "./clock";
import type { Field } from "./field";
import { LAYER } from "./layers";
import { noise } from "./noise";
import { paint, sheet } from "./paint";

/** What one feels, as numbers the picture is made with. All rest at 0. */
export type Feel = {
  /** The edges close in: 0 wide awake, 1 only the middle is left. */
  narrow: number;
  /** Everything streams past the middle: running, falling. */
  rush: number;
  /** A push has reached its deepest point. */
  pulse: number;
  /** Light of a shock or a camera flash. */
  flash: number;
  /** How strongly things behind the focus blur. */
  blur: number;
  /** Metres to the furthest person who needs help. Everybody up to there stays sharp. */
  focus: number;
  /** Tears and tiredness: the picture swims. */
  swim: number;
  /** 0 the picture, 1 black. */
  dark: number;
};

export const feel = (): Feel => ({ narrow: 0, rush: 0, pulse: 0, flash: 0, blur: 0, focus: 4, swim: 0, dark: 0 });

export type Stage = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  air: Air;
  field: Field;
  /** The middle of what throws shadows. */
  centre: THREE.Vector3; /** Nothing on the ground mirrors anything. */ dry?: boolean; /** 1: no blur, 2: shadows only now and then. */ light?: number };

const STEPS = 5;
const COMPACT = { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } as const;

/** How far something lies behind the last one who has to stay sharp: 0 not at all, 1 far away. */
const BEHIND = /* glsl */ `
  uniform sampler2D depth; uniform vec2 reach; uniform float sharp, blur;
  float behind(vec2 uv) {
    float metres = reach.x * reach.y / (reach.y - texture(depth, uv).r * (reach.y - reach.x));
    float past = max(0.0, metres - sharp) / sharp;
    return min(1.0, blur * (1.0 - exp(-past * 1.4)));
  }`;
/** Metres behind the middle of somebody that belong to the body. */
const BODY = 1.2;

const SCREEN = /* glsl */ `
  in vec3 position;
  out vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Draws the stage: shadows, the wet ground, the picture itself, and all that happens to it afterwards. */
export class Picture {
  readonly renderer: THREE.WebGLRenderer;
  readonly mirror = { map: { value: null as THREE.Texture | null }, matrix: { value: new THREE.Matrix4() }, on: { value: 1 } };
  /** Edges are smoothed by the graphics card with this many samples, or by the last pass when it is 0. */
  samples = 0;
  private main!: THREE.WebGLRenderTarget;
  private low!: THREE.WebGLRenderTarget;
  private quarter!: THREE.WebGLRenderTarget;
  private eighth!: THREE.WebGLRenderTarget;
  private distance!: THREE.WebGLRenderTarget;
  private glow: THREE.WebGLRenderTarget[] = [];
  private readonly shadow: THREE.WebGLRenderTarget;
  private readonly sun = new THREE.OrthographicCamera(-6.5, 6.5, 6.5, -6.5, 0.5, 34);
  private readonly under = new THREE.PerspectiveCamera();
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new THREE.Mesh(sheet());
  private readonly quadScene = new THREE.Scene();
  private readonly passes;
  private readonly bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  private readonly v = new THREE.Vector3();
  private readonly w = new THREE.Vector3();
  width = 0;
  height = 0;
  private turn = 0;
  /** Set it to learn where the time goes. */
  clock: CardClock | null = null;

  /** The game draws with the one graphics context of the site, into the upper left corner of its buffer. */
  constructor(readonly studio = Studio.get()) {
    this.renderer = studio.renderer;
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.shadow = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false });
    const depth = new THREE.DepthTexture(SHADOW, SHADOW, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.shadow.depthTexture = depth;
    this.under.matrixAutoUpdate = false;
    this.passes = this.make();
  }

  private make() {
    const v = <T,>(value: T) => ({ value });
    const pass = (fragment: string, uniforms: Record<string, { value: unknown }>) =>
      paint({ vertex: SCREEN, fragment: `in vec2 vUv; layout(location = 0) out vec4 color;\n${fragment}`, uniforms, depthTest: false, depthWrite: false });
    const texel = () => v(new THREE.Vector2());
    return {
      /** Keeps only what is brighter than paper. */
      bright: pass(
        /* glsl */ `
        uniform sampler2D map; uniform vec2 texel;
        vec3 at(vec2 o) { vec3 c = min(texture(map, vUv + o * texel).rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.85, 2.2, l) ; }
        void main() { color = vec4(0.25 * (at(vec2(-1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0))), 1.0); }`,
        { map: v(null), texel: texel() },
      ),
      /** One size larger: the glow of the smaller picture is laid over that of this one. */
      grow: pass(
        /* glsl */ `
        uniform sampler2D map; uniform sampler2D own; uniform vec2 texel; uniform float share;
        void main() {
          vec3 c = texture(map, vUv + texel * 0.75).rgb + texture(map, vUv - texel * 0.75).rgb;
          c += texture(map, vUv + texel * vec2(0.75, -0.75)).rgb + texture(map, vUv + texel * vec2(-0.75, 0.75)).rgb;
          color = vec4(texture(own, vUv).rgb + c * 0.25 * share, 1.0);
        }`,
        { map: v(null), own: v(null), texel: texel(), share: v(1) },
      ),
      /**
       * The blur of the distance. Only what lies behind the people who matter is taken out of the picture, so no
       * colour of somebody who stays sharp can run into it. A quarter as large, with the share of it in the fourth number.
       */
      apart: pass(
        /* glsl */ `
        uniform sampler2D map; uniform vec2 texel; ${BEHIND}
        void main() {
          vec4 sum = vec4(0.0);
          for (int i = 0; i < 4; i++) {
            vec2 uv = vUv + vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * texel;
            float share = behind(uv);
            sum += vec4(min(texture(map, uv).rgb, vec3(9.0)) * share, share);
          }
          color = sum * 0.25;
        }`,
        { map: v(null), depth: v(null), texel: texel(), reach: v(new THREE.Vector2()), sharp: v(4), blur: v(0) },
      ),
      /** The mean of four by four points: half as large again. */
      shrink: pass(
        /* glsl */ `
        uniform sampler2D map; uniform vec2 texel;
        void main() { color = 0.25 * (texture(map, vUv + texel) + texture(map, vUv - texel) + texture(map, vUv + vec2(texel.x, -texel.y)) + texture(map, vUv + vec2(-texel.x, texel.y))); }`,
        { map: v(null), texel: texel() },
      ),
      /** Laid together again: the further away, the more of the smaller picture. */
      veil: pass(
        /* glsl */ `
        uniform sampler2D map; uniform sampler2D wide; uniform vec2 texel; uniform vec2 fine; ${BEHIND}
        // Eight points on a ring: a lamp far away becomes a round spot.
        vec4 around(sampler2D from, vec2 o) {
          vec2 d = o * 0.7071;
          vec4 sum = texture(from, vUv + d) + texture(from, vUv - d) + texture(from, vUv + vec2(d.x, -d.y)) + texture(from, vUv + vec2(-d.x, d.y));
          return sum + texture(from, vUv + vec2(o.x, 0.0)) + texture(from, vUv - vec2(o.x, 0.0)) + texture(from, vUv + vec2(0.0, o.y)) + texture(from, vUv - vec2(0.0, o.y));
        }
        void main() {
          // The nearest of the points below decides, so that an edge of somebody sharp stays sharp.
          float share = min(min(behind(vUv + fine), behind(vUv - fine)), min(behind(vUv + vec2(fine.x, -fine.y)), behind(vUv + vec2(-fine.x, fine.y))));
          if (share < 0.01) { color = vec4(0.0); return; }
          vec4 a = around(map, texel * 1.1), b = around(wide, texel * 3.4);
          vec3 soft = mix(a.rgb / max(a.a, 0.001), b.rgb / max(b.a, 0.001), smoothstep(0.25, 0.85, share));
          color = vec4(soft, 1.0) * smoothstep(0.02, 0.2, share);
        }`,
        { map: v(null), wide: v(null), depth: v(null), texel: texel(), fine: texel(), reach: v(new THREE.Vector2()), sharp: v(4), blur: v(0) },
      ),
      last: pass(
        /* glsl */ `
        uniform sampler2D map; uniform sampler2D glow; uniform sampler2D soft; uniform sampler2D spots;
        uniform vec2 texel; uniform float time, narrow, rush, pulse, flash, blur, swim, dark, aspect, smoothing;
        vec3 shot(vec2 uv) {
          vec3 c = texture(map, uv).rgb;
          if (blur > 0.01) { vec4 s = texture(soft, uv); c = c * (1.0 - s.a) + s.rgb; }
          return c;
        }
        // Without help from the graphics card the edges are smoothed here (after FXAA by Timothy Lottes).
        vec3 smoothed(vec2 uv) {
          vec3 m = shot(uv);
          if (smoothing < 0.5) return m;
          const vec3 L = vec3(0.3, 0.59, 0.11);
          vec3 a = texture(map, uv + texel * vec2(-0.5, -0.5)).rgb, b = texture(map, uv + texel * vec2(0.5, -0.5)).rgb;
          vec3 c = texture(map, uv + texel * vec2(-0.5, 0.5)).rgb, d = texture(map, uv + texel * vec2(0.5, 0.5)).rgb;
          float la = sqrt(dot(a, L)), lb = sqrt(dot(b, L)), lc = sqrt(dot(c, L)), ld = sqrt(dot(d, L)), lm = sqrt(dot(m, L));
          float lo = min(lm, min(min(la, lb), min(lc, ld))), hi = max(lm, max(max(la, lb), max(lc, ld)));
          if (hi - lo < max(0.03, hi * 0.1)) return m;
          vec2 dir = vec2(-((la + lb) - (lc + ld)), (la + lc) - (lb + ld));
          float k = max((la + lb + lc + ld) * 0.03, 0.008);
          dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + k), -6.0, 6.0) * texel;
          vec3 one = 0.5 * (shot(uv - dir / 6.0) + shot(uv + dir / 6.0));
          vec3 two = one * 0.5 + 0.25 * (shot(uv - dir * 0.5) + shot(uv + dir * 0.5));
          float lt = sqrt(dot(two, L));
          return lt < lo || lt > hi ? one : two;
        }
        void main() {
          vec2 q = vUv - 0.5;
          vec2 uv = vUv;
          uv += (vec2(texture(spots, vUv * 0.5 + time * 0.03).g, texture(spots, vUv * 0.5 - time * 0.027).g) - 0.5) * 0.02 * swim;
          uv = 0.5 + (uv - 0.5) * (1.0 - pulse * 0.012);
          vec2 e = q * vec2(aspect, 1.0) / sqrt(aspect);
          float r = length(e);
          float away = max(narrow * 0.7, rush);
          vec3 c;
          float side = smoothstep(0.24, 0.75, r) * away;
          if (side > 0.004) {
            // At the edges the colours come apart and stream outwards; the middle stays clear.
            vec2 o = q * side;
            c = smoothed(uv) * 0.4;
            c.r += shot(uv - o * 0.018).r * 0.6;
            c.g += shot(uv - o * 0.034).g * 0.6;
            c.b += shot(uv - o * 0.052).b * 0.6;
            if (rush > 0.01) {
              vec3 s = vec3(0.0);
              for (int i = 1; i < 6; i++) s += shot(uv - o * 0.05 * float(i)).rgb;
              c = mix(c, s / 5.0, smoothstep(0.0, 0.3, side) * 0.75);
            }
          } else c = smoothed(uv);
          c += texture(glow, uv).rgb * (0.16 + 0.1 * narrow);
          float close = smoothstep(0.86 - narrow * 0.52, 0.3 - narrow * 0.16, r);
          c *= mix(mix(0.62, 0.05, narrow), 1.0, close);
          c = mix(c, vec3(dot(c, vec3(0.25, 0.6, 0.15))) * vec3(0.7, 0.72, 1.0), narrow * (1.0 - close) * 0.8);
          c += flash * vec3(1.0, 0.95, 0.9) * (0.7 + 0.6 * (1.0 - r));
          // Colours stay as they were chosen; only what is brighter than paper rolls off.
          vec3 over = max(c - 0.62, 0.0);
          c = min(c, 0.62) + 0.38 * (1.0 - exp(-over / 0.52));
          c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
          c = max(c, vec3(0.006, 0.005, 0.013));
          c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
          float grain = fract(sin(dot(gl_FragCoord.xy + fract(time * 7.0) * 311.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          c += grain * (0.02 + 0.03 * narrow);
          color = vec4(c * (1.0 - dark), 1.0);
        }`,
        {
          map: v(null), glow: v(null), soft: v(null), spots: v(noise()), texel: texel(), time: v(0), narrow: v(0), rush: v(0), pulse: v(0), flash: v(0), blur: v(0), swim: v(0), dark: v(0), aspect: v(1), smoothing: v(0),
        },
      ),
    };
  }

  /** Lets the card compile what a scene and the passes need, side by side and without holding up the page. */
  async prepare(scene: THREE.Scene) {
    const passes = new THREE.Scene();
    if (!this.ready) for (const m of Object.values(this.passes)) passes.add(new THREE.Mesh(this.quad.geometry, m));
    this.ready = true;
    await Promise.all([this.renderer.compileAsync(scene, this.under), this.renderer.compileAsync(passes, this.flat)]);
  }
  private ready = false;

  measure() {
    this.clock = new CardClock(this.renderer.getContext());
  }

  size(w: number, h: number) {
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    for (const t of [this.main, this.low, this.quarter, this.eighth, this.distance, ...this.glow]) t?.dispose();
    this.studio.reserve(w, h);
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.main = new THREE.WebGLRenderTarget(w, h, { ...COMPACT, samples: this.samples, depthTexture: depth, generateMipmaps: false });
    const mw = Math.round(w / 3), mh = Math.round(h / 3);
    this.low = new THREE.WebGLRenderTarget(mw, mh, { ...COMPACT, generateMipmaps: false });
    this.mirror.map.value = this.low.texture;
    const hw = w >> 1, hh = h >> 1;
    const half = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false } as const;
    this.quarter = new THREE.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), half);
    this.eighth = new THREE.WebGLRenderTarget(Math.max(1, w >> 3), Math.max(1, h >> 3), half);
    this.distance = new THREE.WebGLRenderTarget(hw, hh, half);
    this.glow = Array.from({ length: STEPS }, (_, i) => new THREE.WebGLRenderTarget(Math.max(1, hw >> i), Math.max(1, hh >> i), { ...COMPACT, depthBuffer: false, generateMipmaps: false }));
  }

  private run(material: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quadScene, this.flat);
  }

  /** The lamp over the stage follows what matters, in steps of whole points so that edges do not crawl. */
  private aim(stage: Stage) {
    const dir = stage.air.uniforms.keyDir.value;
    const s = this.sun;
    s.position.copy(stage.centre).addScaledVector(dir, 16);
    s.up.set(0, 1, 0);
    s.lookAt(stage.centre);
    s.updateMatrixWorld();
    const step = 13 / SHADOW;
    this.v.copy(stage.centre).applyMatrix4(s.matrixWorldInverse);
    const m = s.matrixWorld.elements;
    this.w.set(m[0], m[1], m[2]).multiplyScalar(this.v.x - Math.round(this.v.x / step) * step);
    s.position.add(this.w);
    s.updateMatrixWorld();
    stage.air.uniforms.shadowMap.value = this.shadow.depthTexture;
    stage.air.uniforms.shadowMatrix.value.copy(this.bias).multiply(s.projectionMatrix).multiply(s.matrixWorldInverse);
  }

  /** The same view from below the ground, looking up. */
  private flip(camera: THREE.PerspectiveCamera) {
    const u = this.under;
    u.projectionMatrix.copy(camera.projectionMatrix);
    u.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    u.near = camera.near;
    u.far = camera.far;
    camera.getWorldPosition(this.v);
    this.v.y *= -1;
    camera.getWorldDirection(this.w);
    this.w.y *= -1;
    const e = camera.matrixWorld.elements;
    u.up.set(e[4], -e[5], e[6]);
    u.position.copy(this.v);
    this.w.add(this.v);
    u.matrix.lookAt(this.v, this.w, u.up);
    u.quaternion.setFromRotationMatrix(u.matrix);
    u.matrix.compose(u.position, u.quaternion, u.scale);
    u.updateMatrixWorld(true);
    u.layers.set(LAYER.mirror);
    this.mirror.matrix.value.copy(this.bias).multiply(u.projectionMatrix).multiply(u.matrixWorldInverse);
  }

  render(stage: Stage, f: Feel, time: number) {
    const r = this.renderer;
    const { scene, camera, field } = stage;
    const c = this.clock;
    c?.read();
    r.info.reset();
    camera.updateMatrixWorld();
    field.render(r);

    // Shadows and the wet ground take turns: each of them is thirty pictures a second old at most,
    // and both know from where they were seen, so nothing slips.
    this.turn++;
    const light = stage.light ?? 0;
    if (light > 1 ? this.turn % (light > 2 ? 12 : 4) === 1 : stage.dry || this.turn % 2 || this.turn < 3) {
      c?.start("shadow");
      this.aim(stage);
      this.sun.layers.set(LAYER.shadow);
      r.setRenderTarget(this.shadow);
      r.clear(false, true, false);
      r.render(scene, this.sun);
      c?.stop();
    }
    if (!stage.dry && (!(this.turn % 2) || this.turn < 3)) {
      c?.start("mirror");
      this.flip(camera);
      r.setRenderTarget(this.low);
      r.clear(false, true, false);
      r.render(scene, this.under);
      c?.stop();
    }

    c?.start("main");
    camera.layers.set(LAYER.eye);
    r.setRenderTarget(this.main);
    r.clear(false, true, false);
    r.render(scene, camera);

    c?.stop();
    c?.start("glow");
    const p = this.passes;
    const set = (m: THREE.RawShaderMaterial, map: THREE.Texture, w: number, h: number) => {
      m.uniforms.map.value = map;
      (m.uniforms.texel.value as THREE.Vector2).set(1 / w, 1 / h);
    };
    set(p.bright, this.main.texture, this.width, this.height);
    this.run(p.bright, this.glow[0]);
    for (let i = 1; i < STEPS; i++) {
      set(p.shrink, this.glow[i - 1].texture, this.glow[i - 1].width, this.glow[i - 1].height);
      this.run(p.shrink, this.glow[i]);
    }
    // On the way back every step is added into the free targets of the size above.
    let last = this.glow[STEPS - 1].texture;
    for (let i = STEPS - 2; i >= 0; i--) {
      const to = this.back(i);
      set(p.grow, last, this.glow[i + 1].width, this.glow[i + 1].height);
      p.grow.uniforms.own.value = this.glow[i].texture;
      this.run(p.grow, to);
      last = to.texture;
    }

    c?.stop();
    const blur = light ? 0 : f.blur;
    if (blur > 0.01) {
      c?.start("blur");
      for (const m of [p.apart, p.veil]) {
        m.uniforms.depth.value = this.main.depthTexture;
        (m.uniforms.reach.value as THREE.Vector2).set(camera.near, camera.far);
        m.uniforms.sharp.value = f.focus + BODY;
        // Whoever bends close over somebody sees the rest of the street only dimly.
        m.uniforms.blur.value = (blur * 2.2) / Math.max(0.45, f.focus);
      }
      set(p.apart, this.main.texture, this.width, this.height);
      this.run(p.apart, this.quarter);
      set(p.shrink, this.quarter.texture, this.quarter.width, this.quarter.height);
      this.run(p.shrink, this.eighth);
      set(p.veil, this.quarter.texture, this.quarter.width, this.quarter.height);
      p.veil.uniforms.wide.value = this.eighth.texture;
      (p.veil.uniforms.fine.value as THREE.Vector2).set(0.5 / this.width, 0.5 / this.height);
      this.run(p.veil, this.distance);
      c?.stop();
    }
    c?.start("last");

    const l = p.last;
    set(l, this.main.texture, this.width, this.height);
    l.uniforms.glow.value = last;
    l.uniforms.soft.value = this.distance.texture;
    l.uniforms.time.value = time;
    l.uniforms.aspect.value = this.width / this.height;
    l.uniforms.smoothing.value = this.samples ? 0 : 1;
    for (const k of ["narrow", "rush", "pulse", "flash", "blur", "swim", "dark"] as const) l.uniforms[k].value = f[k];
    l.uniforms.blur.value = blur;
    this.mirror.on.value = stage.dry ? 0 : 1;
    r.setRenderTarget(null);
    r.setViewport(0, this.studio.size.h - this.height, this.width, this.height);
    r.setScissor(0, this.studio.size.h - this.height, this.width, this.height);
    r.setScissorTest(true);
    this.quad.material = l;
    r.render(this.quadScene, this.flat);
    c?.stop();
  }

  private readonly backs: THREE.WebGLRenderTarget[] = [];
  private back(i: number) {
    const like = this.glow[i];
    const b = this.backs[i];
    if (b && b.width === like.width && b.height === like.height) return b;
    b?.dispose();
    return (this.backs[i] = new THREE.WebGLRenderTarget(like.width, like.height, { ...COMPACT, depthBuffer: false, generateMipmaps: false }));
  }
}
