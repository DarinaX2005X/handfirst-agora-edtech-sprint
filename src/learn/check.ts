// Finds every sentence inside a piece of content and says what is wrong with it.
// The tests run it over all of src/learn and src/sim/truth.

import { SOURCES, isOurs, placeOf, type Cite } from "./sources";

type Found = { readonly path: string; readonly value: Record<string, unknown> };

const isText = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && ("en" in v || "vi" in v);

/** All objects that carry words, wherever they are. */
export function sentences(value: unknown, path = ""): Found[] {
  if (isText(value)) return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => sentences(v, `${path}[${idOf(v) ?? i}]`));
  if (typeof value === "object" && value !== null)
    return Object.entries(value).flatMap(([k, v]) => sentences(v, path ? `${path}.${k}` : k));
  return [];
}

const idOf = (v: unknown): string | undefined =>
  typeof v === "object" && v !== null && "id" in v && typeof v.id === "string" ? v.id : undefined;

const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;

/** Problems with the words and the sources of one piece of content. Empty means clean. */
export function problems(value: unknown): string[] {
  const out: string[] = [];
  for (const { path, value: t } of sentences(value)) {
    for (const lang of ["en", "vi"] as const) {
      const s = t[lang];
      if (typeof s !== "string" || s.trim() === "") out.push(`${path}: no words in "${lang}"`);
      else {
        if (s !== s.trim() || /\s{2,}/.test(s)) out.push(`${path}: stray spaces in "${lang}"`);
        if (/[–—]/.test(s)) out.push(`${path}: a dash in "${lang}"`);
        if (/\p{Extended_Pictographic}/u.test(s)) out.push(`${path}: a picture sign in "${lang}"`);
      }
    }
    if (typeof t.vi === "string" && t.vi.length > 25 && !VIETNAMESE.test(t.vi)) out.push(`${path}: "vi" is not Vietnamese`);
    if (typeof t.vi === "string" && t.vi === t.en && t.vi.length > 25) out.push(`${path}: "vi" repeats "en"`);
    if ("by" in t) out.push(...citeProblems(path, t.by));
  }
  return out;
}

export function citeProblems(path: string, by: unknown): string[] {
  if (!Array.isArray(by) || by.length === 0) return [`${path}: no source`];
  return by.flatMap((c: Cite) => {
    const id = String(c).split("@", 1)[0];
    if (!(id in SOURCES)) return [`${path}: unknown source "${c}"`];
    if (isOurs(c) && !placeOf(c)) return [`${path}: "ours" has to say why`];
    return [];
  });
}

/** True when at least one source is somebody other than us. */
export const standsOnOthers = (by: readonly Cite[]): boolean => by.some((c) => !isOurs(c));
