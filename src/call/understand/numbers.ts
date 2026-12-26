import type { Tok } from "./text";
import type { FactId } from "../types";

/** Number words become digits here, for both languages. Runs of single digits stay apart: 0 9 1 2. */

const EN: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

function join(list: Tok[], i: number, j: number, value: number | string): Tok {
  return { t: String(value), from: list[i].from, to: list[j - 1].to, cap: false, glued: list[i].glued };
}

export function numbersEn(list: Tok[], asked: FactId | null): Tok[] {
  const out: Tok[] = [];
  const digit = (k: number) => list[k] && (/^\d+$/.test(list[k].t) || (list[k].t in EN && EN[list[k].t] < 10));
  for (let i = 0; i < list.length; ) {
    const w = list[i].t;
    const zero = /^(oh|o)$/.test(list[i + 1]?.t ?? "");
    if ((w === "double" || w === "triple") && (digit(i + 1) || zero)) {
      const d = zero ? 0 : (EN[list[i + 1].t] ?? Number(list[i + 1].t));
      if (d < 10) {
        for (let k = 0; k < (w === "double" ? 2 : 3); k++) out.push(join(list, i, i + 2, d));
        i += 2;
        continue;
      }
    }
    if ((w === "oh" || w === "o") && (digit(i - 1) || digit(i + 1)) && (digit(i - 1) || i === 0 || digit(i + 2))) {
      out.push(join(list, i, i + 1, 0));
      i++;
      continue;
    }
    const n = EN[w];
    if (n === undefined && w !== "hundred") {
      out.push(list[i++]);
      continue;
    }
    if (w === "one") {
      // "this one", "no one", "one is hurt": only a number next to numbers or as an answer.
      const near = digit(i + 1) || (digit(i - 1) && out.length > 0) || list[i + 1]?.t === "hundred";
      const answer = (asked === "people" || asked === "phone" || asked === "age") && !["this", "that", "no", "the"].includes(list[i - 1]?.t);
      if (!near && !answer) {
        out.push(list[i++]);
        continue;
      }
    }
    let j = i + 1;
    let v = n ?? 100;
    if (n >= 20 && list[j] && EN[list[j].t] >= 1 && EN[list[j].t] <= 9) v += EN[list[j++].t];
    if (list[j]?.t === "hundred" && v < 10) {
      v *= 100;
      j++;
      const k = list[j]?.t === "and" ? j + 1 : j;
      const more = list[k] && EN[list[k].t];
      if (more !== undefined && more > 0) {
        v += more;
        j = k + 1;
        if (more >= 20 && list[j] && EN[list[j].t] >= 1 && EN[list[j].t] <= 9) v += EN[list[j++].t];
      }
    }
    out.push(join(list, i, j, v));
    i = j;
  }
  return out;
}

const VI: Record<string, number> = {
  một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, nhăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9,
  mot: 1, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9,
};
const TEN = new Set(["mươi", "muoi", "chục", "chuc"]);
const TEEN = new Set(["mười", "muoi"]);
const ZERO = new Set(["không", "khong", "ko", "linh", "lẻ"]);
/** What is counted: a single number word in front of these is a number. */
const COUNTED = new Set(
  "tuổi tuoi người nguoi ng đứa dua tháng thang giờ gio phút phut lần lan nạn nan anh chị chi cô bà ông bé be em mẹ con chiếc xe nhà tầng lầu cái viên vien thằng bạn chú bác cháu công học ngày hôm".split(" "),
);
const KIN = new Set("chú cô anh chị bác cậu dì mợ thím út ông bà thằng con em tư ngã nga chu co chi bac".split(" "));

export function numbersVi(list: Tok[], asked: FactId | null): Tok[] {
  const out: Tok[] = [];
  const is = (k: number) => {
    const w = list[k]?.t;
    return w !== undefined && (w in VI || TEEN.has(w) || TEN.has(w));
  };
  const short = list.length <= 7 && (asked === "people" || asked === "age" || asked === "phone");
  for (let i = 0; i < list.length; ) {
    // A run of single digits, as a phone number is read out. "Không" is a zero only here.
    let k = i;
    while (k < list.length && (list[k].t in VI || ZERO.has(list[k].t) || /^\d{1,4}$/.test(list[k].t))) k++;
    const spoken = list.slice(i, k).filter((x) => !/^\d+$/.test(x.t)).length;
    if (k - i >= 5 && spoken >= 3) {
      for (; i < k; i++) {
        const w = list[i].t;
        out.push(join(list, i, i + 1, /^\d+$/.test(w) ? w : ZERO.has(w) ? 0 : VI[w]));
      }
      continue;
    }
    if (!is(i)) {
      out.push(list[i++]);
      continue;
    }
    const w = list[i].t;
    const before = list[i - 1]?.t;
    const teen = TEEN.has(w);
    let j = i + 1;
    let v = teen ? 10 : VI[w];
    let sure = teen;
    if (teen) {
      if (list[j] && list[j].t in VI && !(list[j].t === "ba" && KIN.has(list[j + 1]?.t))) v += VI[list[j++].t];
    } else if (list[j] && TEN.has(list[j].t)) {
      v *= 10;
      j++;
      sure = true;
      if (list[j] && list[j].t in VI && list[j].t !== "nam" && !(list[j].t === "năm" && list[j + 1]?.t === "nay")) v += VI[list[j++].t];
    } else if (list[j]?.t === "trăm" || list[j]?.t === "tram") {
      v *= 100;
      j++;
      sure = true;
      if (list[j] && (list[j].t === "linh" || list[j].t === "lẻ")) j++;
      if (list[j] && list[j].t in VI) {
        const d = VI[list[j].t];
        if (list[j + 1] && TEN.has(list[j + 1].t)) {
          v += d * 10;
          j += 2;
          if (list[j] && list[j].t in VI) v += VI[list[j++].t];
        } else {
          v += d;
          j++;
        }
      }
    } else if (v >= 2 && ["mốt", "tư", "lăm", "nhăm"].includes(list[j]?.t)) {
      // "hai mốt" is 21, the ten is left out in quick speech.
      v = v * 10 + VI[list[j].t];
      j++;
      sure = true;
    }
    // "Chắc tầm 40" without marks is "chac tam 40": about, not eight.
    if (w === "tam" && /^\d+$/.test(list[j]?.t ?? "")) {
      out.push(list[i++]);
      continue;
    }
    // "Tám hai tuổi" is 82, "hai ba tuổi" is two or three.
    const unit = VI[list[j]?.t ?? ""];
    if (!sure && v >= 2 && unit !== undefined && unit !== v + 1 && ["tuổi", "tuoi"].includes(list[j + 1]?.t ?? "")) {
      v = v * 10 + unit;
      j++;
      sure = true;
    }
    if (!sure) {
      const next = list[j]?.t;
      // "Ba tôi 62 tuổi": in the south "ba" is the father. It is a three only when something is counted.
      if (w === "ba" && next && next !== "|" && !(COUNTED.has(next) && !KIN.has(next)) && !(next in VI) && !["mấy", "hơn", "rưỡi", "thôi"].includes(next) && asked !== "phone") {
        out.push(list[i++]);
        continue;
      }
      const counted = COUNTED.has(next ?? "") && !(["ba", "bà"].includes(w) && ["em", "con", "bé", "anh", "chị", "cháu", "ông", "bà"].includes(next ?? ""));
      const named = (KIN.has(before ?? "") || before === "thứ" || before === "lớp") && !["tuổi", "tuoi", "tháng", "thang"].includes(next ?? "");
      const year = w === "năm" && ["nay", "ngoái", "trước", "rồi", "sau"].includes(next ?? "");
      const row = list[i - 1] && /^\d+$/.test(out[out.length - 1]?.t ?? "") && w !== "ba";
      if (year || named || !(counted || short || row || ["số", "so", "là", "tầng", "lầu", "phòng", "lớp", "quận", "phường", "lộ", "tổ", "ấp", "khu", "cổng", "block", "tòa", "toà", "lô", "mét", "km", "hẻm", "ngõ", "ngách", "kiệt", "chòi", "đội"].includes(before ?? ""))) {
        out.push(list[i++]);
        continue;
      }
    }
    out.push(join(list, i, j, v));
    i = j;
  }
  return out;
}
