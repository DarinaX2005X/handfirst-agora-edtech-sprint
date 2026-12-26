import { at, type Lang } from "@/words/address";
import type { Joined } from "./mine";

export { at };

/**
 * Two links let a device in, and they stand behind the #, so a browser never sends them to any server. The
 * one that a trainer keeps works until a new one is made. The one for another device works once, within ten
 * minutes. The key of a device itself never stands in an address, because every browser keeps a history.
 */
const flat = (pass: string) => pass.replaceAll(".", "");
export const keptPath = (lang: Lang, pass: string) => at(lang, `/trainers/class#key-${flat(pass)}`);
export const oncePath = (lang: Lang, whose: "lead" | "me", ticket: string) => at(lang, `/${whose === "lead" ? "trainers/class" : "class/me"}#once-${ticket}`);
/** What such an address holds, as the server wants it. */
export function linkIn(hash: string): { link: string; once: boolean } | null {
  const [, how, text] = /^#(key|once)-([A-Za-z0-9_-]+)$/.exec(hash) ?? [];
  if (how === "once" && text.length === 22) return { link: text, once: true };
  if (how === "key" && text.length === 52) return { link: `${text.slice(0, 22)}.${text.slice(22, 44)}.${text.slice(44)}`, once: false };
  return null;
}
/**
 * The same page on a device that knows the key already. This is what stands in the address bar, because a
 * trainer shows this very screen to a whole room, and a browser prints it on paper.
 */
export const leadPath = (lang: Lang, id: string) => at(lang, `/trainers/class#at-${id}`);
export const idIn = (hash: string) => /^#at-([a-z0-9]+)$/.exec(hash)?.[1] ?? null;
export const doorPath = (lang: Lang, code: string) => at(lang, `/class/${code}`);
export const familyPath = (lang: Lang, invitation: string) => at(lang, `/together/${invitation}`);
/**
 * The way home for somebody who is inside. It names the place and lets nobody in: this device finds the own
 * key by itself, and any other one asks for the link or the code. So it may stand in a calendar.
 */
export const homeOf = (lang: Lang, g: Pick<Joined, "kind" | "place">) => at(lang, `/${g.kind === "family" ? "together" : "class"}/at-${g.place}`);
export const placeIn = (code: string) => /^at-([A-Za-z0-9_-]{22})$/.exec(code)?.[1] ?? null;

/** The code as it stands on the board, in two halves. */
export const halves = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;
/** The width of each letter of a code in Phudu Black, measured in the font, in parts of the size of the type. */
const WIDTHS: Record<string, number> = {
  B: 0.527, C: 0.488, D: 0.55, F: 0.422, G: 0.579, H: 0.559, J: 0.39, K: 0.536, M: 0.698, N: 0.552, P: 0.51, Q: 0.616, R: 0.535,
  T: 0.435, V: 0.549, W: 0.752, X: 0.567, Y: 0.551, Z: 0.497, 2: 0.475, 3: 0.458, 4: 0.533, 6: 0.521, 7: 0.437, 8: 0.531, 9: 0.521, " ": 0.228,
};
/** So wide a code gets on the board, so that one full of W is set smaller and one full of J larger. */
export const wide = (code: string) => [...halves(code)].reduce((sum, letter) => sum + (WIDTHS[letter] ?? 0.76), 0);
/** What somebody types from the board, without spaces and in capitals. */
export const typed = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
