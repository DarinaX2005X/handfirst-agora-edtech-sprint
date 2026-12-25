import type { Task } from "../people/actor";
import type { FigureName } from "../people/figures";
import { HAIR, look, type Look } from "../people/look";
import { hold, type Move } from "../people/moves";
import type { Worn } from "../people/worn";

/** How somebody takes it when the worst happens in front of them. */
export type Temper = "freezes" | "comes" | "shouts" | "films" | "helps" | "stays";

export type Part = {
  id: string;
  figure: FigureName;
  look: Look;
  at: { x: number; z: number; yaw: number; size?: number; head?: number };
  rest?: () => Move;
  /** What this person does all evening long. */
  loop?: () => Task[];
  worn?: { what: Worn; color?: string }[];
  temper: Temper;
  /** Stands ready out of sight until the story needs them. */
  waits?: boolean;
  cheer?: number;
};

const white: [string, string] = ["#FFF3E8", "#A9A3CC"];

/** Everybody on this corner this evening, each with something to do before it happens. */
export const CAST: Part[] = [
  {
    id: "father",
    figure: "man",
    look: look("tan", { top: ["#FFE9D2", "#B79FBE"], trim: ["#FFE9D2", "#A890B4"], trousers: ["#3F5F92", "#22305E"], shoe: ["#8A5A3A", "#4A2A30"] }, { kind: "buttons", ink: "#C9A08A" }),
    at: { x: -4.2, z: 4.0, yaw: Math.PI / 2 },
    temper: "stays",
  },
  {
    id: "daughter",
    figure: "student",
    look: look("warm", { top: white, trim: white, trousers: ["#2C9A8A", "#17505E"] }, { kind: "buttons", ink: "#C9C2DA" }),
    at: { x: -4.9, z: 3.5, yaw: Math.PI / 2, size: 0.95 },
    worn: [{ what: "backpack", color: "#FF6A5E" }],
    temper: "shouts",
    cheer: 0.6,
  },
  {
    id: "cook",
    figure: "cook",
    look: look("tan", { top: ["#F2C14E", "#B8693A"], trousers: ["#4B2A46", "#22101F"], trim: ["#D92E4B", "#8C0F33"] }),
    at: { x: -0.2, z: 0.38, yaw: 0 },
    rest: () => hold("cooking", 0.7),
    temper: "comes",
    cheer: 0.4,
  },
  {
    id: "granny",
    figure: "granny",
    look: look("warm", { top: ["#C94F7C", "#7E2A5A"], trousers: ["#C94F7C", "#7E2A5A"], hair: HAIR.grey, trim: ["#FFD6E0", "#B07A9A"] }, { kind: "flowers", ink: "#FFE0EA" }, { kind: "flowers", ink: "#FFE0EA" }),
    at: { x: -2.98, z: 1.76, yaw: 1.5, size: 0.92 },
    rest: () => hold("eating", 0.17),
    temper: "shouts",
    cheer: 0.5,
  },
  {
    id: "kid",
    figure: "kid",
    look: look("warm", { top: ["#FFD23F", "#C97A2E"], trousers: ["#3FA9E0", "#1E5A9A"] }, { kind: "stripes", ink: "#FFF3DC" }),
    at: { x: -2.5, z: 2.68, yaw: Math.PI - 0.1, size: 0.72, head: 1.24 },
    rest: () => hold("eating", 0.3, 0.4),
    temper: "freezes",
    cheer: 0.8,
  },
  {
    id: "mechanic",
    figure: "mechanic",
    look: look("dark", { top: ["#8FA0C4", "#4A5688"], trousers: ["#3A3F66", "#1E2142"] }),
    at: { x: 3.05, z: 1.72, yaw: Math.PI + 0.2 },
    rest: () => hold("squatting", 0.9),
    temper: "comes",
  },
  {
    id: "elder",
    figure: "elder",
    look: look("pale", { top: ["#BFD8E8", "#6E86B8"], trousers: ["#8A7A6A", "#4E4258"], hair: HAIR.white, trim: ["#BFD8E8", "#6E86B8"] }, { kind: "buttons", ink: "#8FA8C8" }),
    at: { x: 7.0, z: 1.42, yaw: -1.6, size: 0.96 },
    rest: () => hold("sitting", 0.12),
    worn: [{ what: "glasses" }],
    temper: "freezes",
  },
  {
    id: "driver",
    figure: "rider",
    look: look("dark", { top: ["#35B57A", "#1C6A5A"], trim: ["#1F8F6A", "#125048"], trousers: ["#2A3058", "#171B3A"] }, { kind: "band", ink: "#F2FFF4" }),
    at: { x: 8.32, z: 3.5, yaw: -1.9 },
    rest: () => hold("resting", 0.1),
    worn: [{ what: "phone" }],
    temper: "shouts",
  },
  {
    id: "pharmacist",
    figure: "bob",
    look: look("pale", { top: white, trim: white, trousers: ["#4F79B8", "#2A3F78"] }, { kind: "buttons", ink: "#C9D2E6" }),
    at: { x: -5.6, z: -2.25, yaw: 0, size: 0.97 },
    rest: () => hold("stand", 0.2),
    worn: [{ what: "glasses" }],
    temper: "stays",
    cheer: 0.4,
  },
  {
    id: "seller",
    figure: "granny",
    look: look("dark", { top: ["#6E5AA8", "#3A2F6E"], trousers: ["#2A2440", "#171326"], trim: ["#6E5AA8", "#3A2F6E"] }),
    at: { x: 13.6, z: 3.2, yaw: -Math.PI / 2, size: 0.92 },
    rest: () => hold("carrying", 0.3),
    worn: [{ what: "palmHat" }, { what: "baskets" }],
    temper: "freezes",
  },
  {
    id: "nurse",
    figure: "bun",
    look: look("warm", { top: ["#4FC1C9", "#23708E"], trim: ["#4FC1C9", "#23708E"], trousers: ["#EFE3F2", "#9A8FC0"] }),
    at: { x: -9.2, z: 3.1, yaw: Math.PI / 2, size: 0.98 },
    worn: [{ what: "backpack", color: "#2A2440" }],
    temper: "helps",
  },
  {
    id: "filmer",
    figure: "rider",
    look: look("warm", { top: ["#E8542F", "#8E2338"], trim: ["#E8542F", "#8E2338"], trousers: ["#C9B79A", "#7A6A78"], hair: HAIR.brown }, { kind: "checks", ink: "#FFC46B" }),
    at: { x: 9.3, z: 1.62, yaw: -1.5, size: 1.02 },
    rest: () => hold("sitting", 0.16),
    worn: [{ what: "phone" }],
    temper: "films",
    cheer: 0.5,
  },
  {
    id: "eater",
    figure: "man",
    look: look("dark", { top: ["#5E8BD0", "#2E4590"], trim: ["#5E8BD0", "#2E4590"], trousers: ["#3A3048", "#1E1830"] }),
    at: { x: 0.22, z: 2.76, yaw: -1.55 },
    rest: () => hold("eating", 0.2, 0.3),
    temper: "comes",
  },
  {
    id: "friend",
    figure: "bob",
    look: look("warm", { top: ["#FF9A6B", "#B8485A"], trim: ["#FFE0CC", "#C08A9A"], trousers: ["#3C5F8A", "#1E2F55"] }, { kind: "dots", ink: "#FFF3E6" }),
    at: { x: -0.94, z: 2.78, yaw: 1.55, size: 0.96 },
    rest: () => hold("sitting", 0.24, 0.6),
    temper: "freezes",
    cheer: 0.8,
  },
  {
    id: "rogue",
    figure: "man",
    look: look("warm", { top: ["#5BA7E8", "#2A5AA8"], trim: ["#5BA7E8", "#2A5AA8"], trousers: ["#3A3048", "#1E1830"] }),
    at: { x: 30, z: 4.1, yaw: -Math.PI / 2 },
    rest: () => hold("riding", 0),
    worn: [{ what: "helmet", color: "#FF9A3D" }],
    temper: "stays",
    waits: true,
  },
  {
    id: "crew",
    figure: "rider",
    look: look("tan", { top: ["#F2F6FF", "#8E9AD0"], trim: ["#D92E4B", "#8C0F33"], trousers: ["#2A3A78", "#161E48"] }, { kind: "safety", ink: "#FF6A3D" }),
    at: { x: 26, z: 5.6, yaw: -Math.PI / 2, size: 1.02 },
    worn: [{ what: "helmet", color: "#F2F6FF" }],
    temper: "stays",
    waits: true,
  },
  {
    id: "crew2",
    figure: "bun",
    look: look("warm", { top: ["#F2F6FF", "#8E9AD0"], trim: ["#D92E4B", "#8C0F33"], trousers: ["#2A3A78", "#161E48"] }, { kind: "safety", ink: "#FF6A3D" }),
    at: { x: 26, z: 5.6, yaw: -Math.PI / 2, size: 0.99 },
    worn: [{ what: "helmet", color: "#F2F6FF" }],
    temper: "stays",
    waits: true,
  },
];

/** Clothes of those who only ride past. */
export const RIDERS: { figure: FigureName; look: Look; helmet: string; size?: number }[] = [
  { figure: "rider", look: look("warm", { top: ["#3FA9E0", "#1E5A9A"], trousers: ["#2A2440", "#171326"] }), helmet: "#E9E4F2" },
  { figure: "bob", look: look("warm", { top: ["#FFB13D", "#B8583A"], trousers: ["#3C5F8A", "#1E2F55"] }), helmet: "#FF6A5E", size: 0.96 },
  { figure: "man", look: look("tan", { top: ["#E9E4F2", "#9A90C0"], trousers: ["#4B2A46", "#22101F"] }), helmet: "#2A2440" },
  { figure: "student", look: look("pale", { top: white, trousers: ["#2F6FB0", "#1A3A70"] }), helmet: "#FFD23F", size: 0.95 },
  { figure: "rider", look: look("dark", { top: ["#35B57A", "#1C6A5A"], trousers: ["#2A3058", "#171B3A"] }, { kind: "band", ink: "#F2FFF4" }), helmet: "#35B57A" },
  { figure: "bun", look: look("warm", { top: ["#C94F7C", "#7E2A5A"], trousers: ["#EFE3F2", "#9A8FC0"] }), helmet: "#7EC8F2", size: 0.97 },
  { figure: "man", look: look("dark", { top: ["#D92E4B", "#7E0F2E"], trousers: ["#2A2440", "#171326"] }), helmet: "#B9C2DA" },
  { figure: "elder", look: look("tan", { top: ["#A9C27A", "#5E7A5A"], trousers: ["#6E5A6A", "#3A2F48"], hair: HAIR.grey }), helmet: "#8E2E49", size: 0.96 },
  { figure: "rider", look: look("tan", { top: ["#6E5AA8", "#3A2F6E"], trousers: ["#C9B79A", "#7A6A78"] }), helmet: "#F2F6FF" },
  { figure: "bob", look: look("pale", { top: ["#BDF3E1", "#4FA894"], trousers: ["#4B2A46", "#22101F"] }), helmet: "#FF9A6B", size: 0.96 },
];
