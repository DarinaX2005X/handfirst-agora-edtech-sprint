import type { Lang, Place, Text } from "./types";

/**
 * An address in its two halves, as one tells it on the phone: first the street, then what is to be found on
 * it. Each half can be wrong by itself, and each can be corrected without telling the other one again.
 */
export interface Address {
  /** The street, a crossing, a school: what a driver looks for first. */
  street: Text;
  /** "86", "alley 118, number 25". */
  number?: Text;
  /** What stands there, when nobody sees a number: "Hủ Tiếu Cô Ba". */
  near?: Text;
}
export type PartKind = "street" | "number" | "near";
export interface Part {
  kind: PartKind;
  says: string;
}
export type Halves = Record<PartKind, string | null>;
export const NO_HALVES: Readonly<Halves> = { street: null, number: null, near: null };

const DIGITS = /^\d+[a-z]?(?:\/\d+[a-z]?)*$/i;

/** Both halves as one reads them back. */
export function join(h: Halves, lang: Lang): string {
  const { street, number, near } = h;
  const n = number && (DIGITS.test(number) ? (lang === "vi" ? `số ${number}` : street ? number : `number ${number}`) : number);
  const first = n && street ? (DIGITS.test(number!) ? `${n} ${street}` : `${n}, ${street}`) : (street ?? n ?? "");
  return near ? (first ? `${first}, ${near}` : near) : first;
}

export function placeOf(h: Halves, lang: Lang): Place {
  const enough = !!h.street && !!(h.number || h.near);
  return { says: join(h, lang), enough, lacks: enough ? null : h.street ? "number" : "name" };
}

/** The whole address as a text in both languages. */
export const whole = (a: Address): Text => {
  const says = (lang: Lang) => join({ street: a.street[lang], number: a.number?.[lang] ?? null, near: a.near?.[lang] ?? null }, lang);
  return { en: says("en"), vi: says("vi") };
};

/** Takes an address apart that was told in one breath: "86 Nguyễn Trãi Street". */
export function apart(says: string, lang: Lang): Halves {
  const m = (lang === "vi" ? /^\s*(?:số\s+(?:nhà\s+)?)?(\d+[a-z]?(?:\/\d+[a-z]?)*)\s+(.+)$/iu : /^\s*(?:number\s+)?(\d+[a-z]?(?:\/\d+)*),?\s+(.+)$/iu).exec(says.trim());
  return m ? { street: m[2], number: m[1], near: null } : { ...NO_HALVES, street: says.trim() || null };
}

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !/^(?:the|a|at|in|on|of|and|so|nha|duong|pho|street|st|road|number|no|o|tai|quan|toa|building|where|crosses|it|cho|nga|tu|crossing|with|voi)$/.test(w));
const holds = (all: string[], part: string[]) => part.length > 0 && part.every((w) => all.includes(w));

/** Whether a crew with these words comes to this address. A wrong number leads to another door. */
export function leadsTo(a: Address, says: string, lang: Lang): boolean {
  const said = plain(says);
  const numbers = said.filter((w) => /^\d/.test(w));
  const known = [a.street, a.number, a.near].flatMap((t) => (t ? [...plain(t.en), ...plain(t.vi)] : []));
  // Another number than the ones that belong to this place.
  if (numbers.some((n) => !known.includes(n))) return false;
  // The shop alone is enough, but not in another street.
  if (!holds(said, plain(a.street[lang])) && !holds(said, plain(a.street.en))) {
    const rest = said.filter((w) => !known.includes(w));
    if (rest.length || !a.near || !(holds(said, plain(a.near[lang])) || holds(said, plain(a.near.en)))) return false;
  }
  const door = [a.number, a.near].filter((t): t is Text => !!t);
  return !door.length || door.some((t) => holds(said, plain(t[lang])) || holds(said, plain(t.en)) || holds(said, plain(t.vi)));
}
