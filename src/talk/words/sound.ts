// How alike two words sound. Speech recognition writes a real word that sounds like the one
// that was said, so spelling alone is a poor guide.

import type { Lang } from "@/shared/types";

/** A rough phonetic spelling of an English word, one sign for one sound. */
export function soundEn(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  const rules: readonly [RegExp, string][] = [
    [/^(kn|gn|pn)/, "n"], [/^wr/, "r"], [/^ps/, "s"], [/^wh/, "w"], [/mb$/, "m"],
    [/tion|sion|cian/g, "Sn"], [/ture/g, "Cr"], [/tch/g, "C"], [/sch/g, "sk"], [/ch/g, "C"], [/sh/g, "S"],
    [/ph/g, "f"], [/gh(?=[aeiou])/g, "g"], [/gh/g, ""], [/th/g, "0"], [/ck/g, "k"], [/qu/g, "kw"], [/x/g, "ks"],
    [/c(?=[eiy])/g, "s"], [/c/g, "k"], [/q/g, "k"], [/z/g, "s"], [/dge/g, "J"], [/g(?=[eiy])/g, "J"], [/j/g, "J"],
    [/ee|ea|ie|ei|ey$|y$/g, "i"], [/oo|ou|ow|ew|ue/g, "u"], [/ai|ay/g, "e"], [/oa/g, "o"], [/au|aw/g, "o"],
    [/([a-zA-Z0])\1+/g, "$1"], [/e$/, ""], [/es$/, "s"], [/ed$/, "d"], [/y/g, "i"],
  ];
  for (const [from, to] of rules) w = w.replace(from, to);
  return w;
}

const VOWELS = "aeiou";
const NEAR: readonly string[] = ["bp", "dt", "gk", "vf", "sS", "0s", "0t", "0d", "0f", "CS", "JC", "JS", "rl", "mn", "wv", "vb", "nl", "JS"];

function soundCost(a: string, b: string): number {
  if (a === b) return 0;
  if (VOWELS.includes(a) && VOWELS.includes(b)) return 0.35;
  for (const pair of NEAR) if (pair.includes(a) && pair.includes(b)) return 0.45;
  return 1;
}

function distance(a: string, b: string, cost: (x: string, y: string) => number, gap: (x: string) => number): number {
  const prev = new Float64Array(b.length + 1);
  const next = new Float64Array(b.length + 1);
  for (let j = 1; j <= b.length; j += 1) prev[j] = prev[j - 1]! + gap(b[j - 1]!);
  for (let i = 1; i <= a.length; i += 1) {
    next[0] = prev[0]! + gap(a[i - 1]!);
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(
        prev[j - 1]! + cost(a[i - 1]!, b[j - 1]!),
        prev[j]! + gap(a[i - 1]!),
        next[j - 1]! + gap(b[j - 1]!),
      );
    }
    prev.set(next);
  }
  return prev[b.length]!;
}

export function alikeEn(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4) return 0;
  if (Math.abs(a.length - b.length) > 3) return 0;
  const sa = soundEn(a);
  const sb = soundEn(b);
  const heard = 1 - distance(sa, sb, soundCost, (c) => (VOWELS.includes(c) ? 0.5 : 0.9)) / Math.max(sa.length, sb.length, 3);
  const spelled = 1 - distance(a, b, (x, y) => (x === y ? 0 : 1), () => 1) / Math.max(a.length, b.length);
  return Math.max(heard * 0.97, spelled * 0.96);
}

// ---------------------------------------------------------------------------
// Vietnamese: a syllable is a beginning, a rhyme and a tone.

const TONES: Readonly<Record<string, number>> = { "\u0300": 1, "\u0301": 2, "\u0309": 3, "\u0303": 4, "\u0323": 5 };
const ONSETS = ["ngh", "ng", "nh", "ch", "tr", "th", "ph", "kh", "gh", "gi", "qu", "đ", "b", "c", "d", "g", "h", "k", "l", "m", "n", "p", "q", "r", "s", "t", "v", "x"];

export interface Syllable {
  readonly onset: string;
  readonly rime: string;
  readonly tone: number;
  /** Letters only, as somebody types who has no time for marks. */
  readonly bare: string;
  readonly marked: boolean;
}

const syllables = new Map<string, Syllable>();

export function syllable(word: string): Syllable {
  const known = syllables.get(word);
  if (known) return known;
  let tone = 0;
  let letters = "";
  for (const c of word.normalize("NFD")) {
    if (c in TONES) tone = TONES[c]!;
    else letters += c;
  }
  letters = letters.normalize("NFC");
  let onset = "";
  for (const o of ONSETS) {
    if (letters.startsWith(o) && (letters.length > o.length || o.length === 1)) {
      onset = o;
      break;
    }
  }
  // "gi" before a consonant is g + i: gì, giật keeps gi.
  if (onset === "gi" && !/^gi[aeiouyăâêôơư]/.test(letters)) onset = "g";
  let rime = letters.slice(onset.length);
  if (rime === "y") rime = "i";
  const bare = strip(word);
  const s: Syllable = { onset: onset === "ngh" ? "ng" : onset === "gh" ? "g" : onset === "k" || onset === "q" ? "c" : onset, rime, tone, bare, marked: bare !== word };
  syllables.set(word, s);
  return s;
}

/** Vietnamese without tone marks and accents. */
export function strip(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
}

// Pairs that one part of the country does not tell apart, and that recognition mixes up.
const ONSET_NEAR: Readonly<Record<string, number>> = {
  "s|x": 0.05, "ch|tr": 0.05, "d|gi": 0.05, "gi|r": 0.12, "d|r": 0.12, "l|n": 0.12, "d|v": 0.12, "gi|v": 0.14,
  "nh|l": 0.2, "nh|n": 0.2, "h|qu": 0.2, "g|h": 0.25, "c|g": 0.25, "c|kh": 0.22, "t|th": 0.22, "b|p": 0.12, "b|m": 0.25, "b|v": 0.25, "ph|h": 0.25, "đ|d": 0.2, "đ|t": 0.25, "ng|": 0.2, "h|": 0.2,
};
const near = (table: Readonly<Record<string, number>>, a: string, b: string): number | undefined =>
  table[`${a}|${b}`] ?? table[`${b}|${a}`];

function rimeCost(a: string, b: string): number {
  if (a === b) return 0;
  const split = (r: string): [string, string] => {
    const m = /^(.*?)(ng|nh|ch|[cmnptiouy])?$/.exec(r)!;
    // A vowel letter at the end belongs to the vowel, but its loss is a small one.
    return [m[1] || r, m[1] ? (m[2] ?? "") : ""];
  };
  const [va, ea] = split(a);
  const [vb, eb] = split(b);
  let cost = 0;
  if (va !== vb) {
    const sa = strip(va);
    const sb = strip(vb);
    if (sa === sb) cost += 0.14;
    else if (Math.abs(sa.length - sb.length) <= 1 && (sa.startsWith(sb) || sb.startsWith(sa))) cost += 0.24;
    else return 1;
  }
  if (ea !== eb) {
    const pair = near({ "n|ng": 0.08, "c|t": 0.08, "n|nh": 0.14, "ch|t": 0.14, "ch|c": 0.16, "i|y": 0.1, "o|u": 0.1, "m|p": 0.25, "ng|nh": 0.2, "|i": 0.25, "|u": 0.25, "|n": 0.3, "|c": 0.3, "|t": 0.3, "|ng": 0.3 }, ea, eb);
    cost += pair ?? 0.5;
  }
  return cost;
}

/** `typedBare`: the whole sentence came without marks, so a missing mark says nothing. */
export function alikeVi(heard: string, meant: string, typedBare: boolean): number {
  if (heard === meant) return 1;
  const a = syllable(heard);
  const b = syllable(meant);
  if (a.bare === b.bare) {
    if (!a.marked && typedBare) return 0.97;
    if (!a.marked) return 0.86;
  }
  let cost = 0;
  if (a.onset !== b.onset) {
    const c = near(ONSET_NEAR, a.onset, b.onset);
    if (c === undefined) return 0;
    cost += c;
  }
  const r = rimeCost(typedBare ? strip(a.rime) : a.rime, typedBare ? strip(b.rime) : b.rime);
  if (r >= 1) return 0;
  cost += r;
  if (!typedBare && a.tone !== b.tone) {
    const pair = [a.tone, b.tone].sort().join("");
    // hỏi and ngã are one tone in the south, nặng is close to them in the centre.
    cost += pair === "34" ? 0.03 : pair === "45" || pair === "35" ? 0.1 : a.tone === 0 || b.tone === 0 ? 0.13 : 0.15;
  }
  return Math.max(0, 1 - cost);
}

export function alike(lang: Lang, heard: string, meant: string, typedBare: boolean): number {
  return lang === "en" ? alikeEn(heard, meant) : alikeVi(heard, meant, typedBare);
}
