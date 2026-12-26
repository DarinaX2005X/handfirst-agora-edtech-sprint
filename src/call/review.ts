import type { Known, Mind } from "./dispatcher";
import { matters } from "./dispatcher";
import { inForm } from "./lines";
import { fill, type Choice, type Situation } from "./situations";
import type { FactId, Lang, ProblemId, Text } from "./types";
import { prettyPlace } from "./understand/pretty";
import { shortOf } from "./words";

/** What the learner sees at the end: what was given at once, what only after a question, what never. */

export interface FactReview {
  fact: FactId;
  /** "no-time": the crew came before it could be asked or answered. */
  when: "at-once" | "asked" | "never" | "no-time";
  /** The caller's own words. */
  said: string | null;
  /** Against what was to be seen. Null: nothing to compare with. */
  right: boolean | null;
}

export interface Review {
  facts: FactReview[];
  /** One sentence that says it all, for this place and this person. */
  better: string;
  /** The words of the learner that helped least, with the reason. Only for choices. */
  weakest: { said: string; why: string } | null;
  /** Milliseconds until the dispatcher had the right address. Null: never. */
  placeAfter: number | null;
  /** Hung up although the dispatcher had asked to stay. */
  hungUpEarly: boolean;
  /** The address with which the ambulance was sent at last, and when it was sure, in milliseconds. */
  place: { says: string; right: boolean | null; sureAfter: number | null } | null;
  /** The question that was still open when the crew came, in the words of the dispatcher. */
  stillAsked: string | null;
  /** What a wrong address has cost, in one sentence. Null: nothing. */
  cost: string | null;
  /** Changes of the situation, and whether the learner told them. */
  changes: { id: string; see: string; told: boolean }[];
}

export interface ReviewInput {
  mind: Mind;
  situation: Situation | null;
  lang: Lang;
  own: string | null;
  placeAt: number | null;
  hungUp: boolean;
  shown: { id: string; see: string; told: boolean }[];
  /** Facts as they were first said, before the situation changed. */
  first: Partial<Record<FactId, { value: unknown; right: boolean | null }>>;
  chosen: { choice: Choice; text: string }[];
  place: Review["place"];
  /** The address at which the crew found nobody. */
  astray: string | null;
  /** The crew has come and ended the call, perhaps in the middle of a question. */
  crew: { fact: FactId | null; question: string | null } | null;
}

const NEEDED: FactId[] = ["place", "happened", "awake", "breathing", "age", "phone"];

export function review(x: ReviewInput): Review {
  const needs = x.situation?.needs ?? [...NEEDED, ...(["people", "bleeding", "danger"] as FactId[]).filter((f) => matters(f, x.mind) || x.mind.known[f])];
  const facts = needs
    .filter((f) => !(x.mind.self && (f === "awake" || f === "breathing")))
    .map((fact): FactReview => {
      const k = x.mind.known[fact] as Known | undefined;
      const usable = k && !(fact === "place" && !x.mind.known.place?.value.enough);
      // What nobody had time to ask is not missing. What was asked and passed over is.
      const open = x.crew && (x.crew.fact === fact || !(x.mind.asked[fact] ?? 0));
      if (!usable) return { fact, when: open ? "no-time" : "never", said: k?.quote || null, right: null };
      return {
        fact, when: k.how, said: k.quote || null,
        // An address that was corrected in time has cost nothing.
        right: fact === "place" ? (x.place?.right ?? null) : (x.first[fact]?.right ?? null),
      };
    });
  const weakest = x.chosen.find((c) => c.choice.worth === "bad") ?? x.chosen.find((c) => c.choice.worth === "weak") ?? null;
  return {
    facts,
    better: betterWords(x),
    weakest: weakest && { said: weakest.text, why: weakest.choice.why[x.lang] },
    placeAfter: x.placeAt,
    hungUpEarly: x.hungUp,
    place: x.place,
    cost: costOf(x),
    stillAsked: x.crew?.question ?? null,
    changes: x.shown,
  };
}

const IS: Record<ProblemId, Text> = {
  collapse: { en: "has collapsed", vi: "bị ngã quỵ" },
  choking: { en: "{is} choking", vi: "bị mắc nghẹn" },
  bleeding: { en: "{is} bleeding", vi: "bị chảy máu" },
  stroke: { en: "{has} signs of a stroke", vi: "có dấu hiệu đột quỵ" },
  seizure: { en: "{is} having a seizure", vi: "đang co giật" },
  burn: { en: "{has} a burn", vi: "bị phỏng" },
  "chest-pain": { en: "{has} strong pain in the chest", vi: "đau ngực dữ lắm" },
  "breathing-trouble": { en: "{is} fighting for air", vi: "khó thở" },
  allergy: { en: "{has} a strong allergic reaction", vi: "bị dị ứng nặng" },
  drowning: { en: "{was} pulled out of the water", vi: "bị đuối nước, vừa được vớt lên" },
  electricity: { en: "got an electric shock", vi: "bị điện giật" },
  traffic: { en: "{was} hurt in a road accident", vi: "bị tai nạn giao thông" },
  fall: { en: "{has} fallen", vi: "bị té" },
  injury: { en: "{is} injured", vi: "bị thương" },
  poison: { en: "{has} been poisoned", vi: "bị ngộ độc" },
  "low-sugar": { en: "{has} low blood sugar", vi: "bị hạ đường huyết" },
  heat: { en: "{has} heat stroke", vi: "bị say nắng" },
  birth: { en: "{is} having a baby", vi: "sắp sinh" },
  unwell: { en: "feel{s} very ill", vi: "mệt lắm" },
};

const upper = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);
const STATE: { awake: Record<string, Text | undefined>; breath: Record<string, Text | undefined> } = {
  awake: { yes: { en: "{is} awake", vi: "còn tỉnh" }, no: { en: "{does} not answer", vi: "gọi không trả lời" }, dazed: { en: "{is} confused", vi: "nói lơ mơ" } },
  breath: {
    normal: { en: "breathe{s} normally", vi: "thở bình thường" }, yes: { en: "breathe{s}", vi: "còn thở" }, hard: { en: "fight{s} for air", vi: "khó thở lắm" },
    odd: { en: "only gasp{s} now and then", vi: "lâu lâu mới ngáp một cái" }, none: { en: "{does} not breathe", vi: "không thở" },
  },
};

function costOf({ astray: told, place: at, lang }: ReviewInput): string | null {
  const vi = lang === "vi";
  // In the middle of a sentence "Alley 118" and "Số 68" begin with a small letter.
  const within = (says: string) => says.replace(/^(?:Alley|Class|The|Number|Hẻm|Lớp|Số|Đường|Quán|Trường|Ngã)(?= )/u, (w) => w.toLowerCase());
  const astray = told && within(told);
  const place = at && { ...at, says: within(at.says) };
  if (astray && place?.right) return vi ? `Xe chạy tới ${astray} trước, rồi mới quay qua chỗ bạn.` : `The ambulance went to ${astray} first, and only then to you.`;
  const wrong = place?.right === false ? place.says : astray;
  return wrong ? (vi ? `Xe chạy tới ${wrong}, và đội cấp cứu phải đi kiếm bạn.` : `The ambulance went to ${wrong}, and the crew had to search for you.`) : null;
}

/** The sentence for the learner's own case. In a free call it is put together from what is known. */
function betterWords({ mind: m, situation: s, lang, own, shown }: ReviewInput): string {
  const vi = lang === "vi";
  const known = m.known.place?.value;
  const place = own ?? (known?.enough ? prettyPlace(known.says, lang) : null);
  // The last thing that has changed the state of the person: the sentence has to fit what stands on the notes now.
  const now = s && [...shown].reverse().map((x) => s.changes.find((c) => c.id === x.id)?.better).find(Boolean);
  if (s) return fill((now ?? s.better)[lang], lang, s.truth.place, s.truth.place ? null : (place ?? (vi ? "số nhà, tên đường" : "house number and street")));
  const parts: string[] = [];
  const at = place ?? (vi ? "số nhà, tên đường" : "house number and street");
  parts.push(vi ? `Tôi ở ${at}.` : `I am at ${at}.`);
  const years = m.known.age?.value.years;
  const age = m.known.age ? (years === null || years === undefined ? null : shortOf("age", m.known.age.value, lang).toLowerCase().replace(" years", "")) : null;
  const plain = !m.who || /^(he|she|they|it|nó)$/i.test(m.who);
  const what = m.known.happened?.value[0];
  const form = m.self || m.form !== "n" ? m.form : "n";
  if (m.self) {
    if (what) parts.push(vi ? `Tôi${age ? ` ${age}` : ""} ${IS[what].vi}.` : `I ${IS[what].en.replace("{is}", "am").replace("{has}", "have").replace("{was}", "was").replace("{s}", "").replace(/^has /, "have ")}${age ? `, I am ${age}` : ""}.`);
  } else {
    const who = plain ? (vi ? "Người bệnh" : inForm("{He}", form)) : m.who!.slice(0, 1).toUpperCase() + m.who!.slice(1);
    // "My father has", but "they have".
    const verbs = (t: string) => (plain && form === "n" ? t.replace("{was}", "were").replace(/^has /, "have ") : t.replace("{was}", "was").replace("{is}", "is").replace("{has}", "has").replace("{s}", "s"));
    const before = what === "choking" && (m.known.awake?.value === "no" || m.events.includes("thing-out"));
    if (before) parts.push(vi ? `${who}${age ? ` ${age}` : ""} bị mắc nghẹn${m.events.includes("thing-out") ? ", giờ văng ra rồi" : ", giờ ngất rồi"}.` : `${who}${age ? `, ${age},` : ""} ${plain && form === "n" ? "were" : "was"} choking${m.events.includes("thing-out") ? ", and it has come out" : ` and ${plain && form === "n" ? "have" : "has"} passed out`}.`);
    else if (what) parts.push(vi ? `${who}${age ? ` ${age}` : ""} ${IS[what].vi}.` : `${who}${age ? `, ${age},` : ""} ${inForm(verbs(IS[what].en), form)}.`);
    const state = STATE.awake[m.known.awake?.quote ? m.known.awake.value : ""];
    const breath = STATE.breath[m.known.breathing?.quote ? m.known.breathing.value : ""];
    const both = [state, breath].filter((x): x is Text => !!x);
    // Only what somebody has really said, and always the last of it.
    if (both.length) parts.push(vi ? `${upper(both.map((x) => x.vi).join(", "))}.` : inForm(`{He} ${both.map((x) => x.en).join(" and ")}.`, form));
    if (m.known.bleeding?.value === "heavy") parts.push(vi ? "Máu chảy nhiều lắm." : "There is a lot of blood.");
  }
  parts.push(vi ? "Số của tôi là số này." : "My number is this one.");
  return parts.join(" ");
}
