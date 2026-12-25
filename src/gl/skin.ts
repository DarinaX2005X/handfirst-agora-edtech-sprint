import * as THREE from "three";

/** Light that goes a little way under the surface, warm at the edge of the shadow. Shared by skin and by the soft letters. */
function under(shader: { fragmentShader: string; uniforms: Record<string, THREE.IUniform> }, spread: THREE.Color, amount: number) {
  shader.uniforms.uSpread = { value: spread };
  shader.uniforms.uUnder = { value: amount };
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform vec3 uSpread; uniform float uUnder;")
    .replace(
      "#include <lights_physical_pars_fragment>",
      THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        "vec3 irradiance = dotNL * directLight.color;",
        `vec3 irradiance = dotNL * directLight.color;
        float rawNL = dot( geometryNormal, directLight.direction );
        vec3 wrapped = clamp( ( vec3( rawNL ) + uSpread ) / ( 1.0 + uSpread ), 0.0, 1.0 );
        vec3 bleed = max( wrapped * wrapped - dotNL, vec3( 0.0 ) ) * uUnder;
        reflectedLight.directDiffuse += bleed * directLight.color * BRDF_Lambert( material.diffuseColor );`,
      ),
    );
}

const NOISE = /* glsl */ `
float h31( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
vec3 bumped( vec3 n, vec3 v, float h ) { vec3 dx = dFdx( v ), dy = dFdy( v ); float hx = dFdx( h ), hy = dFdy( h );
  vec3 r1 = cross( dy, n ), r2 = cross( n, dx ); float det = dot( dx, r1 ); vec3 g = sign( det ) * ( hx * r1 + hy * r2 );
  return normalize( abs( det ) * n - g ); }`;

export interface SkinTone {
  base: string;
  palm: string;
  blood: string;
  nail: string;
}

export const TONES: Record<string, SkinTone> = {
  umber: { base: "#6d3f2a", palm: "#b98365", blood: "#7c3528", nail: "#a06a52" },
  chestnut: { base: "#8f5a3c", palm: "#cc9675", blood: "#a5482f", nail: "#c98d72" },
  honey: { base: "#c1875d", palm: "#e0ab87", blood: "#cf6647", nail: "#eac0a8" },
  peach: { base: "#dba585", palm: "#ecbda1", blood: "#e07f62", nail: "#f3cfbf" },
};

export function skinMaterial(tone: SkinTone) {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.52, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(tone.palm), specularIntensity: 0.6 });
  m.onBeforeCompile = (s) => {
    under(s, new THREE.Color(0.55, 0.2, 0.12), 0.85);
    s.uniforms.uBase = { value: new THREE.Color(tone.base) };
    s.uniforms.uPalm = { value: new THREE.Color(tone.palm) };
    s.uniforms.uBlood = { value: new THREE.Color(tone.blood) };
    s.uniforms.uNail = { value: new THREE.Color(tone.nail) };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 color; varying vec4 vPart; varying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPart = color; vRest = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec4 vPart; varying vec3 vRest; uniform vec3 uBase, uPalm, uBlood, uNail;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `float nail = smoothstep( 0.35, 0.75, vPart.b );
        float blot = n3( vRest * 140.0 ) * 0.5 + n3( vRest * 420.0 ) * 0.3 + n3( vRest * 60.0 ) * 0.4;
        vec3 tone = mix( uBase, uPalm, smoothstep( 0.15, 0.85, vPart.g ) );
        tone = mix( tone, uBlood, clamp( vPart.r * 0.6 + ( blot - 0.6 ) * 0.22, 0.0, 0.75 ) );
        tone *= 0.93 + 0.12 * blot;
        diffuseColor.rgb = mix( tone, uNail, nail * 0.7 );`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix( roughness + 0.12 * ( n3( vRest * 900.0 ) - 0.5 ), 0.24, nail );")
      .replace(
        "#include <normal_fragment_maps>",
        `float pores = n3( vRest * 2300.0 ) * 0.00006 + n3( vRest * vec3( 700.0, 1100.0, 700.0 ) ) * 0.00016;
        normal = bumped( normal, -vViewPosition, pores * ( 1.0 - nail ) * uScale );`,
      )
      .replace("uniform float roughness;", "uniform float roughness; uniform float uScale;");
    s.uniforms.uScale = m.userData.scale;
  };
  m.userData.scale = { value: 1 };
  return m;
}

export function clothMaterial(color: string) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#fff"), 0.55), side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uScale = m.userData.scale;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWeave; varying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWeave = uv; vRest = position;")
      .replace("#include <uv_pars_vertex>", "#include <uv_pars_vertex>");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vWeave; varying vec3 vRest; uniform float uScale;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `vec2 w = vWeave * vec2( 190.0, 190.0 ); float tw = 0.5 + 0.5 * sin( ( w.x + w.y ) * 3.14159 ); float fade = clamp( 1.4 - fwidth( w.x + w.y ), 0.0, 1.0 );
        diffuseColor.rgb *= mix( 0.94, 0.84 + 0.2 * tw, fade ) * ( 0.9 + 0.2 * n3( vRest * 60.0 ) );`,
      )
      .replace("#include <normal_fragment_maps>", "normal = bumped( normal, -vViewPosition, ( tw * 0.00022 * fade + n3( vRest * 90.0 ) * 0.0009 ) * uScale );");
  };
  m.defines = { ...m.defines, USE_UV: "" };
  m.userData.scale = { value: 1 };
  return m;
}

/** One soft letter: `press` holds the place of the palm (x, y along the word) and how deep it goes. */
export interface Give {
  uPalm: THREE.IUniform<THREE.Vector4>; // x, y, depth, width
  uWhole: THREE.IUniform<number>;
  uTilt: THREE.IUniform<THREE.Vector2>;
  uWarm: THREE.IUniform<number>;
}

const SOFT = /* glsl */ `
uniform vec4 uPalm; uniform float uWhole; uniform vec2 uTilt; varying float vDent;
vec3 give( vec3 p ) {
  float top = clamp( p.z / 0.25 * 0.5 + 0.5, 0.0, 1.0 );
  vec2 d = p.xy - uPalm.xy; float r = length( d * vec2( 1.0, 0.82 ) ) / uPalm.w;
  float hole = exp( -r * r );
  float rim = exp( -( r - 1.55 ) * ( r - 1.55 ) * 2.6 );
  float down = uPalm.z * hole + uWhole;
  p.z -= top * down * 0.40;
  p.z += top * uPalm.z * rim * 0.045;
  p.xy += normalize( d + 1e-4 ) * uPalm.z * rim * 0.05 * ( 1.0 - abs( top * 2.0 - 1.0 ) * 0.6 );
  p.xy *= 1.0 + uWhole * 0.16 * ( 1.0 - top * 0.5 );
  p.xy += uTilt * top * top;
  return p;
}`;

const SOFT_NORMAL = /* glsl */ `
  vec3 t1 = normalize( abs( objectNormal.z ) < 0.9 ? cross( objectNormal, vec3( 0, 0, 1 ) ) : cross( objectNormal, vec3( 1, 0, 0 ) ) );
  vec3 t2 = cross( objectNormal, t1 ); float e = 0.004;
  vec3 g0 = give( position ); objectNormal = normalize( cross( give( position + t1 * e ) - g0, give( position + t2 * e ) - g0 ) );`;

export function letterMaterial(color: THREE.Color, hot: THREE.Color, give: Give) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.5, sheen: 0.35, sheenRoughness: 0.6, sheenColor: hot.clone() });
  m.onBeforeCompile = (s) => {
    under(s, new THREE.Color(0.75, 0.32, 0.22), 1);
    Object.assign(s.uniforms, give, { uHot: { value: hot } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAt;\n${SOFT}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${SOFT_NORMAL}`)
      .replace("#include <begin_vertex>", "vec3 transformed = g0; vAt = position; { vec2 q = position.xy - uPalm.xy; vDent = uPalm.z * exp( -dot( q, q ) / ( uPalm.w * uPalm.w ) ); }");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying float vDent; uniform float uWarm; uniform vec3 uHot;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `diffuseColor.rgb = mix( diffuseColor.rgb, uHot, clamp( vDent * 0.35 + uWarm * 0.45, 0.0, 0.8 ) );
        diffuseColor.rgb *= 0.965 + 0.07 * n3( vAt * 26.0 );`,
      )
      .replace("#include <normal_fragment_maps>", "normal = bumped( normal, -vViewPosition, ( n3( vAt * 90.0 ) * 0.0009 + n3( vAt * 260.0 ) * 0.00028 ) );")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += uHot * ( uWarm * 0.10 + pow( 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 3.0 ) * 0.10 );`,
      );
  };
  return m;
}

export function letterDepth(give: Give) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, give);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${SOFT}`).replace("#include <begin_vertex>", "vec3 transformed = give( position ); vDent = 0.0;");
  };
  return m;
}
