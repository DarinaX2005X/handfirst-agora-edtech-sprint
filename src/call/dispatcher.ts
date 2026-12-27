import { apart, besideOf, join, NO_HALVES, placeOf, type Halves, type Part } from "./address";
import { clean, inContext } from "./context";
import { lineText, type Form, type LineId } from "./lines";
import { group } from "./understand/en";
import { prettyPlace } from "./understand/pretty";
import type { ActId, Age, Body, Check, DangerId, FactId, FactValues, Heard, Lang, ProblemId, Understanding } from "./types";

/**
 * The head of the dispatcher: what is known, what is missing, what comes next. Pure data in, data out.
 * It never sees the truth of a situation, only what the caller has said.
 */

export interface Known<F extends FactId = FactId> extends Heard<F> {
  /** The turn of the caller in which it was said for the first time, counted from 1. */
  turn: number;
  /** Said before the dispatcher asked for it, or as the answer to the question. */
  how: "at-once" | "asked";
  /** The caller changed it later. */
  changed: boolean;
}

export type KnownFacts = { [F in FactId]?: Known<F> };

/** What the dispatcher is telling the caller to do. */
export type PlanId = "heart" | "side" | "still" | "choking" | "cough" | "blood" | "stroke" | "fit" | "burn" | "chest" | "air" | "allergy" | "crash" | "injury" | "poison" | "sugar" | "heat" | "birth" | "rest";

/** One thing the dispatcher says. `place` stands for the address the caller gave. */
export type Say = LineId | { slot: "place"; text: string };

export interface Mind {
  lang: Lang;
  form: Form;
  turn: number;
  known: KnownFacts;
  /** How often each question was asked. */
  asked: Partial<Record<FactId, number>>;
  /** What was asked last: the next answer is read with it. */
  asking: FactId | null;
  /** A question for a yes or a no that waits for its answer. */
  check: Check | null;
  checks: Partial<Record<Check, number>>;
  placeSure: boolean;
  /** The caller himself is ill. */
  self: boolean;
  /** Who is ill, in the caller's words. */
  who: string | null;
  /** Certainly grown up, certainly a child, or null. */
  grown: boolean | null;
  body: Body;
  plan: PlanId | null;
  /** Steps of the present plan that were said. */
  done: Set<LineId>;
  /** How many instructions were given altogether. */
  told: number;
  said: Partial<Record<LineId, number>>;
  /** What was said last, for "say it again". */
  lastSaid: Say[];
  fears: number;
  silences: number;
  helper: boolean;
  aed: "unknown" | "asked" | "none" | "here";
  /** Something here is dangerous for the caller. Until it is over nobody is told to kneel down. */
  unsafe: "power" | "safe" | null;
  danger: Set<DangerId>;
  /** What was dangerous and is over: it may still be named as the reason of a cough. */
  settled: Set<DangerId>;
  callerPregnant: boolean;
  /** The caller is looking for the answer right now. */
  patient: boolean;
  /** The address on the notes in its two halves, as far as they were told apart. */
  halves: Halves;
  /** The ill person is the child that was born in this call. */
  newborn: boolean;
  /** The first pen has been given, and it is no better yet. */
  pen: boolean;
  /** Somebody has naloxone in the hand. */
  naloxone: boolean;
  /** The poison went through the mouth, and nobody speaks of smoke or gas. */
  swallowed: boolean;
  /** Head, neck or back are hurt: nobody shakes this person. */
  spine: boolean;
  /** The baby that was just born has cried. */
  cries: boolean;
  over: boolean;
  /** Facts that stay unknown however often one asks. */
  givenUp: Set<FactId>;
  events: ActId[];
  /** The phone number was begun and is too short. */
  cutNumber: boolean;
  /** The age was asked before the hands began. */
  askedKind: boolean;
}

export function mind(lang: Lang, form: Form = "n"): Mind {
  return {
    lang, form, turn: 0, known: {}, asked: {}, asking: null, check: null, checks: {}, placeSure: false, self: false, who: null, grown: null,
    body: { pregnant: null, large: null, wheelchair: null, cough: null }, plan: null, done: new Set(), told: 0, said: {}, lastSaid: [], fears: 0, silences: 0,
    helper: false, aed: "unknown", unsafe: null, danger: new Set(), settled: new Set(), pen: false, naloxone: false, swallowed: false, spine: false, callerPregnant: false, patient: false, halves: { ...NO_HALVES }, newborn: false, cries: false, over: false, givenUp: new Set(), events: [], cutNumber: false, askedKind: false,
  };
}

/* ------------------------------------------------------------- the person */

/**
 * How old somebody is decides what the hands may do. "unknown" is an answer of its own: "my son" may be
 * four weeks old, and then neither the pulls nor the compressions of an adult are allowed.
 */
export type Kind = "baby" | "child" | "adult" | "unknown";

export function kindOf(m: Mind): Kind {
  const age = m.known.age?.value;
  if (age) return age.group === "baby" ? "baby" : age.group === "child" ? "child" : "adult";
  return m.grown === true ? "adult" : m.grown === false ? "child" : "unknown";
}

/** Whether she could be pregnant and nobody has said it yet. */
function maybePregnant(m: Mind): boolean {
  const age = m.known.age?.value;
  if (m.body.pregnant !== null || m.form === "m" || age?.group === "old" || age?.group === "baby") return false;
  return age?.years === null || age?.years === undefined ? kindOf(m) !== "child" : age.years >= 12 && age.years <= 55;
}

/** The belly of a baby and of a pregnant woman is never pressed. As long as it is not known, neither. */
function bellyAllowed(m: Mind): boolean {
  const kind = kindOf(m);
  return kind !== "baby" && kind !== "unknown" && !m.body.pregnant && !m.body.large && !m.body.wheelchair && !maybePregnant(m);
}

/** "My son", "con tôi": a relative who may be of any age. A mere "he" is mostly a grown man. */
const relative = (m: Mind) => m.grown === null && m.who !== null && !/^(he|she|they|it|nó)$/i.test(m.who);

/* ------------------------------------------------------------------ plans */

function underAge(m: Mind): boolean {
  const age = m.known.age?.value;
  return !!age && (age.years === null ? age.group === "teen" : age.years < 18);
}

/**
 * Lines that say the same to different people. Whoever has heard one of them does not hear the other when
 * more is known later: above all, nobody is offered the aspirin twice.
 */
const COVERS: Partial<Record<LineId, LineId[]>> = {
  "blood.press": ["blood.press.child"],
  "blood.press.child": ["blood.press"],
  "blood.lie.woman": ["blood.lie", "blood.lie.pregnant"],
  "allergy.2.woman": ["allergy.2", "allergy.2.pregnant"],
  "chest.2.woman": ["chest.2"],
  "chest.2": ["chest.2.woman"],
};

/**
 * The steps of a plan for this person, in their order. Most first aid is written for adults. What a baby, a
 * child or a pregnant woman is told here has a source that speaks of them (`lines/whom.ts`), and where there
 * is none, nothing is tried: `watch.1`.
 */
export function stepsOf(m: Mind, plan: PlanId): LineId[] {
  const kind = kindOf(m);
  // A son or a daughter of whom nobody has told the age may be a baby.
  const unsure = kind === "unknown" && relative(m);
  const small = kind === "baby" || kind === "child" || unsure;
  const byBelly = (yes: LineId, maybe: LineId, no: LineId) => (m.body.pregnant ? yes : maybePregnant(m) ? maybe : no);
  const problems = m.known.happened?.value ?? [];
  if (m.self) {
    const own = ownSteps(m, plan);
    if (own) return own;
  }
  switch (plan) {
    case "heart": {
      const chair: LineId[] = m.body.wheelchair ? ["heart.chair"] : [];
      const small = kind === "baby" || (kind === "child" && (m.known.age?.value.years ?? 0) < 8);
      const machine: LineId[] = m.aed === "here" ? ["aed.on", ...(small ? ["aed.child" as const] : [])] : ["heart.aed"];
      const end: LineId[] = ["heart.count", ...machine, "heart.on", "heart.swap"];
      if (kind === "baby") return ["heart.baby.lay", "heart.child.breaths", "heart.baby", ...end];
      // Nobody has told the age although it was asked: the way for a child is safe for both.
      if (kind === "child" || unsure) return [...chair, "heart.2", "heart.child.breaths", "heart.child", "heart.4", ...end];
      const water: LineId[] = problems.includes("drowning") ? ["heart.drowned"] : [];
      const belly: LineId[] = m.body.pregnant ? ["heart.pregnant"] : [];
      return [...chair, "heart.2", ...water, "heart.3", "heart.4", ...belly, ...end];
    }
    case "birth": return m.events.includes("baby-out") ? [...(m.cries ? [] : ["birth.breath" as const]), "birth.2", "birth.3"] : m.self ? ["self.birth"] : ["birth.1", "birth.head"];
    case "choking":
      if (kind === "baby") return ["choke.baby", "choke.baby.chest", "choke.baby.on"];
      if (m.body.wheelchair) return ["choke.chair", "choke.pull.chest", "choke.on"];
      if (kind === "child") return ["choke.child", m.body.large ? "choke.pull.chest" : "choke.pull.child", "choke.on"];
      return ["choke.back", bellyAllowed(m) ? "choke.pull" : "choke.pull.chest", "choke.on"];
    case "cough": return ["choke.cough"];
    // The left side is right for everybody, and for a pregnant woman it is the only right one.
    case "side": return [kind === "baby" ? "side.baby" : byBelly("side.pregnant", "side.pregnant", "side.1"), "side.2"];
    case "still": return ["side.fell", "side.2"];
    case "blood": {
      const steps: LineId[] = [small ? "blood.press.child" : "blood.press", byBelly("blood.lie.pregnant", "blood.lie.woman", "blood.lie"), "blood.thing"];
      // The cloth was soaked while nobody had told the age. Now it is known that a tourniquet may be used.
      return m.said["blood.through.small"] && !m.said["blood.through"] && bloodThrough(m) === "blood.through" ? ["blood.through", ...steps] : steps;
    }
    case "stroke": return kind === "baby" ? ["ask.last-well", "watch.1"] : ["stroke.1", "ask.last-well", "stroke.2"];
    case "fit": return ["fit.1", "fit.2"];
    case "burn": return small ? ["burn.1", "burn.warm", "burn.2"] : ["burn.1", "burn.2"];
    // Aspirin is for grown people, and nobody has written it down for a pregnant woman.
    case "chest":
      if (kind === "baby") return ["watch.1"];
      if (small) return ["rest.1", "watch.1"];
      if (kind !== "adult" || underAge(m)) return ["chest.1", "watch.1"];
      return ["chest.1", byBelly("watch.1", "chest.2.woman", "chest.2")];
    case "air": return kind === "baby" ? ["air.baby", "watch.1"] : ["air.1", "air.2"];
    case "allergy": return ["allergy.1", kind === "baby" ? "allergy.baby" : byBelly("allergy.2.pregnant", "allergy.2.woman", "allergy.2")];
    case "crash": return kind === "baby" ? ["crash.baby", "watch.1"] : ["crash.1"];
    case "injury": return ["injury.1"];
    case "poison": return ["poison.1"];
    case "sugar": return kind === "baby" || unsure ? ["sugar.plan", "watch.1"] : ["sugar.1"];
    case "heat": return ["heat.1"];
    case "rest": return kind === "baby" ? ["watch.1"] : ["rest.1"];
  }
}

/** What somebody can do who is hurt himself and perhaps alone. */
function ownSteps(m: Mind, plan: PlanId): LineId[] | null {
  switch (plan) {
    case "crash": case "injury": case "still": return ["self.still"];
    case "blood": return ["self.blood", "self.blood.lie"];
    case "chest": return underAge(m) || m.body.pregnant || m.known.happened?.value.includes("allergy") ? ["self.sit"] : ["self.sit", "self.aspirin"];
    case "stroke": case "rest": case "heat": return ["self.sit"];
    case "air": return ["self.air"];
    case "allergy": return ["self.allergy", "self.allergy.lie"];
    case "poison": return ["self.poison", "self.alone"];
    case "sugar": return ["self.sugar"];
    default: return null;
  }
}

/** "Can I give her water?" Whoever is awake and low on sugar needs it, and heat, cold and a birth allow it. */
function mayDrink(m: Mind, plan: PlanId | null): LineId {
  if (plan === "sugar") return m.self ? "self.sugar" : kindOf(m) === "baby" || (kindOf(m) === "unknown" && relative(m)) ? "sugar.plan" : "sugar.1";
  if (m.self) return "self.drink";
  const awake = m.known.awake?.value === "yes" || plan === "birth";
  return awake && (plan === "heat" || plan === "birth" || m.said["cold.1"]) ? "may.drink.yes" : "may.drink";
}
/** "Shall we carry him inside?" Not if it can wait, but out of the sun, onto the floor or upright for more air. */
function mayMove(m: Mind, plan: PlanId | null): LineId {
  if (m.self) return ownSteps(m, plan ?? "rest")?.[0] ?? "self.sit";
  if (plan === "heart") return m.body.wheelchair ? "heart.chair" : kindOf(m) === "baby" ? "heart.baby.lay" : "heart.2";
  if (plan === "heat") return "heat.1";
  if (plan === "air") return kindOf(m) === "baby" ? "air.baby" : "air.1";
  if (plan === "birth") return "birth.1";
  if (plan === "crash" && kindOf(m) === "baby") return "crash.baby";
  return m.said["cold.1"] ? "cold.1" : "may.move";
}

/** Born, and it does not cry: from now on the baby is the one who needs help. */
function quietBaby(m: Mind, u: Understanding): boolean {
  // "Now my wife has passed out" is about her, and once the child has cried, so is everything that does not name it.
  if (u.who?.grown || (m.cries && !/\bbab(?:y|ies)\b|newborn|\bbé\b|đứa nhỏ/iu.test(u.said ?? ""))) return false;
  // The answer to "does it breathe or cry?".
  if (m.lastSaid.includes("birth.breath") && u.acts.includes("no")) return true;
  if (["none", "odd", "hard"].includes(u.facts.breathing?.value ?? "")) return true;
  if (u.facts.awake?.value === "no") return true;
  return /\b(?:not|n't|doesnt|isnt|no|never) (?:cry|crying|mov|breath|making)|\bno cry|\b(?:blue|floppy|limp)\b|không (?:\S+ )?(?:khóc|thở|cử động|nhúc nhích)|chưa (?:\S+ )?khóc|tím/iu.test(u.said ?? "");
}
const cries = (u: Understanding) =>
  ["yes", "normal"].includes(u.facts.breathing?.value ?? "") || u.facts.awake?.value === "yes" || (/\b(?:cry|cries|crying|screaming|yes)\b|khóc|dạ có|^\s*có/iu.test(u.said ?? "") && !/\b(?:not|n't|doesnt|isnt|no)\b|không|chưa/iu.test(u.said ?? ""));
function becomeBaby(m: Mind, u: Understanding) {
  const known = <V,>(value: V): Known<never> => ({ value, quote: u.said ?? "", turn: m.turn, how: "at-once", changed: true }) as unknown as Known<never>;
  m.known.age = known({ years: 0, group: "baby" });
  m.known.awake = known("no");
  m.known.breathing = known("none");
  m.known.happened = known(["collapse"]);
  m.who = m.lang === "vi" ? "em bé" : "the baby";
  m.form = "n";
  m.grown = false;
  m.self = false;
  m.body = { pregnant: null, large: null, wheelchair: null, cough: null };
  m.newborn = true;
  // Nobody runs for a defibrillator now: a newborn needs air.
  m.aed = "none";
}
/** The newborn cries: the pushing ends, and from now on it is about both of them again. */
function becomeMother(m: Mind, u: Understanding) {
  const known = <V,>(value: V): Known<never> => ({ value, quote: "", turn: m.turn, how: "at-once", changed: true }) as unknown as Known<never>;
  delete m.known.age;
  m.givenUp.add("age");
  m.known.awake = known("yes");
  m.known.breathing = known("yes");
  m.known.happened = known(["birth"]);
  m.known.happened!.quote = u.said ?? "";
  m.who = m.lang === "vi" ? "sản phụ" : "the mother";
  m.form = "f";
  m.grown = true;
  m.body.pregnant = true;
  m.cries = true;
  m.newborn = false;
}

/** More cloth, and a tourniquet only where one is known to work: from two years on. */
function bloodThrough(m: Mind): LineId {
  const kind = kindOf(m);
  const years = m.known.age?.value.years;
  return kind === "baby" || (kind === "child" && (years ?? 0) < 2) || (kind === "unknown" && relative(m)) ? "blood.through.small" : "blood.through";
}

/** Whether the next step would be another one for a baby or a child than for a grown person. */
function nextDependsOnAge(m: Mind, plan: PlanId): boolean {
  const next = (group: Age["group"]) => {
    const as: Mind = { ...m, known: { ...m.known, age: { ...m.known.age, value: { years: null, group } } as Known<"age"> } };
    return stepsOf(as, plan).find((s) => !m.done.has(s));
  };
  return new Set([next("baby"), next("child"), next("adult")]).size > 1;
}

const BY_PROBLEM: [ProblemId, PlanId][] = [
  ["seizure", "fit"],
  ["allergy", "allergy"],
  ["stroke", "stroke"],
  ["chest-pain", "chest"],
  ["breathing-trouble", "air"],
  ["poison", "poison"],
  ["burn", "burn"],
  ["heat", "heat"],
  ["low-sugar", "sugar"],
  ["traffic", "crash"],
  ["fall", "crash"],
  ["injury", "injury"],
  ["electricity", "rest"],
  ["drowning", "rest"],
  ["collapse", "rest"],
  ["unwell", "rest"],
];

/** What has to be done with the hands, from what is known now. Null: too little is known. */
export function planFor(m: Mind): PlanId | null {
  const { awake, breathing, happened, bleeding } = m.known;
  const problems = happened?.value ?? [];
  const out = awake?.value === "no";
  const b = breathing?.value;
  const choking = problems.includes("choking") && !m.events.includes("thing-out");
  // Somebody who only moans while the chest lies still makes the sounds of a heart that has stopped.
  if (b === "none" && awake?.value !== "yes" && !choking) return "heart";
  if (out && (b === "none" || b === "odd" || (b === "hard" && !problems.includes("seizure")))) return "heart";
  if (out && m.givenUp.has("breathing") && !b) return "heart";
  // Whoever was choking and does not answer any more: push, without looking at the breathing first.
  if (out && choking && b !== "normal") return "heart";
  // Whoever shakes is left to shake; the breathing is looked at afterwards.
  if (problems.includes("seizure") && !m.events.includes("fit-over") && b !== "normal") return "fit";
  if (out && (b === "normal" || b === "yes")) return problems.some((p) => p === "traffic" || p === "fall") ? "still" : "side";
  if (out) return null;
  if (choking) return m.body.cough === "strong" ? "cough" : "choking";
  if (problems.includes("birth")) return "birth";
  if (bleeding?.value === "heavy") return "blood";
  for (const [p, plan] of BY_PROBLEM) if (problems.includes(p) && !(p === "seizure" && m.events.includes("fit-over"))) return plan;
  // Smoke, for example: nobody has named an illness, but the air is short.
  return b === "hard" ? "air" : null;
}

const EARLY = new Set<PlanId>(["burn", "poison", "allergy"]);
const URGENT = new Set<PlanId>(["heart", "choking", "cough", "blood", "fit", "birth"]);

/* -------------------------------------------------------------- questions */

const TRAUMA: ProblemId[] = ["traffic", "fall", "injury", "electricity"];
const CROWD: ProblemId[] = ["traffic", "electricity", "poison", "drowning"];

/** The caller was sent away from a fire, from gas, from a road. What has happened is told with that. */
const wasInDanger = (m: Mind) => (["safe.traffic", "safe.fire", "safe.gas", "safe.water", "safe.falling", "safe.violence"] as const).some((l) => m.said[l]);

/** Somebody was named who is hurt or ill. */
const someone = (m: Mind) => !!(m.who || m.self || m.known.awake || m.known.breathing || m.known.bleeding || m.known.happened);

/** Everybody got away, and asked for hurt people the caller has named nobody. */
const nobodyHurt = (m: Mind) => wasInDanger(m) && !!m.said["ask.hurt"] && !someone(m);

/** Whether a question makes sense in this call. */
export function matters(f: FactId, m: Mind): boolean {
  if (nobodyHurt(m)) return f === "place" || f === "phone";
  const p = m.known.happened?.value ?? [];
  // A birth needs no questions about her: she is awake, and the hands are needed.
  if (m.plan === "birth") return f === "place" || f === "phone";
  // While somebody pushes, only what the crew needs is asked.
  if (m.plan === "heart" && (f === "bleeding" || f === "danger" || (f === "happened" && !m.known.happened))) return false;
  if (f === "people") return p.some((x) => CROWD.includes(x) && !(x === "poison" && m.swallowed)) && !m.self;
  if (f === "bleeding") return p.some((x) => TRAUMA.includes(x)) || p.includes("bleeding") || m.known.bleeding?.value === "some";
  // Fumes are dangerous for everybody in the room, pills are not.
  if (f === "danger") return p.some((x) => ["traffic", "drowning"].includes(x) || (x === "poison" && !m.swallowed));
  // Hands that push or hit are not stopped by a question whose answer is known already.
  // Whoever shakes all over is not awake, and the breath is looked at when it has ended.
  if ((f === "awake" || f === "breathing") && m.plan === "fit") return false;
  if (f === "awake" || f === "breathing") return !m.self && m.plan !== "heart" && m.plan !== "choking" && m.plan !== "cough";
  return true;
}

/**
 * The order of the questions. First what decides about life, then the rest. In Ho Chi Minh City the
 * dispatchers of 115 ask how many and how old before they ask for the state of the ill person.
 */
const ORDER: Record<Lang, FactId[]> = {
  en: ["place", "happened", "danger", "awake", "breathing", "bleeding", "people", "age", "phone"],
  vi: ["place", "happened", "danger", "people", "awake", "breathing", "bleeding", "age", "phone"],
};

export function missing(m: Mind): FactId[] {
  return ORDER[m.lang].filter((f) => {
    if (!matters(f, m) || m.givenUp.has(f)) return false;
    if (f === "place") return !m.known.place?.value.enough;
    if (f === "happened" && wasInDanger(m)) return !someone(m);
    if (f === "happened" && m.events.includes("cold")) return false;
    if (f === "bleeding") return !m.known.bleeding || (m.known.bleeding.value === "some" && !(m.asked.bleeding ?? 0));
    if (f === "breathing") {
      const b = m.known.breathing?.value;
      // "He breathes" is not enough for somebody who does not wake up.
      return !b || (b === "yes" && m.known.awake?.value === "no" && (m.asked.breathing ?? 0) < 2);
    }
    return !m.known[f];
  }).sort((a, b) => first(m, b) - first(m, a));
}
/** For somebody who does not wake up the breath decides, before anything else is asked. */
const first = (m: Mind, f: FactId) => (f === "place" ? 2 : f === "breathing" && m.known.awake?.value === "no" ? 1 : 0);
const FUMES = { en: /\b(?:gas|smoke|fumes?|exhaust|carbon|chlorine|vapou?rs?|breathed (?:it )?in|inhaled)\b/, vi: /khói|khí|hơi (?:độc|ga)|(?:^| )(?:ga|gas)(?= )|xịt|phun/ };
const SWALLOWED = { en: /\b(?:took|taken|takes|swallow\w*|drank|drunk|drinks?|ate|eaten|eats|overdos\w*|od'?e?d|heroin|fentanyl|injected|pills?|tablets?)\b/, vi: /uống|nuốt|(?:^| )ăn(?= )|viên/ };
const YEARS = /^[\s,.]*(?:(?:he|she|they)(?:'s| is| are)|about|around|maybe|like|dạ|khoảng|tầm|chừng|cỡ|chắc|\s)*(\d{1,3})(?:ish)?(?:\s*(?:or so|i think|years?(?: old)?|tuổi|ạ|gì đó))*[\s.!]*$/iu;
/** First the village, then the house in it: the second answer does not wipe out the first. */
const AREA = /(?:^| )(?:quận|huyện|xã|phường|thị trấn|thành phố|củ chi|hóc môn|bình chánh|nhà bè|cần giờ|gò vấp|thủ đức|bình thạnh|tân bình|tân phú)(?= |$)/iu;
const HOUSE = /^[\s,.]*(?:(?:no|sorry|wait|it'?s|it is|number|no\.?|house|không|không phải|nhầm|là|nhà|số|dạ)[\s,.]+)*(\d{1,4}[a-z]?(?:\/\d{1,4}[a-z]?){0,3})[\s,.]*(?:ạ|nha|nhé|á|i think|not \d+|chứ không phải \d+)?[\s.!]*$/iu;
const AMISS = {
  en: [/\b(?:street|road)\b.*\b(?:wrong|another|different|other)\b|\bwrong (?:street|road)\b|\b(?:another|different|other) (?:street|road)\b/, /\b(?:number|house|crossing|shop|class|room)\b.*\b(?:wrong|another|different|other)\b|\b(?:wrong|another|different|other) (?:house )?(?:number|house|crossing|shop|class|room)\b/, /\b(?:both|everything|all)\b.*\bwrong\b/],
  vi: [/(?:đường|phố|trường)(?: \S+){0,4} (?:khác|sai|nhầm)|(?:sai|nhầm)(?: \S+)? (?:đường|phố|trường)/, /(?:số|ngã tư|quán|lớp|phòng)(?: \S+){0,4} (?:khác|sai|nhầm)|(?:sai|nhầm)(?: \S+)? (?:số|ngã tư|quán|lớp|phòng)/, /sai (?:hết|cả)|cả hai.*sai/],
} as const;

/**
 * Whoever is asked for the number tells the number and not the street once more, and whoever hears a wrong
 * number read back says "no, 86". Each half of the address is kept until somebody corrects just that one.
 */
function halfAddress(m: Mind, u: Understanding): Understanding {
  const said = u.said ?? "";
  const place = m.known.place?.value;
  const readBack = m.check === "confirm" || m.lastSaid.includes("place.read");
  if (place && !m.halves.street && !m.halves.number && !m.halves.near) m.halves = place.enough ? apart(place.says, m.lang) : place.lacks === "name" && /^(?:number|số)?\s*\d/i.test(place.says) ? { ...NO_HALVES, number: place.says.replace(/^\D+/, "") } : { ...NO_HALVES, street: place.says };
  if (readBack && !u.sure && !u.part && !u.parts?.length && !u.amiss) {
    const t = clean(said);
    const n = AMISS[m.lang].findIndex((r) => r.test(t));
    if (n >= 0) u = { ...u, amiss: (["street", "number", "all"] as const)[n] };
  }
  if (u.amiss && m.check === "confirm") return { ...u, facts: {}, acts: u.acts.includes("no") ? u.acts : [...u.acts, "no"], unknown: [], who: null };
  const house = !u.sure && !u.part && !u.parts?.length && place && ((m.asking === "place" && !place.enough) || (readBack && !u.facts.place?.value.enough)) ? HOUSE.exec(said)?.[1] : undefined;
  // The number is known, and now the street comes: it completes the address instead of taking its place.
  const told = u.facts.place?.value;
  const street = !u.sure && !u.part && !u.parts?.length && !house && told && !told.enough && told.lacks === "number" && (m.halves.number || m.halves.near) && !m.halves.street ? told.says : undefined;
  let parts: Part[] = u.parts?.length ? u.parts : u.part ? [u.part] : house ? [{ kind: "number", says: house }] : street ? [{ kind: "street", says: street }] : [];
  // The street is known, and now comes what stands there: "in front of the repair shop" completes the address.
  const has = (kind: Part["kind"]) => parts.some((p) => p.kind === kind);
  const both = !!told && !told.enough && told.lacks === "number" && !house;
  if (!u.sure && !u.part && !has("number") && !has("near") && (has("street") || both || (m.halves.street && !place?.enough) || (m.halves.street && readBack))) {
    // Near the school of a village is still a wide field: there the house is wanted.
    const wide = AREA.test(both ? told.says : (m.halves.street ?? ""));
    const beside = wide ? null : besideOf(said, m.lang);
    // Street and shop in one breath.
    if (beside && both && !has("street") && !beside.toLowerCase().includes(told.says.toLowerCase())) parts = [{ kind: "street", says: told.says }, { kind: "near", says: beside }];
    else if (beside && (has("street") || !told || beside.toLowerCase().includes(told.says.toLowerCase()) || told.says.toLowerCase().includes(beside.toLowerCase()))) parts = [...parts, { kind: "near", says: beside }];
  }
  if (!parts.length) {
    // A whole address in one breath replaces both halves.
    if (u.facts.place) m.halves = { ...NO_HALVES };
    return u;
  }
  for (const part of parts) m.halves = { ...m.halves, [part.kind]: part.says, ...(part.kind === "number" ? { near: null } : part.kind === "near" ? { number: null } : {}) };
  delete m.known.place;
  const value = placeOf(m.halves, m.lang);
  return { ...u, part: parts[0], facts: { ...u.facts, place: { value, quote: value.says } }, unknown: u.unknown.filter((f) => f !== "place"), acts: u.acts.filter((a) => a !== "no"), who: u.parts?.length ? u.who : null };
}

/** The crew stands somewhere else. What was on the notes is worth nothing any more. */
export function lost(m: Mind): Say[] {
  delete m.known.place;
  m.halves = { ...NO_HALVES };
  m.placeSure = false;
  m.givenUp.delete("place");
  m.check = null;
  m.asking = "place";
  m.asked.place = 1;
  return remember(m, ["place.lost"]);
}
const SPINE = {
  en: /\b(?:hit|hits|hurt|hurts|injur\w+|broke\w*|bang\w*|landed|cracked|smashed|bump\w*)\b.*\b(?:head|neck|back|spine|skull)\b|\b(?:head|neck|back|spine|skull)\b.*\b(?:hurt|hurts|injur\w+|broke\w*|bleed\w*|wound|pain)\b/,
  vi: /(?:đập|té|ngã|trúng|gãy|đau|chấn thương|bể|va|u)(?: \S+){0,2} (?:đầu|cổ|lưng|gáy|cột sống)|(?:đầu|cổ|lưng|gáy|cột sống)(?: \S+){0,2} (?:đau|gãy|chảy máu|bị thương|đập)/,
};

/** The words for a question, which change when it is asked again. */
function question(m: Mind, f: FactId): LineId {
  const n = m.asked[f] ?? 0;
  if (m.self) {
    if (f === "age") return "self.age";
    if (f === "happened") return "self.happened";
    if (f === "bleeding" && m.known.bleeding?.value !== "some") return "self.bleeding";
  }
  switch (f) {
    case "place": {
      const p = m.known.place?.value;
      if (p && !p.enough && !m.halves.street && (m.halves.number || m.halves.near) && !m.lastSaid.includes("place.street")) return "place.street";
      // The same words twice help nobody who did not know the answer to them.
      if (p && !p.enough && m.lastSaid.includes("place.around")) return (m.said["place.again"] ?? 0) <= (m.said["place.ask-somebody"] ?? 0) ? "place.again" : "place.ask-somebody";
      if (p && !p.enough && n < 4) return p.lacks === "number" && (!m.said["place.number"] || (m.halves.street && !m.lastSaid.includes("place.number"))) ? "place.number" : /nhà|\bnha\b|bếp|home|house|kitchen|bathroom|bedroom|garden|flat|apartment/i.test(p.says) && !m.said["place.home"] ? "place.home" : p.lacks === "name" && !m.said["place.name"] ? "place.name" : "place.around";
      return n === 0 ? "hello" : (["place.around", "place.again", "place.ask-somebody", "calm.2"] as const)[n % 4];
    }
    case "happened": return wasInDanger(m) ? "ask.hurt" : n % 2 === 0 ? "ask.happened" : "ask.happened.again";
    case "awake": {
      // Nobody shakes a baby, nor a child or somebody who has fallen.
      const kind = kindOf(m);
      if (kind === "baby") return "ask.awake.baby";
      if (n === 0) return "ask.awake";
      const fell = m.spine || m.known.happened?.value.some((p) => p === "fall" || p === "traffic" || p === "injury");
      return fell || kind === "child" || (kind === "unknown" && relative(m)) ? "ask.awake.child" : "ask.awake.again";
    }
    case "breathing": return m.known.breathing?.value === "yes" ? "ask.breathing.how" : n % 2 === 0 ? "ask.breathing" : "ask.breathing.look";
    case "people": return "ask.people";
    case "age": return "ask.age";
    case "bleeding": return m.known.bleeding?.value === "some" ? "ask.bleeding.much" : "ask.bleeding";
    case "danger": return "ask.danger";
    case "phone": return m.cutNumber ? "ask.phone.again" : "ask.phone";
  }
}

/** How often a question is asked before the dispatcher goes on without the answer. */
const PATIENCE: Record<FactId, number> = { place: 99, happened: 2, awake: 2, breathing: 2, people: 1, age: 1, bleeding: 2, danger: 1, phone: 1 };

/* ------------------------------------------------------------------ hear */

export interface Answer {
  say: Say[];
  /** What was understood in this turn for the first time or in a new way. */
  fresh: FactId[];
  /** Two things that cannot both be true. */
  conflict: FactId | null;
}

const DANGER_LINE: Record<DangerId, LineId> = { traffic: "safe.traffic", fire: "safe.fire", electricity: "safe.electricity", water: "safe.water", gas: "safe.gas", violence: "safe.violence", falling: "safe.falling" };
const CHANGES: ActId[] = ["stopped-breathing", "breathes-again", "woke-up", "passed-out", "vomits", "got-worse", "got-better", "thing-out", "fit-over"];

function checkLine(m: Mind, c: Check): LineId {
  switch (c) {
    case "pregnant": return "ask.pregnant";
    case "power": return "ask.power";
    case "safe": return "ask.safe";
    case "cough": return kindOf(m) === "baby" ? "ask.cough.baby" : "ask.cough";
    case "confirm": return "place.right";
  }
}

export function open(m: Mind): Say[] {
  m.asking = "place";
  m.asked.place = 1;
  return remember(m, ["hello"]);
}

function remember(m: Mind, say: Say[]): Say[] {
  for (const s of say) if (typeof s === "string") m.said[s] = (m.said[s] ?? 0) + 1;
  m.lastSaid = say;
  return say;
}
/** Small words in between do not become "what was said last". */
function aside(m: Mind, say: Say[]): Say[] {
  for (const s of say) if (typeof s === "string") m.said[s] = (m.said[s] ?? 0) + 1;
  return say;
}

/** The question that is still open, to say it once more: "Which number can I call …?" */
function openQuestion(m: Mind): Say[] {
  if (m.check && m.check !== "confirm") return [checkLine(m, m.check)];
  const n = m.lastSaid.findLastIndex((s) => typeof s === "string" && lineText(s, "en").includes("?"));
  if (n < 0) return [];
  return m.lastSaid[n] === "place.right" ? m.lastSaid.slice(Math.max(0, n - 2)) : [m.lastSaid[n]];
}

export function hear(m: Mind, u: Understanding): Answer {
  // News stops every question. It was not answered, so it does not count as asked, and comes back later.
  if (u.news) {
    const f = m.asking;
    if (f && !u.facts[f]) {
      m.asked[f] = Math.max(0, (m.asked[f] ?? 1) - 1);
      m.givenUp.delete(f);
    }
    if (m.check && m.check !== "confirm") m.checks[m.check] = Math.max(0, (m.checks[m.check] ?? 1) - 1);
  }
  const problemsBefore = m.known.happened?.value ?? [];
  if (!u.sure) u = inContext(u, {
    lang: m.lang,
    choking: problemsBefore.includes("choking") && !m.events.includes("thing-out"),
    fitting: m.plan === "fit",
    allergy: m.plan === "allergy" || problemsBefore.includes("allergy"),
    askedCough: m.check === "cough",
    askedBreathing: m.asking === "breathing",
    breaths: m.plan === "heart" && !!(m.said["heart.child.breaths"] || m.said["heart.drowned"]),
    pushing: m.plan === "heart",
    awake: m.known.awake?.value ?? null,
    breathing: !!m.known.breathing,
    water: m.danger.has("water") || !!m.said["safe.water"] || problemsBefore.includes("drowning") || !!u.facts.danger?.value.includes("water") || !!u.facts.happened?.value.includes("drowning"),
    small: kindOf(m) !== "adult",
    birth: m.plan === "birth" || m.newborn || problemsBefore.includes("birth"),
    child: /^(?:con|bé|cháu|em bé|thằng|đứa)/iu.test(m.who ?? ""),
  });
  if (SPINE[m.lang].test(clean(u.said ?? ""))) m.spine = true;
  if (FUMES[m.lang].test(clean(u.said ?? ""))) m.swallowed = false;
  else if (SWALLOWED[m.lang].test(clean(u.said ?? ""))) m.swallowed = true;
  // "Seventy-one", when nobody has asked for a number: what is still missing is the age.
  const years = !u.part && m.known.place?.value.enough && !m.known.age && !["age", "people", "phone", "place"].includes(m.asking ?? "") && !Object.keys(u.facts).length ? Number(YEARS.exec(u.said ?? "")?.[1] ?? NaN) : NaN;
  if (years > 0 && years < 110) u = { ...u, facts: { age: { value: { years, group: group(years) }, quote: (u.said ?? "").trim() } } };
  u = halfAddress(m, u);
  m.patient = !!u.sure && u.unknown.length > 0;
  m.turn++;
  m.silences = 0;
  m.cutNumber = !!u.cutNumber;
  const has = (a: ActId) => u.acts.includes(a);
  const say: Say[] = [];
  const put = (...lines: LineId[]) => {
    for (const l of lines) if (!say.includes(l)) say.push(l);
  };
  if (has("naloxone")) m.naloxone = true;
  if (has("pen-given")) m.pen = true;
  const worseAsked = m.lastSaid.includes("change.worse");
  const howAsked = m.lastSaid.includes("ask.breathing.how");
  const checked = m.check;
  const empty = !Object.keys(u.facts).length;

  /* Small things that need no thinking. */
  if (has("repeat")) return { say: remember(m, ["again.short", ...m.lastSaid.filter((s) => s !== "again.short")]), fresh: [], conflict: null };
  if (has("hold-on") && empty) return { say: aside(m, ["wait.for-you", ...openQuestion(m)]), fresh: [], conflict: null };
  m.check = null;

  // While a child is being born, "the baby" is not the one who is ill: it must not make a baby of the mother.
  if (u.facts.happened?.value.includes("birth") || (m.known.happened?.value.includes("birth") && u.facts.age?.value.group === "baby")) {
    const { age, ...facts } = u.facts;
    const mother = u.who?.grown === false ? null : u.who;
    u = { ...u, facts: age?.value.group === "baby" ? facts : u.facts, who: mother };
    m.body.pregnant = true;
  }
  if (m.newborn && has("woke-up")) {
    becomeMother(m, u);
    u = { ...u, facts: {}, who: null, acts: u.acts.filter((a) => a !== "woke-up") };
  }
  // The answer to "does it breathe or cry?" is about the child, not about her.
  const born = m.plan === "birth" && (m.events.includes("baby-out") || has("baby-out"));
  const quiet = born && quietBaby(m, u);
  if (born && !quiet && cries(u)) m.cries = true;
  if (born && (quiet || m.lastSaid.includes("birth.breath"))) {
    const { breathing: _b, awake: _a, ...facts } = u.facts;
    u = { ...u, facts, acts: u.acts.filter((a) => a !== "stopped-breathing") };
  }

  // "Stop and look: does she breathe evenly?" Whatever is not a clear yes means that the pushing goes on at once.
  if (m.lastSaid.includes("heart.stop") && !["yes", "normal"].includes(u.facts.breathing?.value ?? "") && u.facts.awake?.value !== "yes" && !["woke-up", "sign-of-life", "crew-here", "repeat"].some((a) => has(a as ActId))) {
    m.known.awake ??= { value: "no", quote: "", turn: m.turn, how: "at-once", changed: false };
    m.known.breathing = { value: "none", quote: m.known.breathing?.quote ?? "", turn: m.turn, how: m.known.breathing?.how ?? "asked", changed: true };
    const { breathing: _b, ...facts } = u.facts;
    u = { ...u, facts, unknown: u.unknown.filter((f) => f !== "breathing") };
    m.events = m.events.filter((e) => e !== "breathes-again" && e !== "woke-up");
  }

  /* Who it is, and what about this person forbids the usual instructions. */
  if (u.self === true && (!m.known.awake || /\b(?:it'?s|it is|i mean) me\b/.test(clean(u.said ?? "")))) {
    // Whoever tells about the own pain is awake and breathes.
    m.self = true;
    m.form = "n";
  } else if (u.who) {
    // Who is named first is ill. "My husband is here to help" must not make a man out of the baby.
    const first = !m.who || /^(he|she|they|it|nó|anh|chị|ông|bà)$/i.test(m.who);
    if (first || u.facts.happened) {
      if (u.who.sex) m.form = u.who.sex === "male" ? "m" : "f";
      if (u.who.grown !== null) m.grown = u.who.grown;
      m.who = u.who.says;
    } else if (m.form === "n" && u.who.sex && /^(he|she)$/.test(u.who.says)) m.form = u.who.sex === "male" ? "m" : "f";
  }
  for (const k of ["pregnant", "large", "wheelchair"] as const) if (u.body[k] !== null) m.body[k] = u.body[k];
  // "I am pregnant" is about the helper, until it turns out that the caller is the ill one.
  if (/\bi(?:'m| am)\b[^.]*\bpregnant\b|(?:tôi|em|tui|mình) (?:\S+ )?(?:có|mang) (?:bầu|thai)/u.test(clean(u.said ?? "")) && !/\bnot pregnant|không (?:có|mang) (?:bầu|thai)/u.test(clean(u.said ?? ""))) m.callerPregnant = true;
  if (m.self && m.callerPregnant) m.body.pregnant = true;
  if (m.body.pregnant) {
    if (!m.self) m.form = "f";
    m.grown ??= true;
  }
  // "Is anybody hurt?" "Yes." Then there is somebody, even if nobody has said who.
  if (m.lastSaid.includes("ask.hurt") && empty && !m.who && (has("yes") || /^(dạ )?có(?!\p{L})/iu.test(u.said ?? ""))) m.who = "they";
  if (u.body.cough) {
    m.body.cough = u.body.cough;
    // Whoever cannot cough loudly gets too little air: that is an answer to the question about the breathing.
    if (u.body.cough !== "strong" && m.known.happened?.value.includes("choking")) m.known.breathing ??= { value: "hard", quote: u.said ?? "", turn: m.turn, how: checked === "cough" ? "asked" : "at-once", changed: false };
  }
  // "Now he cannot breathe", "she is going blue": the loud cough is over, whether anybody says so or not.
  else if (m.body.cough && (has("got-worse") || has("stopped-breathing") || ["none", "hard", "odd"].includes(u.facts.breathing?.value ?? ""))) m.body.cough = "weak";

  /* What is new, and what contradicts what was said before. */
  const change = u.acts.filter((a) => CHANGES.includes(a));
  if (has("passed-out") || has("stopped-breathing")) m.events = m.events.filter((e) => e !== "woke-up" && e !== "breathes-again");
  if (u.facts.happened?.value.includes("seizure") && !has("fit-over")) m.events = m.events.filter((e) => e !== "fit-over");
  m.events.push(...change);
  const before = { awake: m.known.awake?.value, breathing: m.known.breathing?.value, plan: m.plan };
  const { fresh, conflict } = merge(m, u, change);
  // Whoever has just passed out may have stopped breathing with it: what was told before is worth nothing now.
  const sank = has("passed-out") || ((before.awake === "yes" || before.awake === "dazed") && m.known.awake?.value === "no");
  if (sank && m.known.breathing && !u.facts.breathing && !(m.known.happened?.value.includes("choking") && !m.events.includes("thing-out")) && ["normal", "yes", "hard"].includes(m.known.breathing.value)) {
    delete m.known.breathing;
    m.asked.breathing = 0;
    m.givenUp.delete("breathing");
  }
  // Whoever is awake again breathes. How well, has to be looked at anew.
  if ((has("woke-up") || (before.awake === "no" && m.known.awake?.value === "yes")) && ["none", "odd"].includes(m.known.breathing?.value ?? "") && !u.facts.breathing) delete m.known.breathing;
  // Whoever tells that somebody does not breathe is not the one it is about.
  if (m.self && (u.facts.breathing?.value === "none" || u.facts.awake?.value === "no")) m.self = false;
  if (m.self) {
    m.known.awake ??= { value: "yes", quote: "", turn: m.turn, how: "at-once", changed: false };
    m.known.breathing ??= { value: "yes", quote: "", turn: m.turn, how: "at-once", changed: false };
  }

  if (has("baby-out")) m.events.push("baby-out");
  // Without a cry the baby is the one who needs help.
  if (quiet) becomeBaby(m, u);
  // "He just collapsed", after he was awake: what was known about him is over.
  if (before.awake === "yes" && u.facts.happened?.value.includes("collapse") && !u.facts.awake && m.turn > 2) {
    delete m.known.awake;
    delete m.known.breathing;
    m.asked.awake = m.asked.breathing = 0;
  }

  if (has("cold")) m.events.push("cold");
  if (has("helper-here") || has("doctor-here")) m.helper = true;
  if (has("aed-coming") && m.aed === "unknown") m.aed = "asked";
  if (has("aed-here")) m.aed = "here";
  if (has("no-aed")) m.aed = "none";
  // Whoever presses "I do not know yet" has been told how to look, and is asked once more.
  for (const f of u.unknown) if ((m.asked[f] ?? 0) >= PATIENCE[f] + (u.sure ? 1 : 0)) m.givenUp.add(f);

  /* The crew has come: the only moment in which the dispatcher ends the call. */
  if (has("crew-here")) {
    m.over = true;
    m.asking = null;
    return { say: remember(m, ["end.crew"]), fresh, conflict: null };
  }

  const out = (list: Say[] = say): Answer => ({ say: remember(m, list), fresh, conflict });
  const stopFor = (c: Check): Answer => {
    put(checkLine(m, c));
    m.check = c;
    m.checks[c] = (m.checks[c] ?? 0) + 1;
    m.asking = null;
    return out();
  };

  /* 1. Danger for the caller comes before everything, and before it is over nobody kneels down. */
  const problems = m.known.happened?.value ?? [];
  const told = u.facts.danger?.value;
  // "He coughs from the smoke": before anybody has said that they are out, the smoke may still be there.
  const dangers = told ?? (u.from ?? []).filter((d) => !m.settled.has(d));
  for (const d of told ?? []) m.settled.delete(d);
  const newDanger = dangers.filter((d) => !m.danger.has(d));
  for (const d of newDanger) m.danger.add(d);
  if (u.facts.danger && !dangers.length) {
    m.unsafe = null;
    for (const d of [...m.danger, ...(u.from ?? [])]) m.settled.add(d);
    m.danger.clear();
    m.checks.power = Math.max(1, m.checks.power ?? 0);
  }
  if (dangers.length) m.unsafe = dangers.includes("electricity") ? "power" : "safe";
  // After an electric shock the current may still be there, even when nobody speaks of it.
  if (problems.includes("electricity") && !m.checks.power && !m.self && !m.unsafe) m.unsafe = "power";

  /* 2. The address: read it back once, as soon as it can be found. */
  // Only the half that is wrong is asked for again.
  if (u.amiss && u.amiss !== "all" && m.known.place) {
    if (u.amiss === "street") m.halves.street = null;
    else m.halves.number = m.halves.near = null;
    if (m.halves.street || m.halves.number || m.halves.near) {
      const value = placeOf(m.halves, m.lang);
      m.known.place = { ...m.known.place!, value, quote: value.says };
      m.placeSure = false;
      m.asking = "place";
      m.asked.place = 1;
      return out([u.amiss === "street" ? "place.street" : "place.number"]);
    }
  }
  if (checked === "confirm") {
    // "No, he does not wake up" is about him. Only a no that stands alone throws the address away.
    if (has("no") && !u.facts.place && !Object.keys(u.facts).length) {
      m.halves = { ...NO_HALVES };
      delete m.known.place;
      m.placeSure = false;
      m.asking = "place";
      m.asked.place = (m.asked.place ?? 0) + 1;
      return out(["place.wrong"]);
    }
    // Whoever tells news has not said yes to the address. It is read back once more.
    if (!u.facts.place && !u.news) {
      m.placeSure = true;
      if (!m.said["place.sent"]) put("place.sent");
    }
  }
  if (conflict === "place") {
    m.asking = "place";
    delete m.known.place;
    m.placeSure = false;
    return out(["place.two"]);
  }
  const place = m.known.place?.value;
  // "I can swim, should I go in?" gets its no before anything else, as often as it is asked.
  if (has("ask-water")) {
    m.danger.add("water");
    m.unsafe = "safe";
    put("safe.water");
    if (!place?.enough) put(question(m, "place"));
    m.asking = place?.enough ? null : "place";
    m.asked.place = (m.asked.place ?? 0) + (place?.enough ? 0 : 1);
    return out();
  }
  // A street and a sign are better than nothing: after some questions the crew starts with what there is.
  let taken = false;
  if (place && !place.enough && place.lacks !== "all" && !u.sure && (m.asked.place ?? 0) >= 4) {
    place.enough = true;
    taken = true;
  }
  const newPlace = (fresh.includes("place") || taken) && !!place?.enough;
  const plan = conflict === "awake" || conflict === "breathing" ? null : planFor(m);
  const life = (plan !== null && URGENT.has(plan)) || m.unsafe !== null;
  if (newPlace && place) {
    say.push("place.read", { slot: "place", text: prettyPlace(place.says, m.lang) });
    if (!life) return stopFor("confirm");
    // Somebody is dying: say it and go on, the caller will protest if it is wrong.
    put("place.sent");
    m.placeSure = true;
  }

  if (m.unsafe) return protect(m, say, newDanger, { fresh, conflict, no: checked === m.unsafe && has("no"), place: !!place?.enough });

  /* 3. An answer to what the caller does or asks. */
  if (has("bye")) put("stay");
  if (has("how-long")) put(place?.enough ? "why.questions" : "why.place");
  if (has("vomits") && m.known.awake?.value !== "yes" && plan !== "heart") put("side.vomit");
  if (has("thing-out") && plan !== "heart") put("choke.out");
  if (has("doctor-here")) put("people.doctor");
  // Whoever says that keeps somebody on the line, before any question.
  if (m.self && has("despair")) put("self.stay");
  // Right for everybody who does not breathe. Whoever is awake or breathes does not belong on the back.
  if (has("ask-drain") && m.known.awake?.value !== "yes" && !["yes", "normal", "hard"].includes(m.known.breathing?.value ?? "")) put("water.out");
  if (has("ask-vomit")) put("poison.1");
  if (has("ask-cord") && m.events.includes("baby-out")) put("birth.3");
  if (has("ask-drink")) put(mayDrink(m, plan));
  if (has("ask-drive")) put(m.self ? "self.drive" : "may.drive");
  else if (has("ask-move")) put(mayMove(m, plan));

  /* 4. Two answers that do not fit together. */
  if (conflict === "breathing") {
    put("clear.breathing");
    return ask(m, say, "breathing", fresh, conflict);
  }
  if (conflict === "awake") {
    put("clear.awake");
    return ask(m, say, "awake", fresh, conflict);
  }
  if (m.known.awake?.value === "yes" && m.known.breathing?.value === "none" && !problems.includes("choking")) {
    if (!m.said["clear.talks"]) {
      put("clear.talks");
      return ask(m, say, "breathing", fresh, "breathing");
    }
    // Said twice: whoever is awake gets some air, but not enough.
    m.known.breathing.value = "hard";
  }

  /* 5. Without the place nobody can come, whatever else is known. */
  if (!place?.enough) {
    const afraid = has("help") || (u.panic > 0.6 && !fresh.length);
    if (life && !m.said["place.first"]) put("place.first");
    else if (afraid) {
      m.fears++;
      put(m.fears === 1 ? "calm.1" : m.fears === 2 ? "calm.2" : "calm.3");
      if (m.fears >= 3) put("place.around");
    } else if (u.unknown.includes("place")) put(m.said["place.around"] && !m.lastSaid.includes("place.ask-somebody") ? "place.ask-somebody" : "place.around");
    else put(question(m, "place"));
    m.asked.place = (m.asked.place ?? 0) + 1;
    m.asking = "place";
    return out();
  }

  /* 6. What the hands have to do. */
  if (plan !== m.plan) {
    const was = m.plan;
    m.done = new Set();
    m.plan = plan;
    if (plan === "heart") {
      // One sentence says why, then the hands get to work.
      put(m.known.breathing?.value === "odd" ? "clear.gasps" : change.includes("stopped-breathing") || was ? "change.stopped" : "heart.1");
      if (!m.said["place.sent"]) put("place.sent");
    }
  }

  if (has("woke-up") || (before.awake === "no" && m.known.awake?.value === "yes")) {
    put(kindOf(m) === "baby" ? "side.awake.baby" : "side.awake");
    return next(m, say, fresh, conflict);
  }
  if (has("sign-of-life") && m.plan === "heart") {
    m.asking = "breathing";
    m.asked.breathing = 1;
    put("heart.stop");
    return out();
  }
  if (((has("breathes-again") && (before.plan === "heart" || ["none", "odd"].includes(before.breathing ?? ""))) || (before.breathing === "none" && ["yes", "normal"].includes(m.known.breathing?.value ?? ""))) && m.known.breathing?.value !== "normal") {
    m.asking = "breathing";
    m.asked.breathing = 1;
    put("heart.stop");
    return out();
  }
  if (has("breath-changed") && m.plan !== "heart") {
    // "How does he breathe?" "Different." Nobody can tell from that whether it is a breath: then the hands begin.
    if (howAsked && m.known.awake?.value === "no") {
      delete m.known.breathing;
      m.givenUp.add("breathing");
      put("clear.unsure");
      return next(m, say, fresh, conflict);
    }
    // What was known about it is old now. Look again before anything else.
    delete m.known.breathing;
    put("ask.breathing.how");
    m.asking = "breathing";
    m.asked.breathing = 1;
    return out();
  }
  // "Is he still awake, and does he breathe?" "He does not react." Whether he shakes or not, now the chest is looked at.
  const lies = m.plan === "fit" && worseAsked && m.known.awake?.value === "no" && !u.facts.breathing;
  if ((has("fit-over") || lies) && !["normal", "none", "odd"].includes(m.known.breathing?.value ?? "")) {
    // What was said about the breathing during the seizure tells nothing now.
    delete m.known.breathing;
    m.plan = null;
    m.asking = "breathing";
    m.asked.breathing = 1;
    put("change.fit-over");
    return out();
  }
  if (m.plan === "allergy" && !m.said["allergy.again"] && !m.said["allergy.again.baby"] && !m.said["self.allergy.again"] && (has("ask-second-pen") || (m.pen && (has("no-change") || has("got-worse"))))) {
    put(m.self ? "self.allergy.again" : kindOf(m) === "baby" ? "allergy.again.baby" : "allergy.again");
    return out();
  }
  if (has("got-worse") && !fresh.length && plan !== "heart" && plan !== "blood" && m.body.cough !== "weak") {
    put("change.worse");
    m.asking = "awake";
    return out();
  }

  const pushing = m.plan === "heart";
  if (has("tired") || has("cannot")) put(pushing ? (has("cannot") && !has("tired") ? "heart.cannot" : m.helper ? "heart.swap" : "heart.tired") : "calm.hands");
  if (has("afraid")) put(!pushing ? "calm.hands" : kindOf(m) === "baby" || kindOf(m) === "child" ? "heart.ribs.child" : "heart.ribs");
  // Written down for grown people only, and never before the hands know what to do.
  if (m.naloxone && !m.said["poison.naloxone"] && !["baby", "child"].includes(kindOf(m)) && !(kindOf(m) === "unknown" && relative(m)) && (m.said["heart.4"] || m.said["heart.pregnant"] || (m.plan === "side" && m.known.awake?.value === "no" && (m.said["side.1"] || m.said["side.pregnant"])))) put("poison.naloxone");
  if (pushing && has("vomits")) put("heart.vomit");
  if (pushing && has("foam")) put("heart.foam");
  if (pushing && has("breaths-done")) put("heart.breaths.done");
  if (pushing && has("aed-here")) {
    put("aed.on");
    // On a small child the pads lie in front and behind. Of a son whose age nobody tells it is not known.
    const kind = kindOf(m);
    if (kind === "baby" || (kind === "child" && (m.known.age?.value.years ?? 0) < 8)) put("aed.child");
    for (const l of ["aed.on", "aed.child"] as const) m.done.add(l);
  }
  if (pushing && has("no-aed")) put("aed.none");
  if (pushing && has("aed-shock")) put("aed.shock");
  if (pushing && has("aed-no-shock")) put("aed.no-shock");
  if (pushing && has("aed-clear")) put("aed.clear");
  // Whoever pushes and sees no change loses heart. Not twice in a row the same words.
  if (pushing && has("no-change") && !fresh.length && !has("tired") && !["aed-shock", "aed-no-shock", "aed-clear"].some((a) => has(a as ActId))) put(m.lastSaid.includes("heart.no-change") ? "heart.on" : "heart.no-change");
  if (m.plan === "birth" && m.events.includes("baby-out") && u.facts.bleeding?.value === "heavy") put("birth.blood");
  if (m.plan === "choking" && has("no-change") && !stepsOf(m, "choking").some((s) => !m.done.has(s))) put(kindOf(m) === "baby" ? "choke.baby.on" : "choke.on");
  if (m.events.includes("cold") && !pushing && plan !== "birth" && plan !== "choking" && !m.said["cold.1"] && !m.said["self.warm"]) put(m.self ? "self.warm" : "cold.1");
  if (has("phone-dying") && m.known.place?.value.enough && !m.said["phone.dying"]) {
    m.givenUp.add("phone");
    put("phone.dying");
  }
  if (has("helper-here") && !has("tired")) put(pushing ? (m.aed === "unknown" ? "heart.aed" : "heart.swap") : "people.helper");
  for (const s of say) if (typeof s === "string" && s.startsWith("heart.")) m.done.add(s);
  if (say.includes("heart.aed")) m.aed = "asked";
  if (u.unknown.includes("breathing") && m.known.awake?.value === "no") {
    if ((m.asked.breathing ?? 0) >= 2) {
      m.givenUp.add("breathing");
      put("clear.unsure");
      return next(m, say, fresh, conflict);
    }
    put("ask.breathing.look");
    m.asking = "breathing";
    m.asked.breathing = (m.asked.breathing ?? 0) + 1;
    return out();
  }
  if (m.plan === "blood" && (m.said["blood.press"] || m.said["blood.press.child"]) && (has("got-worse") || has("no-change") || u.facts.bleeding?.value === "heavy")) {
    put(bloodThrough(m));
    if (kindOf(m) === "unknown" && say.includes("blood.through.small") && !m.askedKind) {
      m.askedKind = true;
      return ask(m, say, "age", fresh, conflict);
    }
    m.asking = null;
    return out();
  }
  if (has("help") && !fresh.length) {
    m.fears++;
    put(m.plan ? "calm.hands" : "calm.3");
  }
  // Nobody tells news into the void, also when nothing follows from it at once.
  if (u.news && !say.length && has("aed-here")) put("thanks");
  return next(m, say, fresh, conflict);
}

/**
 * The caller is in danger, or the current is still on. Then there is one order, and after it only the
 * question whether it is done. "Okay" is no answer to it. Nothing for the hands before a clear yes.
 */
function protect(m: Mind, say: Say[], fresh: DangerId[], x: { fresh: FactId[]; conflict: FactId | null; no: boolean; place: boolean }): Answer {
  const put = (l: LineId) => {
    if (!say.includes(l)) say.push(l);
  };
  const power = m.unsafe === "power";
  const danger: DangerId = power ? "electricity" : (fresh.find((d) => d !== "electricity") ?? [...m.danger][0] ?? "traffic");
  const order = DANGER_LINE[danger];
  const inside = danger === "fire" || danger === "gas";
  const answer = (check: boolean): Answer => {
    m.check = check ? m.unsafe : null;
    if (check) m.checks[m.unsafe!] = (m.checks[m.unsafe!] ?? 0) + 1;
    m.asking = x.place ? null : "place";
    return { say: remember(m, say), fresh: x.fresh, conflict: x.conflict };
  };
  if (!x.place) put(m.said["place.first"] ? question(m, "place") : "place.first");
  if (!x.place) m.asked.place = (m.asked.place ?? 0) + 1;

  if (!m.said[order] || fresh.length) {
    say.unshift(order);
    // Getting out takes a moment: the question comes with the next turn. The current is asked for at once.
    if (power && x.place) put("ask.power");
    m.checks[m.unsafe!] = (m.checks[m.unsafe!] ?? 0) + (power ? 1 : 0);
    m.check = x.place ? m.unsafe : null;
    m.asking = x.place ? null : "place";
    return { say: remember(m, say), fresh: x.fresh, conflict: x.conflict };
  }
  // Somebody is still in there. A no never means "go and get them".
  // The same sentence twice in a row sounds like a machine: order and question take turns.
  const wanted: LineId = x.no ? (inside ? "safe.stay" : order) : checkLine(m, m.unsafe!);
  if (x.no || x.place) put(m.lastSaid.includes(wanted) ? (wanted === order || wanted === "safe.stay" ? checkLine(m, m.unsafe!) : inside && m.said["safe.stay"] ? "safe.stay" : order) : wanted);
  // After some unclear answers on a road the help begins. Everywhere else it waits for a clear yes: who
  // cannot make a place safe calls for help and leaves it at that.
  if (!x.no && danger === "traffic" && (m.checks.safe ?? 0) >= 3) {
    m.unsafe = null;
    for (const d of m.danger) m.settled.add(d);
    m.danger.clear();
    say.length = 0;
    return next(m, say, x.fresh, x.conflict);
  }
  return answer(true);
}

/** Goes on with the plan or with the questions, whatever is more urgent. */
function next(m: Mind, say: Say[], fresh: FactId[], conflict: FactId | null): Answer {
  const put = (l: LineId) => {
    if (!say.includes(l)) say.push(l);
  };
  const plan = planFor(m);
  if (plan !== m.plan) {
    m.plan = plan;
    m.done = new Set();
    if (plan === "heart") {
      if (!say.includes("clear.unsure")) put(m.known.breathing?.value === "odd" ? "clear.gasps" : "heart.1");
      if (!m.said["place.sent"]) put("place.sent");
    }
  }
  const kind = kindOf(m);
  const checkNow = (c: Check): Answer => {
    put(checkLine(m, c));
    m.check = c;
    m.checks[c] = (m.checks[c] ?? 0) + 1;
    m.asking = null;
    return { say: remember(m, say), fresh, conflict };
  };

  /* What has to be known before the hands begin, because the wrong way would hurt this person. */
  if (kind === "unknown" && (m.plan === "choking" || ((m.plan === "heart" || m.plan === "side") && relative(m))) && !m.askedKind) {
    // Asked once. Without an answer the way that is safe for every age begins: seconds count.
    m.askedKind = true;
    return ask(m, say, "age", fresh, conflict);
  }
  const noAir = m.body.cough !== null || ["none", "hard"].includes(m.known.breathing?.value ?? "");
  if (m.plan === "choking" && !noAir && !m.checks.cough) return checkNow("cough");

  // The reading back was interrupted. Nobody waits for it while somebody is dying.
  const at = m.known.place?.value;
  if (at?.enough && !m.placeSure) {
    if (m.plan === null || !URGENT.has(m.plan)) {
      say.push("place.read", { slot: "place", text: prettyPlace(at.says, m.lang) });
      return checkNow("confirm");
    }
    m.placeSure = true;
    if (!m.said["place.sent"]) put("place.sent");
  }

  const open = missing(m);
  const steps = m.plan ? stepsOf(m, m.plan).filter((s) => !m.done.has(s) && !(s === "heart.aed" && m.aed !== "unknown")) : [];
  const urgent = m.plan !== null && URGENT.has(m.plan);

  // Two hurt people are worse than one: on a road the first look goes round.
  if (urgent && open.includes("danger") && m.plan !== "choking" && m.plan !== "cough") return ask(m, say, "danger", fresh, conflict);

  if (steps.length) {
    // First the hands, when it is about life. Otherwise the questions that decide, and then the hands.
    // A burn is cooled and nobody vomits, whoever it is and however he is: that comes together with the next question.
    if (EARLY.has(m.plan!) && open.length && m.done.size === 0 && !nextDependsOnAge(m, m.plan!)) {
      m.done.add(steps[0]);
      m.told++;
      put(steps[0]);
      return ask(m, say, open[0], fresh, conflict);
    }
    const vital = open.filter((f) => f === "awake" || f === "breathing" || f === "danger" || f === "happened");
    if (urgent || !vital.length) {
      // Awake and breathing: now there is time to ask the age, when a baby or a child would be helped in another way.
      if (!urgent && kind === "unknown" && relative(m) && !m.askedKind && nextDependsOnAge(m, m.plan!)) {
        m.askedKind = true;
        return ask(m, say, "age", fresh, conflict);
      }
      if (m.plan === "heart" && !m.said.speaker) put("speaker");
      // Two sentences at a time, so that they can be done.
      const many = m.plan === "heart" && say.length < 2 ? 2 : 1;
      for (const s of steps.slice(0, many)) {
        // "Is there a defibrillator near you?" waits for an answer. No order comes after it.
        if (say.includes("heart.aed")) break;
        if (s === "heart.aed") m.aed = "asked";
        for (const line of [s, ...(COVERS[s] ?? [])]) m.done.add(line);
        m.told++;
        put(s);
      }
      // While the blows are given there is time for the one question that decides about the pulls.
      if (m.plan === "choking" && maybePregnant(m) && !m.body.large && !m.body.wheelchair && kind !== "child" && !m.checks.pregnant) return checkNow("pregnant");
      // One question goes along with a calm instruction, never with an urgent one.
      if (!urgent && steps.length === 1 && open.length) return ask(m, say, open[0], fresh, conflict);
      m.asking = say.includes("birth.breath") ? "breathing" : null;
      return { say: remember(m, say), fresh, conflict };
    }
  }
  if (open.length) return ask(m, say, open[0], fresh, conflict);

  /* Everything is known and told: the dispatcher stays. */
  if (m.plan === "heart") put(m.lastSaid.includes("heart.count") ? "good" : "heart.count");
  else if (m.plan === "choking") {
    const on = kind === "baby" ? "choke.baby.on" : "choke.on";
    // "It is not working" must never hear "good".
    // After some rounds he asks. Nobody goes on for ever without looking at her.
    if (!say.length && (m.said[on] ?? 0) >= 2 * ((m.said["ask.changed"] ?? 0) + 1) && m.lastSaid.includes(on)) put("ask.changed");
    else if (!say.includes(on)) put(m.lastSaid.includes("good") ? on : "good");
  }
  else if (nobodyHurt(m)) put(m.said["end.unhurt"] ? "end.near" : "end.unhurt");
  else if (!m.said["end.wait"] && !m.said["self.wait"]) {
    put(m.self ? "self.wait" : "end.wait");
    if (!m.said["people.door"] && !m.self) put("people.door");
    // Whoever has fallen stays where he is, whatever the door does.
    if (m.self && !m.said["self.door"] && !m.said["self.still"]) put("self.door");
  } else if (!m.said["ask.illness"] && !m.said["self.illness"]) put(m.self ? "self.illness" : "ask.illness");
  else put(m.lastSaid.includes("ask.changed") || m.lastSaid.includes("self.changed") ? "end.near" : m.self ? "self.changed" : "ask.changed");
  m.asking = null;
  return { say: remember(m, say), fresh, conflict };
}

function ask(m: Mind, say: Say[], f: FactId, fresh: FactId[], conflict: FactId | null): Answer {
  const q = question(m, f);
  // A line that asks the same thing already stands there.
  const asks = say.some((s) => typeof s === "string" && /^(clear\.|calm\.1|calm\.2)/.test(s) && s !== "clear.gasps" && s !== "clear.unsure");
  if (!asks) say.push(q);
  m.asked[f] = (m.asked[f] ?? 0) + 1;
  m.asking = f;
  if ((m.asked[f] ?? 0) > PATIENCE[f] + (m.patient ? 1 : 0)) m.givenUp.add(f);
  return { say: remember(m, say), fresh, conflict };
}

/** Puts new facts beside the old ones and finds what changed, what was corrected and what cannot be. */
function merge(m: Mind, u: Understanding, change: ActId[]): { fresh: FactId[]; conflict: FactId | null } {
  const fresh: FactId[] = [];
  let conflict: FactId | null = null;
  const changed = change.length > 0;
  for (const f of Object.keys(u.facts) as FactId[]) {
    const heard = u.facts[f]!;
    let old = m.known[f];
    if (f === "place" && old && !(old.value as FactValues["place"]).enough && (heard.value as FactValues["place"]).enough) {
      const area = (old.value as FactValues["place"]).says;
      const house = heard.value as FactValues["place"];
      if (AREA.test(area) && !AREA.test(house.says)) heard.value = { ...house, says: `${house.says}, ${area}` } as never;
      // "At home" was no answer yet: the place counts from the moment in which it can be found.
      delete m.known.place;
      old = undefined;
    }
    if (!old) {
      // The place was asked with the first words. Said right then, it still counts as given at once.
      const how = f === "place" && u.part && m.turn <= 2 ? "at-once" : m.asking === f && !(f === "place" && m.turn === 1) ? "asked" : (m.asked[f] ?? 0) > 0 && f !== "place" ? "asked" : m.turn === 1 || (m.asked[f] ?? 0) === 0 ? "at-once" : "asked";
      (m.known as Record<string, unknown>)[f] = { ...heard, turn: m.turn, how, changed: false };
      fresh.push(f);
      continue;
    }
    if (same(f, old.value, heard.value)) continue;
    if (f === "place") {
      const a = old.value as FactValues["place"];
      const b = heard.value as FactValues["place"];
      if (!a.enough || !m.placeSure) {
        // The house number comes in the second sentence: both belong together.
        const joined = !a.enough && !b.enough && a.lacks === "number" && (b.lacks !== "all" || /\d/.test(b.says)) && !b.says.toLowerCase().includes(a.says.toLowerCase()) ? { says: `${a.says}, ${b.says}`, enough: true, lacks: null } : AREA.test(a.says) && !AREA.test(b.says) && !a.enough ? { ...b, says: `${b.says}, ${a.says}` } : b;
        old.value = joined as never;
        old.quote = heard.quote;
        fresh.push(f);
      } else if (b.enough && m.placeSure && !b.says.toLowerCase().includes(a.says.toLowerCase().slice(0, 8))) conflict = "place";
      continue;
    }
    if (f === "happened") {
      const all = [...new Set([...(old.value as ProblemId[]), ...(heard.value as ProblemId[])])];
      if (all.length > (old.value as ProblemId[]).length) {
        old.value = all as never;
        fresh.push(f);
      }
      continue;
    }
    // An age that was told stays, unless it was asked for again. "He has been ill for two years" is no age.
    if (f === "age" && m.asking !== "age" && (old.value as Age).years !== null) continue;
    if (f === "danger") {
      old.value = heard.value as never;
      old.quote = heard.quote;
      fresh.push(f);
      continue;
    }
    if (f === "breathing" || f === "awake") {
      const better = (f === "breathing" && old.value === "yes") || (f === "awake" && (old.value === "dazed" || heard.value === "dazed"));
      const worse = heard.value === "none" || heard.value === "no" || heard.value === "odd" || heard.value === "hard";
      // Getting worse is believed at once. Getting better out of nothing is asked again.
      if (!better && !changed && !worse && m.asking !== f && (old.value === "none" || old.value === "no" || old.value === "odd")) {
        conflict = f;
        if (f === "breathing") delete m.known.breathing;
        else delete m.known.awake;
        continue;
      }
    }
    old.value = heard.value as never;
    old.quote = heard.quote;
    old.changed = true;
    fresh.push(f);
  }
  return { fresh, conflict };
}

function same(f: FactId, a: unknown, b: unknown): boolean {
  if (f === "place") return (a as FactValues["place"]).says.toLowerCase() === (b as FactValues["place"]).says.toLowerCase();
  if (f === "age") return (a as Age).years === (b as Age).years && (a as Age).group === (b as Age).group;
  if (f === "breathing") return a === b || (b === "yes" && (a === "normal" || a === "hard"));
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Nobody has said anything for a while. */
export function quiet(m: Mind): Say[] {
  m.silences++;
  if (m.unsafe) {
    m.check = m.unsafe;
    return aside(m, [checkLine(m, m.unsafe)]);
  }
  if (m.plan === "heart" && m.placeSure) {
    // Whoever pushes has no breath to talk: count along and go on with the instructions. The question comes back.
    if (m.asking) m.asked[m.asking] = Math.max(0, (m.asked[m.asking] ?? 1) - 1);
    m.asking = null;
    m.check = null;
    const s = stepsOf(m, "heart").find((x) => !m.done.has(x) && !(x === "heart.aed" && m.aed !== "unknown"));
    if (s) {
      m.done.add(s);
      m.told++;
      if (s === "heart.aed") m.aed = "asked";
      return remember(m, [s]);
    }
    return remember(m, [m.silences % 2 ? "heart.count" : "good"]);
  }
  return aside(m, [m.silences === 1 ? "still.there" : "still.there.2", ...openQuestion(m)]);
}

export function hangsUp(m: Mind): Say[] {
  return aside(m, ["stay", ...openQuestion(m)]);
}
