import * as THREE from "three";
import type { Lamp } from "../engine/field";
import { Mason, type Finish } from "../engine/mason";
import { casa, heightOf, jacaranda, lantern, washing, type CasaSpec } from "./casas";
import { dice } from "./houses";
import { CAST, RIDERS } from "./lisbon.cast";
import { LISBON } from "./lisbon.words";
import { LISBON_ADDRESS } from "./address";
import { ADDRESSES, SECOND, type Place, type Rect } from "./place";
import { Signs } from "./signs";
import { cat, motorbike, plant } from "./things";
import { cabinet, chairOf, counter, crate, cup, flowers, oven, parasol, tableOf, tramStop } from "./rua.things";

/**
 * Rua da Graça in Lisbon, a morning in June. The street runs along x like the other one, the shops stand on
 * the northern side in the sun, and the houses across the road throw their shadow over the rails.
 */
const ROAD_Y = -0.14;
const KERB = 4.6;
const FAR_KERB = 12.8;
const FAR_WALL = 16.6;
/** The steps between two houses that lead down to the river. */
const STEPS = [10, 13.4] as const;
export const SHOPS = { pharmacy: -5.4, pastry: -1.1, grocer: 3.2, books: 7.6 } as const;

/** Houses across the road, west to east: their roofs draw the line between sun and shade. */
const SOUTH = 7.2;
const FLOORS = [3, 2, 3, 4, 2, 3, 3, 2, 4, 3, 2, 3, 3, 4, 2, 3, 2, 3];
const SOUTH_FROM = -64;

const lamps: Lamp[] = [
  { at: [SHOPS.pharmacy, 2.7, -1.6], color: "#DFFFF6", power: 1.5, reach: 1.7 },
  { at: [SHOPS.pastry, 2.7, -1.6], color: "#FFD08A", power: 1.7, reach: 1.7 },
  { at: [SHOPS.grocer, 2.7, -1.7], color: "#FFE6BE", power: 1.2, reach: 1.6 },
  { at: [SHOPS.books, 2.5, -1.6], color: "#FFC98A", power: 1.3, reach: 1.7 },
];

const solid: Rect[] = [
  { x0: -60, z0: -9, x1: -7.6, z1: 0.1 },
  { x0: -7.7, z0: -9, x1: -7.4, z1: 0.1 },
  { x0: -3.4, z0: -9, x1: -3.1, z1: 0.1 },
  { x0: 0.9, z0: -9, x1: 1.2, z1: 0.1 },
  { x0: 5.2, z0: -9, x1: 5.5, z1: 0.1 },
  { x0: 9.7, z0: -9, x1: 10, z1: 0.1 },
  { x0: -7.6, z0: -9, x1: 10, z1: -3.6 },
  { x0: -7.4, z0: -1.9, x1: -3.4, z1: -1.2 },
  { x0: 10, z0: -30, x1: 13.4, z1: -0.6 },
  { x0: 13.4, z0: -30, x1: 60, z1: 0.1 },
  { x0: -60, z0: 16.4, x1: 60, z1: 30 },
];
const block = (x0: number, z0: number, x1: number, z1: number) => solid.push({ x0, z0, x1, z1 });

const TONES: Pick<CasaSpec, "tiles" | "paint" | "accent">[] = [
  { tiles: "#2F6FC0", paint: "#F3E7D8", accent: "#1F6B55" },
  { paint: "#F2B8A0", accent: "#1F5C7A" },
  { tiles: "#2E9A86", paint: "#F6EBDC", accent: "#A8322F" },
  { paint: "#FFD98A", accent: "#2E7A5C" },
  { tiles: "#D9952E", paint: "#F8EEDF", accent: "#24507E" },
  { paint: "#A9D3E8", accent: "#B4432F" },
  { tiles: "#5C7FD0", paint: "#F1E6DC", accent: "#7A3A2A" },
  { paint: "#FBF3E8", accent: "#2A6FA8" },
  { paint: "#EFA07A", accent: "#2C4E6E" },
];

const STONE: Finish = { color: "#EFE4D6" };

function room(m: Mason, x: number, w: number, color: string, floor: string, seed: number) {
  const W = w / 2, D = -3.6, H = 3.05;
  m.use({ color, surface: "plaster", seed, foot: 0.2 });
  m.quad([x - W, 0, D], [x + W, 0, D], [x + W, H, D], [x - W, H, D], [0.6, 0.6, 0.9, 0.9]);
  m.quad([x - W, 0, 0], [x - W, 0, D], [x - W, H, D], [x - W, H, 0], [0.8, 0.55, 0.8, 0.95]);
  m.quad([x + W, 0, D], [x + W, 0, 0], [x + W, H, 0], [x + W, H, D], [0.55, 0.8, 0.95, 0.8]);
  m.use({ color: floor, surface: "tiles", seed: 0.3, gloss: 0.25 });
  m.quad([x - W, 0.01, 0], [x + W, 0.01, 0], [x + W, 0.01, D], [x - W, 0.01, D], [1, 1, 0.6, 0.6]);
  m.use({ color: "#FBF6EE" });
  m.quad([x - W, H, D], [x + W, H, D], [x + W, H, 0], [x - W, H, 0], [0.6, 0.6, 0.8, 0.8]);
}

/** Cloth over a shop, in two colours, with its own shadow below it. */
function marquee(m: Mason, x: number, w: number, a: string, b: string, out = 1.5) {
  const n = Math.round(w / 0.34), s = w / n, y = 3.02, drop = 0.6;
  for (let i = 0; i < n; i++) {
    const x0 = x - w / 2 + i * s;
    m.use({ color: i % 2 ? a : b, surface: "cloth" });
    m.quad([x0, y - drop, out], [x0 + s, y - drop, out], [x0 + s, y, 0.02], [x0, y, 0.02]);
    m.quad([x0, y - 0.02, 0.02], [x0 + s, y - 0.02, 0.02], [x0 + s, y - drop - 0.02, out], [x0, y - drop - 0.02, out], [0.55, 0.55, 0.85, 0.85]);
    m.use({ color: i % 2 ? a : b, sway: 0.12, surface: "cloth" });
    m.quad([x0, y - drop - 0.2, out + 0.004], [x0 + s, y - drop - 0.2, out + 0.004], [x0 + s, y - drop, out + 0.004], [x0, y - drop, out + 0.004]);
    m.quad([x0 + s, y - drop - 0.2, out], [x0, y - drop - 0.2, out], [x0, y - drop, out], [x0 + s, y - drop, out], [0.8, 0.8, 0.8, 0.8]);
  }
  m.use({ color: "#5B6478" });
  for (const e of [-1, 1]) m.tube([[x + (e * w) / 2, y - drop, out], [x + (e * w) / 2, y - drop - 0.2, 0.02]], 0.014, 5);
}

function pharmacy(m: Mason, g: Signs) {
  const x = SHOPS.pharmacy;
  room(m, x, 3.95, "#F1FBF7", "#DCEBE8", 0.1);
  m.use({ color: "#E7F7F2", gloss: 0.8, foot: 0.2 });
  m.box(x, 0, -1.55, 3.4, 0.95, 0.55, 0.01);
  m.use({ color: "#C98A5A", surface: "planks" });
  m.box(x, 0.95, -1.55, 3.46, 0.05, 0.62, 0.01);
  const colors = ["#FF6A5E", "#FFF6F0", "#2F6FB0", "#FFB13D", "#2FB59B", "#C9A0E8", "#F4EEF2"];
  const r = dice(5);
  for (let k = 0; k < 6; k++) {
    m.use({ color: "#8A5A3A", surface: "planks" });
    m.box(x, 0.35 + k * 0.42, -3.4, 3.7, 0.035, 0.34);
    let at = x - 1.82;
    while (at < x + 1.72) {
      const w = 0.07 + r() * 0.1;
      m.use({ color: colors[Math.floor(r() * colors.length)] });
      m.box(at + w / 2, 0.385 + k * 0.42, -3.33, w - 0.012, 0.14 + r() * 0.16, 0.12);
      at += w + (r() < 0.12 ? 0.12 : 0);
    }
  }
  const green = "#12A870";
  m.use({ color: green, glow: 0.25 });
  m.box(x + 1.5, 3.3, 0.62, 0.12, 0.56, 0.18);
  m.in(x + 1.5, 3.5, 0.62, 0, () => m.box(0, 0, 0, 0.12, 0.17, 0.56));
  m.use({ color: "#5B6478" });
  m.tube([[x + 1.5, 3.58, 0], [x + 1.5, 3.58, 0.34]], 0.02, 5);
  g.hang(g.words("Farmácia", "#0F7A5A", "#FFFDF8", { edge: "#FFFDF8" }), x - 0.3, 3.36, 0.2, 2.7, 0.52);
  marquee(m, x - 0.35, 3.0, "#1FA37A", "#FFFDF8", 1.2);
}

function pastry(m: Mason, g: Signs) {
  const x = SHOPS.pastry;
  room(m, x, 3.95, "#FFF1D6", "#E8D6BE", 0.4);
  // Tiles up to the shoulder, as in every old one.
  m.use({ color: "#2F6FC0", surface: "azulejo", seed: 0.3, gloss: 0.4 });
  m.quad([x - 1.96, 0, -3.58], [x + 1.96, 0, -3.58], [x + 1.96, 1.5, -3.58], [x - 1.96, 1.5, -3.58], [0.6, 0.6, 1, 1]);
  m.in(x - 0.75, 0, -0.75, 0, () => counter(m));
  m.use({ color: "#8A5A3A", surface: "planks" });
  for (let k = 0; k < 3; k++) {
    m.use({ color: "#8A5A3A", surface: "planks" });
    m.box(x + 0.3, 1.65 + k * 0.42, -3.45, 2.8, 0.035, 0.24);
    for (let i = 0; i < 11; i++) {
      m.use({ color: ["#7A2A3A", "#D9952E", "#2E7A5C", "#FFFDF8", "#A8322F"][(i * 2 + k) % 5], gloss: 0.7 });
      m.cylinder(x - 0.95 + i * 0.25, 1.685 + k * 0.42, -3.44, 0.04, 0.16 + ((i + k) % 3) * 0.05, 0.022, 9);
    }
  }
  m.in(x + 1.35, 0, -2.9, 0, () => oven(m));
  marquee(m, x, 4.0, "#E8433A", "#FFF6EA", 1.7);
  g.hang(g.words("Pastelaria Aurora", "#A8322F", "#FFF3DC", { edge: "#FFD166" }), x, 3.36, 0.2, 3.5, 0.52);
  // Fresh from the oven, out in the sun.
  m.in(x + 0.9, 0, 0.95, 0, () => crate(m, "pasteis"));
  block(x + 0.2, 0.55, x + 1.6, 1.3);
  block(x - 1.9, -1.1, x + 0.3, -0.4);
}

function grocer(m: Mason, g: Signs) {
  const x = SHOPS.grocer;
  room(m, x, 3.95, "#E9F0DA", "#C9B79A", 0.7);
  const r = dice(21);
  for (let k = 0; k < 4; k++) {
    m.use({ color: "#A87A4E", surface: "planks" });
    m.box(x, 0.3 + k * 0.6, -3.35, 3.6, 0.04, 0.4);
    for (let i = 0; i < 18; i++) {
      m.use({ color: ["#E8433A", "#FFB13D", "#2E9A6B", "#F7F1EA", "#7A2A3A", "#5C7FD0"][Math.floor(r() * 6)], gloss: 0.4 });
      if (r() < 0.5) m.cylinder(x - 1.65 + i * 0.195, 0.34 + k * 0.6, -3.32, 0.07, 0.2 + r() * 0.12, 0.07, 9);
      else m.box(x - 1.65 + i * 0.195, 0.34 + k * 0.6, -3.32, 0.15, 0.2 + r() * 0.18, 0.14);
    }
  }
  // The counter with its scales, sausages and garlic above it, and wine in crates on the floor.
  m.use({ color: "#8A5A3A", surface: "planks", foot: 0.2 });
  m.box(x + 0.55, 0, -2.1, 2.3, 0.92, 0.55, 0.01);
  m.use({ color: "#F1E6D6", gloss: 0.5 });
  m.box(x + 0.55, 0.92, -2.1, 2.4, 0.05, 0.64, 0.01);
  m.use({ color: "#D93A34", gloss: 0.7 });
  m.box(x + 1.15, 0.97, -2.1, 0.26, 0.12, 0.22, 0.02);
  m.use({ color: "#C9D2DE", gloss: 0.9 });
  m.cylinder(x + 1.15, 1.09, -2.1, 0.02, 0.1, 0.02, 6);
  m.lathe(x + 1.15, 1.18, -2.1, [[0.02, 0], [0.17, 0.045], [0.18, 0.06]], 14);
  m.use({ color: "#5B4636" });
  m.tube([[x - 0.6, 2.35, -2.1], [x + 1.7, 2.35, -2.1]], 0.014, 5);
  for (let i = 0; i < 12; i++) {
    const at = x - 0.5 + i * 0.19;
    m.use({ color: i % 3 === 1 ? "#F7F1E2" : i % 3 ? "#A83A30" : "#8E2F2A", gloss: 0.2 });
    if (i % 3 === 1) for (let k = 0; k < 4; k++) m.ball(at, 2.26 - k * 0.075, -2.1, 0.042, 0.04, 0.042, 8, 6);
    else m.tube([[at, 2.34, -2.1], [at + 0.02, 2.12, -2.09], [at - 0.01, 1.92, -2.1]], 0.026, 7);
  }
  for (const [dx, dz, a] of [[-1.35, -1.5, 0.2], [-1.3, -2.35, -0.1]]) m.in(x + dx, 0, dz, a, () => {
    m.use({ color: "#C79A62", surface: "planks" });
    m.box(0, 0, 0, 0.5, 0.3, 0.36);
    for (let i = 0; i < 8; i++) {
      m.use({ color: i % 3 ? "#23402F" : "#5A1E2A", gloss: 0.8 });
      m.lathe(-0.17 + (i % 4) * 0.115, 0.2, -0.08 + Math.floor(i / 4) * 0.16, [[0.042, 0], [0.042, 0.2], [0.016, 0.27], [0.016, 0.35]], 9);
    }
  });
  block(x - 0.65, -2.45, x + 1.75, -1.75);
  block(x - 1.65, -2.65, x - 1.0, -1.25);
  g.hang(g.words("Mercearia  Fruta  Vinhos", "#2E7A5C", "#FFF3DC", { w: 900 }), x, 3.36, 0.2, 3.6, 0.52);
  marquee(m, x, 4.0, "#2E8F62", "#FFF6EA", 1.4);
  ["oranges", "lemons", "greens"].forEach((what, i) => m.in(x - 1.25 + i * 0.72, 0, 0.72, 0, () => crate(m, what as "oranges")));
  m.in(x + 0.75, 0, 1.55, 0.3, () => crate(m, "toolbox"));
  block(x - 1.7, 0.35, x + 0.6, 1.2);
  block(x + 0.4, 0.85, x + 1.6, 1.8);
}

function books(m: Mason, g: Signs) {
  const x = SHOPS.books;
  room(m, x, 4.1, "#EBD9C2", "#8A6A5A", 0.9);
  const r = dice(33);
  for (const [z, w, y0, n] of [[-3.4, 3.8, 0.1, 6]] as const)
    for (let k = 0; k < n; k++) {
      m.use({ color: "#7A4A32", surface: "planks" });
      m.box(x, y0 + k * 0.44, z, w, 0.035, 0.3);
      let at = x - w / 2 + 0.04;
      while (at < x + w / 2 - 0.06) {
        const t = 0.025 + r() * 0.035;
        m.use({ color: ["#A8322F", "#24507E", "#D9952E", "#F1E6DC", "#2E7A5C", "#5A3A6E", "#C9714A"][Math.floor(r() * 7)] });
        m.box(at + t / 2, y0 + 0.035 + k * 0.44, z + 0.02, t - 0.003, 0.24 + r() * 0.12, 0.2);
        at += t + (r() < 0.05 ? 0.12 : 0);
      }
    }
  // A table with piles of books, a ladder against the shelves, and an armchair for those who stay.
  m.use({ color: "#6E4630", surface: "planks" });
  m.box(x - 0.55, 0.7, -1.85, 1.7, 0.05, 0.85, 0.01);
  for (const [dx, dz] of [[-0.75, -0.34], [0.75, -0.34], [-0.75, 0.34], [0.75, 0.34]]) m.box(x - 0.55 + dx, 0, -1.85 + dz, 0.06, 0.7, 0.06);
  for (let i = 0; i < 7; i++) {
    let y = 0.75;
    const px = x - 1.2 + (i % 4) * 0.42, pz = -2.05 + Math.floor(i / 4) * 0.4;
    for (let k = 0; k < 2 + Math.floor(r() * 5); k++) {
      const t = 0.025 + r() * 0.03;
      m.use({ color: ["#A8322F", "#24507E", "#D9952E", "#F1E6DC", "#2E7A5C", "#5A3A6E"][Math.floor(r() * 6)] });
      m.in(px, y, pz, (r() - 0.5) * 0.5, () => m.box(0, 0, 0, 0.17, t - 0.002, 0.24));
      y += t;
    }
  }
  m.use({ color: "#C79A62", surface: "planks" });
  for (const e of [-0.2, 0.2]) m.tube([[x + 1.0 + e, 0, -2.55], [x + 1.0 + e, 2.6, -3.18]], 0.022, 5);
  for (let i = 1; i < 9; i++) m.box(x + 1.0, i * 0.29, -2.55 - (i * 0.29 * 0.63) / 2.6, 0.4, 0.03, 0.05);
  m.in(x + 1.35, 0, -1.35, -0.7, () => {
    m.use({ color: "#2F6F62", surface: "cloth", foot: 0.2 });
    m.box(0, 0.14, 0, 0.72, 0.3, 0.66, 0.05);
    m.box(0, 0.3, -0.3, 0.74, 0.66, 0.16, 0.05);
    for (const e of [-1, 1]) m.box(e * 0.36, 0.14, 0.02, 0.14, 0.48, 0.66, 0.05);
  });
  block(x - 1.5, -2.35, x + 0.4, -1.35);
  block(x + 0.75, -3.3, x + 1.9, -0.9);
  g.hang(g.words("Livros & Flores", "#24507E", "#FFE9C8", { edge: "#FFD166" }), x, 3.36, 0.2, 3.4, 0.52);
  marquee(m, x, 4.2, "#2F6FB0", "#FFF6EA", 1.4);
  m.in(x + 1.6, 0, 0.5, 0, () => flowers(m, 3));
  m.in(x + 1.15, 0, 0.62, 0, () => flowers(m, 8));
  m.in(x - 1.75, 0, 0.5, 0, () => flowers(m, 5));
  block(x + 0.9, 0.2, x + 1.95, 0.95);
}

const FRONTS: Omit<CasaSpec, "width">[] = [
  { floors: 3, tiles: "#2E9A86", paint: "#F6EBDC", accent: "#1F6B55", seed: 11, ground: "open" },
  { floors: 3, tiles: "#2F6FC0", paint: "#F3E7D8", accent: "#A8322F", seed: 29, ground: "open" },
  { floors: 2, paint: "#FFD98A", accent: "#2E7A5C", seed: 47, ground: "open" },
  { floors: 3, paint: "#F2B8A0", accent: "#24507E", seed: 8, ground: "open" },
];

/** What lies behind the end of the street: the river, the red bridge and the hills beyond. */
function river(m: Mason) {
  m.use({ color: "#5FA8D8", gloss: 0.8 });
  m.quad([-420, -24, 260], [-95, -24, 260], [-95, -24, -260], [-420, -24, -260]);
  m.use({ color: "#8FB4C4" });
  for (const [z, w, h] of [[-150, 130, 16], [-40, 110, 20], [70, 150, 15], [180, 120, 19]]) m.ball(-430, -24, z, 40, h, w, 18, 8);
  // The bridge.
  const red = "#E0563F";
  const z = (t: number) => -200 + t * 400;
  const x = (t: number) => -300 + Math.sin(t * 3.1) * 20;
  m.use({ color: red });
  for (let i = 0; i < 20; i++) m.tube([[x(i / 20), 4, z(i / 20)], [x((i + 1) / 20), 4, z((i + 1) / 20)]], 1.1, 4);
  for (const t of [0.3, 0.7]) {
    for (const d of [-3, 3]) m.box(x(t) + d, -24, z(t), 2.4, 74, 2.4);
    for (const y of [10, 28, 44]) m.box(x(t), y, z(t), 7, 2, 2);
  }
  for (const [a, b, top, low] of [[0.02, 0.3, 48, 6], [0.3, 0.7, 48, 9], [0.7, 0.98, 48, 6]] as const) {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, t = a + (b - a) * u;
      const y = a === 0.02 ? low + (top - low) * u * u : a === 0.7 ? low + (top - low) * (1 - u) * (1 - u) : low + (top - low) * (2 * u - 1) ** 2;
      pts.push([x(t), y, z(t)]);
      if (i % 2) m.box(x(t), 4, z(t), 0.4, y - 4, 0.4);
    }
    m.tube(pts, 0.6, 4);
  }
}

/** The old town climbs its hill, and the castle stands on it. */
function hill(m: Mason) {
  const r = dice(12);
  m.use({ color: "#7FA878", surface: "leaves" });
  m.ball(-58, -6, -76, 44, 26, 30, 20, 9);
  const walls = ["#FBF3E8", "#FFD98A", "#F2B8A0", "#F6EBDC", "#A9D3E8", "#EFD9C6"];
  for (let i = 0; i < 120; i++) {
    const a = r() * Math.PI, d = 0.45 + r() * 0.55;
    const x = -58 + Math.cos(a) * 44 * d, z = -76 + Math.sin(a) * 30 * d;
    const y = -6 + 26 * Math.sqrt(Math.max(0, 1 - d * d)) - 1.4;
    const w = 3 + r() * 3.4, h = 3.4 + r() * 4;
    m.use({ color: walls[Math.floor(r() * walls.length)] });
    m.box(x, y, z, w, h, w * 0.9);
    m.use({ color: "#D9714A" });
    m.lathe(x, y + h, z, [[w * 0.74, 0], [0, 1.5]], 4);
    m.use({ color: "#6E8FB0" });
    for (let k = 0; k < 2; k++) for (let q = 0; q < 2; q++) m.box(x - w * 0.22 + k * w * 0.44, y + 0.9 + q * 1.8, z + w * 0.45, 0.6, 1, 0.06);
  }
  m.use({ color: "#D9C4A6", surface: "bricks" });
  for (const [x, z, w, h] of [[-66, -78, 5, 9], [-58, -76, 5, 8], [-50, -78, 5, 9.5], [-43, -80, 4.5, 7.5]]) {
    m.box(x, 17, z, w, h, w);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) m.box(x - w / 2 + (i + 0.5) * (w / 4), 17 + h, z + (e * w) / 2, w / 7, 0.9, 0.5);
  }
  m.box(-54, 17, -78, 26, 5.6, 1.2);
}

export const lisbon: Place = {
  id: "lisbon",
  day: true,
  number: "112",
  cast: CAST,
  tongue: LISBON,
  address: LISBON_ADDRESS,
  time: "09:24",
  bite: "#E3A83E",
  wares: { worn: "fruitCrate", pose: "bearing", tones: ["#FF9A2E", "#FFB347"], baskets: false },
  riders: RIDERS,
  tram: 10.6,
  sizzles: null,
  smokes: null,
  aed: { x: -3.24, y: 1.16, z: 0.2, stand: [-3.05, 0.95] },
  mood: {
    keyFrom: [-0.46, 0.8, 0.66],
    key: "#FFF1D2",
    keyPower: 1.24,
    skyLight: "#8FB9F0",
    groundLight: "#C9A98E",
    shadePower: 0.74,
    rimFrom: [0.6, 0.5, -0.5],
    rim: "#FFF6E0",
    hazeWarm: "#CDE8F4",
    hazeCold: "#A9D4F2",
    ember: "#FFF3DC",
    glowTo: [-1, 0.15],
    hazeAt: 190,
    zenith: "#2F86DE",
    cloudLit: "#FFFFFF",
    cloudShade: "#C9DDF2",
    stars: 0,
    skyline: { wall: FAR_WALL, from: SOUTH_FROM, width: SOUTH, heights: FLOORS.map(heightOf) },
  },
  lit: { x: -36, z: -10, w: 72, d: 30 },
  floors: [
    { x0: -80, z0: -0.2, x1: STEPS[0], z1: KERB, y: 0, kind: "pavement" },
    { x0: STEPS[1], z0: -0.2, x1: 70, z1: KERB, y: 0, kind: "pavement" },
    { x0: STEPS[0], z0: -0.6, x1: STEPS[1], z1: KERB, y: 0, kind: "pavement" },
    { x0: -80, z0: KERB, x1: 70, z1: FAR_KERB, y: ROAD_Y, kind: "cobbles" },
    { x0: -80, z0: FAR_KERB, x1: 70, z1: FAR_WALL + 0.2, y: 0, kind: "pavement" },
  ],
  paving: {
    pattern: "waves",
    tile: { deep: "#3A4356", mid: "#F1E8DC", high: "#FFFDF6", hot: "#FF8A4A", dark: "#B9AFA6" },
    road: "#7F8494",
    concrete: "#D9CDBE",
    paintLine: "#DCE4F0",
    wet: 0,
  },
  marks: /* glsl */ `
    // Two pairs of rails, worn bright by the trams.
    float w = fwidth(p.y) * 0.7;
    for (int i = 0; i < 4; i++) {
      float at = i < 2 ? 7.0 + (float(i) - 0.5) * 0.9 : 10.6 + (float(i) - 2.5) * 0.9;
      m = max(m, smoothstep(0.034 + w, 0.034 - w, abs(p.y - at)));
    }
  `,
  lamps,
  solid,
  walk: { x0: -16, z0: -3.4, x1: 20, z1: KERB - 0.15 },

  build(to, paint, air) {
    const g = new Signs();
    // What tells the address has a sheet of its own, so that it can be taken away.
    const told = new Signs(512), addresses = new THREE.Group();
    addresses.name = ADDRESSES;
    to.add(addresses);
    const pieces = new Map<number, Mason>();
    const chunk = (x: number) => {
      const k = Math.floor((x + 4) / 18);
      let m = pieces.get(k);
      if (!m) pieces.set(k, (m = new Mason(16384)));
      return m;
    };
    const near = new Mason(32768);
    FRONTS.forEach((f, i) => {
      const x = Object.values(SHOPS)[i];
      near.in(x, 0, 0, 0, () => casa(near, { ...f, width: x === SHOPS.books ? 4.75 : 4.28 }));
    });
    pharmacy(near, g);
    pastry(near, g);
    grocer(near, g);
    books(near, g);

    const r = dice(9);
    const rowOf = (x0: number, x1: number, plain: boolean) => {
      let x = x0;
      while (x < x1 - 3) {
        const width = Math.min(x1 - x, 5.2 + r() * 2.6);
        const at = x + width / 2;
        const m = chunk(at);
        const spec: CasaSpec = { ...TONES[Math.floor(r() * TONES.length)], width: width - 0.02, floors: 2 + Math.floor(r() * 2.4), seed: Math.floor(r() * 9000), ground: "doors", plain };
        m.in(at, 0, 0, 0, () => casa(m, spec));
        if (r() < 0.7) m.in(at, 0, 0, 0, () => lantern(m, width / 2 - 0.4, 3.5));
        x += width;
      }
    };
    // Towards the river the houses end, and one sees the water.
    rowOf(-46, -7.6, false);
    rowOf(STEPS[1], 62, false);
    FLOORS.forEach((floors, i) => {
      const at = SOUTH_FROM + (i + 0.5) * SOUTH;
      if (at < -48) return;
      const m = chunk(at);
      const t = TONES[(i * 5 + 2) % TONES.length];
      m.in(at, 0, FAR_WALL, Math.PI, () => {
        casa(m, { ...t, width: SOUTH - 0.02, floors, seed: 400 + i * 37, ground: "doors", plain: Math.abs(at) > 20 });
        if (i % 2) lantern(m, -SOUTH / 2 + 0.5, 3.5);
      });
    });
    const names = [["Café", "#7A4A32", "#FFF3DC"], ["Sapateiro", "#24507E", "#FFF3DC"], ["Talho", "#A8322F", "#FFF3DC"], ["Papelaria", "#D9952E", "#3A1A10"], ["Barbearia", "#FFF6EA", "#A8322F"], ["Fado", "#3A2A4A", "#FFD166"], ["Tabacaria", "#2E7A5C", "#FFF3DC"], ["Gelados", "#A9D3E8", "#24507E"]].map(([t, b, i]) => g.words(t, b, i, { w: 420, h: 120 }));
    for (let i = 0; i < 26; i++) {
      const x = -44 + i * 3.9, side = i % 2;
      if (side && x > -10 && x < 16) continue;
      g.hang(names[(i * 3) % names.length], x, 3.32, side ? 0.2 : FAR_WALL - 0.2, 1.9, 0.46, side ? 0 : Math.PI);
    }

    // The steps down, with wash across them and the blue of the river at the bottom.
    const back = chunk(12);
    // They begin behind the shops on the street: a house is deeper than the lane is wide.
    back.in(STEPS[1] - 0.2, 0, -9.6, -Math.PI / 2, () => casa(back, { width: 11, floors: 2, tiles: "#5C7FD0", paint: "#FBF3E8", accent: "#7A3A2A", seed: 71, ground: "doors" }));
    back.in(STEPS[0] + 0.2, 0, -9.6, Math.PI / 2, () => casa(back, { width: 11, floors: 3, paint: "#F6D9A6", accent: "#2A6FA8", seed: 90, ground: "doors" }));
    // The two corners in front of them: glazed tiles up to the shoulder, a strip of stone, and a lantern.
    for (const [x, a, tiles] of [[STEPS[0], Math.PI / 2, "#2F6FC0"], [STEPS[1], -Math.PI / 2, "#2E9A86"]] as const)
      back.in(x + (a > 0 ? 0.02 : -0.02), 0, -2.05, a, () => {
        back.use({ color: tiles, surface: "azulejo", seed: 0.55, gloss: 0.4, foot: 0.2 });
        back.quad([-1.95, 0, 0.02], [1.95, 0, 0.02], [1.95, 1.5, 0.02], [-1.95, 1.5, 0.02]);
        back.use({ color: "#EFE4D6" });
        back.box(0, 1.5, 0.03, 3.94, 0.09, 0.07);
        for (const e of [-1, 1]) back.box(e * 1.94, 0, 0.03, 0.14, 3.6, 0.07);
        lantern(back, 0.4, 3.1);
      });
    // Below the street the houses stand on walls of rough stone, down to a terrace over the river.
    back.use({ color: "#CDBFAE", surface: "plaster", seed: 0.6, foot: 0.3 });
    for (const [x, e] of [[STEPS[0], 1], [STEPS[1], -1]] as const) {
      const [p, q] = e > 0 ? [-0.6, -16] : [-16, -0.6];
      back.quad([x + e * 0.2, -7, p], [x + e * 0.2, -7, q], [x + e * 0.2, 0.04, q], [x + e * 0.2, 0.04, p], [0.8, 0.6, 1, 1]);
    }
    back.use({ color: "#E3D6C5", surface: "tiles", seed: 0.2 });
    back.quad([4, -4.42, -9.6], [19, -4.42, -9.6], [19, -4.42, -21], [4, -4.42, -21]);
    back.use(STONE);
    back.box(11.7, -3.5, -20.8, 15, 0.12, 0.3);
    for (let i = 0; i < 38; i++) back.lathe(4.4 + i * 0.395, -4.42, -20.8, [[0.07, 0], [0.09, 0.25], [0.045, 0.5], [0.09, 0.75], [0.07, 0.92]], 7);
    back.in(12.6, -4.42, -19.4, 0, () => jacaranda(back, 9, 5.6, 2));
    back.use({ color: "#D9CDBE", surface: "tiles", seed: 0.8 });
    for (let i = 0; i < 26; i++) back.box((STEPS[0] + STEPS[1]) / 2, -0.17 * (i + 1) - 2, -0.6 - 0.36 * (i + 0.5), STEPS[1] - STEPS[0], 2.17, 0.37);
    back.use({ color: "#24324A" });
    for (let i = 0; i < 9; i++) back.box(11.7, -0.17 * i * 2.6, -0.8 - i * 0.94, 0.035, 0.95, 0.035);
    back.tube([[11.7, 0.95, -0.8], [11.7, 0.95 - 0.17 * 8 * 2.6, -0.8 - 8 * 0.94]], 0.028, 6);
    for (const [y, z] of [[5.2, -2.4], [6.6, -5.2], [4.4, -7.6]]) back.in(11.7, 0, z, 0, () => washing(back, r, 0, y, 3.2));
    back.use({ color: "#5FA8D8", gloss: 0.8 });
    back.quad([-40, -26, -60], [90, -26, -60], [90, -26, -400], [-40, -26, -400]);

    // Kerb stones of pale limestone.
    near.use({ color: "#E6DACB", surface: "plaster" });
    near.box(-5, ROAD_Y, KERB - 0.12, 150, 0.135, 0.26);
    near.box(-5, ROAD_Y, FAR_KERB + 0.12, 150, 0.135, 0.26);

    for (const [x, z, s] of [[-13.8, 3.7, 1], [6.95, 4.05, 2], [-24, 3.7, 3], [17.5, 3.7, 4], [-36, 3.7, 5]] as const) {
      const m = Math.abs(x) < 16 ? near : chunk(x);
      m.in(x, 0, z, 0, () => {
        jacaranda(m, s, 7.2 + (s % 3) * 0.6, 2.7);
        m.use({ color: "#8A6A5A" });
        m.cylinder(0, 0, 0, 0.55, 0.02, 0.55, 18);
      });
      block(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
    }

    // Tables in the sun, and the same places to sit as everywhere in the world.
    const eat = SHOPS.pastry;
    [[eat - 1.35, 1.75, 0.1, 1], [eat - 1.5, 3.35, -0.1, 0], [eat + 0.75, 2.75, 0.05, 2]].forEach(([x, z, a, k]) => {
      near.in(x, 0, z, a, () => tableOf(near, k));
      block(x - 0.42, z - 0.32, x + 0.42, z + 0.32);
    });
    near.in(eat - 2.35, 0, 2.55, 0, () => parasol(near, "#E8433A", "#FFF6EA"));
    block(eat - 2.5, 2.4, eat - 2.2, 2.7);
    [[SHOPS.books - 1.2, 1.3], [SHOPS.books + 1.1, 1.5]].forEach(([x, z]) => {
      near.in(x, 0, z, 0.4, () => {
        tableOf(near, 0);
        cup(near, 0.1, 0.72, 0.05);
        cup(near, -0.12, 0.72, -0.08);
      });
      block(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
    });

    // The defibrillator hangs on the wall beside the pharmacy, for everybody.
    near.in(-3.24, 0, 0.02, 0, () => cabinet(near));
    g.hang(
      g.draw(300, 420, (p, w, h) => {
        p.fillStyle = "#0F8A5F";
        p.fillRect(0, 0, w, h);
        p.fillStyle = "#FFFFFF";
        // The heart with the flash, as it stands on every one of these signs.
        p.save();
        p.translate(w / 2, h * 0.4);
        p.scale(2.05, 2.05);
        p.beginPath();
        p.moveTo(0, 46);
        p.bezierCurveTo(-60, 4, -50, -44, -24, -44);
        p.bezierCurveTo(-10, -44, -2, -34, 0, -26);
        p.bezierCurveTo(2, -34, 10, -44, 24, -44);
        p.bezierCurveTo(50, -44, 60, 4, 0, 46);
        p.fill();
        p.fillStyle = "#0F8A5F";
        p.beginPath();
        p.moveTo(7, -28);
        p.lineTo(-14, 4);
        p.lineTo(-1, 4);
        p.lineTo(-8, 30);
        p.lineTo(15, -6);
        p.lineTo(2, -6);
        p.closePath();
        p.fill();
        p.restore();
        p.fillStyle = "#FFFFFF";
        p.textAlign = "center";
        p.textBaseline = "middle";
        p.font = "800 92px 'Phudu Variable', sans-serif";
        p.fillText("DAE", w / 2, h * 0.85);
      }),
      -3.24, 2.05, 0.06, 0.42, 0.59,
    );

    const plate = (text: string, under: string, on = g) => on.draw(520, 200, (p, w, h) => {
      p.fillStyle = "#F7F1EA";
      p.fillRect(0, 0, w, h);
      p.strokeStyle = "#24507E";
      p.lineWidth = 9;
      p.strokeRect(12, 12, w - 24, h - 24);
      p.fillStyle = "#24507E";
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.font = "700 62px 'Signika Variable', sans-serif";
      p.fillText(text, w / 2, h * 0.44, w * 0.86);
      p.font = "600 34px 'Signika Variable', sans-serif";
      p.fillText(under, w / 2, h * 0.76, w * 0.8);
    });
    // On a post at the kerb, turned towards the pavement, clear of all the awnings.
    const [px, py, pz] = LISBON_ADDRESS.plate;
    g.hang(plate("Rua da Graça", "N.º 80 a 112"), px, py, pz, 1.2, 0.46, -Math.PI * 0.75, 0, true);
    near.use({ color: "#24324A", gloss: 0.4 });
    near.cylinder(px - 0.45, 0, pz + 0.45, 0.035, py + 0.3, 0.03, 10);
    near.lathe(px - 0.45, 0, pz + 0.45, [[0.09, 0], [0.09, 0.06], [0.04, 0.12]], 10);
    near.ball(px - 0.45, py + 0.32, pz + 0.45, 0.05, 0.05, 0.05, 10, 6);
    block(px - 0.55, pz + 0.35, px - 0.35, pz + 0.55);
    // On hard the lane round the corner has its plate in sight as well.
    const second = new Signs(1024), more = new THREE.Group();
    more.name = SECOND;
    second.hang(plate("Calçada do Monte", "N.º 1 a 23", second), 9.86, 2.86, 0.28, 1.15, 0.44);
    second.place(more, air);
    to.add(more);
    const number = (n: string) => told.draw(160, 130, (p, w, h) => {
      p.fillStyle = "#2F6FC0";
      p.fillRect(0, 0, w, h);
      p.strokeStyle = "#FFFFFF";
      p.lineWidth = 6;
      p.strokeRect(9, 9, w - 18, h - 18);
      p.fillStyle = "#FFFFFF";
      p.textAlign = "center";
      p.textBaseline = "middle";
      p.font = "700 72px 'Signika Variable', sans-serif";
      p.fillText(n, w / 2, h * 0.55);
    });
    for (const h of LISBON_ADDRESS.houses) told.hang(number(h.number), ...h.plate, 0.52, 0.42);

    for (const [x, z, s] of [[-7.35, 0.4, 12], [5.35, 0.45, 31], [5.0, 0.4, 60]] as const) near.in(x, 0, z, 0, () => plant(near, s, 1.35, "#C9714A"));
    near.in(8.95, 0, 0.55, -0.6, () => cat(near, "#4A4048"));
    near.in(-8.6, 0, 4.2, 0, () => tramStop(near));
    block(-8.75, 4.05, -8.45, 4.35);

    river(back);
    hill(back);
    const front = paint.place(to, near, { shadow: true });
    front.frustumCulled = false;
    for (const m of pieces.values()) paint.place(to, m, {}).frustumCulled = m === back ? false : true;
    g.place(to, air);
    told.place(addresses, air);

    const moped = new Mason(8192);
    motorbike(moped);
    const parked = paint.herd(to, moped, 6, { shadow: true });
    const at = new THREE.Matrix4();
    const put = (x: number, z: number, yaw: number, color: string) => parked.add(at.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0.1, "YXZ")), new THREE.Vector3(1, 1, 1)), color);
    parked.begin();
    put(8.4, 3.55, -1.9, "#E8433A");
    put(-12.4, 1.5, 0.25, "#A9D3E8");
    put(14.8, 1.4, 0.2, "#FFD166");
    parked.end();
    block(-13, 0.8, -11.8, 2.3);
    block(7.6, 3.1, 9.2, 4.1);

    const seat = new Mason(2048);
    chairOf(seat);
    const seats = paint.herd(to, seat, 20, { shadow: true });
    seats.begin();
    for (const s of CHAIRS) seats.add(at.makeRotationY(s.yaw).setPosition(s.x, 0, s.z), s.color);
    seats.end();
  },
};
const BLUE = "#2F6FC0", RED = "#E8433A";
export const CHAIRS: { x: number; z: number; yaw: number; color: string }[] = [
  { x: -3.05, z: 1.75, yaw: 1.5, color: RED }, { x: -1.85, z: 1.8, yaw: -1.6, color: RED }, { x: -2.5, z: 2.75, yaw: 3.0, color: RED },
  { x: -3.25, z: 3.4, yaw: 1.6, color: RED }, { x: -1.95, z: 3.35, yaw: -1.5, color: RED }, { x: 0.3, z: 2.75, yaw: -1.55, color: RED },
  { x: -0.35, z: 2.1, yaw: 0.05, color: RED }, { x: -0.95, z: 2.8, yaw: 1.5, color: RED },
  { x: 5.8, z: 1.25, yaw: 1.4, color: BLUE }, { x: 7.0, z: 1.4, yaw: -1.6, color: BLUE }, { x: 8.1, z: 1.5, yaw: 1.5, color: BLUE }, { x: 9.3, z: 1.6, yaw: -1.5, color: BLUE },
];
