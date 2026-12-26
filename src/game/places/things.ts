import type { Mason } from "../engine/mason";

/** Things of the street, each built in its own small frame: it stands on the origin and looks towards +z. */

/** This colour is replaced by the colour of the single piece. */
export const OWN = "#ff00ff";
const METAL = "#8A93B4";
const RUBBER = "#1C1830";
const STEEL = "#C9D2E6";

const wheel = (m: Mason, x: number, y: number, z: number, r: number, wide: number) =>
  m.in(x, y, z, 0, () => {
    m.use({ color: RUBBER });
    m.lathe(0, -wide / 2, 0, [[r - 0.075, 0], [r - 0.02, 0.0], [r, wide * 0.28], [r, wide * 0.72], [r - 0.02, wide], [r - 0.075, wide]], 20);
    m.use({ color: "#B9C2DA", gloss: 0.5 });
    m.lathe(0, -wide * 0.36, 0, [[0.012, 0.0], [0.05, 0.004], [0.052, wide * 0.7], [0.012, wide * 0.72]], 10);
    m.lathe(0, -wide * 0.3, 0, [[r - 0.09, 0], [r - 0.07, 0.004], [r - 0.07, wide * 0.6], [r - 0.09, wide * 0.6]], 20);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      m.tube([[Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04], [Math.cos(a) * (r - 0.075), 0, Math.sin(a) * (r - 0.075)]], 0.011, 5);
    }
  }, 1, 0, Math.PI / 2);

/** A small motorbike, the vehicle of the city. Its front wheel is at +z. */
export function motorbike(m: Mason) {
  wheel(m, 0, 0.27, 0.62, 0.27, 0.08);
  wheel(m, 0, 0.27, -0.6, 0.27, 0.095);
  const paintwork = { color: OWN, gloss: 0.7 };
  // Fork, fender and the shield in front of the knees.
  m.use({ color: METAL, gloss: 0.5 });
  for (const s of [-1, 1]) m.tube([[s * 0.065, 0.27, 0.62], [s * 0.06, 0.66, 0.47]], 0.018, 6);
  m.use(paintwork);
  m.in(0, 0.27, 0.62, 0, () => {
    const seg = 9;
    for (let i = 0; i < seg; i++) {
      const a = -0.55 + (i / seg) * 2.1, b = -0.55 + ((i + 1) / seg) * 2.1;
      const r = 0.31;
      m.quad([0.055, Math.sin(b) * r, -Math.cos(b) * r * -1], [0.055, Math.sin(a) * r, Math.cos(a) * r], [-0.055, Math.sin(a) * r, Math.cos(a) * r], [-0.055, Math.sin(b) * r, Math.cos(b) * r]);
    }
  });
  m.slab([[-0.17, 0.42], [-0.12, 0.3], [0.12, 0.3], [0.17, 0.42], [0.21, 0.7], [0.13, 0.92], [-0.13, 0.92], [-0.21, 0.7]], 0.36, 0.41);
  m.in(0, 0.86, 0.43, 0, () => m.ball(0, 0, 0, 0.13, 0.1, 0.1, 12, 7));
  m.use({ color: "#FFF1C9", glow: 0.75 });
  m.ball(0, 0.865, 0.505, 0.07, 0.05, 0.04, 10, 6);
  m.use({ color: "#FF9A3D", glow: 0.35 });
  for (const s of [-1, 1]) m.ball(s * 0.125, 0.85, 0.465, 0.03, 0.022, 0.02, 7, 4);
  // Body under the seat, narrowing to the tail.
  m.use(paintwork);
  m.in(0, 0, 0, Math.PI / 2, () =>
    m.slab([[-0.3, 0.42], [0.12, 0.36], [0.44, 0.52], [0.82, 0.7], [0.86, 0.78], [0.2, 0.76], [-0.1, 0.62], [-0.32, 0.5]], -0.115, 0.115),
  );
  m.use({ color: "#2A2440" });
  m.box(0, 0.33, 0.12, 0.26, 0.05, 0.42, 0.015);
  m.use({ color: METAL, gloss: 0.4 });
  m.box(0, 0.24, 0.02, 0.17, 0.2, 0.3, 0.04);
  m.tube([[0.14, 0.24, 0.05], [0.15, 0.22, -0.3], [0.17, 0.3, -0.78]], 0.035, 8);
  m.use({ color: "#251E38", gloss: 0.25 });
  m.in(0, 0.755, -0.3, 0, () => m.lathe(0, 0, 0, [[0.001, 0.0], [0.13, 0.0], [0.14, 0.045], [0.1, 0.085], [0.001, 0.09]], 12, 2.7), 1, 0.05);
  // Handlebar with mirrors.
  m.use({ color: "#2A2440" });
  m.tube([[-0.31, 0.98, 0.32], [-0.12, 0.97, 0.4], [0.12, 0.97, 0.4], [0.31, 0.98, 0.32]], 0.014, 6);
  m.tube([[-0.34, 0.98, 0.3], [-0.23, 0.98, 0.35]], 0.022, 7);
  m.tube([[0.34, 0.98, 0.3], [0.23, 0.98, 0.35]], 0.022, 7);
  for (const s of [-1, 1]) {
    m.tube([[s * 0.2, 0.98, 0.37], [s * 0.27, 1.16, 0.36]], 0.007, 5);
    m.ball(s * 0.29, 1.19, 0.36, 0.055, 0.036, 0.014, 9, 5);
  }
  m.use({ color: "#FF3B4A", glow: 0.7 });
  m.box(0, 0.7, -0.865, 0.13, 0.055, 0.03, 0.01);
  m.use({ color: "#E9E4F2" });
  m.box(0, 0.5, -0.87, 0.19, 0.13, 0.008);
  m.use({ color: METAL });
  m.tube([[0.1, 0.27, -0.6], [0.09, 0.66, -0.5]], 0.02, 6);
  m.tube([[-0.1, 0.27, -0.6], [-0.09, 0.66, -0.5]], 0.02, 6);
}

export function stool(m: Mason, color = "#3FA9E0") {
  m.use({ color, gloss: 0.3, foot: 0.2 });
  m.box(0, 0.255, 0, 0.29, 0.03, 0.29, 0.012);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.tube([[x * 0.142, 0, z * 0.142], [x * 0.12, 0.262, z * 0.12]], 0.02, 6);
  for (const s of [-1, 1]) {
    m.box(0, 0.1, s * 0.132, 0.25, 0.026, 0.014);
    m.box(s * 0.132, 0.1, 0, 0.014, 0.026, 0.25);
  }
}

export function table(m: Mason, color = "#C9D2E6") {
  m.use({ color, gloss: 0.55 });
  m.box(0, 0.485, 0, 0.82, 0.03, 0.56, 0.012);
  m.use({ color: "#7E8AAE" });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.tube([[x * 0.36, 0, z * 0.23], [x * 0.34, 0.49, z * 0.21]], 0.014, 6);
}

export function bowl(m: Mason, x: number, y: number, z: number, r = 0.075, soup = "#F0B45A") {
  m.use({ color: "#F4EEF2", gloss: 0.5 });
  m.lathe(x, y, z, [[r * 0.45, 0], [r * 0.55, 0.012], [r, r * 0.72], [r * 0.93, r * 0.72], [r * 0.5, 0.02]], 14);
  m.use({ color: soup });
  m.disc(x, y + r * 0.58, z, r * 0.86, 12);
}

/** Everything that stands on a table of a street kitchen. */
export function served(m: Mason, seed: number) {
  const y = 0.515;
  const plate = (x: number, z: number) => {
    m.use({ color: "#F4EEF2", gloss: 0.5 });
    m.lathe(x, y, z, [[0.05, 0], [0.11, 0.018], [0.105, 0.021], [0.04, 0.008]], 16);
    m.use({ color: "#FFF6E4" });
    m.ball(x - 0.02, y + 0.012, z, 0.055, 0.03, 0.05, 10, 5);
    m.use({ color: "#A6452E" });
    m.box(x + 0.045, y + 0.016, z + 0.01, 0.06, 0.014, 0.085, 0.006);
    m.use({ color: "#FFC24B" });
    m.ball(x + 0.02, y + 0.03, z - 0.045, 0.024, 0.014, 0.024, 8, 5);
    m.use({ color: "#5BBE6B" });
    m.box(x - 0.055, y + 0.02, z + 0.045, 0.04, 0.008, 0.03, 0.003);
  };
  plate(-0.2, 0.08);
  if (seed % 2) plate(0.21, -0.09);
  bowl(m, 0.02, y, 0.17, 0.05, "#E9A24A");
  m.use({ color: "#E8542F", gloss: 0.4 });
  m.cylinder(0.05, y, -0.16, 0.026, 0.11, 0.02, 10);
  m.use({ color: "#3BA66B" });
  m.cylinder(0.05, y + 0.11, -0.16, 0.012, 0.03, 0.006, 8);
  m.use({ color: "#5A3A2A", gloss: 0.4 });
  m.cylinder(0.12, y, -0.19, 0.024, 0.1, 0.02, 10);
  m.use({ color: "#D9DFEF", gloss: 0.4 });
  m.cylinder(-0.04, y, -0.18, 0.035, 0.085, 0.038, 12);
  m.use({ color: "#B9793F" });
  for (let i = 0; i < 6; i++) m.tube([[-0.04 + Math.cos(i) * 0.015, y + 0.02, -0.18 + Math.sin(i) * 0.015], [-0.04 + Math.cos(i) * 0.032, y + 0.19, -0.18 + Math.sin(i) * 0.03]], 0.0035, 4);
  m.use({ color: "#F2C27A", glow: 0.02, gloss: 0.6 });
  m.cylinder(0.3, y, 0.12, 0.032, 0.1, 0.036, 12);
}

/** The charcoal grill at which the pork is turned, standing on the pavement so that the smoke sells it. */
export function grill(m: Mason) {
  m.use({ color: "#6E7694", gloss: 0.35, foot: 0.4 });
  for (const [x, z] of [[-0.5, -0.17], [0.5, -0.17], [-0.5, 0.17], [0.5, 0.17]]) m.tube([[x, 0, z], [x, 0.66, z]], 0.018, 6);
  m.box(0, 0.62, 0, 1.12, 0.22, 0.42, 0.02);
  m.use({ color: "#FF6A2A", glow: 0.62 });
  m.box(0, 0.8, 0, 1.0, 0.045, 0.32);
  m.use({ color: "#3A3048" });
  for (let i = 0; i < 15; i++) m.box(-0.49 + i * 0.07, 0.865, 0, 0.01, 0.01, 0.42);
  m.use({ color: "#B4532F", gloss: 0.35 });
  for (let i = 0; i < 9; i++) m.in(-0.42 + (i % 5) * 0.2, 0.876, i < 5 ? -0.1 : 0.1, i * 0.7, () => m.box(0, 0, 0, 0.11, 0.024, 0.15, 0.01));
}

export function plant(m: Mason, seed: number, size = 1, pot = "#B4532F") {
  m.in(0, 0, 0, seed, () => {
    m.use({ color: pot, foot: 0.3 });
    m.lathe(0, 0, 0, [[0.09, 0], [0.13, 0.2], [0.145, 0.2], [0.145, 0.235], [0.12, 0.235], [0.1, 0.2]], 12);
    const greens = ["#2E9A6B", "#48B374", "#1F7F63"];
    const n = 9 + (seed % 5);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + seed;
      const l = 0.26 + ((i * 7 + seed) % 5) * 0.045;
      const lean = 0.35 + ((i * 3) % 4) * 0.16;
      m.use({ color: greens[i % 3], sway: 0.16 });
      const c = Math.cos(a), s = Math.sin(a);
      const tip: [number, number, number] = [c * l * lean * 1.5, 0.22 + l * 0.8, s * l * lean * 1.5];
      const mid: [number, number, number] = [c * l * lean * 0.7, 0.22 + l * 0.75, s * l * lean * 0.7];
      const w = 0.035;
      m.quad([0, 0.2, 0], [mid[0] - s * w, mid[1], mid[2] + c * w], tip, [mid[0] + s * w, mid[1], mid[2] - c * w]);
      m.quad([0, 0.2, 0], [mid[0] + s * w, mid[1], mid[2] - c * w], tip, [mid[0] - s * w, mid[1], mid[2] + c * w]);
    }
  }, size);
}

/** The outer half of an air conditioner. */
export function cooler(m: Mason) {
  m.use({ color: "#D5D9E8", foot: 0.15 });
  m.box(0, 0, 0.16, 0.78, 0.52, 0.28, 0.015);
  m.use({ color: "#5B6488" });
  m.in(-0.12, 0.26, 0.305, 0, () => m.cylinder(0, 0, 0, 0.19, 0.008, 0.19, 18), 1, Math.PI / 2);
  m.use({ color: "#AEB6CF" });
  for (let i = 0; i < 6; i++) m.box(0.24, 0.1 + i * 0.055, 0.303, 0.16, 0.014, 0.008);
  m.use({ color: "#6E7694" });
  for (const x of [-0.28, 0.28]) m.box(x, -0.05, 0.16, 0.03, 0.05, 0.36);
}

/** The steel tank on every roof. */
export function tank(m: Mason) {
  m.use({ color: STEEL, gloss: 0.8 });
  for (const x of [-0.5, 0.5]) m.box(x, 0, 0, 0.05, 0.5, 0.6);
  m.in(-0.85, 1.05, 0, 0, () => m.lathe(0, 0, 0, [[0.0, 0], [0.42, 0.03], [0.52, 0.14], [0.52, 0.5], [0.545, 0.52], [0.52, 0.54], [0.52, 1.1], [0.545, 1.12], [0.52, 1.14], [0.52, 1.56], [0.42, 1.67], [0, 1.7]], 18), 1, 0, -Math.PI / 2);
}

export function helmet(m: Mason) {
  // It sits on the head of the resting body.
  m.use({ color: OWN, gloss: 0.7 });
  m.in(0, 1.6, -0.004, 0, () => m.lathe(0, 0, 0, [[0.112, -0.03], [0.122, 0.0], [0.122, 0.045], [0.1, 0.098], [0.055, 0.128], [0, 0.136]], 20, 1.13));
  m.use({ color: "#2A2440" });
  m.in(0, 1.6, -0.004, 0, () => m.lathe(0, 0, 0, [[0.117, -0.034], [0.126, -0.03], [0.126, -0.018], [0.117, -0.016]], 20, 1.13));
  m.box(0, 1.588, 0.158, 0.17, 0.01, 0.07, 0.004);
}

/** The pointed hat of palm leaves. */
export function palmHat(m: Mason) {
  m.use({ color: "#F2DCA8" });
  m.lathe(0, 1.6, -0.01, [[0.225, 0.0], [0.17, 0.045], [0.115, 0.095], [0.058, 0.142], [0.004, 0.182]], 24);
  m.use({ color: "#C9A66A" });
  m.lathe(0, 1.6, -0.01, [[0.004, 0.17], [0.115, 0.085], [0.215, 0.0], [0.225, 0.0]], 24);
  for (const [r, y] of [[0.198, 0.0235], [0.144, 0.0715], [0.088, 0.12]]) m.lathe(0, 1.6 + y, -0.01, [[r + 0.002, -0.002], [r + 0.0045, 0.001], [r - 0.002, 0.0045]], 24);
}

export function cap(m: Mason) {
  m.use({ color: OWN });
  m.in(0, 1.605, -0.006, 0, () => m.lathe(0, 0, 0, [[0.107, 0], [0.111, 0.03], [0.098, 0.07], [0.055, 0.1], [0, 0.108]], 18, 1.14));
  m.in(0, 1.609, 0.13, 0, () => m.lathe(0, 0, 0, [[0.0, 0.006], [0.082, 0.0], [0.082, 0.006], [0.0, 0.012]], 16, 0.95), 1, 0.16);
}

export function glasses(m: Mason) {
  m.use({ color: "#2A1C30" });
  for (const s of [-1, 1]) {
    m.in(s * 0.0345, 1.5725, 0.119, s * 0.12, () => {
      const n = 18;
      const ring = Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * 0.0245, Math.sin((i / n) * Math.PI * 2) * 0.0205, 0] as [number, number, number]);
      m.tube(ring, 0.0022, 5);
    });
    m.tube([[s * 0.058, 1.577, 0.115], [s * 0.095, 1.575, 0.02], [s * 0.093, 1.56, -0.005]], 0.002, 4);
  }
  m.tube([[-0.011, 1.576, 0.122], [0.011, 1.576, 0.122]], 0.0022, 4);
}

/** A bag on the back, for whoever is on the way home. */
export function backpack(m: Mason) {
  m.use({ color: OWN });
  m.box(0, 0.98, -0.19, 0.29, 0.38, 0.15, 0.05);
  m.box(0, 1.0, -0.285, 0.21, 0.17, 0.05, 0.02);
  m.use({ color: "#2A2440" });
  for (const s of [-1, 1]) m.tube([[s * 0.09, 1.34, -0.13], [s * 0.1, 1.405, -0.03], [s * 0.105, 1.33, 0.1], [s * 0.115, 1.14, 0.1], [s * 0.13, 1.0, -0.1]], 0.014, 5);
}

export function phone(m: Mason) {
  // In the right hand of the resting body, the screen towards the palm.
  m.use({ color: "#2A1C34", gloss: 0.6 });
  m.box(0, 0, 0, 0.076, 0.155, 0.01, 0.004);
  m.use({ color: "#24407E", glow: 0.1 });
  m.quad([-0.034, 0.005, 0.0056], [0.034, 0.005, 0.0056], [0.034, 0.15, 0.0056], [-0.034, 0.15, 0.0056]);
  m.use({ color: "#8FD8FF", glow: 0.16 });
  m.quad([-0.026, 0.112, 0.0059], [0.026, 0.112, 0.0059], [0.026, 0.135, 0.0059], [-0.026, 0.135, 0.0059]);
  m.use({ color: "#3FE0A8", glow: 0.2 });
  m.quad([-0.018, 0.018, 0.0059], [0.018, 0.018, 0.0059], [0.018, 0.036, 0.0059], [-0.018, 0.036, 0.0059]);
}

/** Two baskets on a pole: fruit from the country, sold on foot. */
export function shoulderBaskets(m: Mason) {
  m.use({ color: "#B9793F" });
  m.tube([[-0.13, 1.4, 0.86], [-0.15, 1.455, 0.3], [-0.155, 1.465, -0.1], [-0.15, 1.45, -0.5], [-0.13, 1.39, -0.95]], 0.017, 6);
  for (const [z, fruit] of [[0.84, "#FFB13D"], [-0.93, "#D8456B"]] as const) {
    m.use({ color: "#8A6A4A" });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      m.tube([[-0.13, 1.39, z], [-0.13 + Math.cos(a) * 0.2, 0.42, z + Math.sin(a) * 0.2]], 0.004, 4);
    }
    m.use({ color: "#C99A5A", surface: "bricks" });
    m.lathe(-0.13, 0.26, z, [[0.15, 0], [0.235, 0.1], [0.25, 0.16], [0.235, 0.165], [0.15, 0.06]], 18);
    m.use({ color: fruit, gloss: 0.5 });
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const r = 0.055 * Math.sqrt(i) * 0.98;
      m.ball(-0.13 + Math.cos(a) * r, 0.42 + 0.05 * (1 - i / 13), z + Math.sin(a) * r, 0.044, 0.042, 0.044, 8, 6);
    }
  }
}

/** The cart from which filled bread is sold, with its small lamp. */
export function breadCart(m: Mason) {
  m.use({ color: "#D8DEEE", gloss: 0.7, foot: 0.3 });
  m.box(0, 0.22, 0, 1.25, 0.62, 0.62, 0.015);
  m.use({ color: "#D92E4B" });
  m.box(0, 0.3, 0.315, 1.2, 0.36, 0.012);
  wheel(m, -0.45, 0.17, 0.36, 0.17, 0.05);
  wheel(m, 0.45, 0.17, 0.36, 0.17, 0.05);
  m.use({ color: "#FFE3A8", glow: 0.22 });
  m.box(0, 0.85, -0.02, 1.16, 0.38, 0.4);
  m.use({ color: "#B9C2DA", gloss: 0.6 });
  for (const x of [-0.6, 0.6]) for (const z of [-0.26, 0.22]) m.box(x, 0.84, z, 0.022, 0.98, 0.022);
  m.box(0, 1.25, -0.02, 1.24, 0.024, 0.5);
  m.use({ color: "#D98B45" });
  for (let i = 0; i < 12; i++) m.in(-0.48 + (i % 6) * 0.19, 1.275 + Math.floor(i / 6) * 0.07, -0.05 + (i % 2) * 0.05, 0.3 + i * 0.2, () => m.ball(0, 0.035, 0, 0.042, 0.036, 0.14, 8, 5));
  m.use({ color: "#FFE9DF", surface: "cloth" });
  m.in(0, 1.82, 0, 0, () => {
    for (let i = 0; i < 8; i++) {
      m.use({ color: i % 2 ? "#FFE9DF" : "#FF5B5C", surface: "plain" });
      const x = -0.8 + i * 0.2;
      m.quad([x, -0.14, 0.62], [x + 0.2, -0.14, 0.62], [x + 0.2, 0.1, -0.1], [x, 0.1, -0.1]);
      m.quad([x + 0.2, 0.1, -0.1], [x + 0.2, -0.14, 0.62], [x, -0.14, 0.62], [x, 0.1, -0.1]);
      m.quad([x, -0.25, 0.62], [x + 0.2, -0.25, 0.62], [x + 0.2, -0.14, 0.62], [x, -0.14, 0.62]);
    }
  });
  m.use({ color: "#FFE7A8", glow: 1 });
  m.ball(0, 1.66, 0.12, 0.045, 0.055, 0.045, 10, 6);
}

/** A low red shrine on the floor of a shop, with two small lights and mandarins. */
export function shrine(m: Mason) {
  m.use({ color: "#B3173E", gloss: 0.3 });
  m.box(0, 0, 0, 0.5, 0.05, 0.36, 0.01);
  m.box(0, 0.05, -0.15, 0.48, 0.44, 0.04);
  for (const s of [-1, 1]) m.box(s * 0.225, 0.05, 0, 0.03, 0.42, 0.32);
  m.use({ color: "#FFC46B" });
  m.slab([[-0.3, 0.46], [0.3, 0.46], [0.2, 0.58], [0, 0.64], [-0.2, 0.58]], -0.17, 0.17);
  m.use({ color: "#FFD27A", glow: 0.3 });
  m.box(0, 0.05, -0.12, 0.34, 0.34, 0.01);
  m.use({ color: "#FF4A3A", glow: 0.9 });
  for (const s of [-1, 1]) m.ball(s * 0.15, 0.17, 0.05, 0.022, 0.034, 0.022, 8, 5);
  m.use({ color: "#FFB13D", gloss: 0.5 });
  for (const [x, y] of [[-0.035, 0.08], [0.035, 0.08], [0, 0.135]]) m.ball(x, y, 0.06, 0.036, 0.034, 0.036, 8, 6);
}

export function tyre(m: Mason, r = 0.27) {
  m.use({ color: "#221D36", foot: 0.2 });
  m.lathe(0, 0, 0, [[r - 0.09, 0.01], [r - 0.03, 0], [r, 0.03], [r, 0.07], [r - 0.03, 0.1], [r - 0.09, 0.09], [r - 0.09, 0.01]], 18);
}

export function toolbox(m: Mason) {
  m.use({ color: "#D92E4B", gloss: 0.5 });
  m.box(0, 0, 0, 0.46, 0.18, 0.22, 0.01);
  m.use({ color: STEEL, gloss: 0.7 });
  m.tube([[-0.16, 0.18, 0], [-0.14, 0.27, 0], [0.14, 0.27, 0], [0.16, 0.18, 0]], 0.01, 5);
  m.in(0.42, 0.012, 0.1, 0.5, () => m.box(0, 0, 0, 0.022, 0.012, 0.21, 0.004));
  m.in(0.5, 0.012, 0.0, -0.3, () => m.box(0, 0, 0, 0.018, 0.012, 0.18, 0.004));
  m.in(0.36, 0.012, -0.1, 1.2, () => m.box(0, 0, 0, 0.02, 0.012, 0.16, 0.004));
}

/** A crate of oranges, held before the belly. Its place is that of a body standing on the origin. */
export function fruitCrate(m: Mason) {
  m.in(0, 0.97, 0.36, 0, () => {
    m.use({ color: "#C99A62", surface: "planks" });
    m.box(0, 0, 0, 0.44, 0.02, 0.3);
    for (const z of [-0.145, 0.145]) m.box(0, 0.02, z, 0.44, 0.12, 0.016);
    for (const x of [-0.214, 0.214]) m.box(x, 0.02, 0, 0.016, 0.12, 0.29);
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 5 - k; i++)
        for (let j = 0; j < 3 - k; j++) {
          m.use({ color: ["#FF9A2E", "#FFB347", "#F2831E"][(i + j * 2 + k) % 3], gloss: 0.3 });
          m.ball(-0.165 + (i + k * 0.5) * 0.083, 0.065 + k * 0.062, -0.085 + (j + k * 0.5) * 0.085, 0.041, 0.04, 0.041, 9, 6);
        }
  });
}

/** A cat that has seen everything. It sits. */
export function cat(m: Mason, color = "#F0A24B") {
  m.use({ color, foot: 0.2 });
  m.lathe(0, 0, -0.02, [[0.07, 0], [0.095, 0.05], [0.085, 0.14], [0.055, 0.22], [0.03, 0.25]], 12, 1.2);
  m.ball(0, 0.275, 0.05, 0.052, 0.046, 0.05, 10, 7);
  for (const s of [-1, 1]) {
    m.tube([[s * 0.03, 0.305, 0.045], [s * 0.036, 0.35, 0.04]], 0.012, 4);
    m.tube([[s * 0.035, 0.12, 0.07], [s * 0.032, 0.0, 0.095]], 0.017, 6);
  }
  m.tube([[0, 0.03, -0.1], [0.1, 0.02, -0.14], [0.16, 0.02, -0.05], [0.15, 0.025, 0.04]], 0.016, 6);
  m.use({ color: "#1B1528" });
  for (const s of [-1, 1]) m.ball(s * 0.02, 0.283, 0.095, 0.007, 0.009, 0.006, 6, 4);
}

/** A defibrillator in its case. The lid stands open when `open` is set. */
export function defibrillator(m: Mason) {
  m.use({ color: "#15907F", gloss: 0.4 });
  m.box(0, 0, 0, 0.28, 0.09, 0.25, 0.03);
  m.use({ color: "#FFF6F0" });
  m.box(0, 0.085, 0, 0.245, 0.015, 0.215, 0.006);
  m.use({ color: "#FFB13D", glow: 0.35 });
  m.cylinder(0.06, 0.1, 0.03, 0.036, 0.012, 0.034, 18);
}
