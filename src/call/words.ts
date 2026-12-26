import type { Age, DangerId, FactId, FactValues, Lang, ProblemId, Text } from "./types";

/** Short words for what is known, for a list beside the talk. */

export const FACT_NAMES: Record<FactId, Text> = {
  place: { en: "The place", vi: "Địa chỉ" },
  happened: { en: "What happened", vi: "Chuyện gì xảy ra" },
  awake: { en: "Awake", vi: "Còn tỉnh không" },
  breathing: { en: "Breathing", vi: "Nhịp thở" },
  people: { en: "How many people", vi: "Mấy người bị" },
  age: { en: "Age", vi: "Tuổi" },
  bleeding: { en: "Bleeding", vi: "Chảy máu" },
  danger: { en: "Danger around", vi: "Nguy hiểm xung quanh" },
  phone: { en: "Your number", vi: "Số điện thoại" },
};

export const PROBLEM_NAMES: Record<ProblemId, Text> = {
  collapse: { en: "collapsed", vi: "ngã quỵ" },
  choking: { en: "choking", vi: "mắc nghẹn" },
  bleeding: { en: "bleeding", vi: "chảy máu" },
  stroke: { en: "signs of a stroke", vi: "dấu hiệu đột quỵ" },
  seizure: { en: "seizure", vi: "co giật" },
  burn: { en: "burn", vi: "bị phỏng" },
  "chest-pain": { en: "pain in the chest", vi: "đau ngực" },
  "breathing-trouble": { en: "hard to breathe", vi: "khó thở" },
  allergy: { en: "allergy", vi: "dị ứng" },
  drowning: { en: "nearly drowned", vi: "đuối nước" },
  electricity: { en: "electric shock", vi: "điện giật" },
  traffic: { en: "road accident", vi: "tai nạn giao thông" },
  fall: { en: "a fall", vi: "bị té" },
  injury: { en: "injury", vi: "bị thương" },
  poison: { en: "poisoning", vi: "ngộ độc" },
  "low-sugar": { en: "low blood sugar", vi: "hạ đường huyết" },
  heat: { en: "heat stroke", vi: "say nắng" },
  birth: { en: "is having a baby", vi: "đang sinh em bé" },
  unwell: { en: "feels ill", vi: "không khỏe" },
};

export const DANGER_NAMES: Record<DangerId, Text> = {
  traffic: { en: "traffic", vi: "xe cộ" },
  fire: { en: "fire", vi: "lửa" },
  electricity: { en: "electricity", vi: "điện" },
  water: { en: "water", vi: "nước" },
  gas: { en: "gas", vi: "khí gas" },
  violence: { en: "violence", vi: "có người hung hãn" },
  falling: { en: "falling things", vi: "đồ vật rơi xuống" },
};

const AWAKE: Record<FactValues["awake"], Text> = {
  yes: { en: "awake", vi: "còn tỉnh" },
  no: { en: "does not answer", vi: "gọi không trả lời" },
  dazed: { en: "confused, very drowsy", vi: "lơ mơ" },
};
const BREATHING: Record<FactValues["breathing"], Text> = {
  normal: { en: "normal", vi: "thở bình thường" },
  yes: { en: "breathes", vi: "còn thở" },
  hard: { en: "fights for air", vi: "khó thở" },
  odd: { en: "not normal, only gasps", vi: "không bình thường, chỉ ngáp cá" },
  none: { en: "does not breathe", vi: "không thở" },
};
const BLEEDING: Record<FactValues["bleeding"], Text> = {
  none: { en: "no blood", vi: "không chảy máu" },
  some: { en: "a little", vi: "chảy ít" },
  heavy: { en: "a lot of blood", vi: "chảy nhiều máu" },
};
const GROUP: Record<Age["group"], Text> = {
  baby: { en: "a baby", vi: "em bé" },
  child: { en: "a child", vi: "trẻ em" },
  teen: { en: "a teenager", vi: "thiếu niên" },
  adult: { en: "an adult", vi: "người lớn" },
  old: { en: "an old person", vi: "người lớn tuổi" },
};

const first = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);

export function shortOf<F extends FactId>(fact: F, value: FactValues[F], lang: Lang): string {
  const pick = (t: Text) => first(t[lang]);
  switch (fact) {
    case "place":
      return first((value as FactValues["place"]).says);
    case "happened":
      return first((value as ProblemId[]).map((p) => PROBLEM_NAMES[p][lang]).join(", "));
    case "awake":
      return pick(AWAKE[value as FactValues["awake"]]);
    case "breathing":
      return pick(BREATHING[value as FactValues["breathing"]]);
    case "bleeding":
      return pick(BLEEDING[value as FactValues["bleeding"]]);
    case "people":
      return value === "many" ? (lang === "vi" ? "Nhiều người" : "Many") : value === 1 ? (lang === "vi" ? "Một người" : "One person") : lang === "vi" ? `${value} người` : `${value} people`;
    case "age": {
      const a = value as Age;
      if (a.years === null) return pick(GROUP[a.group]);
      if (a.years < 1) {
        const m = Math.max(1, Math.round(a.years * 12));
        return lang === "vi" ? `${m} tháng` : `${m} month${m === 1 ? "" : "s"}`;
      }
      return lang === "vi" ? `${a.years} tuổi` : `${a.years} years`;
    }
    case "danger": {
      const list = value as DangerId[];
      return list.length ? first(list.map((d) => DANGER_NAMES[d][lang]).join(", ")) : lang === "vi" ? "An toàn" : "Safe here";
    }
    default:
      return value === "this" ? (lang === "vi" ? "Máy đang cầm trên tay" : "The phone in your hand") : String(value);
  }
}
