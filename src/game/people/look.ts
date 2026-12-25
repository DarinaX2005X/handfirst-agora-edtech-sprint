import { MATERIALS, type Material } from "@/stage/bones";

/** Two flat colours for every material: in the light, and in the shade. */
export type Two = readonly [lit: string, shade: string];
export type Print = { kind: "stripes" | "checks" | "flowers" | "dots" | "band" | "safety" | "buttons"; ink: string };
export type Look = { colors: Record<Material, Two>; top?: Print; trousers?: Print };

export const PRINTS = ["plain", "stripes", "checks", "flowers", "dots", "band", "safety", "buttons"] as const;

const SKINS = {
  pale: ["#F2BC95", "#B0605A"],
  warm: ["#E8A67C", "#A8503F"],
  tan: ["#D9956B", "#96463A"],
  dark: ["#BE7B52", "#79382F"],
  deep: ["#8E5638", "#532624"],
} as const satisfies Record<string, Two>;

export type Skin = keyof typeof SKINS;

const base: Record<Material, Two> = {
  skin: SKINS.warm,
  top: ["#FF5B5C", "#B3173E"],
  trousers: ["#2A6F6C", "#123A40"],
  hair: ["#3A1F30", "#190B17"],
  shoe: ["#FFD9D2", "#D98A8E"],
  sole: ["#FFF3E6", "#D9A9A0"],
  eye: ["#FFF6EC", "#D9B9AC"],
  iris: ["#23101A", "#23101A"],
  lips: ["#C75A55", "#8E2E39"],
  mouth: ["#4A0C1A", "#4A0C1A"],
  trim: ["#D92E4B", "#8C0F33"],
};

export function look(skin: Skin, over: Partial<Record<Material, Two>>, top?: Print, trousers?: Print): Look {
  const lips: Two = skin === "deep" ? ["#94454A", "#5E2430"] : skin === "dark" ? ["#A9504D", "#742B36"] : skin === "tan" ? ["#B95A54", "#83303A"] : base.lips;
  return { colors: { ...base, skin: SKINS[skin], lips, ...over }, top, trousers };
}

export const HAIR = {
  black: ["#33202F", "#160A15"],
  brown: ["#5A3527", "#2A1518"],
  grey: ["#C9BDB8", "#7C6A76"],
  white: ["#EFE6DD", "#A892A0"],
} as const satisfies Record<string, Two>;

/** The one whose hands you have. */
export const ME: Look = look("warm", {});

export const MATERIAL_ORDER = MATERIALS;
