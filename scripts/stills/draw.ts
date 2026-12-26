import * as THREE from "three";
import { ROOMS } from "@/lesson/rooms";
import type { LessonId } from "@/lessons/types";
import type { LessonScene } from "@/stage/scenes/room";
import { Studio } from "@/stage/studio";
import { CARDS } from "./cards";
import { Caller, Together } from "./scenes";

/** The slab lies in the lower part of a still. Above its edge there is only what reaches out over it. */
const W = 640;
const H = 560;
const TOP = 80;
const ROUND = 34;
const WALL = "#15907f";

const OWN: Record<string, () => LessonScene> = { call: () => new Caller(), together: () => new Together() };

function shot(scene: LessonScene) {
  const studio = Studio.get();
  studio.reserve(W * 2, H * 2);
  studio.render(scene, W * 2, H * 2);
  const c = document.createElement("canvas");
  c.width = W * 2;
  c.height = H * 2;
  c.getContext("2d")!.drawImage(studio.canvas, 0, 0, W * 2, H * 2, 0, 0, W * 2, H * 2);
  return c;
}

/** The game shows itself: a picture of its own street, cut to the same slab. */
async function street(): Promise<string> {
  const picture = new Image();
  picture.src = "/game/stills/evening.webp";
  await picture.decode();
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const p = out.getContext("2d")!;
  p.imageSmoothingQuality = "high";
  p.beginPath();
  p.roundRect(0, TOP, W, H - TOP, ROUND);
  p.clip();
  const k = ((H - TOP) / picture.height) * 1.12;
  p.drawImage(picture, W - picture.width * k * 0.97, TOP - 26, picture.width * k, picture.height * k);
  return out.toDataURL("image/webp", 0.86);
}

/** Runs in the page: draws the still of a card and gives it back as a picture. */
async function still(name: string): Promise<string> {
  if (name === "game") return street();
  const card = CARDS.find((c) => c.name === name)!;
  const room = OWN[card.room]?.() ?? (await ROOMS[card.room as LessonId]!());
  await room.load();
  const run = (t: number) => {
    for (let left = t; left > 0; left -= 1 / 30) room.tick(Math.min(1 / 30, left));
  };
  if (!OWN[card.room]) room.show(card.picture, true);
  run(0.6);
  for (const [method, value] of card.after ?? []) (room as unknown as Record<string, (v?: unknown) => void>)[method](value);
  run(card.wait ?? 1.2);
  const { camera } = room;
  camera.position.set(...card.view.from);
  camera.fov = card.view.fov;
  camera.lookAt(...card.view.at);
  camera.updateProjectionMatrix();
  await Studio.get().prepare(room);
  const whole = shot(room);
  const land: THREE.Object3D[] = [];
  room.scene.traverse((o) => o.userData.ground && land.push(o));
  for (const o of land) o.visible = false;
  const people = shot(room);

  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const p = out.getContext("2d")!;
  p.imageSmoothingQuality = "high";
  p.save();
  p.beginPath();
  p.roundRect(0, TOP, W, H - TOP, ROUND);
  p.clip();
  p.fillStyle = WALL;
  p.fillRect(0, 0, W, H);
  p.drawImage(whole, 0, 0, W, H);
  p.restore();
  p.save();
  p.beginPath();
  p.rect(0, 0, W, TOP + 1);
  p.clip();
  p.drawImage(people, 0, 0, W, H);
  p.restore();
  return out.toDataURL("image/webp", 0.88);
}
/** All of them on one sheet, four in a row, large enough for a sharp card on every screen. */
async function sheet(pictures: string[]): Promise<string> {
  const [w, h] = [448, 392];
  const out = document.createElement("canvas");
  out.width = w * 4;
  out.height = h * Math.ceil(pictures.length / 4);
  const p = out.getContext("2d")!;
  p.imageSmoothingQuality = "high";
  for (const [i, data] of pictures.entries()) {
    const one = new Image();
    one.src = data;
    await one.decode();
    p.drawImage(one, (i % 4) * w, Math.floor(i / 4) * h, w, h);
  }
  return out.toDataURL("image/webp", 0.84);
}
Object.assign(window, { still, sheet });
