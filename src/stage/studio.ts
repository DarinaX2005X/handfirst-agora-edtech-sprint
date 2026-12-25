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
    this.target = new THREE.WebGLRenderTarget(SHADOW, SHADOW, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    });
    this.light = {
      key: { value: dir },
      rim: { value: rimFrom.clone().normalize() },
      rimColor: { value: new THREE.Color(rimColor) },
      shadowMap: { value: this.target.texture },
      shadowMatrix: {
        value: new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse),
      },
      shadowTexel: { value: 1 / SHADOW },
    };
  }
}

/** Objects on this layer throw shadows. */
export const CASTS = 1;

let studio: Studio | null = null;

/** One graphics context for the whole page; every canvas on the page receives a copy of its picture. */
export class Studio {
  readonly renderer: THREE.WebGLRenderer;
  private readonly depth = depthMaterial();
  private width = 0;
  private height = 0;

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
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.grow(64, 64);
  }

  private grow(w: number, h: number) {
    if (w <= this.width && h <= this.height) return;
    this.width = Math.max(this.width, w);
    this.height = Math.max(this.height, h);
    this.renderer.setSize(this.width, this.height, false);
  }

  /** Compiles what a shot needs, so that its first frame does not stop the page. */
  async prepare(shot: Shot) {
    await this.renderer.compileAsync(shot.scene, shot.camera);
  }

  draw(shot: Shot, to: HTMLCanvasElement) {
    const w = to.width;
    const h = to.height;
    if (!w || !h) return;
    this.grow(w, h);
    const r = this.renderer;
    const { scene, camera, lamp } = shot;

    lamp.camera.layers.set(CASTS);
    scene.overrideMaterial = this.depth;
    r.setRenderTarget(lamp.target);
    r.setScissorTest(false);
    r.setClearColor(0xffffff, 1);
    r.clear();
    r.render(scene, lamp.camera);
    scene.overrideMaterial = null;

    r.setRenderTarget(null);
    r.setViewport(0, 0, w, h);
    r.setScissor(0, 0, w, h);
    r.setScissorTest(true);
    r.setClearColor(0x000000, 0);
    r.clear();
    const view = camera.view;
    camera.aspect = view?.enabled ? view.fullWidth / view.fullHeight : w / h;
    camera.updateProjectionMatrix();
    r.render(scene, camera);

    const pen = to.getContext("2d");
    if (!pen) return;
    pen.globalCompositeOperation = "copy";
    pen.drawImage(r.domElement, 0, this.height - h, w, h, 0, 0, w, h);
  }
}
