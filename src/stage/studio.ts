import * as THREE from "three";
import { depthMaterial, type Light } from "./material";

/** Everything needed to draw one picture into one canvas of the page. */
export type Shot = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  lamp: Lamp;
};

const SHADOW = 1024;

/** The one lamp of a stage and the colours it throws. */
export class Lamp {
  readonly camera: THREE.OrthographicCamera;
  readonly target: THREE.WebGLRenderTarget;
  readonly light: Light;

  constructor(from: THREE.Vector3, at: THREE.Vector3, reach: number, rimFrom: THREE.Vector3, rimColor: string) {
    this.camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0.1, 12);
    const dir = from.clone().normalize();
    this.camera.position.copy(at).addScaledVector(dir, 6);
    this.camera.lookAt(at);
    this.camera.updateMatrixWorld();
    this.camera.layers.set(CASTS);
    const depth = new THREE.DepthTexture(SHADOW, SHADOW, THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    depth.compareFunction = THREE.LessEqualCompare;
    this.target = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { depthTexture: depth, generateMipmaps: false });
    this.light = {
      key: { value: dir },
      rim: { value: rimFrom.clone().normalize() },
      rimColor: { value: new THREE.Color(rimColor) },
      shadowMap: { value: depth },
      shadowMatrix: {
        value: new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse),
      },
    };
  }
}

/** Objects on this layer throw shadows. */
export const CASTS = 1;

let studio: Studio | null = null;

/** One graphics context for the whole page. Its canvas stands in the section that is being looked at. */
export class Studio {
  readonly renderer: THREE.WebGLRenderer;
  private readonly depth = depthMaterial();
  /** Pixels of the one buffer. It only grows, because a new one costs a visible stop. */
  readonly size = { w: 0, h: 0 };

  static get(): Studio {
    studio ??= new Studio();
    return studio;
  }

  private constructor() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    // The report of errors makes the page stand still until the driver has finished each program.
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.reserve(64, 64);
  }

  get canvas() {
    return this.renderer.domElement;
  }

  reserve(w: number, h: number) {
    if (w <= this.size.w && h <= this.size.h) return;
    this.size.w = Math.max(w, this.size.w);
    this.size.h = Math.max(h, this.size.h);
    this.renderer.setSize(this.size.w, this.size.h, false);
  }

  /** Compiles what a shot needs, so that its first frame does not stop the page. */
  async prepare(shot: Shot) {
    const looks = this.renderer.compileAsync(shot.scene, shot.camera);
    // The shadows are drawn with a material of their own. It is lent to every thing for this one moment.
    const lent: [THREE.Mesh, THREE.Mesh["material"]][] = [];
    shot.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      lent.push([o, o.material]);
      o.material = this.depth;
    });
    const shadows = this.renderer.compileAsync(shot.scene, shot.lamp.camera);
    for (const [mesh, own] of lent) mesh.material = own;
    await Promise.all([looks, shadows]);
  }

  /** Draws a shot into the upper left corner of the buffer, w by h pixels. */
  render({ scene, camera, lamp }: Shot, w: number, h: number) {
    const r = this.renderer;
    r.setScissorTest(false);
    scene.overrideMaterial = this.depth;
    r.setRenderTarget(lamp.target);
    r.clear();
    r.render(scene, lamp.camera);
    scene.overrideMaterial = null;

    r.setRenderTarget(null);
    r.setViewport(0, this.size.h - h, w, h);
    r.setScissor(0, this.size.h - h, w, h);
    r.setScissorTest(true);
    r.setClearColor(0x000000, 0);
    r.clear();
    const view = camera.view;
    camera.aspect = view?.enabled ? view.fullWidth / view.fullHeight : w / h;
    camera.updateProjectionMatrix();
    r.render(scene, camera);
  }

  /** Copies what has just been drawn into an ordinary canvas of the same size. */
  copy(to: HTMLCanvasElement) {
    const pen = to.getContext("2d");
    if (!pen) return;
    pen.globalCompositeOperation = "copy";
    pen.drawImage(this.canvas, 0, 0, to.width, to.height, 0, 0, to.width, to.height);
  }

  /** Draws a shot once and leaves the picture in an ordinary canvas. */
  draw(shot: Shot, to: HTMLCanvasElement) {
    if (!to.width || !to.height) return;
    this.reserve(to.width, to.height);
    this.render(shot, to.width, to.height);
    this.copy(to);
  }
}
