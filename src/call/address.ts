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

/** One shop with several names. The crew finds it under each of them. */
const SAME: [RegExp, string][] = [
  [/\b(?:repair (?:shop|garage)|garage|mechanics?)\b/g, "workshop"],
  [/\b(?:drugstore|drug store|chemists?|chemist s)\b/g, "pharmacy"],
  [/\b(?:cafe|coffee ?house)\b/g, "coffee shop"],
  [/\b(?:barber(?: ?shop)?|hair ?(?:salon|cutter)|hairdressers)\b/g, "hairdresser"],
  [/\bmotorcycles?\b/g, "motorbike"],
  [/\b(?:tiem thuoc|hieu thuoc|nha thuoc)(?: tay)?\b/g, "nha thuoc"],
];
const plain = (s: string) =>
  SAME.reduce((t, [names, one]) => t.replace(names, one), s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase())
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !/^(?:the|front|next|to|beside|opposite|behind|near|truoc|doi|dien|ke|ben|canh|gan|sau|a|at|in|on|of|and|so|nha|duong|pho|street|st|road|number|no|o|tai|quan|toa|building|where|crosses|it|cho|nga|tu|crossing|with|voi)$/.test(w));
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
  // "In front of the workshop" is the motorbike workshop, as long as no other word leads somewhere else.
  const streets = [...plain(a.street.en), ...plain(a.street.vi)];
  const shop = said.filter((w) => !streets.includes(w) && !/^\d/.test(w));
  if (a.near && shop.length && (["en", "vi"] as const).some((l) => shop.every((w) => plain(a.near![l]).includes(w)))) return true;
  return !door.length || door.some((t) => holds(said, plain(t[lang])) || holds(said, plain(t.en)) || holds(said, plain(t.vi)));
}

const letters = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Words that every street, school or shop has. What is left is the name. */
const KIND = /^(?:the|on|in|front|of|next|to|beside|opposite|truoc|doi|dien|ke|ben|canh|street|st|road|crossing|with|class|primary|school|alley|number|duong|pho|nga|tu|voi|lop|truong|tieu|hoc|quan|hem|so|nha)$/;
const BESIDE: Record<Lang, RegExp> = {
  en: /(?:^|[^a-z])((?:in front of|next to|right by|beside|opposite(?: to)?|across (?:the (?:street|road) )?from|behind|near(?: to)?|close to|outside(?: of)?) (?:(?!(?:and|but|he|she|they|we|i|it|there|please|hurry|come|where|my|his|her|him|me|us|you|them) )[a-z0-9'-]+ ?){1,7})/,
  vi: /(?:^|[^a-z])((?:truoc(?: mat| cua)?|doi dien|ke ben|sat ben|ben canh|canh|gan|sau lung|phia sau|ben hong|sau(?= (?:cho|nha|truong|benh vien|cong vien|chua))) (?:(?!(?:va|ma|nhung|nha(?=\s*$)|nhe|a(?=\s*$)|do|day|ne|roi|em|toi|tui|minh|anh|chi|ba|chu|co (?:nguoi|anh|chi|chu|ba)|nguoi|khi|gio|mau|giup|xe cap cuu|nan nhan) ?)[a-z0-9'-]+ ?){1,7})/,
};
/** Who or what lies there says nothing to a driver. */
const NO_LANDMARK = /^(?:.*? )?(?:the |a |this |that )?(?:man|woman|patient|person|people|boy|girl|child|baby|body|phone|table|chair|bed|sofa|floor|kitchen|bathroom|door|ban|ghe|giuong|dien thoai|be|chau)$/;
/** One letter for one letter, so that a place in the result is the same place in the sentence. */
const flat = (s: string) => Array.from(s, (c) => c.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/i, "d").toLowerCase()[0] ?? " ").join("");

/** "It is in front of the motorbike repair shop": what stands beside the caller, in his own words. */
export function besideOf(text: string, lang: Lang): string | null {
  const said = text.normalize("NFC");
  for (const part of said.split(/[,.;!?\n]/)) {
    const m = BESIDE[lang].exec(`${flat(part)} `);
    if (!m) continue;
    const at = m.index + m[0].length - m[1].length;
    const words = Array.from(part).slice(at, at + m[1].trimEnd().length).join("");
    if (NO_LANDMARK.test(flat(words))) continue;
    return words[0].toLowerCase() + words.slice(1);
  }
  return null;
}

/** Where these words stand in the sentence, one after another. */
const runs = (all: string[], part: string[]) => (part.length ? all.findIndex((_, i) => part.every((w, k) => all[i + k] === w)) : -1);

/**
 * A scene knows the names around it. Whoever types "hu tieu co ba on le van sy" or "hoa binh school, class 4a"
 * on a keyboard without tone marks means the street and the shop that are there, or one of those beside them.
 */
export function heardAmong(text: string, names: { kind: PartKind; says: string }[]): Part[] {
  // Without the words that every street and every school has: "88 đường Nguyễn Trãi" is "88 nguyen trai".
  const all = letters(text).filter((w) => !KIND.test(w));
  const best = (kind: PartKind): (Part & { at: number }) | null => {
    const found = names
      .filter((n) => n.kind === kind)
      .map((n) => {
        const words = letters(n.says);
        const digits = words.filter((w) => /^\d/.test(w));
        // A number may stand anywhere, "25 alley 118" as well as "alley 118, number 25".
        if (kind === "number") return { ...n, size: digits.every((d) => all.includes(d)) ? digits.length : 0, at: all.indexOf(digits[0]) };
        // "Quán Hủ Tiếu Cô Ba": what a shop sells belongs to its name.
        const name = words.filter((w) => !KIND.test(w));
        const at = runs(all, name);
        return { ...n, size: at < 0 ? 0 : name.length, at };
      })
      .filter((n) => n.size > 0)
      .sort((a, b) => b.size - a.size);
    // Two of them in one sentence: then the words do not tell which is meant.
    return !found.length || (found[1] && found[1].size === found[0].size && found[1].says !== found[0].says) ? null : { kind, says: found[0].says, at: found[0].at };
  };
  const street = best("street");
  const near = best("near");
  let number = best("number");
  // "90 Nguyen Trai": a number that is not among the ones around here is still the number that was said.
  if (street && !number && street.at > 0 && /^\d{1,4}[a-z]?$/.test(all[street.at - 1])) number = { kind: "number", says: all[street.at - 1], at: street.at - 1 };
  return [street, number ?? near].flatMap((p) => (p ? [{ kind: p.kind, says: p.says }] : []));
}
