import type { Palette } from "./material";

/** Clothes and faces of the people who appear on the site. */
export const LOOKS: Record<"lan" | "minh" | "glass", Palette> = {
  lan: {
    skin: ["#E8A67C", "#A8503F"],
    top: ["#FF5B5C", "#B3173E"],
    trousers: ["#2A6F6C", "#123A40"],
    hair: ["#3A1F30", "#190B17"],
    shoe: ["#FFD9D2", "#D98A8E"],
    sole: ["#FFF3E6", "#D9A9A0"],
    eye: ["#FFF6EC", "#D9B9AC"],
    iris: ["#23101A", "#23101A"],
    lips: ["#C75A55", "#8E2E39"],
    mouth: ["#5A1020", "#5A1020"],
    trim: ["#D92E4B", "#8C0F33"],
  },
  minh: {
    skin: ["#D9956B", "#96463A"],
    top: ["#FFEADB", "#DDA3A0"],
    trousers: ["#3C5F8A", "#1E2F55"],
    hair: ["#3A2030", "#190B17"],
    shoe: ["#FFD27A", "#D9893F"],
    sole: ["#FFF3E6", "#D9A9A0"],
    eye: ["#FFF6EC", "#D9B9AC"],
    iris: ["#23101A", "#23101A"],
    lips: ["#B05A50", "#7E2E33"],
    mouth: ["#5A1020", "#5A1020"],
    trim: ["#F2C4B8", "#C27F80"],
  },
  /** A body one looks into: only its outline and its forms remain. */
  glass: {
    skin: ["#1B8E7C", "#0F6F64"],
    top: ["#1B8E7C", "#0F6F64"],
    trousers: ["#157F71", "#0D635A"],
    hair: ["#0F6F64", "#0A5750"],
    shoe: ["#157F71", "#0D635A"],
    sole: ["#1B8E7C", "#0F6F64"],
    eye: ["#1B8E7C", "#0F6F64"],
    iris: ["#0F6F64", "#0F6F64"],
    lips: ["#157F71", "#0D635A"],
    mouth: ["#0A5750", "#0A5750"],
    trim: ["#157F71", "#0D635A"],
  },
};
