import type { Check, Question } from "../types";

/**
 * A sentence as the rules see it: small words separated by single spaces, contractions opened, numbers
 * as digits, stuttering removed. Every word remembers where it stood, so that whatever is found can be
 * shown to the learner in the words that were really said.
 */

export const isCheck = (q: Question | null | undefined): q is Check => q === "confirm" || q === "pregnant" || q === "power" || q === "safe" || q === "cough";

export interface Tok {
  /** The word the rules match. */
  t: string;
  /** Where it stood in the original text. */
  from: number;
  to: number;
  /** Written with a capital in the original. */
  cap: boolean;
  /** Stood directly at the word before, without a space: M6, 45/12, 17t. */
  glued: boolean;
  /** Vietnamese: the word that is meant, with its marks. `t` is then a short form of it. */
  word?: string;
  /** Vietnamese: written without marks, so it may be several words. */
  open?: boolean;
}

export interface Found {
  /** First and last token, the last one not included. */
  i: number;
  j: number;
  m: RegExpExecArray;
}

export class Line {
  readonly norm: string;
  private starts: number[] = [];
  constructor(
    readonly raw: string,
    readonly toks: Tok[],
  ) {
    let s = " ";
    for (const k of toks) {
      this.starts.push(s.length);
      s += k.t + " ";
    }
    this.norm = s;
  }

  /** The token that begins at or contains this place of the norm string. */
  private index(at: number): number {
    let a = 0;
    let b = this.starts.length;
    while (a < b) {
      const mid = (a + b) >> 1;
      if (this.starts[mid] <= at) a = mid + 1;
      else b = mid;
    }
    return Math.max(0, a - 1);
  }

  all(re: RegExp): Found[] {
    const out: Found[] = [];
    re.lastIndex = 0;
    for (let m = re.exec(this.norm); m; m = re.exec(this.norm)) {
      if (!m[0].trim()) {
        re.lastIndex++;
        continue;
      }
      out.push({ i: this.index(m.index), j: this.index(m.index + m[0].length - 1) + 1, m });
      // Words may belong to two findings: go on right behind the first word of this one.
      re.lastIndex = m.index + 1;
      const next = this.norm.indexOf(" ", re.lastIndex);
      if (next < 0) break;
      re.lastIndex = next;
    }
    return out;
  }

  /** Tokens under a part of the norm string. */
  span(from: number, to: number): [number, number] {
    return [this.index(from), this.index(to - 1) + 1];
  }

  has(re: RegExp): boolean {
    re.lastIndex = 0;
    return re.test(this.norm);
  }

  /** The original words from token i up to token j. */
  quote(i: number, j: number): string {
    if (j <= i || !this.toks[i]) return "";
    return this.raw.slice(this.toks[i].from, this.toks[Math.min(j, this.toks.length) - 1].to).trim();
  }

  words(i: number, j: number): string {
    return this.toks.slice(i, j).map((k) => k.t).join(" ");
  }
}

/** Letters, digits and the marks between sentences, everything else falls away. */
export function split(raw: string): Tok[] {
  const text = raw.normalize("NFC");
  const out: Tok[] = [];
  const re = /[\p{L}\p{M}]+(?:['’`´][\p{L}\p{M}]+)*|\d+|[.!?;,\n]/gu;
  let end = -1;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const w = m[0];
    const glued = m.index === end || (m.index === end + 1 && /[/\-.,:]/.test(text[end] ?? "") && /\d/.test(w[0]));
    // A comma is no border: "Nguyễn Trãi Street, in front of the pharmacy" is one place, and speech has none.
    if (w === ",") continue;
    if (/[.!?;\n]/.test(w)) {
      // 3.5 and 45,12 stay together, a sign between sentences becomes a border.
      const inside = /\d/.test(text[m.index - 1] ?? "") && /\d/.test(text[m.index + 1] ?? "");
      if (!inside && out.length && out[out.length - 1].t !== "|") {
        out.push({ t: "|", from: m.index, to: m.index + 1, cap: false, glued: false });
      }
      continue;
    }
    end = m.index + w.length;
    out.push({
      t: w.toLowerCase().replace(/[’`´]/g, "'"),
      from: m.index,
      to: end,
      cap: /^\p{Lu}/u.test(w),
      glued,
    });
  }
  return out;
}

/** "he is he is he is not" becomes "he is not". Digits stay, because 0 9 0 9 is a number. */
export function unstutter(toks: Tok[]): Tok[] {
  let list = toks;
  for (let again = true; again; ) {
    again = false;
    for (let n = 6; n >= 1 && !again; n--) {
      for (let i = 0; i + 2 * n <= list.length; i++) {
        let same = true;
        let digits = true;
        for (let k = 0; k < n && same; k++) {
          same = list[i + k].t === list[i + n + k].t && list[i + k].t !== "|";
          if (!/^\d+$/.test(list[i + k].t)) digits = false;
        }
        if (same && !digits) {
          list = [...list.slice(0, i), ...list.slice(i + n)];
          again = true;
          break;
        }
      }
    }
  }
  return list;
}

/** Edit distance with swapped neighbours, stopped as soon as it is larger than `max`. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2] + 1);
      row.push(d);
      best = Math.min(best, d);
    }
    if (best > max) return max + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}

/**
 * In "(?:a |b |a b )*" the words "a b" can be read in two ways, and twenty of them in a million ways:
 * one unlucky sentence would freeze the page. So every repetition is brought into a form in which each
 * word fits only once: named parts are laid open, doubles and combinations of others are taken out.
 */
export function single(source: string): string {
  return source.replace(/\(\?:((?:[^()]|\(\?:[^()]*\))*)\)([*+])/g, (all, body: string, sign: string) => {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i <= body.length; i++) {
      // The bar in "[^ |]" separates nothing.
      if (body[i] === "[") i = body.indexOf("]", i);
      if (body[i] === "(") depth++;
      else if (body[i] === ")") depth--;
      else if ((body[i] === "|" && !depth) || i === body.length) {
        parts.push(body.slice(start, i));
        start = i + 1;
      }
    }
    const list: string[] = [];
    for (const p of parts) {
      // Only repetitions of whole words with a space behind them can be laid open.
      if (!p.endsWith(" ")) return all;
      const groups = p.match(/\(\?:[^()]*\)/g) ?? [];
      if (groups.length === 1 && /^\(\?:[^()]*\)[^()?*+]*$/.test(p)) {
        const inside = groups[0].slice(3, -1).split(/\|(?![^[\]]*\])/);
        for (const w of inside) list.push(w + p.slice(groups[0].length));
      } else if (groups.length) return all;
      else list.push(p);
    }
    const whole = new Set(list.map((x) => x.trim()));
    const splits = (words: string[], from: number, first: boolean): boolean =>
      from === words.length ? !first : words.some((_, k) => k >= from && !(from === 0 && k === words.length - 1) && whole.has(words.slice(from, k + 1).join(" ")) && splits(words, k + 1, false));
    const kept = [...whole].filter((w) => !w.includes(" ") || !splits(w.split(" "), 0, true));
    return `(?:${kept.map((w) => `${w} `).join("|")})${sign}`;
  });
}

/** The inside of a pattern: named parts filled in, ^ and $ for the whole sentence, ~3 for a gap of up to three words. */
export function inner(source: string, parts: Record<string, string> = {}): string {
  let s = source;
  for (let k = 0; k < 4 && s.includes("{"); k++) {
    s = s.replace(/\{([a-z]+)\}/g, (all, name: string) => (name in parts ? `(?:${parts[name]})` : all));
  }
  s = single(s);
  s = s.replace(/(?<!\[)\^ /g, "(?<=^ )").replace(/\$/g, "(?= $)");
  return s.replace(/ ?~(\d) ?/g, (_, n: string) => ` (?:[^ |]+ ){0,${n}}`);
}

/** Whole words only: the norm string has a space on both sides of every word. */
export function words(source: string, parts: Record<string, string> = {}): RegExp {
  return new RegExp(`(?<= )(?:${inner(source, parts)})(?:(?= )|(?<= ))`, "dg");
}

/* ------------------------------------------------------- collecting marks */

/** One finding inside a sentence. Later ones usually win over earlier ones. */
export interface Mark<V> {
  value: V;
  i: number;
  j: number;
  /** Found by a word that means this and nothing else. */
  strong: boolean;
}
