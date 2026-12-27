import * as THREE from "three";
import type { Lamp } from "../engine/field";
import { Mason } from "../engine/mason";
import { dice, GROUND_FLOOR, house, lines, pole, tree, wall, type HouseSpec } from "./houses";
import { CAST, RIDERS } from "./saigon.cast";
import { SAIGON_ADDRESS } from "./address";
import { ADDRESSES, SECOND, type Place, type Rect } from "./place";
import { Signs } from "./signs";
import { bowl, breadCart, cat, grill, motorbike, OWN, plant, served, shrine, stool, table, toolbox, tyre } from "./things";

/**
 * A corner of Nguyễn Trãi Street in Ho Chi Minh City, half an hour after sunset and one hour after
 * rain. The street runs along x and the sun has gone down at its western end (-x). The shops stand
 * on the northern side and look to +z.
 */
const ROAD_Y = -0.14;
const KERB = 4.6;
const FAR_KERB = 12.8;
const FAR_WALL = 16.6;
/** The alley on the eastern side of the café. */
const ALLEY = [10, 13.4] as const;
/** The own address stands under the name of every shop, as everywhere in this city. */
const own = (number: string) => ({ under: `${number} ${SAIGON_ADDRESS.here}`, size: 0.52, small: 0.27 });

const SHOPS = { pharmacy: -5.4, kitchen: -1.1, bikes: 3.2, cafe: 7.6 } as const;

const lamps: Lamp[] = [
  // The open shops, and the street in front of them.
  { at: [SHOPS.pharmacy, 2.5, 0.3], color: "#A9FFE4", power: 1.5, reach: 1.7, facing: [0, 1] },
  { at: [SHOPS.kitchen, 2.5, 0.2], color: "#FFB04E", power: 1.7, reach: 1.9, facing: [0, 1] },
  { at: [SHOPS.bikes, 2.6, 0.2], color: "#E6EEFF", power: 1.05, reach: 1.5, facing: [0, 1] },
  { at: [SHOPS.cafe, 2.4, 0.4], color: "#FF9A56", power: 1.35, reach: 1.7, facing: [0, 1] },
  // Light inside them.
  { at: [SHOPS.pharmacy, 2.7, -1.6], color: "#D6FFF2", power: 2.0, reach: 1.7 },
  { at: [SHOPS.kitchen, 2.7, -1.6], color: "#FFC271", power: 1.9, reach: 1.7 },
  { at: [SHOPS.bikes, 2.7, -1.7], color: "#F2F5FF", power: 1.5, reach: 1.6 },
  { at: [SHOPS.cafe, 2.5, -1.6], color: "#FFAC64", power: 1.6, reach: 1.7 },
  { at: [-0.2, 0.9, 1.0], color: "#FF6A2A", power: 0.9, reach: 0.55 },
  // Lamps on the poles.
  { at: [10.2, 6.3, 6.3], color: "#FFD08A", power: 1.0, reach: 3.2 },
  { at: [-10.2, 6.3, 6.3], color: "#FFD08A", power: 1.0, reach: 3.2 },
  { at: [-30, 6.3, 6.3], color: "#FFD08A", power: 1.0, reach: 3.2 },
  { at: [0, 6.3, 11.2], color: "#FFD08A", power: 0.9, reach: 3.2 },
  { at: [-20, 6.3, 11.2], color: "#FFD08A", power: 0.9, reach: 3.2 },
  { at: [20, 6.3, 11.2], color: "#FFD08A", power: 0.9, reach: 3.2 },
  { at: [11.7, 3.4, -7], color: "#FFB86A", power: 1.0, reach: 1.7 },
  // Shops across the street and further on.
  { at: [-14, 2.6, 16.2], color: "#FF7AA0", power: 1.2, reach: 1.9, facing: [0, -1] },
  { at: [-5, 2.6, 16.2], color: "#7FE3FF", power: 1.1, reach: 1.8, facing: [0, -1] },
  { at: [4, 2.6, 16.2], color: "#FFC46B", power: 1.3, reach: 1.9, facing: [0, -1] },
  { at: [16, 2.6, 16.2], color: "#C9A0FF", power: 1.0, reach: 1.7, facing: [0, -1] },
  { at: [-13.8, 2.5, 0.3], color: "#FF8A6A", power: 1.1, reach: 1.7, facing: [0, 1] },
  { at: [-22.4, 2.5, 0.3], color: "#9FE8FF", power: 1.0, reach: 1.7, facing: [0, 1] },
  { at: [-31, 2.5, 0.3], color: "#FFC46B", power: 1.1, reach: 1.9, facing: [0, 1] },
  { at: [17, 2.5, 0.3], color: "#FFB86A", power: 1.1, reach: 1.8, facing: [0, 1] },
  { at: [27, 2.5, 0.3], color: "#8FF0C8", power: 1.0, reach: 1.8, facing: [0, 1] },
];

const solid: Rect[] = [
  // Walls between the shops, their counters and shelves.
  { x0: -60, z0: -9, x1: -7.6, z1: 0.1 },
  { x0: -7.7, z0: -9, x1: -7.4, z1: 0.1 },
  { x0: -3.4, z0: -9, x1: -3.1, z1: 0.1 },
  { x0: 0.9, z0: -9, x1: 1.2, z1: 0.1 },
  { x0: 5.2, z0: -9, x1: 5.5, z1: 0.1 },
  { x0: 9.7, z0: -9, x1: 10, z1: 0.1 },
  { x0: -7.6, z0: -9, x1: 10, z1: -3.6 },
  { x0: -7.4, z0: -1.9, x1: -3.4, z1: -1.2 },
  { x0: 13.4, z0: -30, x1: 60, z1: 0.1 },
  { x0: -60, z0: 16.4, x1: 60, z1: 30 },
];

const block = (x0: number, z0: number, x1: number, z1: number) => solid.push({ x0, z0, x1, z1 });

/* -------------------------------------------------------------- the shops */

function room(m: Mason, x: number, w: number, wallColor: string, floor: string, seed: number) {
  const W = w / 2;
  const D = -3.6;
  const H = 3.0;
  m.use({ color: wallColor, surface: "plaster", seed, foot: 0.25 });
  m.quad([x - W, 0, D], [x + W, 0, D], [x + W, H, D], [x - W, H, D], [0.6, 0.6, 0.9, 0.9]);
  m.quad([x - W, 0, 0], [x - W, 0, D], [x - W, H, D], [x - W, H, 0], [0.8, 0.55, 0.8, 0.95]);
  m.quad([x + W, 0, D], [x + W, 0, 0], [x + W, H, 0], [x + W, H, D], [0.55, 0.8, 0.95, 0.8]);
  m.use({ color: floor, surface: "tiles", seed: 0.3, gloss: 0.25 });
  m.quad([x - W, 0.01, 0], [x + W, 0.01, 0], [x + W, 0.01, D], [x - W, 0.01, D], [1, 1, 0.6, 0.6]);
  m.use({ color: "#E9E2EE" });
  m.quad([x - W, H, D], [x + W, H, D], [x + W, H, 0], [x - W, H, 0], [0.6, 0.6, 0.8, 0.8]);
}

function tube(m: Mason, x: number, y: number, z: number, w = 1.2, color = "#F4FBFF") {
  m.use({ color: "#C4CBDF" });
  m.box(x, y, z, w + 0.06, 0.05, 0.07);
  m.use({ color, glow: 0.9 });
  m.box(x, y - 0.035, z, w, 0.035, 0.035);
}

function awning(m: Mason, x: number, w: number, y: number, a: string, b: string, out = 1.35, drop = 0.55) {
  const n = Math.round(w / 0.3);
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const x0 = x - w / 2 + i * s;
    m.use({ color: i % 2 ? a : b, surface: "plain" });
    m.quad([x0, y - drop, out], [x0 + s, y - drop, out], [x0 + s, y, 0.02], [x0, y, 0.02]);
    m.quad([x0, y - 0.02, 0.02], [x0 + s, y - 0.02, 0.02], [x0 + s, y - drop - 0.02, out], [x0, y - drop - 0.02, out], [0.55, 0.55, 0.85, 0.85]);
    // The hem in soft bows.
    m.use({ color: i % 2 ? a : b, sway: 0.1 });
    const c = m.point(x0 + s / 2, y - drop, out + 0.004, 0, 0, 1);
    let last = m.point(x0, y - drop, out + 0.004, 0, 0, 1);
    for (let k = 1; k <= 6; k++) {
      const t = k / 6;
      const p = m.point(x0 + s * t, y - drop - 0.14 * Math.sin(Math.PI * t) - 0.05, out + 0.004, 0, 0, 1, 0.9);
      m.tri(c, last, p);
      last = p;
    }
    const e = m.point(x0 + s, y - drop, out + 0.004, 0, 0, 1);
    m.tri(c, last, e);
  }
  m.use({ color: "#6E7694" });
  for (const s2 of [-1, 1]) m.tube([[x + (s2 * w) / 2, y - drop, out], [x + (s2 * w) / 2, y - drop - 0.35, 0.02]], 0.014, 5);
}

function pharmacy(m: Mason, g: Signs, told: Signs) {
  const x = SHOPS.pharmacy;
  room(m, x, 3.95, "#CFEFE6", "#B9D8D6", 0.1);
  // A glass counter over the whole width, and a wall of small boxes behind it.
  m.use({ color: "#E7F7F2", gloss: 0.8, foot: 0.2 });
  m.box(x, 0, -1.55, 3.4, 0.35, 0.55, 0.01);
  m.use({ color: "#C8FFF0", glow: 0.12, gloss: 0.9 });
  m.box(x, 0.35, -1.55, 3.4, 0.6, 0.55);
  m.use({ color: "#F4FBFA", gloss: 0.6 });
  m.box(x, 0.95, -1.55, 3.46, 0.04, 0.6, 0.01);
  const colors = ["#FF6A5E", "#FFF6F0", "#2F6FB0", "#FFB13D", "#2FB59B", "#C9A0E8", "#F4EEF2"];
  const r = dice(5);
  for (let k = 0; k < 6; k++) {
    m.use({ color: "#F4FBFA" });
    m.box(x, 0.35 + k * 0.4, -3.4, 3.7, 0.03, 0.34);
    let at = x - 1.82;
    while (at < x + 1.72) {
      const w = 0.07 + r() * 0.1;
      m.use({ color: colors[Math.floor(r() * colors.length)] });
      m.box(at + w / 2, 0.38 + k * 0.4, -3.33, w - 0.012, 0.14 + r() * 0.16, 0.12);
      at += w + (r() < 0.12 ? 0.12 : 0);
    }
  }
  for (let i = 0; i < 9; i++) {
    m.use({ color: colors[i % colors.length] });
    m.box(x - 1.5 + i * 0.37, 0.5 + (i % 2) * 0.22, -1.45, 0.2, 0.1, 0.14);
  }
  tube(m, x - 0.9, 2.86, -1.4);
  tube(m, x + 0.9, 2.86, -1.4);
  const green = "#19E0A0";
  m.use({ color: green, glow: 0.8 });
  m.box(x + 1.5, 3.62, 0.62, 0.12, 0.56, 0.18);
  m.in(x + 1.5, 3.82, 0.62, 0, () => m.box(0, 0, 0, 0.12, 0.17, 0.56));
  m.use({ color: "#5B6488" });
  m.tube([[x + 1.5, 3.9, 0], [x + 1.5, 3.9, 0.34]], 0.02, 5);
  awning(m, x, 4.1, 3.06, "#2FB59B", "#E6FFF6");
  g.shop(told, "Nhà thuốc", "#15907F", "#FFF6F0", { edge: "#FFF6F0" }, own("90"), x - 0.3, 3.4, 0.24, 3.0, 0.62, 1.0);
  m.use({ color: "#E6FFF6", foot: 0.2 });
  m.box(x - 1.45, 0, 0.55, 0.5, 0.42, 0.34, 0.02);
}

function kitchen(m: Mason, g: Signs, told: Signs) {
  const x = SHOPS.kitchen;
  room(m, x, 3.95, "#FFCF8A", "#B0714E", 0.4);
  m.use({ color: "#F3A24A" });
  m.quad([x - 1.96, 0, -3.58], [x + 1.96, 0, -3.58], [x + 1.96, 1.25, -3.58], [x - 1.96, 1.25, -3.58], [0.6, 0.6, 1, 1]);
  // The glass case with rice, eggs and pickles, right at the pavement.
  m.use({ color: "#C9D2E6", gloss: 0.7, foot: 0.3 });
  m.box(x - 1.15, 0, -0.35, 1.25, 0.85, 0.6, 0.015);
  m.use({ color: "#FFE3A8", glow: 0.18 });
  m.box(x - 1.15, 0.86, -0.35, 1.18, 0.06, 0.52);
  const food = ["#FFF6E4", "#A6452E", "#5BBE6B", "#FFC24B", "#E8542F"];
  for (let i = 0; i < 5; i++) {
    m.use({ color: "#D9DFEF", gloss: 0.6 });
    m.box(x - 1.63 + i * 0.235, 0.92, -0.35, 0.21, 0.05, 0.42, 0.01);
    m.use({ color: food[i] });
    m.in(x - 1.63 + i * 0.235, 0.965, -0.35, 0, () => m.ball(0, 0, 0, 0.088, 0.045, 0.18, 9, 5));
  }
  m.use({ color: "#B9C2DA", gloss: 0.5 });
  for (const s of [-1, 1]) for (const z of [-0.62, -0.08]) m.box(x - 1.15 + s * 0.6, 0.86, z, 0.025, 0.62, 0.025);
  m.box(x - 1.15, 1.46, -0.35, 1.26, 0.03, 0.6);
  g.hang(g.words("Cơm tấm  Sườn  Bì  Chả", "#FFF1E4", "#B3173E", { w: 768, h: 120, size: 0.6 }), x - 1.15, 1.36, -0.04, 1.2, 0.17, 0, 0.35);
  m.use({ color: "#8A93B4", gloss: 0.6 });
  m.cylinder(x + 1.35, 0, -2.9, 0.26, 0.55, 0.26, 16);
  m.use({ color: "#C9D2E6", gloss: 0.8 });
  m.lathe(x + 1.35, 0.55, -2.9, [[0.2, 0], [0.25, 0.05], [0.25, 0.36], [0.27, 0.37], [0.2, 0.44], [0.03, 0.47], [0, 0.52]], 16);
  m.use({ color: "#8A5A3A", surface: "planks" });
  m.box(x + 0.2, 0, -3.3, 1.3, 0.8, 0.45);
  for (let i = 0; i < 4; i++) bowl(m, x - 0.25 + i * 0.28, 0.8, -3.3, 0.08, "#E9A24A");
  // A calendar, a menu, an electric fan.
  g.hang(g.words("THỰC ĐƠN", "#FFF1E4", "#B3173E", { w: 384, h: 460, size: 0.14, under: "" }), x - 1.0, 1.95, -3.55, 0.75, 0.9, 0, 0.15);
  m.use({ color: "#E9F0FF" });
  m.in(x + 1.55, 2.25, -3.3, 0, () => m.lathe(0, 0, 0, [[0.03, 0], [0.24, 0.05], [0.24, 0.07], [0.03, 0.1]], 16), 1, Math.PI / 2);
  tube(m, x, 2.86, -1.5, 1.4, "#FFE7B8");
  m.in(x + 1.6, 0, -0.8, -0.4, () => shrine(m));
  awning(m, x, 4.1, 3.06, "#FF5B5C", "#FFE9DF", 1.7, 0.6);
  g.shop(told, "Cơm tấm Sườn", "#B3173E", "#FFE9DF", { edge: "#FFC46B" }, own("88"), x, 3.4, 0.24, 3.5, 0.62, 1.15);

  // Out on the pavement: the grill and the low tables.
  m.in(x + 0.9, 0, 0.95, 0, () => grill(m));
  block(x + 0.2, 0.55, x + 1.6, 1.3);
  block(x - 1.9, -0.8, x - 0.4, 0.2);
}

function bikes(m: Mason, g: Signs, told: Signs) {
  const x = SHOPS.bikes;
  room(m, x, 3.95, "#A9B5DA", "#6E7694", 0.7);
  m.use({ color: "#6E3A4A", surface: "planks" });
  m.box(x - 0.6, 0.86, -3.3, 2.5, 0.05, 0.5);
  for (const s of [-1.75, 0.5]) m.box(x + s, 0, -3.3, 0.08, 0.86, 0.45);
  // Tools on the wall, each on its own nail.
  m.use({ color: "#D9DFEF", gloss: 0.6 });
  for (let i = 0; i < 12; i++) m.in(x - 1.65 + i * 0.17, 1.75 - (i % 3) * 0.06, -3.55, 0, () => m.box(0, 0, 0, 0.028, 0.2 + (i % 4) * 0.05, 0.015, 0.004), 1, 0, (i % 5) * 0.06 - 0.12);
  m.use({ color: "#D92E4B", gloss: 0.6 });
  m.box(x - 1.3, 0.91, -3.3, 0.42, 0.3, 0.26, 0.01);
  for (let k = 0; k < 5; k++) m.in(x + 1.45, 0.02 + k * 0.105, -3.0, k, () => tyre(m));
  for (let k = 0; k < 3; k++) m.in(x + 0.85, 0.02 + k * 0.105, -3.15, k + 2, () => tyre(m, 0.24));
  for (let k = 0; k < 6; k++) m.in(x + 0.45 + k * 0.26, 2.35, -3.45, 0, () => tyre(m, 0.25), 1, Math.PI / 2);
  m.use({ color: "#2F6FB0", gloss: 0.5 });
  m.in(x + 1.5, 0.28, -1.3, 0, () => m.cylinder(-0.35, 0, 0, 0.17, 0.7, 0.17, 14), 1, 0, -Math.PI / 2);
  m.use({ color: "#2A2440" });
  m.box(x + 1.5, 0.45, -1.3, 0.3, 0.22, 0.22, 0.02);
  tube(m, x - 0.6, 2.86, -1.5, 1.4);
  g.shop(told, "Sửa xe  Vá ép  Thay nhớt", "#FFB13D", "#3A0A1E", { w: 900 }, own("86"), x, 3.34, 0.24, 3.6, 0.6, 0.5);
  // The bike under repair, its wheel off, on the pavement in front.
  m.in(x - 0.25, 0.1, 0.85, 1.35, () => {
    m.use({ color: "#8A93B4" });
    m.box(0, -0.1, 0, 0.36, 0.1, 0.42);
  });
  m.in(x + 0.75, 0.0, 1.55, 0.3, () => toolbox(m));
  m.in(x + 1.25, 0.0, 1.1, 0, () => tyre(m));
  m.use({ color: "#241E3A", gloss: 0.9 });
  m.disc(x + 0.1, 0.008, 1.35, 0.34, 18, 1, 0.6);
  block(x - 1.0, 0.45, x + 0.5, 1.3);
  block(x + 0.4, 0.85, x + 1.6, 1.8);
}

function cafe(m: Mason, g: Signs, told: Signs) {
  const x = SHOPS.cafe;
  room(m, x, 4.1, "#8A4A52", "#7A4A5A", 0.9);
  m.use({ color: "#5A2A3A", surface: "planks", foot: 0.2 });
  m.box(x - 0.5, 0, -2.2, 2.6, 1.02, 0.6, 0.01);
  m.use({ color: "#E3B98A", gloss: 0.5 });
  m.box(x - 0.5, 1.02, -2.2, 2.7, 0.05, 0.7, 0.012);
  m.use({ color: "#C9D2E6", gloss: 0.9 });
  m.box(x - 1.1, 1.07, -2.25, 0.62, 0.42, 0.4, 0.03);
  for (let i = 0; i < 5; i++) {
    m.use({ color: i % 2 ? "#F4EEF2" : "#FFD99A", gloss: 0.5 });
    m.cylinder(x + 0.0 + i * 0.13, 1.07, -2.05, 0.04, 0.12, 0.045, 12);
  }
  for (let k = 0; k < 3; k++) {
    m.use({ color: "#5A2A3A" });
    m.box(x, 1.35 + k * 0.45, -3.45, 3.4, 0.04, 0.28);
    for (let i = 0; i < 13; i++) {
      m.use({ color: ["#B9793F", "#2E9A6B", "#F2C27A", "#7A2A3A"][(i * 3 + k) % 4], gloss: 0.7 });
      m.cylinder(x - 1.5 + i * 0.25, 1.39 + k * 0.45, -3.42, 0.045, 0.16 + ((i + k) % 3) * 0.05, 0.03, 10);
    }
  }
  for (const [dx, dz] of [[-1.2, -0.7], [0.1, -0.7], [1.3, -0.7]]) {
    m.use({ color: "#2A1C34" });
    m.tube([[x + dx, 3, dz], [x + dx, 2.3, dz]], 0.006, 4);
    m.use({ color: "#D9642C" });
    m.lathe(x + dx, 2.1, dz, [[0.2, 0], [0.12, 0.14], [0.03, 0.22]], 16);
    m.use({ color: "#FFD99A", glow: 0.95 });
    m.ball(x + dx, 2.13, dz, 0.07, 0.07, 0.07, 10, 7);
  }
  g.shop(told, "Cà phê Góc Phố", "#4A1430", "#FFC46B", { edge: "#FFC46B" }, own("84"), x, 3.4, 0.24, 3.4, 0.62, 1.0);
  awning(m, x, 4.4, 3.06, "#4B2A46", "#FFC46B", 1.5, 0.5);
  // The side of the house towards the alley: a wall with an old advertisement and a small window.
  m.in(ALLEY[0], 0, 0, Math.PI / 2, () => {
    wall(m, 0, 0, 9, GROUND_FLOOR + 9.3, [[1.4, 1.2, 2.4, 2.3], [5, 4.6, 6.1, 6], [2, 4.6, 3.1, 6], [2, 7.7, 3.1, 9.1]], { color: "#C98A5A", surface: "plaster", seed: 0.6, foot: 0.3 });
    m.use({ color: "#FFB86A", glow: 0.18 });
    m.quad([1.4, 1.2, -0.2], [2.4, 1.2, -0.2], [2.4, 2.3, -0.2], [1.4, 2.3, -0.2]);
    m.quad([2, 7.7, -0.2], [3.1, 7.7, -0.2], [3.1, 9.1, -0.2], [2, 9.1, -0.2]);
    m.use({ color: "#1C2A55", gloss: 0.9 });
    m.quad([5, 4.6, -0.2], [6.1, 4.6, -0.2], [6.1, 6, -0.2], [5, 6, -0.2]);
    m.quad([2, 4.6, -0.2], [3.1, 4.6, -0.2], [3.1, 6, -0.2], [2, 6, -0.2]);
  });
}

/* ------------------------------------------------------------ the street */

const FRONTS: Omit<HouseSpec, "width">[] = [
  { floors: 2, paint: "#4F79B8", trim: "#CFE0F6", accent: "#2FB59B", seed: 11, ground: "open" },
  { floors: 3, paint: "#E0A050", trim: "#FFE9C8", accent: "#1F7F63", seed: 29, ground: "open" },
  { floors: 2, paint: "#7A8FCB", trim: "#DCE4FA", accent: "#D9642C", seed: 47, ground: "open" },
  { floors: 3, paint: "#C98A5A", trim: "#FFE0C0", accent: "#8E2E49", seed: 8, ground: "open" },
];

const TONES: [string, string, string][] = [
  ["#5B83BE", "#D6E4F8", "#D9642C"], ["#D9A35C", "#FFEBCB", "#2E8F78"], ["#7FB0A6", "#DDF5EE", "#B3173E"], ["#B8738A", "#F9DDE6", "#3C5F8A"],
  ["#8C93C4", "#E3E6FA", "#E0A050"], ["#CFA98C", "#FFEEDC", "#5A3F7A"], ["#5E9BB0", "#D8F1F7", "#C94A4A"], ["#A9B27A", "#F0F4D2", "#7A3A5A"],
];

function row(chunks: (x: number) => Mason, x0: number, x1: number, seed: number, z: number, turned: boolean, plain: boolean) {
  const r = dice(seed);
  let x = x0;
  while (x < x1 - 2.5) {
    const width = Math.min(x1 - x, 3.6 + r() * 1.4);
    const [paint, trim, accent] = TONES[Math.floor(r() * TONES.length)];
    const m = chunks(x);
    const spec: HouseSpec = { width: width - 0.04, floors: 1 + Math.floor(r() * 4), paint, trim, accent, seed: Math.floor(r() * 9000), ground: r() < 0.45 ? "shutter" : "door", plain };
    m.in(x + width / 2, 0, z, turned ? Math.PI : 0, () => house(m, spec));
    x += width;
  }
}

function boards(g: Signs) {
  const list = [
    ["Karaoke", "#D8327A", "#FFE9DF"], ["Phở Bò", "#FFB13D", "#4A0F24"], ["Khách sạn", "#2F6FB0", "#FFFFFF"], ["Nha khoa", "#E6FFF6", "#15907F"], ["Áo dài", "#7A2A6A", "#FFD99A"],
    ["Trà sữa", "#BDF3E1", "#4A0F24"], ["Điện máy", "#D92E4B", "#FFF1E4"], ["Hớt tóc", "#FFF1E4", "#D92E4B"], ["Bánh mì", "#FF8A3D", "#3A0A1E"], ["Spa", "#C9A0FF", "#2A1C34"],
  ].map(([t, b, i]) => ({ flat: g.words(t, b, i, { w: 400, h: 128 }), tall: g.down(t.replace(" ", ""), b, i, { w: 96, h: 380 }) }));
  const r = dice(77);
  // Over the doors on both sides, and standing out from the walls.
  for (let x = -47; x < 46; x += 4.3) {
    const near = x < -8.5 || x > 14.5;
    if (near) {
      const b = list[Math.floor(r() * list.length)];
      g.hang(b.flat, x, 3.1 + r() * 0.3, 0.24, 2.5, 0.72, 0, 0.7 + r() * 0.7);
      if (r() < 0.75) g.hang(list[Math.floor(r() * list.length)].tall, x + 1.6, 5.4 + r() * 2, 0.75, 0.6, 2.2, Math.PI / 2, 0.9 + r() * 0.6, true);
    }
    const b = list[Math.floor(r() * list.length)];
    g.hang(b.flat, x + 1, 3.1 + r() * 0.3, FAR_WALL - 0.26, 2.6, 0.75, Math.PI, 0.7 + r() * 0.8);
    if (r() < 0.6) g.hang(list[Math.floor(r() * list.length)].tall, x - 0.6, 5.6 + r() * 2.4, FAR_WALL - 0.75, 0.62, 2.3, Math.PI / 2, 0.9 + r() * 0.7, true);
  }
}

function towers(m: Mason) {
  // The city behind: tall houses with lights in them, half lost in the haze.
  const r = dice(3);
  const tower = (x: number, z: number, w: number, h: number, color: string, tip = 0) => {
    m.use({ color });
    m.box(x, 0, z, w, h, w);
    if (tip) m.cylinder(x, h, z, w * 0.24, tip, 0.05, 8);
    for (let y = 6; y < h - 2; y += 2.6)
      for (const [dx, dz, wx, wz] of [[0, 1, 1, 0], [1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, 1]])
        for (let k = -2; k <= 2; k++) {
          if (r() < 0.62) continue;
          m.use({ color: r() < 0.7 ? "#FFD08A" : "#BFE6FF", glow: 0.12 + r() * 0.24 });
          const cx = x + dx * (w / 2 + 0.06) + wx * k * w * 0.18, cz = z + dz * (w / 2 + 0.06) + wz * k * w * 0.18;
          const o = w * 0.06;
          if (dx) m.box(cx, y, cz, 0.05, 1.3, o * 2);
          else m.box(cx, y, cz, o * 2, 1.3, 0.05);
        }
  };
  tower(-74, -24, 13, 62, "#38406F", 14);
  tower(-92, 20, 17, 88, "#4A3F6E", 22);
  tower(-64, 34, 12, 44, "#39416E");
  tower(-52, -38, 14, 40, "#34406E");
  tower(-20, -46, 16, 52, "#2F3C6C");
  tower(6, -52, 13, 66, "#2D3A6A", 9);
  tower(40, -40, 16, 46, "#2B3767");
  tower(66, 14, 15, 58, "#2A3564", 10);
  tower(30, 52, 16, 40, "#2D3868");
  tower(-16, 56, 15, 48, "#323D6C");
}

export const saigon: Place = {
  id: "saigon",
  day: false,
  number: "115",
  aed: null,
  smokes: [-0.2, 0.95, 0.95],
  cast: CAST,
  tongue: {},
  address: SAIGON_ADDRESS,
  time: "18:47",
  bite: "#A6452E",
  wares: { worn: "baskets", pose: "carrying", tones: ["#FFB13D", "#D8456B"], baskets: true },
  riders: RIDERS,
  tram: null,
  sizzles: { x: -0.2, z: 0.95 },
  mood: {
    keyFrom: [0.42, 0.78, 0.62],
    key: "#FFDFBC",
    keyPower: 0.82,
    skyLight: "#7A93EA",
    groundLight: "#5E4C90",
    shadePower: 0.92,
    rimFrom: [-0.85, 0.35, 0.1],
    rim: "#FFB08E",
    hazeWarm: "#9A6CB4",
    hazeCold: "#2C4590",
    ember: "#FFAA78",
    glowTo: [-1, -0.12],
    hazeAt: 62,
    zenith: "#1A2F78",
    cloudLit: "#F79AA6",
    cloudShade: "#4C4C9E",
    stars: 1,
  },
  lit: { x: -36, z: -10, w: 72, d: 30 },
  floors: [
    { x0: -70, z0: -0.2, x1: ALLEY[0], z1: KERB, y: 0, kind: "pavement" },
    { x0: ALLEY[1], z0: -0.2, x1: 70, z1: KERB, y: 0, kind: "pavement" },
    { x0: -70, z0: KERB, x1: 70, z1: FAR_KERB, y: ROAD_Y, kind: "road" },
    { x0: ALLEY[0], z0: -40, x1: ALLEY[1], z1: KERB, y: -0.02, kind: "concrete" },
    { x0: -70, z0: FAR_KERB, x1: 70, z1: FAR_WALL + 0.2, y: 0, kind: "pavement" },
  ],
  paving: {
    pattern: "flowers",
    tile: { deep: "#2C3E70", mid: "#3B5088", high: "#5470AE", hot: "#FF9A70", dark: "#1C2850" },
    road: "#3A3F66",
    concrete: "#5A6190",
    paintLine: "#E9E1EE",
    wet: 0.5,
  },
  marks: /* glsl */ `
    // The line in the middle, dashes in each half, and the crossing in front of the alley.
    float w = fwidth(p.y) * 0.7;
    m = max(m, smoothstep(0.07 + w, 0.07 - w, abs(p.y - 8.7)));
    m = max(m, smoothstep(0.05 + w, 0.05 - w, abs(p.y - 6.6)) * step(0.55, fract(p.x / 3.4)));
    m = max(m, smoothstep(0.05 + w, 0.05 - w, abs(p.y - 10.8)) * step(0.55, fract(p.x / 3.4 + 0.3)));
    float zone = step(10.2, p.x) * step(p.x, 13.2);
    m *= 1.0 - zone;
    m = max(m, zone * smoothstep(0.24, 0.26, abs(fract(p.y / 1.02) - 0.5)) * step(4.9, p.y) * step(p.y, 12.5));
  `,
  lamps,
  solid,
  walk: { x0: -16, z0: -3.4, x1: 20, z1: KERB - 0.15 },

  build(to, paint, air) {
    const g = new Signs();
    // What tells the address has a sheet of its own, so that it can be taken away.
    const told = new Signs(1024), addresses = new THREE.Group();
    addresses.name = ADDRESSES;
    to.add(addresses);
    // Pieces of street, so that only what is in view has to be drawn.
    const pieces = new Map<number, Mason>();
    const chunk = (x: number) => {
      const k = Math.floor((x + 4) / 18);
      let m = pieces.get(k);
      if (!m) pieces.set(k, (m = new Mason(16384)));
      return m;
    };
    const near = new Mason(32768);
    for (const [spec, x] of FRONTS.map((f, i) => [f, Object.values(SHOPS)[i]] as const)) near.in(x, 0, 0, 0, () => house(near, { ...spec, width: x === SHOPS.cafe ? 4.8 : 4.3 }));
    pharmacy(near, g, told);
    kitchen(near, g, told);
    bikes(near, g, told);
    cafe(near, g, told);

    row(chunk, -61, -7.6, 21, 0, false, false);
    row(chunk, ALLEY[1], 60, 5, 0, false, false);
    row(chunk, -62, 60, 33, FAR_WALL, true, true);
    boards(g);

    // The alley and what closes it at the back.
    const back = chunk(12);
    back.in(ALLEY[1], 0, -9, -Math.PI / 2, () => house(back, { width: 18, floors: 2, paint: "#6E86B8", trim: "#D6E4F8", accent: "#D98B5A", seed: 71, ground: "door", depth: 4 }));
    back.in(ALLEY[0], 0, -16, Math.PI / 2, () => house(back, { width: 14, floors: 3, paint: "#B0857A", trim: "#FFE6D8", accent: "#2E8F78", seed: 90, ground: "shutter", depth: 4 }));
    back.in(11.7, 0, -26, 0, () => house(back, { width: 6, floors: 3, paint: "#D9A35C", trim: "#FFEBCB", accent: "#3C5F8A", seed: 14, ground: "door" }));
    back.use({ color: "#FFD08A", glow: 1 });
    back.ball(11.7, 3.4, -7, 0.08, 0.08, 0.08, 10, 7);
    back.use({ color: "#1B1D3E" });
    back.tube([[10, 3.9, -7], [11.7, 3.48, -7], [13.4, 3.9, -7]], 0.01, 4);

    // Kerb stones.
    for (const [x0, x1] of [[-70, ALLEY[0]], [ALLEY[1], 70]]) {
      near.use({ color: "#A9AECB", surface: "plaster" });
      near.box((x0 + x1) / 2, ROAD_Y, KERB - 0.09, x1 - x0, 0.155, 0.2);
      near.box((x0 + x1) / 2, ROAD_Y, FAR_KERB + 0.09, x1 - x0, 0.155, 0.2);
    }
    near.use({ color: "#A9AECB" });
    near.box((ALLEY[0] + ALLEY[1]) / 2, ROAD_Y, FAR_KERB + 0.09, ALLEY[1] - ALLEY[0], 0.155, 0.2);

    const r = dice(9);
    const poles = [-50, -30, -10.2, 10.2, 30, 50];
    for (const x of poles) {
      const m = chunk(x);
      m.in(x === 10.2 ? 9.7 : x, 0, 4.2, 0, () => pole(m, r));
      block(x - 0.7, 3.95, x - 0.1, 4.45);
    }
    poles.slice(1).forEach((x, i) => lines(chunk(x), r, poles[i] === 10.2 ? 9.7 : poles[i], 4.2, x === 10.2 ? 9.7 : x, 4.2));
    for (const x of [-40, -20, 0, 20, 40]) {
      const m = chunk(x);
      m.in(x, 0, 13.3, Math.PI, () => pole(m, r));
    }
    // Trees, each in its square of earth.
    for (const [x, z, s] of [[-13.8, 3.7, 1], [6.95, 4.12, 2], [-24, 3.7, 3], [17.5, 3.7, 4], [-36, 3.7, 5], [-9, 13.8, 6], [8, 13.8, 7], [-28, 13.8, 8], [26, 13.8, 9]] as const) {
      const m = chunk(x);
      m.in(x, 0, z, 0, () => {
        tree(m, s, 7 + (s % 3) * 0.8, 2.5 + (s % 2) * 0.4);
        m.use({ color: "#4A3550" });
        m.box(0, 0, 0, 1.1, 0.03, 1.1);
        m.use({ color: "#A9AECB" });
        for (const [dx, dz, w, d] of [[0, 0.55, 1.2, 0.08], [0, -0.55, 1.2, 0.08], [0.55, 0, 0.08, 1.2], [-0.55, 0, 0.08, 1.2]]) m.box(dx, 0, dz, w, 0.06, d);
      });
      if (z < 5) block(x - 0.45, z - 0.45, x + 0.45, z + 0.45);
    }

    // Tables of the kitchen, low as they should be.
    const eat = SHOPS.kitchen;
    [[eat - 1.35, 1.75, 0.1], [eat - 1.5, 3.35, -0.1], [eat + 0.75, 2.75, 0.05]].forEach(([x, z, a], i) => {
      near.in(x, 0, z, a, () => {
        table(near);
        served(near, i + 1);
      });
      block(x - 0.45, z - 0.32, x + 0.45, z + 0.32);
    });
    // Coffee outside.
    [[SHOPS.cafe - 1.2, 1.3], [SHOPS.cafe + 1.1, 1.5]].forEach(([x, z]) => {
      near.in(x, 0, z, 0.4, () => {
        near.use({ color: "#8E2E49", gloss: 0.5 });
        near.cylinder(0, 0.44, 0, 0.3, 0.03, 0.3, 18);
        near.use({ color: "#2A2440" });
        near.cylinder(0, 0, 0, 0.16, 0.03, 0.03, 12);
        near.cylinder(0, 0, 0, 0.025, 0.45, 0.025, 8);
        near.use({ color: "#7A3A20", gloss: 0.7 });
        near.cylinder(0.08, 0.47, 0.03, 0.035, 0.11, 0.04, 12);
        near.cylinder(-0.1, 0.47, -0.06, 0.035, 0.11, 0.04, 12);
      });
      block(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    });
    near.in(-7.9, 0, 1.4, 0.0, () => breadCart(near));
    block(-8.6, 1.0, -7.2, 1.85);
    near.in(8.95, 0.0, 0.55, -0.6, () => cat(near));
    for (const [x, z, s] of [[-3.45, 0.45, 5], [-7.35, 0.4, 12], [5.35, 0.45, 31], [9.6, 0.5, 44], [5.0, 0.4, 60]] as const) near.in(x, 0, z, 0, () => plant(near, s, 1.35));

    // Bulbs on a string from house to house over the tables.
    const string: [number, number, number][] = [];
    for (let i = 0; i <= 8; i++) string.push([-7.4 + i * 2.15, 3.3 - (i % 2) * 0.35, i % 2 ? 3.2 : 1.9]);
    near.use({ color: "#1B1D3E" });
    near.tube(string, 0.008, 4);
    for (let i = 0; i < string.length - 1; i++)
      for (const t of [0.2, 0.5, 0.8]) {
        const [a, b] = [string[i], string[i + 1]];
        near.use({ color: "#FFDFA0", glow: 0.95 });
        near.ball(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.06, a[2] + (b[2] - a[2]) * t, 0.035, 0.045, 0.035, 8, 6);
      }

    // Where we are: the blue plate at the corner, and the number over every shop.
    const plate = (text: string, under: string, on = g) => on.draw(512, 180, (p, w, h) => {
      p.fillStyle = "#1F4FA8";
      p.fillRect(0, 0, w, h);
      p.strokeStyle = "#FFFFFF";
      p.lineWidth = 7;
      p.strokeRect(12, 12, w - 24, h - 24);
      p.fillStyle = "#FFFFFF";
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.font = "700 64px 'Signika Variable', sans-serif";
      p.fillText(text, w / 2, h * 0.44, w * 0.86);
      p.font = "600 34px 'Signika Variable', sans-serif";
      p.fillText(under, w / 2, h * 0.76, w * 0.8);
    });
    // It is turned towards the pavement, so that whoever stands there can read it.
    const [px, py, pz] = SAIGON_ADDRESS.plate;
    g.hang(plate("NGUYỄN TRÃI", "Số 80 – 96, Phường Cầu Ông Lãnh"), px, py, pz, 1.32, 0.46, -Math.PI * 0.75, 0.3, true);
    // On hard the street round the corner has its plate on the same pole.
    const second = new Signs(512), more = new THREE.Group();
    more.name = SECOND;
    second.hang(plate("NGUYỄN CƯ TRINH", "Số 1 – 27, Phường Cầu Ông Lãnh", second), 9.7, 2.26, 3.44, 1.32, 0.46, Math.PI / 2, 0.3, true);
    second.place(more, air);
    to.add(more);
    const number = (n: string) => told.draw(160, 110, (p, w, h) => {
      p.fillStyle = "#1F4FA8";
      p.fillRect(0, 0, w, h);
      p.strokeStyle = "#FFFFFF";
      p.lineWidth = 5;
      p.strokeRect(8, 8, w - 16, h - 16);
      p.fillStyle = "#FFFFFF";
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.font = "700 58px 'Signika Variable', sans-serif";
      p.fillText(n, w / 2, h * 0.54);
    });
    // Over the middle of every door, so that nobody has to guess to which house it belongs.
    for (const h of SAIGON_ADDRESS.houses) told.hang(number(h.number), ...h.plate, 0.5, 0.34, 0, 0.3, true);

    towers(back);
    const front = paint.place(to, near, { shadow: true, mirror: true });
    front.frustumCulled = false;
    for (const m of pieces.values()) paint.place(to, m, { mirror: true });
    g.place(to, air);
    told.place(addresses, air);

    // Motorbikes stand wherever there is room.
    const bike = new Mason(8192);
    motorbike(bike);
    const parked = paint.herd(to, bike, 24, { shadow: true, mirror: true });
    const at = new THREE.Matrix4();
    const put = (x: number, z: number, yaw: number, color: string, lift = 0, lean = 0.1) => parked.add(at.compose(new THREE.Vector3(x, lift, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, lean, "YXZ")), new THREE.Vector3(1, 1, 1)), color);
    parked.begin();
    put(SHOPS.bikes - 0.25, 0.85, 1.35, "#D92E4B", 0.1, 0);
    put(SHOPS.bikes - 0.7, -2.2, 0.5, "#2F6FB0");
    put(SHOPS.bikes + 0.4, -2.1, 0.4, "#E9E4F2");
    const row2 = ["#2FB59B", "#E9E4F2", "#D92E4B", "#2A2440", "#FFB13D", "#7EC8F2"];
    row2.forEach((c, i) => put(-12.6 + i * 0.62, 1.5 + (i % 2) * 0.1, 0.25, c));
    ["#E9E4F2", "#B3173E", "#3C5F8A"].forEach((c, i) => put(14.6 + i * 0.66, 1.4, 0.2, c));
    ["#2A2440", "#FFB13D", "#D92E4B", "#E9E4F2", "#2F6FB0"].forEach((c, i) => put(-4 + i * 0.7, 14.6, Math.PI + 0.2, c));
    put(8.4, 3.55, -1.9, "#1F8F7A");
    parked.end();
    block(-13, 0.8, -8.8, 2.3);
    block(7.6, 3.1, 9.2, 4.1);
    block(SHOPS.bikes - 1.3, -2.8, SHOPS.bikes + 0.9, -1.4);

    const seat = new Mason(1024);
    stool(seat, OWN);
    const seats = paint.herd(to, seat, 24, { shadow: true, mirror: true });
    seats.begin();
    const chair = (x: number, z: number, yaw: number, color = "#3FA9E0") => seats.add(at.makeRotationY(yaw).setPosition(x, 0, z), color);
    for (const s of SEATS) chair(s.x, s.z, s.yaw, s.color);
    seats.end();
  },
};

/** The low stools: people sit on some of them. */
export const SEATS: { x: number; z: number; yaw: number; color: string }[] = [
  { x: -3.05, z: 1.75, yaw: 1.5, color: "#3FA9E0" },
  { x: -1.85, z: 1.8, yaw: -1.6, color: "#FF5B5C" },
  { x: -2.5, z: 2.75, yaw: 0.1, color: "#3FA9E0" },
  { x: -3.25, z: 3.4, yaw: 1.6, color: "#3FA9E0" },
  { x: -1.95, z: 3.35, yaw: -1.5, color: "#FF5B5C" },
  { x: 0.3, z: 2.75, yaw: -1.55, color: "#3FA9E0" },
  { x: -0.35, z: 2.1, yaw: 0.05, color: "#FF5B5C" },
  { x: -0.95, z: 2.8, yaw: 1.5, color: "#3FA9E0" },
  { x: 5.8, z: 1.25, yaw: 1.4, color: "#FFB13D" },
  { x: 7.0, z: 1.4, yaw: -1.6, color: "#FFB13D" },
  { x: 8.1, z: 1.5, yaw: 1.5, color: "#FFB13D" },
  { x: 9.3, z: 1.6, yaw: -1.5, color: "#FFB13D" },
];
