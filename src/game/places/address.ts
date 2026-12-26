import type { Text } from "@/lessons/types";

/** One house at the pavement: from where to where it goes, its number, and what one sees there. */
export type House = {
  number: string;
  x0: number;
  x1: number;
  /** As one says it on the phone: "in front of the workshop for motorbikes". */
  shop: Text;
  /** By which words the crew finds it, without tone marks and in small letters. */
  finds: RegExp;
  /** The middle of the plate over its door. */
  plate: readonly [number, number, number];
};

/** Everything one could say, rightly or wrongly, when somebody on the phone asks: where are you? */
export type Address = {
  /** The name of a street as it is said here. */
  said: (street: string) => Text;
  here: string;
  /** The street round the corner. On hard its plate hangs in sight as well. */
  corner: string;
  /** Other streets nearby. */
  others: readonly string[];
  houses: readonly House[];
  /** The numbers of the houses beyond them, to both sides. */
  beyond: readonly string[];
  /** What stands on the other side of the road. */
  across: readonly Text[];
  /** The middle of the plate with the name of the street. */
  plate: readonly [number, number, number];
  /** Every shop has its whole address on its board, at this height and this far from the wall. */
  board: { y: number; z: number } | null;
};

const t = (en: string, vi: string): Text => ({ en, vi });

export const SAIGON_ADDRESS: Address = {
  said: (s) => t(`${s} Street`, `đường ${s}`),
  here: "Nguyễn Trãi",
  corner: "Nguyễn Cư Trinh",
  others: ["Trần Hưng Đạo", "Nguyễn Văn Cừ", "Cống Quỳnh"],
  houses: [
    { number: "90", x0: -7.55, x1: -3.25, shop: t("in front of the pharmacy", "trước nhà thuốc"), finds: /pharmacy|nha thuoc/, plate: [-5.4, 2.78, 0.06] },
    { number: "88", x0: -3.25, x1: 1.06, shop: t("in front of the rice kitchen", "trước quán cơm tấm"), finds: /kitchen|com tam|suon/, plate: [-1.1, 2.78, 0.06] },
    { number: "86", x0: 1.06, x1: 5.4, shop: t("in front of the motorbike workshop", "trước tiệm sửa xe"), finds: /workshop|repair|sua xe/, plate: [3.2, 2.78, 0.06] },
    { number: "84", x0: 5.4, x1: 9.85, shop: t("in front of the coffee shop", "trước quán cà phê"), finds: /coffee|cafe|ca phe/, plate: [7.6, 2.78, 0.06] },
  ],
  beyond: ["92", "80"],
  across: [t("in front of the hairdresser", "trước tiệm hớt tóc"), t("in front of the dentist", "trước phòng nha"), t("in front of the hotel", "trước khách sạn")],
  plate: [10.14, 2.8, 3.76],
  board: { y: 3.18, z: 0.3 },
};

export const LISBON_ADDRESS: Address = {
  said: (s) => t(s, s),
  here: "Rua da Graça",
  corner: "Calçada do Monte",
  others: ["Rua da Senhora do Monte", "Rua da Voz do Operário", "Rua de São Vicente"],
  houses: [
    { number: "100", x0: -7.55, x1: -3.25, shop: t("in front of the pharmacy", "trước nhà thuốc"), finds: /pharmacy|farmacia|nha thuoc/, plate: [-5.4, 2.72, 0.12] },
    { number: "98", x0: -3.25, x1: 1.06, shop: t("in front of the pastry shop", "trước tiệm bánh"), finds: /pastry|pastelaria|bakery|tiem banh/, plate: [-1.1, 2.72, 0.12] },
    { number: "96", x0: 1.06, x1: 5.36, shop: t("in front of the grocer", "trước tiệm tạp hóa"), finds: /grocer|mercearia|fruit|tap hoa/, plate: [3.2, 2.72, 0.12] },
    { number: "94", x0: 5.36, x1: 9.85, shop: t("in front of the bookshop", "trước tiệm sách"), finds: /book|livros|tiem sach/, plate: [7.6, 2.72, 0.12] },
  ],
  beyond: ["102", "92"],
  across: [t("in front of the barber", "trước tiệm hớt tóc"), t("in front of the butcher", "trước tiệm bán thịt"), t("in front of the shoemaker", "trước tiệm sửa giày")],
  plate: [6.42, 2.72, 4.03],
  board: null,
};

export const houseAt = (a: Address, x: number): House => a.houses.find((h) => x >= h.x0 && x < h.x1) ?? a.houses.reduce((p, h) => (Math.abs(h.plate[0] - x) < Math.abs(p.plate[0] - x) ? h : p));

/** Where one can read it. */
export const plateOf = (a: Address, h: House, what: "street" | "number"): readonly [number, number, number] => (what === "number" ? h.plate : a.board ? [h.plate[0], a.board.y, a.board.z] : a.plate);

/** "86 Nguyễn Trãi Street, in front of the motorbike workshop". */
export function fullAddress(a: Address, h: House): Text {
  const s = a.said(a.here);
  return { en: `${h.number} ${s.en}, ${h.shop.en}`, vi: `số ${h.number} ${s.vi}, ${h.shop.vi}` };
}

const plain = (words: string) => words.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/** Whether these words lead the crew to somebody who lies at x: his house, or the next one when he lies nearly in front of it. */
export function leadsTo(a: Address, x: number, words: string): boolean {
  const w = plain(words);
  // Whoever names another street sends them there, whatever the number is.
  if ([a.corner, ...a.others].some((s) => w.includes(plain(s)))) return false;
  const near = a.houses.filter((h) => x > h.x0 - 0.4 && x < h.x1 + 0.4);
  const number = /\d+/.exec(w)?.[0];
  return number ? near.some((h) => h.number === number) : near.some((h) => h.finds.test(w));
}
