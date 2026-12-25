import type * as THREE from "three";

type Box = { x: number; y: number; w: number; h: number };

/** Lets the picture reach across the whole canvas while the camera is aimed at one part of it. */
export function aimAt(camera: THREE.PerspectiveCamera, part: Box, w: number, h: number) {
  camera.setViewOffset(part.w, part.h, -part.x, -part.y, w, h);
}

/** Where the camera stands for each shape of the first screen. */
export function frameRescue(camera: THREE.PerspectiveCamera, w: number, h: number) {
  if (w > 760) {
    const x = w * 0.36;
    const y = Math.min(h * 0.2, w * 0.1);
    camera.fov = 26;
    camera.position.set(-1.35, 0.95, 2.35);
    camera.lookAt(0.06, 0.55, -0.1);
    aimAt(camera, { x, y, w: w - x, h: h - y }, w, h);
  } else {
    const y = 300;
    camera.fov = 25;
    camera.position.set(-1.2, 1.0, 2.5);
    camera.lookAt(-0.02, 0.52, 0);
    aimAt(camera, { x: 0, y, w, h: h - y - 10 }, w, h);
  }
}
