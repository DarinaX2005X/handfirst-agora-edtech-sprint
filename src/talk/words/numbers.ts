// Number words to digits, in both languages, for speech without punctuation.

const EN_UNITS: Readonly<Record<string, number>> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const EN_TENS: Readonly<Record<string, number>> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  twenties: 20, thirties: 30, forties: 40, fifties: 50, sixties: 60, seventies: 70, eighties: 80, nineties: 90,
};
const VI_UNITS: Readonly<Record<string, number>> = {
  không: 0, một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, nhăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9, mười: 10,
  mot: 1, bon: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10,
};

/** Tokens in, tokens out: spelled numbers become digit tokens such as "65". */
export function numbersEn(tokens: readonly string[]): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i]!;
    const dash = t.includes("-") ? t.split("-") : null;
    if (dash && dash.length === 2 && dash[0]! in EN_TENS && dash[1]! in EN_UNITS) {
      out.push(String(EN_TENS[dash[0]!]! + EN_UNITS[dash[1]!]!));
      i += 1;
      continue;
    }
    if (t in EN_TENS) {
      const next = tokens[i + 1];
      if (next !== undefined && next in EN_UNITS && EN_UNITS[next]! > 0 && EN_UNITS[next]! < 10) {
        out.push(String(EN_TENS[t]! + EN_UNITS[next]!));
        i += 2;
      } else {
        out.push(String(EN_TENS[t]!));
        i += 1;
      }
      // "sixties" keeps a trace of being a decade, which only an age can be.
      if (t.endsWith("ies")) out.push("~decade");
      continue;
    }
    if (t in EN_UNITS) {
      out.push(String(EN_UNITS[t]!));
      i += 1;
      continue;
    }
    if (t === "oh" && /^\d+$/.test(out[out.length - 1] ?? "") && isNumberEn(tokens[i + 1])) {
      out.push("0");
      i += 1;
      continue;
    }
    if (t === "oh" && isNumberEn(tokens[i + 1]) && isNumberEn(tokens[i + 2])) {
      out.push("0");
      i += 1;
      continue;
    }
    if (t === "hundred" && /^\d+$/.test(out[out.length - 1] ?? "")) {
      out[out.length - 1] = String(Number(out[out.length - 1]) * 100);
      i += 1;
      continue;
    }
    out.push(t);
    i += 1;
  }
  return out;
}

function isNumberEn(t: string | undefined): boolean {
  return t !== undefined && (t in EN_UNITS || t in EN_TENS || t === "oh" || t === "double" || /^\d+$/.test(t));
}

const VI_TEN = new Set(["mươi", "muoi", "chục", "chuc", "mưoi", "mười"]);

/**
 * Vietnamese numbers. "không" is both zero and "not", "năm" both five and "year", "ba" both three
 * and "father", so a lone small word becomes a digit only when its neighbours are numbers too or
 * something that is counted follows.
 */
export function numbersVi(tokens: readonly string[], counted: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const unit = (t: string | undefined): number | undefined =>
    t === undefined ? undefined : Object.hasOwn(VI_UNITS, t) ? VI_UNITS[t] : undefined;
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i]!;
    const u = unit(t);
    const n = tokens[i + 1];
    if (u !== undefined && u >= 1 && u <= 9 && n !== undefined && VI_TEN.has(n)) {
      const tail = unit(tokens[i + 2]);
      if (tail !== undefined && tail >= 1 && tail <= 9 && tokens[i + 2] !== "ba" || tail === 3) {
        out.push(String(u * 10 + tail!));
        i += 3;
      } else {
        out.push(String(u * 10));
        i += 2;
        if (tokens[i] === "mấy" || tokens[i] === "may") i += 1;
      }
      continue;
    }
    if (u === 10) {
      const tail = unit(n);
      if (tail !== undefined && tail >= 1 && tail <= 9) {
        out.push(String(10 + tail));
        i += 2;
      } else {
        out.push("10");
        i += 1;
      }
      continue;
    }
    if (u !== undefined && u >= 1) {
      // Spoken short forms: "tám hai" is 82, "sáu lăm" 65, "hai lăm" 25.
      const tail = unit(n);
      const after = unit(tokens[i + 2]);
      const before = /^\d+$/.test(out[out.length - 1] ?? "");
      if (tail !== undefined && after === undefined && !before && u >= 2 && !isDigitRun(tokens, i, unit)) {
        out.push(String(u * 10 + tail));
        i += 2;
        continue;
      }
      if (tail !== undefined || before || (n !== undefined && counted.has(n)) || tokens.length === 1) {
        out.push(String(u));
        i += 1;
        continue;
      }
      if ((n === "mấy" || n === "may") && u >= 2) {
        out.push(String(u * 10));
        i += 2;
        continue;
      }
    }
    if (u === 0 && isDigitRun(tokens, i, unit)) {
      out.push("0");
      i += 1;
      continue;
    }
    out.push(t);
    i += 1;
  }
  return out;
}

function isDigitRun(tokens: readonly string[], i: number, unit: (t: string | undefined) => number | undefined): boolean {
  let from = i;
  let to = i;
  const digit = (k: number): boolean => {
    const u = unit(tokens[k]);
    return (u !== undefined && u < 10) || /^\d$/.test(tokens[k] ?? "");
  };
  while (from > 0 && digit(from - 1)) from -= 1;
  while (digit(to + 1)) to += 1;
  return to - from + 1 >= 3;
}

export const isNumber = (t: string | undefined): boolean => t !== undefined && /^\d+$/.test(t);
