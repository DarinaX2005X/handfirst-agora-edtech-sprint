import type { FactId } from "../types";
import { numbersVi } from "./numbers";
import { VI_KNOWN } from "./vi.known";
import { inner, Line, single, split, unstutter, words, type Tok } from "./text";

/*
 * Vietnamese arrives in four shapes: with every tone mark, with wrong ones ("không thờ nữa", "chảy mấu"),
 * without any ("khong tho nua") and as chat shorthand ("ko tho dc"). The rules are written in real
 * Vietnamese. A word of a rule meets a word of the caller when
 *   - it is the same word,
 *   - the caller writes without marks and the letters are the same,
 *   - the caller's word has other marks and is no word of its own, so it can only be a mistake,
 *   - it is one of the mistakes that recognition is known to make (CONFUSED).
 */

export const strip = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").normalize("NFC");

/** Everyday words. They mean themselves and are never read as a misspelt other word. */
const KNOWN = new Set(VI_KNOWN.split(/\s+/).filter(Boolean));

/** Mistakes of recognition and of the hand that make another real word. */
const CONFUSED: Record<string, string> = {
  thở: "thờ thớ thợ thỡ", máu: "mấu mẩu màu mậu mầu", ngất: "ngắt ngấc ngắc ngác", giật: "dật giặt giựt rật", xỉu: "sỉu xỉủ xìu", sốc: "sốt xốc sóc", tỉnh: "tĩnh", gãy: "gẫy gảy gãi", suyễn: "suyển suyến",
  quỵ: "quị quy", đuối: "đuổi đúi", nước: "nướt nướng", bỏng: "bổng", phỏng: "phổng", hóc: "hốc hoc", đứt: "đức", dị: "vị di", choáng: "choán", sưng: "xưng", rết: "rếch", ngừng: "ngưng", ngưng: "ngừng", dây: "giây",
};
for (const list of Object.values(CONFUSED)) for (const w of list.split(" ")) KNOWN.add(w);

/** Chat shorthand and the words of the regions. */
const SHORT: Record<string, string> = {
  ko: "không", k: "không", hok: "không", hông: "không", hổng: "không", hỏng: "không", hem: "không", kg: "không", kh: "không", khg: "không", kô: "không", nỏ: "không", hong: "không", khum: "không",
  dc: "được", đc: "được", đuoc: "được", dk: "được", r: "rồi", ròi: "rồi", rùi: "rồi", gòi: "rồi", z: "vậy", rứa: "vậy", dậy_: "vậy", vầy: "vậy", bme: "bố mẹ", ng: "người", ngừi: "người", vk: "vợ", ck: "chồng", e: "em", a: "anh", c: "chị",
  j: "gì", bn: "bạn", sđt: "số điện thoại", sdt: "số điện thoại", đt: "điện thoại", dt: "điện thoại", qtroi: "quá trời", lun: "luôn", chừ: "giờ", bh: "bây giờ", bgio: "bây giờ", eng: "anh", tui: "tôi", tau: "tôi", choa: "tôi",
  ổng: "ông", bả: "bà", ảnh: "anh", vô: "vào", zô: "vào", zo: "vào", nhìu: "nhiều", vs: "với", bv: "bệnh viện", cc: "chung cư", thiệt: "thật", bịnh: "bệnh", mồm: "miệng", oke: "ok", okie: "ok", okay: "ok", okê: "ok", mún: "muốn", bik: "biết", bít: "biết", bit: "biết",
  tới: "đến", nhen: "nha", nghen: "nha", nhé: "nha", nhớ_: "nha", hen_: "nha", ak: "à", ah: "à", uh: "ừ", uhm: "ừ", ừm: "ừ", mệ: "bà", mạ: "mẹ", má: "mẹ", bầm: "mẹ", tía: "bố", ngộp: "ngạt", té: "ngã", rớt: "rơi", lầu: "tầng", heo: "heo", kêu_: "gọi", dọt: "chạy", cúp: "tắt", bựa: "bữa", lẹ: "nhanh", mau_: "nhanh",
};
/** Without marks these are ambiguous, so the shorthand only counts when the rest of the text has none either. */
const SHORT_BARE: Record<string, string> = { te: "té", ma: "mà", oi: "ơi", u: "ừ" };

/** Words that are right without a mark. In a text with marks they mean themselves. */
const BARE = new Set("ba ma ta ca la da ra xa tay hai hay hoa nam nay ngay mai may sai sau dau con cho cha em anh tim tin xe che me toi mau nhau cau lau thau bay cay say an in on van than tan can lan ban khi chi thi nhi gi di ly to tu cu thu ho lo no so co mo bo do vo kho nho cao dao bao sao rao vao bong phong hong long trong xong dong sung chung cung hung dung tung xuong nghe che khe ve te ke oi roi moi noi ngoi hoi tai cai thai dai sai lai hen den ben quen ten tien lien nghien hoai xoay may tuong thuong duong dang mang sang hang khang nang nhanh canh xanh lanh cam nam lam tam ham gan ga gas xi quanh ngang cua mua chua tua thua xua bia kia chia lia thue hue thoi doi troi choi hot hoc sac cap tap bi mi vi ti si nga pha gia qua hoa khoa toa".split(" "));

const LETTERS = /^\p{L}+$/u;

/**
 * Every spelling gets one sign of its own: "thở" is stored as "tho:c". Without marks it is "tho:?", as a
 * misspelling that is no word "tho:!". So a word of a rule is one short piece: tho:[c?!].
 */
const SIGNS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ123456789";
const signs = new Map<string, Map<string, string>>();
function signOf(word: string, base: string): string {
  if (word === base) return "0";
  let of = signs.get(base);
  if (!of) signs.set(base, (of = new Map()));
  let sign = of.get(word);
  if (!sign) of.set(word, (sign = SIGNS[of.size % SIGNS.length]));
  return sign;
}

function store(k: Tok, word: string, toned: boolean): Tok {
  if (!LETTERS.test(word)) return { ...k, t: word, word };
  const base = strip(word);
  const open = word === base && (!toned || !BARE.has(word));
  const sign = open ? "?" : word === base || KNOWN.has(word) ? signOf(word, base) : "!";
  return { ...k, t: `${base}:${sign}`, word, open };
}

export function lineVi(raw: string, asked: FactId | null): Line {
  const list = numbersVi(split(raw), asked);
  const letters = list.filter((k) => LETTERS.test(k.t));
  const marked = letters.filter((k) => k.t !== strip(k.t)).length;
  const toned = letters.length > 0 && marked / letters.length > 0.3;
  const out: Tok[] = [];
  list.forEach((k, i) => {
    const next = list[i + 1]?.t ?? "";
    const before = strip(list[i - 1]?.t ?? "");
    const digit = /^\d/;
    let w = k.t;
    if (/^h[oô]ng$/.test(w) && /^(xuong|ben|vung|gay|trong|co|nghen|hoc)$/.test(before)) w = w === "hông" ? "hông" : "họng";
    else if (w === "t" && digit.test(list[i - 1]?.t ?? "")) w = "tuổi";
    else if (w === "p" && digit.test(next)) w = "phường";
    else if (w === "q" && digit.test(next)) w = "quận";
    else if ((w === "k" || w === "a" || w === "c" || w === "e") && (k.glued || digit.test(next) || (k.cap && /^(toa|khu|block|lo|nha|lop)$/.test(before)))) w = k.t;
    else if (w === "tới" && /(nay|sang|chieu|toi)$/.test(before)) w = "tới";
    else if (w === "má" && /^(ke|ap|hai|go)$/.test(before)) w = "má";
    else if (w === "lẹ" && next === "lẹ") w = "nhanh";
    else if (w in SHORT) w = SHORT[w];
    else if (!toned && w in SHORT_BARE && !(w === "ma" && before === "") && !(w === "te" && next === "bao")) w = SHORT_BARE[w];
    if (w === "té") w = "ngã";
    for (const x of w.split(" ")) out.push(store(k, x, toned));
  });
  return new Line(raw.normalize("NFC"), unstutter(out));
}

/* ------------------------------------------------------------- the rules */

const PART: Record<string, string> = {
  not: "không|chưa|chẳng|chả|đâu có|không có|không hề|không còn|chưa thấy",
  adv: "rất|quá|lắm|đang|vẫn|còn|vẫn còn|cũng|đã|vừa|mới|bị|tự nhiên|tự dưng|hơi|hết|luôn|cứ|đều|thì|là|nó|ông|bà|ba|anh|chị|cô|ấy|tôi|em|con|lại|được|hoàn toàn|cả|mà|rồi|nữa|giờ|bây giờ|thật|ghê|dữ|này|kìa|kia|đó|nè|ạ|à|á|nha|luôn luôn|mẹ|bố|người",
  kin: "ông|bà|ba|mẹ|bố|cha|chồng|vợ|anh|chị|chú|bác|dì|cậu|mợ|nó|bé|bạn|người|cụ|cô|thằng|đứa|khách|nạn nhân|thím|nhỏ|cháu|em|con|sếp|thầy|dượng|mình|con em|em bé|cu|nhóc",
  body: "đầu|tay|chân|cổ|lưng|bụng|ngực|mặt|miệng|mũi|tai|hông|vai|gối|đùi|xương|ngón|ngón tay|da|mắt cá|xương sườn|sườn|cẳng|cẳng chân|bàn chân|bàn tay|cánh tay|khuỷu|hàm|răng|đầu gối|cổ tay|cổ chân|trán|gáy|mắt|họng|xương đùi|xương hông|vùng kín|mông",
  lot: "nhiều|quá trời|quá chừng|đầm đìa|xối xả|bê bết|tùm lum|khắp|lênh láng|lai láng|thành tia|phun|ào ào|ồ ạt|quá nhiều|ghê|ghê lắm|kinh khủng|khủng khiếp|ướt|đẫm|be bét|thành vũng|mãi|hoài|không cầm|không ngừng|không dứt|dữ|dữ lắm|ròng ròng|xịt|tuôn|từng đợt|như suối|cả vũng",
};

const met = new Map<string, string>();
function meet(word: string): string {
  let out = met.get(word);
  if (!out) {
    const by = new Map<string, string>([[strip(word), `${signOf(word, strip(word))}?!`]]);
    for (const w of CONFUSED[word]?.split(" ") ?? []) by.set(strip(w), (by.get(strip(w)) ?? "") + signOf(w, strip(w)));
    const list = [...by].map(([base, sign]) => `${base}:[${sign}]`);
    met.set(word, (out = list.length > 1 ? `(?:${list.join("|")})` : list[0]));
  }
  return out;
}

const made = new Map<string, RegExp>();
/** A pattern in real Vietnamese becomes one that also meets the words without marks and with wrong ones. */
export function v(source: string, end: "" | "before" | "after" = ""): RegExp {
  const key = end + source;
  let re = made.get(key);
  if (!re) {
    let s = source;
    for (let k = 0; k < 4 && /\{[a-z]+\}/.test(s); k++) s = s.replace(/\{([a-z]+)\}/g, (all, n: string) => (n in PART ? `(?:${PART[n]})` : all));
    s = single(s).replace(/\\[a-zA-Z]|\(\?<[a-z]+>|\[[^\]]*\]|\p{L}+/gu, (x) => (/^[\\([]/.test(x) ? x : meet(x)));
    re = !end ? words(s) : new RegExp(end === "before" ? `(?<= )(?:${inner(s)}) ?$` : `^ (?:${inner(s)})(?:(?= |$)|(?<= ))`);
    made.set(key, re);
  }
  re.lastIndex = 0;
  return re;
}

/** Whether these words stand directly in front of token i. */
export function before(line: Line, i: number, source: string): boolean {
  return v(source, "before").test(` ${line.words(Math.max(0, i - 7), i)}`);
}
/** Whether these words begin at token j. */
export function after(line: Line, j: number, source: string): boolean {
  return v(source, "after").test(` ${line.words(j, Math.min(line.toks.length, j + 8))} `);
}
/** Whether the words from i to j contain this. */
export function inside(line: Line, i: number, j: number, source: string): boolean {
  return v(source).test(` ${line.words(i, j)} `);
}
