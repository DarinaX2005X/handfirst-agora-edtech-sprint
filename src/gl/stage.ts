import * as THREE from "three";

/**
 * Draws a scene into a high range picture and finishes it: soft shade in the corners where things meet,
 * a glow around what is bright, a gentle blur away from the point of interest, tone, grade and grain.
 */
export interface Look {
  /** Strength and reach (in world units) of the shade between things. */
  shade: number;
  reach: number;
  shadeColor: THREE.Color;
  glow: number;
  glowFrom: number;
  /** Blur away from the focus: 0 is off. */
  blur: number;
  focus: number;
  range: number;
  exposure: number;
  contrast: number;
  saturation: number;
  edge: number;
  grain: number;
}

const DEFAULT: Look = {
  shade: 0.9,
  reach: 0.35,
  shadeColor: new THREE.Color("#2a0f1c"),
  glow: 0.12,
  glowFrom: 0.9,
  blur: 0,
  focus: 4,
  range: 2,
  exposure: 1,
  contrast: 1.04,
  saturation: 1.05,
  edge: 0.22,
  grain: 0.022,
};

const QUAD = /* glsl */ `
out vec2 vUv;
void main() { vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0); }`;

function pass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: `precision highp float;${QUAD}`,
    fragmentShader: `precision highp float; precision highp int; in vec2 vUv; out vec4 o;\n${fragmentShader}`,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
}

const target = (w: number, h: number, extra: THREE.RenderTargetOptions = {}) =>
  new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...extra });

const LEVELS = 5;

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  readonly look: Look = { ...DEFAULT, shadeColor: DEFAULT.shadeColor.clone() };
  /** Largest number of pixels drawn, lowered by itself on slow machines. */
  budget = 2.4e6;
  private main = target(4, 4, { depthBuffer: true, samples: 4 });
  private ao = [target(4, 4, { type: THREE.UnsignedByteType }), target(4, 4, { type: THREE.UnsignedByteType })];
  private down = Array.from({ length: LEVELS }, () => target(4, 4));
  private up = Array.from({ length: LEVELS }, () => target(4, 4));
  private quad = new THREE.Mesh(new THREE.BufferGeometry(), undefined as unknown as THREE.Material);
  private flat = new THREE.Camera();
  private m: ReturnType<Stage["materials"]>;
  private times: number[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.quad.geometry.setDrawRange(0, 3);
    this.quad.frustumCulled = false;
    this.m = this.materials();
  }

  private materials() {
    const ao = pass(
      /* glsl */ `
      uniform sampler2D depth; uniform mat4 inv; uniform mat4 proj; uniform vec2 px; uniform float reach;
      vec3 at(vec2 uv) { float d = texture(depth, uv).r; vec4 p = inv * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main() {
        if (texture(depth, vUv).r > 0.99999) { o = vec4(1.0); return; }
        vec3 p = at(vUv);
        vec3 r = at(vUv + vec2(px.x, 0.0)) - p, l = p - at(vUv - vec2(px.x, 0.0));
        vec3 u = at(vUv + vec2(0.0, px.y)) - p, d = p - at(vUv - vec2(0.0, px.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float a0 = noise(gl_FragCoord.xy) * 6.2831853, sum = 0.0;
        float size = reach * proj[1][1] / -p.z * 0.5;
        for (int i = 0; i < 14; i++) {
          float f = (float(i) + noise(gl_FragCoord.yx + 7.0)) / 14.0;
          float a = a0 + float(i) * 2.399963;
          vec2 uv = vUv + vec2(cos(a) * px.x / px.y, sin(a)) * f * size;
          vec3 v = at(uv) - p;
          float dist = length(v);
          sum += max(0.0, dot(n, v) / (dist + 1e-4) - 0.06) * smoothstep(reach * 1.4, 0.0, dist);
        }
        o = vec4(vec3(clamp(1.0 - sum / 14.0 * 2.1, 0.0, 1.0)), 1.0);
      }`,
      { depth: { value: null }, inv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, reach: { value: 0.3 } },
    );
    const smooth = pass(
      /* glsl */ `
      uniform sampler2D map; uniform sampler2D depth; uniform vec2 dir; uniform vec2 nf;
      float z(vec2 uv) { float d = texture(depth, uv).r * 2.0 - 1.0; return 2.0 * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)); }
      void main() {
        float c = z(vUv), w = 1.0, s = texture(map, vUv).r;
        for (int i = -4; i <= 4; i++) { if (i == 0) continue;
          vec2 uv = vUv + dir * float(i);
          float k = exp(-float(i * i) / 9.0) * exp(-abs(z(uv) - c) * 14.0);
          s += texture(map, uv).r * k; w += k; }
        o = vec4(vec3(s / w), 1.0);
      }`,
      { map: { value: null }, depth: { value: null }, dir: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } },
    );
    const down = pass(
      /* glsl */ `
      uniform sampler2D map; uniform vec2 px; uniform float from; uniform bool first;
      vec3 t(vec2 k) { vec3 c = min(texture(map, vUv + k * px).rgb, vec3(24.0)); return c; }
      void main() {
        vec3 a = t(vec2(-1, -1)) + t(vec2(1, -1)) + t(vec2(-1, 1)) + t(vec2(1, 1));
        vec3 b = t(vec2(-2, 0)) + t(vec2(2, 0)) + t(vec2(0, -2)) + t(vec2(0, 2));
        vec3 c = t(vec2(0)) * 4.0 * 0.125 / 4.0 * 1.0 + a * 0.125 * 1.0 + b * 0.0625 + t(vec2(0)) * 0.125;
        if (first) { float l = max(c.r, max(c.g, c.b)); c *= max(0.0, l - from) / max(l, 1e-4); }
        o = vec4(c, 1.0);
      }`,
      { map: { value: null }, px: { value: new THREE.Vector2() }, from: { value: 1 }, first: { value: false } },
    );
    const up = pass(
      /* glsl */ `
      uniform sampler2D map; uniform sampler2D more; uniform vec2 px; uniform float mixer;
      void main() {
        vec3 s = texture(map, vUv).rgb * 4.0;
        for (int i = 0; i < 4; i++) { float a = float(i) * 1.5707963; vec2 d = vec2(cos(a), sin(a)); s += texture(map, vUv + d * px).rgb * 2.0; s += texture(map, vUv + vec2(d.x - d.y, d.x + d.y) * px).rgb; }
        o = vec4(texture(more, vUv).rgb + s / 16.0 * mixer, 1.0);
      }`,
      { map: { value: null }, more: { value: null }, px: { value: new THREE.Vector2() }, mixer: { value: 0.85 } },
    );
    const last = pass(
      /* glsl */ `
      uniform sampler2D map; uniform sampler2D ao; uniform sampler2D glowMap; uniform sampler2D depth; uniform vec2 px; uniform vec2 nf;
      uniform float shade, glow, blur, focus, range, exposure, contrast, saturation, edge, grain, time; uniform vec3 shadeColor;
      float z(vec2 uv) { float d = texture(depth, uv).r * 2.0 - 1.0; return 2.0 * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)); }
      float coc(float d) { return clamp(abs(d - focus) / range - 0.25, 0.0, 1.0); }
      vec3 neutral(vec3 c) { // Khronos PBR neutral: keeps the colours of the palette
        float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off;
        float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c;
        float d = 0.24; float np = 1.0 - d * d / (p + d - 0.76); c *= np / p;
        float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); return mix(c, vec3(np), g);
      }
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        vec3 c = texture(map, vUv).rgb;
        if (blur > 0.0) {
          float own = coc(z(vUv)); vec3 s = c; float w = 1.0; float a0 = hash(gl_FragCoord.xy) * 6.28;
          for (int i = 1; i < 26; i++) {
            float r = sqrt(float(i) / 25.0) * blur; float a = a0 + float(i) * 2.399963;
            vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px; float d = z(uv); float k = coc(d);
            float ok = smoothstep(r - 2.0, r + 1.0, min(k, d > z(vUv) ? own + 0.02 : 1.0) * blur);
            s += texture(map, uv).rgb * ok; w += ok; }
          c = s / w;
        }
        float a = mix(1.0, texture(ao, vUv).r, shade);
        c *= mix(shadeColor * 0.6 + a * 0.4, vec3(1.0), a) ;
        c += texture(glowMap, vUv).rgb * glow;
        vec2 q = vUv - 0.5; c *= 1.0 - edge * smoothstep(0.25, 0.95, length(q * vec2(1.05, 1.0)) * 1.25);
        c = neutral(max(c * exposure, 0.0));
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, saturation), 0.0);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c = (c - 0.5) * contrast + 0.5;
        c += (hash(gl_FragCoord.xy + fract(time) * 91.7) - 0.5) * grain;
        o = vec4(c, 1.0);
      }`,
      {
        map: { value: null }, ao: { value: null }, glowMap: { value: null }, depth: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() },
        shade: { value: 0 }, glow: { value: 0 }, blur: { value: 0 }, focus: { value: 0 }, range: { value: 1 }, exposure: { value: 1 }, contrast: { value: 1 }, saturation: { value: 1 }, edge: { value: 0 }, grain: { value: 0 }, time: { value: 0 }, shadeColor: { value: new THREE.Color() },
      },
    );
    return { ao, smooth, down, up, last };
  }

  resize(width: number, height: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(this.budget / Math.max(1, width * height)));
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    const w = Math.max(2, Math.floor(width * dpr)), h = Math.max(2, Math.floor(height * dpr));
    this.main.setSize(w, h);
    for (const t of this.ao) t.setSize(w >> 1, h >> 1);
    for (let i = 0; i < LEVELS; i++) {
      this.down[i].setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)));
      this.up[i].setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)));
    }
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private draw(material: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quad, this.flat);
  }

  render(time: number) {
    const { renderer: r, m, look, camera } = this;
    r.info.reset();
    r.setRenderTarget(this.main);
    r.clear();
    r.render(this.scene, camera);
    const depth = this.main.depthTexture;
    const nf = [camera.near, camera.far] as const;
    const half = this.ao[0];
    r.shadowMap.autoUpdate = false;
    m.ao.uniforms.depth.value = depth;
    m.ao.uniforms.inv.value.copy(camera.projectionMatrixInverse);
    m.ao.uniforms.proj.value.copy(camera.projectionMatrix);
    m.ao.uniforms.px.value.set(1 / half.width, 1 / half.height);
    m.ao.uniforms.reach.value = look.reach;
    this.draw(m.ao, this.ao[0]);
    m.smooth.uniforms.depth.value = depth;
    m.smooth.uniforms.nf.value.set(...nf);
    for (let i = 0; i < 2; i++) {
      m.smooth.uniforms.map.value = this.ao[i % 2].texture;
      m.smooth.uniforms.dir.value.set(i === 0 ? 1 / half.width : 0, i === 0 ? 0 : 1 / half.height);
      this.draw(m.smooth, this.ao[(i + 1) % 2]);
    }
    let from = this.main;
    for (let i = 0; i < LEVELS; i++) {
      m.down.uniforms.map.value = from.texture;
      m.down.uniforms.px.value.set(1 / from.width, 1 / from.height);
      m.down.uniforms.first.value = i === 0;
      m.down.uniforms.from.value = look.glowFrom;
      this.draw(m.down, this.down[i]);
      from = this.down[i];
    }
    for (let i = LEVELS - 2; i >= 0; i--) {
      const low = i === LEVELS - 2 ? this.down[LEVELS - 1] : this.up[i + 1];
      m.up.uniforms.map.value = low.texture;
      m.up.uniforms.more.value = this.down[i].texture;
      m.up.uniforms.px.value.set(1 / low.width, 1 / low.height);
      this.draw(m.up, this.up[i]);
    }
    const u = m.last.uniforms;
    u.map.value = this.main.texture;
    u.ao.value = this.ao[0].texture;
    u.glowMap.value = this.up[0].texture;
    u.depth.value = depth;
    u.px.value.set(1 / this.main.width, 1 / this.main.height);
    u.nf.value.set(...nf);
    u.shadeColor.value.copy(look.shadeColor);
    for (const k of ["shade", "glow", "blur", "focus", "range", "exposure", "contrast", "saturation", "edge", "grain"] as const) u[k].value = look[k];
    u.blur.value = (look.blur * this.main.height) / 900;
    u.time.value = time;
    this.draw(m.last, null);
    r.shadowMap.autoUpdate = true;
  }

  /** Call once per frame with its length in milliseconds: gives up pixels before it gives up smoothness. */
  watch(ms: number) {
    this.times.push(ms);
    if (this.times.length < 50) return false;
    const sorted = [...this.times].sort((a, b) => a - b);
    this.times = [];
    const middle = sorted[25];
    if (middle > 24 && this.budget > 6e5) {
      this.budget *= 0.72;
      return true;
    }
    return false;
  }

  dispose() {
    for (const t of [this.main, ...this.ao, ...this.down, ...this.up]) t.dispose();
    this.main.depthTexture?.dispose();
    for (const k of Object.values(this.m)) k.dispose();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose?.();
      for (const one of [mesh.material].flat()) (one as THREE.Material | undefined)?.dispose?.();
    });
    this.renderer.dispose();
  }
}
