import * as THREE from "three";
import type { Rescue } from "@/stage/scenes/rescue";

type Box = { x: number; y: number; w: number; h: number };

/** Lets the picture reach across the whole canvas while the camera is aimed at one part of it. */
export function aimAt(camera: THREE.PerspectiveCamera, part: Box, w: number, h: number) {
  camera.setViewOffset(part.w, part.h, -part.x, -part.y, w, h);
}

const WALL = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.5);

/** Tells the loading screen where the floor of the first picture lies and how it slants. */
function tellFloor(camera: THREE.PerspectiveCamera, w: number, h: number, canvas: HTMLCanvasElement | null) {
  camera.aspect = camera.view!.fullWidth / camera.view!.fullHeight;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const spot = (x: number) => {
    const p = new THREE.Vector3(x, 0, -1.5).project(camera);
    return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
  };
  const a = spot(-1.5);
  const b = spot(1.5);
  const slope = (b.y - a.y) / (b.x - a.x);
  const top = canvas ? canvas.getBoundingClientRect().top + scrollY : 0;
  const root = document.documentElement.style;
  root.setProperty("--floor-y", `${(top + a.y + (w / 2 - a.x) * slope).toFixed(1)}px`);
  root.setProperty("--floor-tilt", `${((Math.atan(slope) * 180) / Math.PI).toFixed(2)}deg`);
  // The name of the loading screen stands in the middle of the window and goes to where the heading is.
  const name = document.querySelector("h1")?.getBoundingClientRect();
  const start = document.querySelector("[data-opening-name]")?.getBoundingClientRect();
  if (name && start) root.setProperty("--rise", `${(name.top + scrollY - start.top).toFixed(1)}px`);
}

/** How high above the floor a point of the picture lies on the wall. */
function onWall(camera: THREE.PerspectiveCamera, x: number, y: number, w: number, h: number) {
  camera.aspect = camera.view!.fullWidth / camera.view!.fullHeight;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
  return ray.ray.intersectPlane(WALL, new THREE.Vector3())?.y ?? 0;
}

/**
 * Aims the camera of the first screen. Whatever stands on the wall of the page (the words and the
 * buttons) is measured, and the painted foot of the wall begins below it at every size of window.
 */
export function fitHero(scene: Rescue, w: number, h: number, canvas: HTMLCanvasElement | null) {
  const { camera } = scene;
  if (w <= 760) {
    camera.fov = 25;
    camera.position.set(-1.2, 1.0, 2.5);
    camera.lookAt(-0.02, 0.54, 0);
    aimAt(camera, { x: 0, y: h - 490, w, h: 410 }, w, h);
    scene.foot(0.36);
    tellFloor(camera, w, h, canvas);
    return;
  }
  camera.fov = 26;
  camera.position.set(-1.35, 0.95, 2.35);
  camera.lookAt(0.06, 0.55, -0.1);
  const words = canvas?.parentElement?.querySelector("[data-above-floor]")?.getBoundingClientRect();
  const top = canvas?.getBoundingClientRect().top ?? 0;
  const left = canvas?.getBoundingClientRect().left ?? 0;
  const x = w * 0.36;
  let y = Math.min(h * 0.2, w * 0.1);
  let foot = 0.36;
  for (let i = 0; i < 12; i++) {
    aimAt(camera, { x, y, w: w - x, h: Math.max(h - y, h * 0.72) }, w, h);
    if (!words) break;
    foot = onWall(camera, words.right - left, words.bottom - top + 26, w, h);
    if (foot > 0.16) break;
    y += h * 0.02;
  }
  scene.foot(Math.min(0.36, Math.max(0.05, foot)));
  tellFloor(camera, w, h, canvas);
}
