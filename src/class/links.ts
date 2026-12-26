import type { Lang } from "@/words";
import type { Joined } from "./mine";

/** English pages stand at the plain address, Vietnamese ones at the same address under /vi. */
export const at = (lang: Lang, path: string) => (lang === "vi" ? `/vi${path}` : path);

/**
 * The trainer's page with the key in its address: only for the trainer to keep. The key stands behind the #,
 * so a browser never sends it to any server.
 */
export const keyPath = (lang: Lang, key: string) => at(lang, `/trainers/class#key-${key}`);
export const keyIn = (hash: string) => /^#key-([A-Za-z0-9_-]{22})$/.exec(hash)?.[1] ?? null;
/**
 * The same page on a device that knows the key already. This is what stands in the address bar, because a
 * trainer shows this very screen to a whole room, and a browser prints it on paper.
 */
export const leadPath = (lang: Lang, id: string) => at(lang, `/trainers/class#at-${id}`);
export const idIn = (hash: string) => /^#at-([a-z0-9]+)$/.exec(hash)?.[1] ?? null;
export const doorPath = (lang: Lang, code: string) => at(lang, `/class/${code}`);
export const familyPath = (lang: Lang, invitation: string) => at(lang, `/together/${invitation}`);
/**
 * The own page in a class, for another device of the same person. This holds a key. It is only ever drawn as
 * a square on the own screen, and never written into anything that leaves the device.
 */
export const minePath = (lang: Lang, token: string) => at(lang, `/class/me#me-${token.replace(".", "")}`);
/** Place and key, 22 signs each. */
export const tokenIn = (hash: string) => {
  const both = hash.replace(/^#me-/, "");
  return `${both.slice(0, 22)}.${both.slice(22)}`;
};

/**
 * The way home for somebody who is inside. It names the place and lets nobody in: this device finds the own
 * key by itself, and any other one asks for the link or the code. So it may stand in a calendar.
 */
export const homeOf = (lang: Lang, g: Pick<Joined, "kind" | "place">) => at(lang, `/${g.kind === "family" ? "together" : "class"}/at-${g.place}`);
export const placeIn = (code: string) => /^at-([A-Za-z0-9_-]{22})$/.exec(code)?.[1] ?? null;

/** The code as it stands on the board, in two halves. */
export const halves = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;
/** What somebody types from the board, without spaces and in capitals. */
export const typed = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
