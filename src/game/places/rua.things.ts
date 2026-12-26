import type { Mason } from "../engine/mason";
import { OWN, toolbox } from "./things";
import { clump, dice } from "./houses";

/** Things of a street in Lisbon. Each stands on the origin and looks to +z. */

/** The cabinet on the wall with the defibrillator behind its door of glass. */
export function cabinet(m: Mason) {
  m.use({ color: "#FFFDF8", gloss: 0.4 });
  m.box(0, 0.95, 0.09, 0.46, 0.5, 0.18, 0.02);
  m.use({ color: "#0F8A5F", gloss: 0.4 });
  m.box(0, 1.36, 0.095, 0.47, 0.1, 0.19, 0.01);
  m.use({ color: "#CFEFE6", gloss: 1 });
  m.box(0, 0.99, 0.178, 0.38, 0.35, 0.012);
  m.use({ color: "#FF8A3D", gloss: 0.4 });
  m.box(0, 1.03, 0.186, 0.24, 0.2, 0.006, 0.002);
  m.use({ color: "#FFFDF8" });
  m.box(0, 1.1, 0.191, 0.05, 0.05, 0.004);
  m.use({ color: "#0F8A5F" });
  m.box(0.21, 1.12, 0.19, 0.02, 0.1, 0.03, 0.004);
}

/** A low chair with a back, painted by hand. */
export function chairOf(m: Mason) {
  m.use({ color: OWN, gloss: 0.3 });
  m.box(0, 0.26, 0, 0.32, 0.035, 0.3, 0.012);
  for (const x of [-0.13, 0.13]) {
    m.box(x, 0, 0.12, 0.035, 0.27, 0.035, 0.006);
    m.in(x, 0, -0.13, 0, () => m.box(0, 0, 0, 0.035, 0.68, 0.035, 0.006), 1, 0.1);
  }
  for (const y of [0.42, 0.56]) m.box(0, y, -0.19, 0.3, 0.06, 0.02, 0.006);
  for (const y of [0.1]) m.box(0, y, 0.12, 0.24, 0.025, 0.02);
}

export function cup(m: Mason, x: number, y: number, z: number) {
  m.use({ color: "#FFFDF8", gloss: 0.7 });
  m.lathe(x, y, z, [[0.05, 0], [0.066, 0.006], [0.064, 0.012], [0.02, 0.01]], 14);
  m.lathe(x, y + 0.01, z, [[0.018, 0], [0.03, 0.03], [0.034, 0.05]], 12);
  m.use({ color: "#4A2A1E", gloss: 0.6 });
  m.disc(x, y + 0.052, z, 0.031, 12);
}

function tart(m: Mason, x: number, y: number, z: number) {
  m.use({ color: "#D9952E" });
  m.lathe(x, y, z, [[0.024, 0], [0.036, 0.022], [0.034, 0.026]], 10);
  m.use({ color: "#FFD24A", gloss: 0.5 });
  m.disc(x, y + 0.023, z, 0.033, 10);
  m.use({ color: "#7A3A1E" });
  m.disc(x + 0.008, y + 0.0245, z - 0.006, 0.014, 7);
}

function plate(m: Mason, x: number, y: number, z: number, tarts: number) {
  m.use({ color: "#FFFDF8", gloss: 0.7 });
  m.lathe(x, y, z, [[0.05, 0], [0.095, 0.012], [0.09, 0.016], [0.045, 0.008]], 16);
  for (let i = 0; i < tarts; i++) {
    const a = i * 2.1;
    tart(m, x + Math.cos(a) * 0.036 * (tarts > 1 ? 1 : 0), y + 0.012, z + Math.sin(a) * 0.036 * (tarts > 1 ? 1 : 0));
  }
}

/** A small table with a top of stone, as low as the chairs around it. */
export function tableOf(m: Mason, laid: number) {
  m.use({ color: "#24324A" });
  m.cylinder(0, 0, 0, 0.17, 0.025, 0.06, 14);
  m.cylinder(0, 0.02, 0, 0.025, 0.48, 0.025, 8);
  m.use({ color: "#F6EFE6", gloss: 0.5 });
  m.cylinder(0, 0.5, 0, 0.35, 0.03, 0.35, 26);
  m.use({ color: "#C99A5A", gloss: 0.6 });
  m.lathe(0, 0.498, 0, [[0.352, 0], [0.358, 0.017], [0.352, 0.034]], 26);
  if (!laid) return;
  const y = 0.531;
  plate(m, 0.15, y, 0.02, 2);
  plate(m, -0.16, y, -0.04, laid);
  cup(m, 0.05, y, 0.19);
  cup(m, -0.04, y, -0.2);
  m.use({ color: "#FFFDF8" });
  m.box(0.0, y, 0.0, 0.05, 0.075, 0.05, 0.005);
  m.use({ color: "#8FD3F4", gloss: 0.9 });
  m.cylinder(-0.2, y, 0.16, 0.024, 0.1, 0.028, 10);
}

/** The case of glass with everything that was baked this morning. */
export function counter(m: Mason) {
  m.use({ color: "#8A5A3A", surface: "planks", foot: 0.2 });
  m.box(0, 0, 0, 2.1, 0.62, 0.62, 0.012);
  m.use({ color: "#C98A5A", gloss: 0.4 });
  m.box(0, 0.62, 0, 2.14, 0.035, 0.66, 0.01);
  for (let k = 0; k < 2; k++) {
    m.use({ color: "#E8EEF4", gloss: 0.6 });
    m.box(0, 0.68 + k * 0.24, -0.02 - k * 0.06, 2.0, 0.014, 0.48 - k * 0.12);
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < (k ? 2 : 3); j++) {
        const x = -0.92 + i * 0.167, z = 0.14 - j * 0.13;
        if (i < 6 || k) tart(m, x, 0.695 + k * 0.24, z);
        else {
          m.use({ color: i % 2 ? "#D98A4A" : "#E8B06A" });
          m.ball(x, 0.72 + k * 0.24, z, 0.05, 0.032, 0.036, 9, 6);
        }
      }
  }
  m.use({ color: "#BFE6F5", gloss: 1 });
  m.box(0, 1.2, -0.06, 2.06, 0.018, 0.44);
  m.use({ color: "#8A93A8", gloss: 0.6 });
  for (const x of [-1.02, 1.02]) for (const z of [-0.26, 0.24]) m.box(x, 0.66, z - (z > 0 ? 0.06 : 0), 0.02, 0.55, 0.02);
}

/** An oven of steel with a red light, for the tarts. */
export function oven(m: Mason) {
  m.use({ color: "#C9D2DC", gloss: 0.7, foot: 0.2 });
  m.box(0, 0, 0, 0.8, 1.7, 0.6, 0.02);
  m.use({ color: "#3A2418", gloss: 0.8 });
  for (const y of [0.35, 0.95]) m.box(0, y, 0.302, 0.62, 0.46, 0.01);
  m.use({ color: "#FF9A4A", glow: 0.5 });
  for (const y of [0.42, 1.02]) m.box(0, y, 0.31, 0.5, 0.05, 0.006);
}

/** A crate on trestles, tilted to whoever walks past. */
export function crate(m: Mason, what: "oranges" | "lemons" | "greens" | "pasteis" | "toolbox") {
  if (what === "toolbox") {
    toolbox(m);
    return;
  }
  const r = dice(what.length * 7 + 3);
  m.use({ color: "#A87A4E", surface: "planks" });
  for (const x of [-0.26, 0.26]) m.box(x, 0, 0, 0.05, 0.5, 0.4, 0.006);
  m.in(0, 0.5, 0, 0, () => {
    m.use({ color: "#C99A62", surface: "planks" });
    m.box(0, 0, 0, 0.66, 0.02, 0.52);
    for (const z of [-0.25, 0.25]) m.box(0, 0.02, z, 0.66, 0.1, 0.02);
    for (const x of [-0.32, 0.32]) m.box(x, 0.02, 0, 0.02, 0.1, 0.5);
    if (what === "pasteis") {
      m.use({ color: "#8A93A8", gloss: 0.7 });
      m.box(0, 0.03, 0, 0.6, 0.012, 0.46);
      for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) tart(m, -0.255 + i * 0.085, 0.044, -0.18 + k * 0.09);
      return;
    }
    const color = { oranges: ["#FF9A2E", "#FFB347", "#F2831E"], lemons: ["#FFE14A", "#FFD21E", "#F5E77A"], greens: ["#3F9A4A", "#6FBF4A", "#2E7A4A"] }[what];
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 7 - k; i++)
        for (let j = 0; j < 5 - k; j++) {
          m.use({ color: color[Math.floor(r() * 3)], gloss: 0.3 });
          const x = -0.255 + (i + k * 0.5) * 0.085, z = -0.18 + (j + k * 0.5) * 0.09;
          m.ball(x + (r() - 0.5) * 0.01, 0.065 + k * 0.066, z, 0.042, what === "lemons" ? 0.035 : 0.041, 0.042, 9, 6);
        }
  }, 1, 0.24);
}

/** Cut flowers in a bucket. */
export function flowers(m: Mason, seed: number) {
  const r = dice(seed * 13);
  m.use({ color: "#8FA0B4", gloss: 0.5 });
  m.lathe(0, 0, 0, [[0.11, 0], [0.15, 0.3], [0.16, 0.31], [0.14, 0.3]], 14);
  const tone = [["#E8433A", "#FF7A66"], ["#FFD166", "#FFB13D"], ["#FF8FB4", "#F25C8E"], ["#FFFDF8", "#F1E6DC"], ["#8E6AD8", "#B99BF0"]][seed % 5];
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28, d = 0.04 + r() * 0.17, h = 0.5 + r() * 0.24;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    m.use({ color: "#4F9A5A", sway: 0.1 });
    m.tube([[x * 0.4, 0.28, z * 0.4], [x, h, z]], 0.006, 4);
    m.use({ color: tone[i % 2], sway: 0.12 });
    m.ball(x, h, z, 0.045, 0.036, 0.045, 8, 6);
    m.use({ color: "#FFD166", sway: 0.12 });
    m.ball(x, h + 0.026, z, 0.016, 0.014, 0.016, 6, 4);
  }
  m.use({ color: "#3F8A54", surface: "leaves", sway: 0.1 });
  clump(m, r, 0, 0.4, 0, 0.13);
}

/** A wide shade of cloth over the tables. */
export function parasol(m: Mason, a: string, b: string) {
  m.use({ color: "#E6DACB", foot: 0.2 });
  m.cylinder(0, 0, 0, 0.24, 0.09, 0.22, 16);
  m.use({ color: "#B08A62" });
  m.cylinder(0, 0.05, 0, 0.024, 2.6, 0.02, 9);
  const n = 8, R = 1.55, low = 2.18, high = 2.66;
  for (let i = 0; i < n; i++) {
    const p = (i / n) * Math.PI * 2, q = ((i + 1) / n) * Math.PI * 2;
    const A = [Math.cos(p) * R, low, Math.sin(p) * R] as const, B = [Math.cos(q) * R, low, Math.sin(q) * R] as const;
    m.use({ color: i % 2 ? a : b, surface: "cloth", sway: 0.05 });
    m.quad([...B], [...A], [0, high, 0], [0, high, 0]);
    m.quad([...A], [...B], [0, high - 0.02, 0], [0, high - 0.02, 0], [0.6, 0.6, 0.6, 0.6]);
    m.use({ color: i % 2 ? a : b, surface: "cloth", sway: 0.16 });
    m.quad([B[0], low - 0.18, B[2]], [A[0], low - 0.18, A[2]], [...A], [...B]);
    m.quad([A[0], low - 0.18, A[2]], [B[0], low - 0.18, B[2]], [...B], [...A], [0.7, 0.7, 0.7, 0.7]);
  }
}

/** The post at which the tram stops. */
export function tramStop(m: Mason) {
  m.use({ color: "#24324A" });
  m.cylinder(0, 0, 0, 0.04, 2.9, 0.035, 10);
  m.use({ color: "#FFD21E", gloss: 0.3 });
  m.box(0.0, 2.35, 0, 0.5, 0.55, 0.05, 0.015);
  m.use({ color: "#24324A" });
  m.box(0, 2.62, 0.028, 0.3, 0.08, 0.004);
  m.box(0, 2.46, 0.028, 0.38, 0.03, 0.004);
  m.use({ color: "#FFFDF8" });
  m.box(0, 1.2, 0, 0.36, 0.5, 0.04, 0.01);
}

/** The old yellow tram with its pole on the wire. It looks to +z and stands on its wheels; six metres long. */
export function tram(m: Mason) {
  const yellow = "#FFC21E", cream = "#FFF6E0", wood = "#8A5030", dark = "#22283A";
  const L = 3.3, W = 1.12;
  m.use({ color: dark });
  m.box(0, 0.12, 0, 1.7, 0.36, 4.6, 0.04);
  for (const z of [-1.2, 1.2]) for (const x of [-0.5, 0.5]) m.in(x, 0.3, z, 0, () => m.cylinder(0, -0.05, 0, 0.3, 0.1, 0.3, 16), 1, 0, Math.PI / 2);
  // The body with its rounded ends.
  const outline: [number, number][] = [[-W, -L + 0.5], [-W * 0.72, -L + 0.08], [0, -L], [W * 0.72, -L + 0.08], [W, -L + 0.5], [W, L - 0.5], [W * 0.72, L - 0.08], [0, L], [-W * 0.72, L - 0.08], [-W, L - 0.5]];
  const band = (y0: number, y1: number, inset0 = 0, inset1 = 0) => {
    const n = outline.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % n];
      const s0 = 1 - inset0, s1 = 1 - inset1;
      m.quad([bx * s0, y0, bz * s0], [ax * s0, y0, az * s0], [ax * s1, y1, az * s1], [bx * s1, y1, bz * s1]);
    }
  };
  m.use({ color: yellow, gloss: 0.5 });
  band(0.42, 1.28, 0.03, 0);
  m.use({ color: cream, gloss: 0.4 });
  band(1.28, 1.36, -0.012, -0.012);
  m.use({ color: "#8FC4E6", gloss: 1 });
  band(1.36, 2.12, 0.02, 0.02);
  m.use({ color: yellow, gloss: 0.4 });
  band(2.12, 2.44);
  m.use({ color: cream });
  band(2.44, 2.62, -0.03, 0.16);
  const roof = outline.map(([x, z]) => m.point(x * 0.84, 2.62, z * 0.84, 0, 1, 0));
  for (let i = 1; i < roof.length - 1; i++) m.tri(roof[0], roof[i + 1], roof[i]);
  m.use({ color: "#F1E6D2" });
  m.box(0, 2.62, 0, 1.1, 0.16, 4.2, 0.05);
  // Windows are held by frames of wood.
  m.use({ color: wood });
  for (let i = 0; i <= 6; i++) for (const e of [-1, 1]) m.box(e * (W - 0.005), 1.36, -L + 0.5 + (i * (2 * L - 1)) / 6, 0.05, 0.78, 0.09);
  for (const e of [-1, 1]) for (const x of [-0.78, -0.28, 0.28, 0.78]) m.box(x, 1.36, e * (L - (Math.abs(x) > 0.5 ? 0.12 : 0.04)), 0.06, 0.78, 0.05);
  for (const e of [-1, 1]) {
    m.use({ color: dark });
    m.box(0, 0.3, e * (L + 0.04), 1.5, 0.16, 0.12, 0.03);
    m.use({ color: "#FFF6D8", glow: 0.5, gloss: 1 });
    m.in(0, 0.95, e * (L + 0.01), 0, () => m.cylinder(0, -0.03, 0, 0.12, 0.06, 0.12, 16), 1, Math.PI / 2);
    m.use({ color: dark });
    m.box(0, 2.18, e * (L + 0.0), 0.78, 0.22, 0.05, 0.01);
    m.use({ color: "#FFF6E0", glow: 0.2 });
    m.box(0, 2.21, e * (L + 0.027), 0.66, 0.15, 0.006);
  }
  m.use({ color: cream, gloss: 0.3 });
  for (const e of [-1, 1]) m.box(e * (W + 0.004), 0.72, 0, 0.01, 0.05, 2 * L - 1.2);
  // The pole that brings the current down.
  m.use({ color: dark });
  m.cylinder(0, 2.78, -0.3, 0.12, 0.1, 0.1, 10);
  m.tube([[0, 2.86, -0.3], [0, 5.15, -2.9]], 0.022, 6);
}
