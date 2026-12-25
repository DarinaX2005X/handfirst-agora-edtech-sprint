// From raw text to clean tokens: lower case, contractions opened, digits, repeated beginnings removed.

import type { Lang } from "@/shared/types";
import { numbersEn, numbersVi } from "./numbers";
import { syllable } from "./sound";

import { ASKED, BREAK } from "./border";

export interface Tokens {
  readonly words: readonly string[];
  /** Vietnamese typed without any marks. */
  readonly bare: boolean;
}

const EN_OPEN: Readonly<Record<string, string>> = {
  "can't": "can not", cannot: "can not", cant: "can not", "won't": "will not", wont: "will not", "ain't": "is not", aint: "is not",
  dont: "do not", doesnt: "does not", didnt: "did not", isnt: "is not", wasnt: "was not", arent: "are not", hasnt: "has not",
  havent: "have not", couldnt: "could not", wouldnt: "would not", shouldnt: "should not", werent: "were not",
  im: "i am", ive: "i have", hes: "he is", shes: "she is", theyre: "they are", theres: "there is", thats: "that is", whats: "what is",
  wheres: "where is", hows: "how is", whos: "who is", its: "it is", youre: "you are", weve: "we have", ill: "i will",
  gonna: "going to", wanna: "want to", gotta: "got to", dunno: "do not know", lemme: "let me", gimme: "give me", kinda: "kind of", sorta: "sort of",
  "let's": "let us", lets: "let us", u: "you", ur: "your", r: "are", pls: "please", plz: "please", ppl: "people", cuz: "because", cos: "because",
  cn: "can", thx: "thanks", ty: "thanks", idk: "i do not know", ok: "okay", k: "okay", asap: "quickly", abt: "about", nd: "and", mins: "minutes", min: "minutes",
  yrs: "years", yr: "year", yo: "years old", "y/o": "years old", km: "kilometre", kms: "kilometre", kilometer: "kilometre", kilometers: "kilometre", kilometres: "kilometre",
  metre: "metre", meters: "metre", meter: "metre", metres: "metre", mum: "mother", mom: "mother", mam: "mother", mummy: "mother", mommy: "mother",
  dad: "father", daddy: "father", papa: "father", grandma: "grandmother", granny: "grandmother", nan: "grandmother", nana: "grandmother",
  grandpa: "grandfather", grandad: "grandfather", granddad: "grandfather",
  harbor: "harbour", grey: "gray", colour: "color", centre: "center", tyre: "tire", kerb: "curb", mustn: "must not",
};
const EN_ENDS: readonly [RegExp, string][] = [
  [/n't$/, " not"], [/'re$/, " are"], [/'m$/, " am"], [/'ve$/, " have"], [/'ll$/, " will"], [/'d$/, " would"],
];
const EN_IS = new Set(["he", "she", "it", "there", "that", "what", "where", "who", "how", "here", "one", "someone", "somebody", "nobody", "everyone"]);
const EN_FILL = new Set(["um", "uh", "uhm", "erm", "er", "hmm", "mm", "ah", "eh", "well", "basically", "literally", "please", "kindly", "actually-", "uhh", "umm"]);

const VI_OPEN: Readonly<Record<string, string>> = {
  ko: "không", k: "không", kg: "không", hok: "không", hong: "hông", kh: "không", khg: "không", hk: "không", hem: "không",
  dc: "được", đc: "được", đk: "được", dk: "được", r: "rồi", rùi: "rồi", ng: "người", ngta: "người ta", bv: "bệnh viện", bs: "bác sĩ", mng: "mọi người",
  j: "gì", gi: "gì", z: "vậy", v: "vậy", vs: "với", bn: "bao nhiêu", lm: "làm", mk: "mình", m: "mình", a: "anh", e: "em", c: "chị", nc: "nước",
  bít: "biết", bik: "biết", biet: "biết", t: "tôi", ntn: "như thế nào", sdt: "số điện thoại", đt: "điện thoại", dt: "điện thoại", ql: "quốc lộ", tp: "thành phố", sg: "sài gòn", ok: "ok", oke: "ok", okê: "ok", okay: "ok",
  tuyen: "tuyến", "115": "115", nhìu: "nhiều", wá: "quá", wa: "quá", qa: "quá", lun: "luôn", thui: "thôi", đag: "đang", dag: "đang", bj: "bị", zô: "vô", dzô: "vô", cap: "cấp",
};
const VI_FILL = new Set(["ờ", "ừm", "ờm", "ưm", "ơ", "á", "ý", "ấy-", "nhé", "nhá", "nghen", "nghe-", "hen", "ha", "nè", "nha", "ạ", "ơi-", "dạ-", "thì-", "là-", "kiểu"]);
/** Things that are counted: a small number word before one of these is a number. */
const VI_COUNTED = new Set(["người", "nguoi", "tuổi", "tuoi", "phút", "phut", "giây", "giay", "tiếng", "giờ", "tháng", "cái", "lần", "nạn", "ca", "đứa", "ông", "bà", "anh", "chị", "mẹ", "vợ", "bạn", "cây", "mét", "hôm"]);

export function clean(text: string, lang: Lang): Tokens {
  const raw = text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/(\d)[.,](\d)/g, "$1·$2") // decimals stay whole for a moment
    .replace(/([!?])\1+/g, "$1")
    .replace(/\?/g, ` ${ASKED} ${BREAK} `)
    .replace(/[.!;:\n…]+/g, ` ${BREAK} `)
    .replace(/[,()"“”]+/g, ` ${BREAK} `)
    .replace(/[–—]/g, ` ${BREAK} `)
    .replace(/[^\p{L}\p{N}'·¶¿\- ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((t) => (t.includes("·") ? decimal(t, lang) : [t]));
  const words = lang === "en" ? english(raw) : vietnamese(raw);
  const letters = words.filter((w) => /\p{L}/u.test(w));
  const bare = lang === "vi" && letters.length > 0 && raw.filter((w) => syllable(w).marked).length <= raw.length * 0.08;
  return { words: tidy(repeats(words)), bare };
}

/** "11.8420" becomes 11 point 8420, the way it is also said aloud. */
function decimal(token: string, lang: Lang): string[] {
  const [a, b] = token.split("·");
  if (!a || !b) return [token.replace("·", "")];
  return [a, lang === "en" ? "point" : "phẩy", b];
}

function english(raw: readonly string[]): string[] {
  const opened: string[] = [];
  for (const token of raw) {
    let t = token.replace(/^'+|'+$/g, "").replace(/^-+|-+$/g, "");
    if (!t) continue;
    if (Object.hasOwn(EN_OPEN, t)) {
      opened.push(...EN_OPEN[t]!.split(" "));
      continue;
    }
    let done = false;
    for (const [end, to] of EN_ENDS) {
      if (end.test(t)) {
        opened.push(...(t.replace(end, "") + to).split(" ").filter(Boolean));
        done = true;
        break;
      }
    }
    if (done) continue;
    if (t.endsWith("'s")) {
      const stem = t.slice(0, -2);
      const open = Object.hasOwn(EN_OPEN, stem) ? EN_OPEN[stem]!.split(" ") : [stem];
      opened.push(...open, EN_IS.has(stem) ? "is" : "'s");
      continue;
    }
    t = t.replace(/'/g, "");
    const digits = /^(\d+)(st|nd|rd|th|km|k|yo|ish|m|min|mins|yrs?|s)$/.exec(t);
    if (digits) {
      opened.push(digits[1]!);
      const unit = digits[2]!;
      if (unit === "km" || unit === "k") opened.push("kilometre");
      else if (unit === "yo" || unit.startsWith("yr")) opened.push("years", "old");
      else if (unit.startsWith("min")) opened.push("minutes");
      else if (unit === "s") opened.push("~decade");
      continue;
    }
    const glued = /^(km|line|l|m|ql|r|platform|road|exit)(\d+)$/.exec(t);
    if (glued) {
      opened.push(glued[1] === "km" ? "kilometre" : glued[1]!, glued[2]!);
      continue;
    }
    if (t.includes("-") && !/^\w+-\w+$/.test(t)) {
      opened.push(...t.split("-").filter(Boolean));
      continue;
    }
    opened.push(t);
  }
  const numbered = numbersEn(opened).flatMap((t) => (t.includes("-") ? t.split("-").filter(Boolean) : [t]));
  // "sixty-something" and "year-old" were still whole while numbers were read.
  return numbersEn(numbered).filter((t) => !EN_FILL.has(t));
}

function vietnamese(raw: readonly string[]): string[] {
  const opened: string[] = [];
  for (const token of raw) {
    const t = token.replace(/^['-]+|['-]+$/g, "");
    if (!t) continue;
    const glued = /^(km|ql|t|tuyến|l)(\d+)$/.exec(t);
    if (glued) {
      opened.push(...(glued[1] === "ql" ? ["quốc", "lộ"] : [glued[1] === "t" || glued[1] === "l" ? "tuyến" : glued[1]!]), glued[2]!);
      continue;
    }
    const digits = /^(\d+)(t|p|ph|km|m|h|g)$/.exec(t);
    if (digits) {
      const unit = digits[2]!;
      opened.push(digits[1]!, unit === "t" ? "tuổi" : unit === "km" ? "km" : unit === "m" ? "mét" : unit === "h" || unit === "g" ? "giờ" : "phút");
      continue;
    }
    if (Object.hasOwn(VI_OPEN, t)) opened.push(...VI_OPEN[t]!.split(" "));
    else if (t.includes("-")) opened.push(...t.split("-").filter(Boolean));
    else opened.push(t);
  }
  return numbersVi(opened, VI_COUNTED).filter((t) => !VI_FILL.has(t));
}

const KEEP_TWICE = new Set(["không", "khong", "no", "not", "yes", BREAK, ASKED]);

/** "he's he's he's not he's not breathing" says one thing once. */
function repeats(words: readonly string[]): string[] {
  let list = [...words];
  for (let changed = true; changed; ) {
    changed = false;
    for (let n = 1; n <= 4 && !changed; n += 1) {
      for (let i = 0; i + 2 * n <= list.length; i += 1) {
        let same = true;
        let numbers = false;
        for (let k = 0; k < n && same; k += 1) {
          if (list[i + k] !== list[i + n + k]) same = false;
          if (/^\d+$/.test(list[i + k]!)) numbers = true;
        }
        if (!same || numbers || (n === 1 && KEEP_TWICE.has(list[i]!))) continue;
        list = [...list.slice(0, i), ...list.slice(i + n)];
        changed = true;
        break;
      }
    }
  }
  return list;
}

function tidy(words: readonly string[]): string[] {
  const out: string[] = [];
  for (const w of words) {
    if (w === BREAK && (out.length === 0 || out[out.length - 1] === BREAK)) continue;
    out.push(w);
  }
  while (out[out.length - 1] === BREAK) out.pop();
  return out;
}
