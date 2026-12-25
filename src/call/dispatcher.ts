import type { Form, LineId } from "./lines";
import { prettyPlace } from "./understand/pretty";
import type { ActId, Age, FactId, FactValues, Heard, Lang, ProblemId, Understanding } from "./types";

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
export type PlanId =
  | "heart"
  | "heart-child"
  | "heart-baby"
  | "side"
  | "still"
  | "choking"
  | "choking-baby"
  | "blood"
  | "stroke"
  | "fit"
  | "burn"
  | "chest"
  | "air"
  | "allergy"
  | "crash"
  | "injury"
  | "poison"
  | "sugar"
  | "heat"
  | "rest";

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
  /** The address was read back and waits for a yes. */
  confirming: boolean;
  placeSure: boolean;
  /** The caller himself is ill. */
  self: boolean;
  /** Who is ill, in the caller's words. */
  who: string | null;
  plan: PlanId | null;
  /** The next step of the plan. */
  step: number;
  /** How many instructions were given altogether. */
  told: number;
  said: Partial<Record<LineId, number>>;
  /** What was said last, for "say it again". */
  lastSaid: Say[];
  fears: number;
  silences: number;
  helper: boolean;
  aed: "unknown" | "asked" | "none" | "here";
  danger: Set<string>;
  over: boolean;
  /** Facts that stay unknown however often one asks. */
  givenUp: Set<FactId>;
  events: ActId[];
  /** The phone number was begun and is too short. */
  cutNumber: boolean;
}

export function mind(lang: Lang, form: Form = "n"): Mind {
  return {
    lang, form, turn: 0, known: {}, asked: {}, asking: null, confirming: false, placeSure: false, self: false, who: null, plan: null, step: 0, told: 0, said: {},
    lastSaid: [], fears: 0, silences: 0, helper: false, aed: "unknown", danger: new Set(), over: false, givenUp: new Set(), events: [], cutNumber: false,
  };
}

/* ------------------------------------------------------------------ plans */

const PLANS: Record<PlanId, LineId[]> = {
  heart: ["heart.1", "heart.2", "heart.3", "heart.4", "heart.count", "heart.aed", "heart.on", "heart.swap"],
  "heart-child": ["heart.1", "heart.child.breaths", "heart.child", "heart.4", "heart.count", "heart.aed", "heart.on", "heart.swap"],
  "heart-baby": ["heart.1", "heart.child.breaths", "heart.baby", "heart.count", "heart.on"],
  side: ["side.1", "side.2"],
  still: ["side.fell", "side.2"],
  choking: ["choke.back", "choke.pull", "choke.on"],
  "choking-baby": ["choke.baby", "choke.baby.chest", "choke.baby.on"],
  blood: ["blood.press", "blood.lie", "blood.thing"],
  stroke: ["stroke.1", "ask.last-well", "stroke.2"],
  fit: ["fit.1", "fit.2"],
  burn: ["burn.1", "burn.2"],
  chest: ["chest.1", "chest.2"],
  air: ["air.1", "air.2"],
  allergy: ["allergy.1", "allergy.2"],
  crash: ["crash.1"],
  injury: ["injury.1"],
  poison: ["poison.1"],
  sugar: ["sugar.1"],
  heat: ["heat.1"],
  rest: ["rest.1"],
};

const BY_PROBLEM: [ProblemId, PlanId][] = [
  ["choking", "choking"],
  ["bleeding", "blood"],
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

const isBaby = (a?: Age) => a?.group === "baby";
const isChild = (a?: Age) => a?.group === "child";

/** What has to be done with the hands, from what is known now. Null: too little is known. */
export function planFor(m: Mind): PlanId | null {
  const { awake, breathing, happened, age, bleeding } = m.known;
  const problems = happened?.value ?? [];
  const out = awake?.value === "no";
  const b = breathing?.value;
  if (b === "none" && !(awake?.value === "yes") && !problems.includes("choking")) return heart(age?.value);
  if (out && (b === "none" || b === "odd" || (b === "hard" && !problems.includes("seizure")))) return heart(age?.value);
  if (out && m.givenUp.has("breathing")) return heart(age?.value);
  // Whoever shakes is left to shake; the breathing is looked at afterwards.
  if (problems.includes("seizure") && !m.events.includes("fit-over") && b !== "normal") return "fit";
  if (out && (b === "normal" || b === "yes")) return problems.some((p) => p === "traffic" || p === "fall") ? "still" : "side";
  if (out) return null;
  if (problems.includes("choking") && !m.events.includes("thing-out")) return isBaby(age?.value) ? "choking-baby" : "choking";
  if (bleeding?.value === "heavy") return "blood";
  for (const [p, plan] of BY_PROBLEM) if (problems.includes(p) && !(p === "bleeding" && bleeding?.value === "none")) return plan;
  return null;
}

function heart(age?: Age): PlanId {
  return isBaby(age) ? "heart-baby" : isChild(age) ? "heart-child" : "heart";
}

const URGENT = new Set<PlanId>(["heart", "heart-child", "heart-baby", "choking", "choking-baby", "blood", "fit"]);

/* -------------------------------------------------------------- questions */

const TRAUMA: ProblemId[] = ["traffic", "fall", "injury", "electricity"];
const CROWD: ProblemId[] = ["traffic", "electricity", "poison", "drowning"];

/** Whether a question makes sense in this call. */
export function matters(f: FactId, m: Mind): boolean {
  const p = m.known.happened?.value ?? [];
  // While somebody pushes, only what the crew needs is asked.
  if (m.plan?.startsWith("heart") && (f === "bleeding" || f === "danger")) return false;
  if (f === "people") return p.some((x) => CROWD.includes(x)) && !m.self;
  if (f === "bleeding") return p.some((x) => TRAUMA.includes(x)) || p.includes("bleeding") || m.known.bleeding?.value === "some";
  if (f === "danger") return p.some((x) => ["traffic", "electricity", "poison", "drowning"].includes(x));
  if (f === "awake" || f === "breathing") return !m.self;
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
    if (f === "bleeding") return !m.known.bleeding || (m.known.bleeding.value === "some" && !(m.asked.bleeding ?? 0));
    if (f === "breathing") {
      const b = m.known.breathing?.value;
      // "He breathes" is not enough for somebody who does not wake up.
      return !b || (b === "yes" && m.known.awake?.value === "no" && (m.asked.breathing ?? 0) < 2);
    }
    return !m.known[f];
  });
}

/** The words for a question, which change when it is asked again. */
function question(m: Mind, f: FactId): LineId {
  const n = m.asked[f] ?? 0;
  if (m.self) {
    if (f === "age") return "self.age";
  }
  switch (f) {
    case "place": {
      const p = m.known.place?.value;
      if (p && !p.enough && n < 4) return p.lacks === "number" && !m.said["place.number"] ? "place.number" : /nhà|\bnha\b|bếp|home|house|kitchen|bathroom|bedroom|garden|flat|apartment/i.test(p.says) && !m.said["place.home"] ? "place.home" : p.lacks === "name" && !m.said["place.name"] ? "place.name" : "place.around";
      return n === 0 ? "hello" : (["place.around", "place.again", "place.ask-somebody", "calm.2"] as const)[n % 4];
    }
    case "happened": return n === 0 ? "ask.happened" : "ask.happened.again";
    case "awake": return n === 0 ? "ask.awake" : "ask.awake.again";
    case "breathing": return m.known.breathing?.value === "yes" ? "ask.breathing.how" : n === 0 ? "ask.breathing" : "ask.breathing.look";
    case "people": return "ask.people";
    case "age": return "ask.age";
    case "bleeding": return m.known.bleeding?.value === "some" ? "ask.bleeding.much" : "ask.bleeding";
    case "danger": return "ask.danger";
    case "phone": return m.cutNumber ? "ask.phone.again" : "ask.phone";
  }
}

/** How often a question is asked before the dispatcher goes on without the answer. */
const PATIENCE: Record<FactId, number> = { place: 99, happened: 2, awake: 2, breathing: 2, people: 1, age: 1, bleeding: 2, danger: 1, phone: 2 };

/* ------------------------------------------------------------------ hear */

export interface Answer {
  say: Say[];
  /** What was understood in this turn for the first time or in a new way. */
  fresh: FactId[];
  /** Two things that cannot both be true. */
  conflict: FactId | null;
}

const DANGER_LINE = { traffic: "safe.traffic", fire: "safe.fire", electricity: "safe.electricity", water: "safe.water", gas: "safe.gas", violence: "safe.violence", falling: "safe.falling" } as const;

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

export function hear(m: Mind, u: Understanding): Answer {
  m.turn++;
  m.silences = 0;
  m.cutNumber = !!u.cutNumber;
  const has = (a: ActId) => u.acts.includes(a);
  const say: Say[] = [];
  const put = (...lines: LineId[]) => {
    for (const l of lines) if (!say.includes(l)) say.push(l);
  };

  /* Small things that need no thinking. */
  if (has("repeat")) return { say: remember(m, ["again.short", ...m.lastSaid.filter((s) => s !== "again.short")]), fresh: [], conflict: null };
  if (has("hold-on") && !Object.keys(u.facts).length) {
    put("wait.for-you");
    return { say: keepLast(m, say), fresh: [], conflict: null };
  }

  if (u.self === true && !m.known.awake) {
    // Whoever tells about the own pain is awake and breathes.
    m.self = true;
    m.form = "n";
  } else if (u.who?.sex) m.form = u.who.sex === "male" ? "m" : "f";
  if (u.who && (!m.who || /^(he|she|they|it|nó|anh|chị|ông|bà)$/i.test(m.who))) m.who = u.who.says;

  /* What is new, and what contradicts what was said before. */
  const change = u.acts.filter((a) => CHANGES.includes(a));
  m.events.push(...change);
  const before = { awake: m.known.awake?.value, breathing: m.known.breathing?.value };
  const { fresh, conflict } = merge(m, u, change);
  if (m.self) {
    m.known.awake ??= { value: "yes", quote: "", turn: m.turn, how: "at-once", changed: false };
    m.known.breathing ??= { value: "yes", quote: "", turn: m.turn, how: "at-once", changed: false };
  }

  if (has("helper-here") || has("doctor-here")) m.helper = true;
  if (has("aed-here")) m.aed = "here";
  if (has("no-aed")) m.aed = "none";
  for (const f of u.unknown) if ((m.asked[f] ?? 0) >= PATIENCE[f]) m.givenUp.add(f);

  /* The crew has come: the only moment in which the dispatcher ends the call. */
  if (has("crew-here")) {
    m.over = true;
    m.asking = null;
    return { say: remember(m, ["end.crew"]), fresh, conflict: null };
  }

  /* 1. Danger for the caller comes before everything. */
  const dangers = (m.known.danger?.value ?? []).filter((d) => !m.danger.has(d));
  for (const d of dangers) m.danger.add(d);
  if (dangers.length) put(DANGER_LINE[dangers[0]]);

  /* 2. The address: read it back once, as soon as it can be found. */
  if (m.confirming) {
    if (has("no") && !u.facts.place) {
      delete m.known.place;
      m.confirming = false;
      m.placeSure = false;
      put("place.wrong");
      m.asking = "place";
      m.asked.place = (m.asked.place ?? 0) + 1;
      return { say: remember(m, say), fresh, conflict };
    }
    if (!u.facts.place) {
      m.confirming = false;
      m.placeSure = true;
      if (!m.said["place.sent"]) put("place.sent");
    }
  }
  const place = m.known.place?.value;
  // A street and a sign are better than nothing: after some questions the crew starts with what there is.
  let taken = false;
  if (place && !place.enough && place.lacks !== "all" && (m.asked.place ?? 0) >= 4) {
    place.enough = true;
    taken = true;
  }
  const newPlace = (fresh.includes("place") || taken) && !!place?.enough;
  const plan = conflict === "awake" || conflict === "breathing" ? null : planFor(m);
  const life = plan !== null && URGENT.has(plan);
  if (conflict === "place") {
    put("place.two");
    m.asking = "place";
    delete m.known.place;
    m.placeSure = false;
    return { say: remember(m, say), fresh, conflict };
  }
  if (newPlace && place) {
    say.push("place.read", { slot: "place", text: prettyPlace(place.says, m.lang) });
    if (life) {
      // Somebody is dying: say it and go on, the caller will protest if it is wrong.
      put("place.sent");
      m.placeSure = true;
    } else {
      put("place.right");
      m.confirming = true;
      m.asking = null;
      if (!Object.keys(u.facts).some((f) => f !== "place") || missing(m).length) return { say: remember(m, say), fresh, conflict };
    }
  }

  /* 3. An answer to what the caller does or asks. */
  if (has("bye")) put("stay");
  if (has("how-long")) put(place?.enough ? "why.questions" : "why.place");
  if (has("vomits") && m.known.awake?.value !== "yes" && plan !== "heart") put("side.vomit");
  if (has("thing-out") && plan === null) put("choke.out");
  if (has("doctor-here")) put("people.doctor");

  /* 4. Two answers that do not fit together. */
  if (conflict === "breathing") {
    put("clear.breathing");
    return ask(m, say, "breathing", fresh, conflict);
  }
  if (conflict === "awake") {
    put("clear.awake");
    return ask(m, say, "awake", fresh, conflict);
  }
  if (m.known.awake?.value === "yes" && m.known.breathing?.value === "none" && !m.known.happened?.value.includes("choking")) {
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
    } else if (u.unknown.includes("place")) put("place.ask-somebody");
    else put(question(m, "place"));
    m.asked.place = (m.asked.place ?? 0) + 1;
    m.asking = "place";
    m.confirming = false;
    return { say: remember(m, say), fresh, conflict };
  }

  /* 6. What the hands have to do. */
  if (plan && plan !== m.plan) {
    const was = m.plan;
    m.plan = plan;
    m.step = 0;
    if (plan.startsWith("heart")) {
      // One sentence says why, then the hands get to work.
      put(m.known.breathing?.value === "odd" ? "clear.gasps" : change.includes("stopped-breathing") || was ? "change.stopped" : "heart.1");
      if (!m.said["place.sent"]) put("place.sent");
      if (!m.said.speaker) put("speaker");
      m.step = 1;
    }
  } else if (!plan && m.plan && (m.plan.startsWith("heart") || m.plan === "fit" || m.plan.startsWith("chok"))) {
    m.plan = null;
  }

  if (has("woke-up") || (before.awake === "no" && m.known.awake?.value === "yes")) {
    if (m.known.breathing?.value === "none") delete m.known.breathing;
    put("side.awake");
    return next(m, say, fresh, conflict);
  }
  if ((has("breathes-again") || (before.breathing === "none" && ["yes", "normal"].includes(m.known.breathing?.value ?? ""))) && m.known.breathing?.value !== "normal") {
    put("heart.stop");
    m.asking = "breathing";
    m.asked.breathing = 1;
    return { say: remember(m, say), fresh, conflict };
  }
  if (has("fit-over") && !m.known.breathing) {
    put("change.fit-over");
    m.asking = "breathing";
    m.asked.breathing = (m.asked.breathing ?? 0) + 1;
    return { say: remember(m, say), fresh, conflict };
  }
  if (has("got-worse") && !fresh.length) {
    put("change.worse");
    m.asking = "awake";
    return { say: remember(m, say), fresh, conflict };
  }

  const pushing = m.plan?.startsWith("heart") ?? false;
  if (has("tired") || has("cannot")) put(pushing ? (has("cannot") && !has("tired") ? "heart.cannot" : m.helper ? "heart.swap" : "heart.tired") : "calm.hands");
  if (has("afraid")) put(pushing ? "heart.ribs" : "calm.hands");
  if (has("aed-here")) put("aed.on");
  if (has("no-aed")) put("aed.none");
  if (has("helper-here") && !has("tired")) put(pushing ? (m.aed === "unknown" ? "heart.aed" : "heart.swap") : "people.helper");
  if (say.some((s) => s === "heart.aed")) m.aed = "asked";
  if (u.unknown.includes("breathing") && m.known.awake?.value === "no") {
    if ((m.asked.breathing ?? 0) >= 2) {
      m.givenUp.add("breathing");
      put("clear.unsure");
      return next(m, say, fresh, conflict);
    }
    put("ask.breathing.look");
    m.asking = "breathing";
    m.asked.breathing = (m.asked.breathing ?? 0) + 1;
    return { say: remember(m, say), fresh, conflict };
  }
  if (has("help") && !fresh.length) {
    m.fears++;
    put(m.plan ? "calm.hands" : "calm.3");
  }
  return next(m, say, fresh, conflict);
}

const CHANGES: ActId[] = ["stopped-breathing", "breathes-again", "woke-up", "passed-out", "vomits", "got-worse", "got-better", "thing-out", "fit-over"];

/** Goes on with the plan or with the questions, whatever is more urgent. */
function next(m: Mind, say: Say[], fresh: FactId[], conflict: FactId | null): Answer {
  const put = (l: LineId) => {
    if (!say.includes(l)) say.push(l);
  };
  const plan = planFor(m);
  if (plan !== m.plan && plan) {
    m.plan = plan;
    m.step = 0;
  }
  const open = missing(m);
  const steps = m.plan ? PLANS[m.plan] : [];
  const urgent = m.plan !== null && URGENT.has(m.plan);

  // Two hurt people are worse than one: on a road and with electricity the first look goes round.
  if (urgent && open.includes("danger") && !m.plan!.startsWith("chok")) return ask(m, say, "danger", fresh, conflict);

  if (m.plan && m.step < steps.length) {
    // First the hands, when it is about life. Otherwise the questions that decide, and then the hands.
    const vital = open.filter((f) => f === "awake" || f === "breathing" || f === "danger" || f === "happened");
    if (urgent || !vital.length) {
      // Two sentences at a time, so that they can be done.
      const many = m.plan.startsWith("heart") && say.length < 2 ? 2 : 1;
      let given = 0;
      while (given < many && m.step < steps.length) {
        const s = steps[m.step++];
        if (m.said[s] || (s === "heart.aed" && m.aed !== "unknown") || (s === "heart.swap" && m.helper === false && m.aed === "none")) continue;
        if (s === "heart.aed") m.aed = "asked";
        put(s);
        given++;
        m.told++;
      }
      if (given) {
        // One question goes along with a calm instruction, never with an urgent one.
        if (!urgent && m.step >= steps.length && open.length) return ask(m, say, open[0], fresh, conflict);
        m.asking = null;
        return { say: remember(m, say), fresh, conflict };
      }
    }
  }
  if (open.length) return ask(m, say, open[0], fresh, conflict);

  /* Everything is known and told: the dispatcher stays. */
  const pushing = m.plan?.startsWith("heart");
  if (pushing) put(m.said["heart.count"] && (m.said["heart.count"] ?? 0) <= (m.said.good ?? 0) ? "heart.count" : "good");
  else if (!m.said["end.wait"]) {
    put("end.wait");
    if (!m.said["people.door"] && !m.self) put("people.door");
    if (m.self && !m.said["self.door"]) put("self.door");
  } else if (!m.said["ask.illness"]) put("ask.illness");
  else put((m.said["ask.changed"] ?? 0) % 2 === 0 ? "ask.changed" : "end.near");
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
  if ((m.asked[f] ?? 0) > PATIENCE[f]) m.givenUp.add(f);
  return { say: remember(m, say), fresh, conflict };
}

function keepLast(m: Mind, say: Say[]): Say[] {
  for (const s of say) if (typeof s === "string") m.said[s] = (m.said[s] ?? 0) + 1;
  return say;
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
      // "At home" was no answer yet: the place counts from the moment in which it can be found.
      delete m.known.place;
      old = undefined;
    }
    if (!old) {
      // The place was asked with the first words. Said right then, it still counts as given at once.
      const how = m.asking === f && !(f === "place" && m.turn === 1) ? "asked" : (m.asked[f] ?? 0) > 0 && f !== "place" ? "asked" : m.turn === 1 || (m.asked[f] ?? 0) === 0 ? "at-once" : "asked";
      (m.known as Record<string, unknown>)[f] = { ...heard, turn: m.turn, how, changed: false };
      fresh.push(f);
      continue;
    }
    if (same(f, old.value, heard.value)) continue;
    if (f === "place") {
      const a = old.value as FactValues["place"];
      const b = heard.value as FactValues["place"];
      if (!a.enough || m.confirming) {
        // The house number comes in the second sentence: both belong together.
        const joined = !a.enough && !b.enough && a.lacks === "number" && !b.says.toLowerCase().includes(a.says.toLowerCase()) ? { says: `${a.says}, ${b.says}`, enough: true, lacks: null } : b;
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
  const pushing = m.plan?.startsWith("heart");
  if (pushing && m.placeSure) {
    // Whoever pushes has no breath to talk: count along and go on with the instructions.
    const plan = PLANS[m.plan!];
    const say: Say[] = [];
    while (m.step < plan.length && !say.length) {
      const s = plan[m.step++];
      if (!m.said[s]) {
        say.push(s);
        m.told++;
      }
    }
    if (!say.length) say.push(m.silences % 2 ? "heart.count" : "good");
    return remember(m, say);
  }
  const line: LineId = m.silences === 1 ? "still.there" : "still.there.2";
  return keepLast(m, [line]);
}

export function hangsUp(m: Mind): Say[] {
  return remember(m, ["stay"]);
}
