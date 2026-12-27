import type { PartKind } from "./address";
import type { Form } from "./lines";
import type { Choice, Situation, Truth } from "./situations";
import type { ActId, Body, Check, FactId, FactValues, ProblemId, Text } from "./types";

/**
 * What one can answer to a question: four of one kind, one of which is true. Four streets, four house numbers,
 * four ages, four ways to breathe. Nothing in the words gives the true one away, one has to look at the scene.
 */

/** What is asked right now. A screen may lay out four numbers in another way than four sentences. */
export type Topic = PartKind | Exclude<FactId, "place"> | Check | "doing" | "wait" | "somewhere" | "find-out" | "face" | "since" | "illness" | "now" | "aed";

/** What a button means, so that nobody has to guess it from its words. */
export interface Means {
  facts?: { [F in FactId]?: FactValues[F] };
  acts?: ActId[];
  body?: Partial<Body>;
  /** One half of the address: "Nguyễn Trãi Street", "86", "Hủ Tiếu Cô Ba". */
  street?: Text | string;
  number?: Text | string;
  near?: Text | string;
  /** The half of the address that was read back wrong. */
  amiss?: "street" | "number" | "all";
}

export type Random = () => number;
export const shuffled = <T,>(list: readonly T[], random: Random): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const t = (en: string, vi: string): Text => ({ en, vi });
/** A button with its meaning. Which of them is true follows from the scene. */
export interface Answer {
  text: Text;
  means: Means;
}
const a = (en: string, vi: string, facts?: Means["facts"], acts?: ActId[], body?: Means["body"]): Answer => ({ text: t(en, vi), means: { ...(facts && { facts }), ...(acts && { acts }), ...(body && { body }) } });

const AWAKE = {
  yes: a("{He} is awake and answers me", "Còn tỉnh, hỏi là trả lời", { awake: "yes" }),
  dazed: a("{He} answers, but it makes no sense", "Có trả lời mà nói lung tung", { awake: "dazed" }),
  moans: a("{He} only moans when I touch {him}", "Lay thì chỉ rên lên thôi", { awake: "dazed" }),
  no: a("{He} does not react to anything", "Lay hay gọi đều nằm im", { awake: "no" }),
};
const BREATHING = {
  normal: a("{His} chest rises and falls evenly", "Ngực lên xuống đều đặn", { breathing: "normal" }),
  hard: a("{He} breathes fast and fights for air", "Thở gấp, hụt hơi liên tục", { breathing: "hard" }),
  odd: a("{He} gasps once and then lies still", "Hớp một hơi rồi lại nằm im", { breathing: "odd" }),
  none: a("{His} chest does not move at all", "Ngực không nhúc nhích gì hết", { breathing: "none" }),
};
const COUGH = {
  none: a("Not a sound comes out", "Không ra được tiếng nào", { breathing: "hard" }, ["no"], { cough: "none" }),
  weak: a("Only a weak cough, hardly heard", "Chỉ ho yếu xìu, khó nghe", undefined, undefined, { cough: "weak" }),
  strong: a("{He} coughs loudly", "Còn ho to được", undefined, ["yes"], { cough: "strong" }),
  speaks: a("{He} can say a few words", "Còn nói được vài chữ", undefined, ["yes"], { cough: "strong" }),
};
const BLOOD: Record<"none" | "nose" | "graze" | "heavy", Answer> = {
  none: a("No blood anywhere", "Không chảy máu ở đâu", { bleeding: "none" }),
  nose: a("A little, out of the nose", "Một chút, ở mũi", { bleeding: "some" }),
  graze: a("A little, a graze on the elbow", "Một chút, trầy ở khuỷu tay", { bleeding: "some" }),
  heavy: a("A lot, it pours out of the leg", "Nhiều lắm, máu ở chân tuôn ra", { bleeding: "heavy" }),
};
const DANGER = {
  traffic: a("Cars drive right past us", "Xe chạy sát bên tụi tôi", { danger: ["traffic"] }),
  fire: a("Something is burning beside us", "Có lửa cháy ngay bên cạnh", { danger: ["fire"] }),
  electricity: a("A torn wire lies on the ground", "Có dây điện đứt nằm dưới đất", { danger: ["electricity"] }),
  none: a("Nothing, it is safe here", "Không có gì, ở đây an toàn", { danger: [] }),
};
const PHONE = [
  a("The number I am calling from", "Số tôi đang gọi đây", { phone: "this" }),
  a("My office number", "Số ở chỗ làm của tôi"),
  a("The number of a friend", "Số của một người bạn"),
  a("My old number from last year", "Số cũ năm ngoái của tôi"),
];
const HAPPENED: Partial<Record<ProblemId, Answer>> = {
  collapse: a("{He} suddenly collapsed", "Tự nhiên ngã quỵ xuống", { happened: ["collapse"] }),
  choking: a("{He} is choking on food", "Bị mắc nghẹn đồ ăn", { happened: ["choking"] }),
  seizure: a("{He} is having a seizure", "Đang lên cơn co giật", { happened: ["seizure"] }),
  "chest-pain": a("{He} has strong pain in the chest", "Đang đau ngực dữ lắm", { happened: ["chest-pain"] }),
  stroke: a("One side of {his} face hangs down", "Miệng bị méo xệ một bên", { happened: ["stroke"] }),
  allergy: a("{His} face swells up after a sting", "Bị ong chích, mặt sưng lên", { happened: ["allergy"] }),
  traffic: a("Two motorbikes have crashed", "Hai xe máy vừa tông nhau", { happened: ["traffic"] }),
  burn: a("{He} has burned {himself} with oil", "Bị phỏng dầu nóng", { happened: ["burn"] }),
};
/** What could be taken for each other in the same scene is never offered side by side. */
const ALIKE: ProblemId[][] = [["collapse", "seizure", "chest-pain", "stroke"], ["choking", "allergy"]];
const PEOPLE = [a("One person", "Một người", { people: 1 }), a("Two people", "Hai người", { people: 2 }), a("Three people", "Ba người", { people: 3 }), a("Four people", "Bốn người", { people: 4 }), a("Five people", "Năm người", { people: 5 })];

const CHECKS: Record<"power" | "safe" | "pregnant", { true: Answer; not: Answer[] }> = {
  power: {
    true: a("The main switch is off now", "Cúp cầu dao tổng rồi", { danger: [] }, ["yes"]),
    not: [a("I still look for the switch", "Tôi còn đang kiếm cầu dao", undefined, ["no"]), a("The lamp is still burning", "Đèn vẫn còn sáng", undefined, ["no"]), a("Somebody is on the way to it", "Có người đang chạy đi cúp", undefined, ["no"])],
  },
  safe: {
    true: a("All cars have stopped now", "Xe cộ dừng lại hết rồi", { danger: [] }, ["yes"]),
    not: [a("They still drive past us", "Xe vẫn còn chạy ngang", undefined, ["no"]), a("Only one lane stands still", "Mới dừng được một bên", undefined, ["no"]), a("I wave, and nobody stops", "Tôi vẫy mà chưa ai dừng", undefined, ["no"])],
  },
  pregnant: {
    true: a("My arms reach around {him}", "Tôi vòng tay ôm tới", undefined, ["no"], { pregnant: false, large: false }),
    not: [a("{He} is far along in pregnancy", "Đang có bầu lớn", undefined, ["yes"], { pregnant: true }), a("{He} is too big to reach around", "Người to quá, ôm không tới", undefined, ["yes"], { large: true }), a("{He} sits in a wheelchair", "Đang ngồi xe lăn", undefined, ["yes"], { wheelchair: true })],
  },
};
export const DOING: Answer[] = [
  a("I am doing it right now", "Tôi đang làm đây", undefined, ["doing"]),
  a("Please say that once more", "Nói lại giùm tôi lần nữa", undefined, ["repeat"]),
  a("I am afraid to hurt {him}", "Tôi sợ làm đau người ta", undefined, ["afraid"]),
  a("My arms are getting tired", "Tay tôi mỏi quá rồi", undefined, ["tired"]),
];
export const WAIT: Answer[] = [
  a("Nothing has changed so far", "Chưa có gì thay đổi", undefined, ["ok"]),
  a("How long will they need?", "Bao lâu nữa xe mới tới?", undefined, ["how-long"]),
  a("Can I give {him} some water?", "Cho uống nước được không?", undefined, ["ask-drink"]),
  a("Can we carry {him} inside?", "Khiêng vô nhà được không?", undefined, ["ask-move"]),
];
const FACE = [
  a("One side of the mouth and one arm sink", "Một bên miệng với một tay xệ xuống", undefined, ["ok"]),
  a("{He} smiles evenly, both arms stay up", "Cười đều, hai tay giơ được cả", undefined, ["ok"]),
  a("{He} smiles evenly, but cannot stand", "Cười đều, mà đứng không nổi", undefined, ["ok"]),
  a("{He} cannot smile, both arms stay up", "Không cười được, hai tay vẫn giơ", undefined, ["ok"]),
];
const SINCE = [a("Half an hour ago", "Nửa tiếng trước"), a("Yesterday evening", "Tối hôm qua"), a("Early this morning", "Sáng sớm nay"), a("Some days ago", "Mấy ngày trước")].map((x): Answer => ({ ...x, means: { acts: ["ok"] } }));
const ILLNESS = [
  a("No illness that I know of", "Tôi không nghe nói có bệnh gì", undefined, ["ok"]),
  a("High blood pressure, with pills", "Cao huyết áp, có uống thuốc", undefined, ["ok"]),
  a("Diabetes, with injections", "Tiểu đường, có chích thuốc", undefined, ["ok"]),
  a("A weak heart, for some years", "Yếu tim, mấy năm nay rồi", undefined, ["ok"]),
];
const NOW = [
  a("Nothing has changed since then", "Vẫn y như hồi nãy", undefined, ["ok"]),
  a("{He} is better than before", "Đỡ hơn hồi nãy rồi", undefined, ["got-better"]),
  a("{He} is worse than before", "Nặng hơn hồi nãy", undefined, ["got-worse"]),
  a("{He} has fallen asleep", "Ngủ mất rồi, kêu không dậy", undefined, ["passed-out"]),
];
const AED = [
  a("Somebody runs to look for one", "Có người chạy đi kiếm rồi", undefined, ["aed-coming"]),
  a("There is none anywhere near", "Gần đây không có cái nào", undefined, ["no-aed"]),
  a("I have not seen one here", "Tôi chưa thấy cái nào ở đây", undefined, ["ok"]),
  a("I am alone, nobody can go", "Có mình tôi, không ai đi được", undefined, ["alone"]),
];
/** The question of a line that is about no fact on the notes. */
export const QUESTION_OF: Record<string, Topic> = { "stroke.1": "face", "ask.last-well": "since", "ask.illness": "illness", "self.illness": "illness", "ask.changed": "now", "self.changed": "now", "heart.aed": "aed", "end.wait": "wait", "self.wait": "wait", "people.helper": "wait", "still.there": "now", "still.there.2": "now" };
/** A free call: nobody but the caller knows the place, so the buttons only say how one finds out. */
const SOMEWHERE: Answer[] = [a("At home", "Ở nhà"), a("At work", "Ở chỗ làm"), a("Out in the street", "Ở ngoài đường"), a("In a shop", "Trong cửa hàng")];
const FIND_OUT: Answer[] = [
  a("I look for a sign", "Để tôi kiếm bảng hiệu"),
  a("I ask somebody here", "Để tôi hỏi người ở đây"),
  a("I open the map", "Để tôi mở bản đồ"),
  a("I read an old letter", "Để tôi coi lại lá thư"),
].map((x) => ({ ...x, means: { acts: ["dont-know"] } }));
const ANY_AGE: Answer[] = [
  { text: t("A baby", "Em bé dưới một tuổi"), means: { facts: { age: { years: null, group: "baby" } } } },
  { text: t("A child", "Trẻ em"), means: { facts: { age: { years: null, group: "child" } } } },
  { text: t("A grown-up", "Người lớn"), means: { facts: { age: { years: null, group: "adult" } } } },
  { text: t("An old person", "Người già"), means: { facts: { age: { years: null, group: "old" } } } },
];

const YET = t("I do not know yet", "Tôi chưa biết");
const YET_ANSWER: Answer = { text: YET, means: { acts: ["dont-know"] } };
const LOOK_AGAIN: Answer = { text: t("I look at the sign once more", "Để tôi nhìn bảng lại lần nữa"), means: { acts: ["hold-on"] } };

/** What a situation gives to the four answers. The first of each list of `Situation.asks` is the true one. */
export type Asks = Partial<Record<Topic, readonly Answer[]>>;

export interface Asked {
  topic: Topic;
  situation: Situation | null;
  truth: Truth | null;
  form: Form;
  /** Which half of the address on the notes is wrong. */
  amiss: Means["amiss"] | null;
  /** The caller cannot see it from where he stands, and has not looked yet. */
  hidden: boolean;
  /** Something has got worse, or better, and nobody has told it. */
  worse?: boolean;
  better?: boolean;
  random: Random;
}

const pick = <T,>(list: readonly T[], n: number, random: Random) => shuffled(list, random).slice(0, n);

/** Years that nobody could take for each other when looking at the person. */
function ages(truth: Truth["age"], about: boolean, random: Random): Answer[] {
  const right = truth.years ?? 40;
  const say = (n: number): Answer => ({ text: about ? t(`About ${n} years old`, `Khoảng ${n} tuổi`) : t(`${n} years old`, `${n} tuổi`), means: { facts: { age: { years: n, group: n < 1 ? "baby" : n < 13 ? "child" : n < 18 ? "teen" : n < 65 ? "adult" : "old" } } } });
  const far = right < 18 ? [3, 6, 9, 12, 15, 17].filter((n) => Math.abs(n - right) >= 3) : [8, 19, 28, 37, 46, 55, 64, 73, 82, 91].filter((n) => Math.abs(n - right) >= 11);
  // Strangers are guessed in round numbers.
  const near = about ? [10, 20, 30, 40, 50, 60, 70, 80].filter((n) => Math.abs(n - right) >= 14) : far;
  return [say(right), ...pick(near, 3, random).map(say)];
}

function states(x: Asked): readonly Answer[] {
  const { topic, truth, random } = x;
  switch (topic) {
    case "awake": return truth ? first(Object.values(AWAKE), AWAKE[truth.awake]) : Object.values(AWAKE);
    case "breathing": return truth ? first(Object.values(BREATHING), BREATHING[truth.breathing === "yes" ? "normal" : truth.breathing]) : Object.values(BREATHING);
    case "cough": return truth ? first(Object.values(COUGH), truth.breathing === "normal" ? COUGH.strong : COUGH.none) : Object.values(COUGH);
    case "bleeding": return truth ? first(Object.values(BLOOD), truth.bleeding === "none" ? BLOOD.none : truth.bleeding === "heavy" ? BLOOD.heavy : BLOOD.graze) : Object.values(BLOOD);
    case "danger": return truth ? first(Object.values(DANGER), DANGER[(truth.danger.find((d) => d in DANGER) as keyof typeof DANGER) ?? "none"]) : Object.values(DANGER);
    case "phone": return PHONE;
    case "people": return truth ? first(PEOPLE, PEOPLE[Math.min(5, truth.people) - 1]) : PEOPLE.slice(0, 4);
    case "age": return truth ? ages(truth.age, !!x.situation?.stranger, random) : ANY_AGE;
    case "happened": {
      const is = truth?.happened.find((p) => HAPPENED[p]);
      if (!is) return pick(Object.values(HAPPENED), 4, random);
      const alike = ALIKE.find((l) => l.includes(is)) ?? [];
      return [HAPPENED[is]!, ...pick(Object.entries(HAPPENED).filter(([p]) => p !== is && !alike.includes(p as ProblemId) && !truth!.happened.includes(p as ProblemId)).map(([, v]) => v), 3, random)];
    }
    // As long as nobody has done anything about it, it is as dangerous as before.
    case "power": case "safe": return x.hidden ? [CHECKS[topic].not[0], CHECKS[topic].true, ...CHECKS[topic].not.slice(1)] : [CHECKS[topic].true, ...CHECKS[topic].not];
    case "pregnant": return [CHECKS[topic].true, ...CHECKS[topic].not];
    case "doing": return DOING;
    case "wait": return WAIT;
    case "somewhere": return SOMEWHERE;
    case "find-out": return FIND_OUT;
    case "face": return FACE;
    case "since": return SINCE;
    case "illness": return ILLNESS;
    case "now": return x.worse ? first(NOW, NOW[2]) : x.better ? first(NOW, NOW[1]) : NOW;
    case "aed": return AED;
    default: return [];
  }
}
const first = (list: readonly Answer[], right: Answer) => [right, ...list.filter((l) => l !== right)];

/** All answers are true as far as anybody can tell: the call of the learner's own, and how the work goes. */
const NO_WRONG: Topic[] = ["doing", "wait", "somewhere", "find-out", "illness", "aed"];
/** What can be found out by looking closer, asking or trying. Where one stands can simply be read: there all four answers are streets, or numbers. */
const TO_LOOK_FOR: Topic[] = ["awake", "breathing", "age", "people", "bleeding", "danger", "cough", "pregnant"];

const HE: Record<Form, [he: string, him: string, his: string, himself: string]> = {
  m: ["He", "him", "his", "himself"], f: ["She", "her", "her", "herself"],
  // In a call of the learner's own nobody knows who it is.
  n: ["The person", "the person", "the", "the skin"],
};
const worded = (text: Text, form: Form): Text => {
  const [he, him, his, himself] = HE[form];
  const en = text.en.replace("{He}", he).replace("{His}", his[0].toUpperCase() + his.slice(1)).replace("{himself}", himself).replace("{him}", him).replace("{his}", his);
  return { en, vi: text.vi };
};

/** "Is it right?" Three ways to be wrong would be too many: the street, or what stands on it. */
function confirm(x: Asked): readonly Answer[] {
  const { address } = x.situation ?? {};
  const detail = address && !address.number && address.near ? t("No, it is another place there", "Không, khúc đó chỗ khác") : t("No, the number is another one", "Không, số nhà khác rồi");
  const yes = a("Yes, that is right", "Đúng rồi, chỗ đó", undefined, ["yes"]);
  const street: Answer = { text: t("No, the street is another one", "Không, tên đường khác rồi"), means: { acts: ["no"], amiss: "street" } };
  const number: Answer = { text: detail, means: { acts: ["no"], amiss: "number" } };
  const right = x.amiss === "number" ? number : x.amiss ? street : yes;
  return [right, ...[yes, street, number].filter((l) => l !== right), LOOK_AGAIN];
}

/** The four answers to one question, in a new order each time. */
export function answersTo(x: Asked): Choice[] {
  const { topic, situation, form, random } = x;
  const list = topic === "confirm" ? confirm(x) : (situation?.asks?.[topic] ?? states(x));
  if (!list.length) return [];
  const checked = !!x.truth && !NO_WRONG.includes(topic);
  const [right, ...wrong] = list;
  let four: readonly Answer[];
  if (topic === "confirm" || !checked) four = list.slice(0, 4);
  // What cannot be seen from here cannot be known: then the honest answer is the right one.
  else if (x.hidden && topic !== "safe" && topic !== "power") four = [YET_ANSWER, ...pick(list, 3, random)];
  // Now and then it stands there as well where one could know it, so that nobody learns to press it blindly.
  else if (TO_LOOK_FOR.includes(topic) && random() < 0.3) four = [right, YET_ANSWER, ...pick(wrong, 2, random)];
  else four = [right, ...pick(wrong, 3, random)];
  const seen = worded(right.text, form);
  return shuffled(four, random).map((l): Choice => {
    const good = !checked || l === right || l === YET_ANSWER || l === LOOK_AGAIN;
    return {
      text: worded(l.text, form),
      worth: good ? "good" : "bad",
      why: good ? t("", "") : t(`What there was to see: ${seen.en}.`, `Điều nhìn thấy được là: ${seen.vi}.`),
      means: l.means,
    };
  });
}
