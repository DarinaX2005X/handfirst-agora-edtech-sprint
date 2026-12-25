// Finds the phrases of the vocabulary in a row of tokens and picks the reading that explains
// the most of it. Phrases are data; this file knows nothing about medicine or grammar.

import type { Lang } from "@/shared/types";
import { BREAK, isBorder } from "./border";
import { isNumber } from "./numbers";
import { alike } from "./sound";

/**
 * A phrase is written as words with a little notation:
 *   `a|b`  either word        `(a)`  may be missing
 *   `~`    up to two unknown words in between
 *   `#`    any number         `#27`  this number
 */
type Part =
  | { readonly kind: "word"; readonly any: readonly string[]; readonly optional: boolean }
  | { readonly kind: "gap" }
  | { readonly kind: "number"; readonly value: number | null; readonly optional: boolean };

interface Phrase {
  readonly concept: string;
  readonly parts: readonly Part[];
  readonly weight: number;
}

export interface Hit {
  readonly concept: string;
  readonly from: number;
  readonly to: number;
  readonly score: number;
  readonly numbers: readonly number[];
}

export interface Vocabulary {
  /** Meaning id to the phrases that carry it. */
  readonly concepts: Readonly<Record<string, readonly string[]>>;
  /** Everyday words that must never be taken for a mishearing of something else. */
  readonly common: string;
}

const LEAST: Readonly<Record<Lang, number>> = { en: 0.78, vi: 0.8 };

export class Lexicon {
  private readonly byFirst = new Map<string, Phrase[]>();
  private readonly numberFirst: Phrase[] = [];
  private readonly words = new Set<string>();
  private readonly byLength = new Map<number, string[]>();
  private readonly common: Set<string>;
  private readonly cache = new Map<string, ReadonlyMap<string, number>>();
  readonly size: number;

  constructor(readonly lang: Lang, vocabulary: Vocabulary, extra: Readonly<Record<string, readonly string[]>> = {}) {
    this.common = new Set(vocabulary.common.split(/\s+/).filter(Boolean));
    let size = 0;
    for (const table of [vocabulary.concepts, extra]) {
      for (const [concept, phrases] of Object.entries(table)) {
        for (const text of phrases) {
          this.add(concept, text);
          size += 1;
        }
      }
    }
    this.size = size;
    for (const w of this.words) {
      const list = this.byLength.get(w.length);
      if (list) list.push(w);
      else this.byLength.set(w.length, [w]);
    }
  }

  private add(concept: string, text: string): void {
    const parts: Part[] = [];
    for (const piece of text.trim().split(/\s+/)) {
      const optional = piece.startsWith("(") && piece.endsWith(")");
      const body = optional ? piece.slice(1, -1) : piece;
      if (body === "~") parts.push({ kind: "gap" });
      else if (body.startsWith("#")) parts.push({ kind: "number", value: body.length > 1 ? Number(body.slice(1)) : null, optional });
      else {
        const any = body.split("|");
        for (const w of any) this.words.add(w);
        parts.push({ kind: "word", any, optional });
      }
    }
    const phrase: Phrase = { concept, parts, weight: parts.filter((p) => p.kind !== "gap").length };
    // A phrase can begin with any of its leading optional parts.
    for (const part of parts) {
      if (part.kind === "gap") break;
      if (part.kind === "number") {
        if (!this.numberFirst.includes(phrase)) this.numberFirst.push(phrase);
      } else {
        for (const w of part.any) {
          const list = this.byFirst.get(w) ?? [];
          if (!list.includes(phrase)) list.push(phrase);
          this.byFirst.set(w, list);
        }
      }
      if (!part.optional) break;
    }
  }

  /** Vocabulary words that this token may stand for, with how alike they sound. */
  private readings(token: string, bare: boolean): ReadonlyMap<string, number> {
    const key = bare ? `~${token}` : token;
    const known = this.cache.get(key);
    if (known) return known;
    const found = new Map<string, number>();
    if (this.words.has(token)) found.set(token, 1);
    const strict = this.lang === "en" && (found.size > 0 || this.common.has(token));
    if (!strict && !isBorder(token) && !isNumber(token)) {
      const reach = this.lang === "en" ? 3 : 2;
      for (let n = Math.max(1, token.length - reach); n <= token.length + reach; n += 1) {
        for (const w of this.byLength.get(n) ?? []) {
          if (w === token) continue;
          const s = alike(this.lang, token, w, bare);
          if (s >= LEAST[this.lang]) found.set(w, s);
        }
      }
    }
    if (this.cache.size > 4000) this.cache.clear();
    this.cache.set(key, found);
    return found;
  }

  hits(words: readonly string[], bare: boolean): Hit[] {
    const readings = words.map((w) => this.readings(w, bare));
    const best = new Map<string, Hit>();
    const keep = (hit: Hit): void => {
      const key = `${hit.concept}:${hit.from}:${hit.to}`;
      const old = best.get(key);
      if (!old || old.score < hit.score) best.set(key, hit);
    };
    for (let i = 0; i < words.length; i += 1) {
      const tried = new Set<Phrase>();
      const start = (phrase: Phrase): void => {
        if (tried.has(phrase)) return;
        tried.add(phrase);
        this.walk(phrase, 0, i, i, 0, 0, [], words, readings, keep);
      };
      for (const w of readings[i]!.keys()) for (const phrase of this.byFirst.get(w) ?? []) start(phrase);
      if (isNumber(words[i])) for (const phrase of this.numberFirst) start(phrase);
    }
    return [...best.values()];
  }

  private walk(
    phrase: Phrase, p: number, from: number, at: number, sum: number, count: number, numbers: readonly number[],
    words: readonly string[], readings: readonly ReadonlyMap<string, number>[], keep: (hit: Hit) => void,
  ): void {
    if (p === phrase.parts.length) {
      if (count === 0) return;
      const mean = sum / count;
      // One unclear short word is weak evidence, several words that fit each other are strong.
      const least = this.lang === "en" ? (count === 1 ? 0.84 : 0.88) : count === 1 ? 0.86 : count === 2 ? 0.87 : 0.88;
      if (mean < least) return;
      keep({ concept: phrase.concept, from, to: at, score: mean, numbers });
      return;
    }
    const part = phrase.parts[p]!;
    if (part.kind === "gap") {
      for (let skip = 0; skip <= 2 && at + skip < words.length; skip += 1) {
        if (skip > 0 && words[at + skip - 1] === BREAK) break;
        this.walk(phrase, p + 1, from, at + skip, sum, count, numbers, words, readings, keep);
      }
      return;
    }
    if (part.optional) this.walk(phrase, p + 1, from, at, sum, count, numbers, words, readings, keep);
    if (at >= words.length) return;
    if (part.kind === "number") {
      const w = words[at]!;
      if (!isNumber(w) || (part.value !== null && Number(w) !== part.value)) return;
      this.walk(phrase, p + 1, from, at + 1, sum + 1, count + 1, [...numbers, Number(w)], words, readings, keep);
      return;
    }
    let s = 0;
    for (const w of part.any) s = Math.max(s, readings[at]!.get(w) ?? 0);
    if (s > 0) this.walk(phrase, p + 1, from, at + 1, sum + s, count + 1, numbers, words, readings, keep);
  }

  /** The set of phrases without overlap that explains the sentence best, in order. */
  best(words: readonly string[], bare: boolean): Hit[] {
    const all = this.hits(words, bare);
    const byEnd = new Map<number, Hit[]>();
    for (const h of all) {
      const list = byEnd.get(h.to);
      if (list) list.push(h);
      else byEnd.set(h.to, [h]);
    }
    const value = new Float64Array(words.length + 1);
    const back: (Hit | null)[] = new Array<Hit | null>(words.length + 1).fill(null);
    for (let i = 1; i <= words.length; i += 1) {
      value[i] = value[i - 1]!;
      for (const h of byEnd.get(i) ?? []) {
        const length = h.to - h.from;
        // Longer phrases win over the same words read one by one.
        const v = value[h.from]! + length * h.score ** 3 + 0.35 * (length - 1) + 0.02;
        if (v > value[i]! + 1e-9) {
          value[i] = v;
          back[i] = h;
        }
      }
    }
    const out: Hit[] = [];
    for (let i = words.length; i > 0; ) {
      const h = back[i];
      if (h) {
        out.push(h);
        i = h.from;
      } else i -= 1;
    }
    return out.reverse();
  }
}
