import type { Lang } from "@/words";
import type { Joined } from "./mine";

/** English pages stand at the plain address, Vietnamese ones at the same address under /vi. */
export const at = (lang: Lang, path: string) => (lang === "vi" ? `/vi${path}` : path);

/**
 * The trainer's page. The key stands behind the #, so a browser never sends it to any server. A word goes
 * before it, because other parts of the site look for a place on the page with this name.
 */
export const leadPath = (lang: Lang, key: string) => at(lang, `/trainers/class#key-${key}`);
export const keyIn = (hash: string) => hash.replace(/^#(key-)?/, "");
export const doorPath = (lang: Lang, code: string) => at(lang, `/class/${code}`);
export const familyPath = (lang: Lang, invitation: string) => at(lang, `/together/${invitation}`);
/** The own page in a class, for another device of the same person. */
export const minePath = (lang: Lang, token: string) => at(lang, `/class/me#me-${token.replace(".", "")}`);
/** Place and key, 22 signs each. */
export const tokenIn = (hash: string) => {
  const both = hash.replace(/^#me-/, "");
  return `${both.slice(0, 22)}.${both.slice(22)}`;
};

/** The page of a class or a family for somebody who is in it. */
export const homeOf = (lang: Lang, g: Pick<Joined, "kind" | "door" | "token">) =>
  g.door === "me" ? minePath(lang, g.token) : g.kind === "family" ? familyPath(lang, g.door) : doorPath(lang, g.door);

/** The code as it stands on the board, in two halves. */
export const halves = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;
/** What somebody types from the board, without spaces and in capitals. */
export const typed = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
