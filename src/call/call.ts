import { leadsTo, type Address } from "./address";
import { answersTo, QUESTION_OF, shuffled, type Means, type Random, type Topic } from "./answers";
import { hangsUp, hear, lost, mind, missing, open, quiet, type Known, type Mind, type Say } from "./dispatcher";
import { spoken, type Form, type MoodId, type Spoken } from "./lines";
import { review, type Review } from "./review";
import { ARRIVAL, fill, situation as byId, type Choice, type Moment, type Situation, type SituationChange, type Truth } from "./situations";
import type { ActId, FactId, FactValues, Lang, Understanding } from "./types";
import { understandWith } from "./understand";
import { prettyPlace } from "./understand/pretty";
import { samePlace } from "./understand/score";
import { shortOf } from "./words";

/** One call, from the dispatcher's "hello" to the look back. It makes no sound and hears nothing: see talk.ts. */

export interface CallOptions {
  lang: Lang;
  /** A situation, one of the game's own, or null: the learner tells whatever he likes. */
  situation?: Situation | string | null;
  /** The learner's own address instead of the one of the situation. "" when it is still unknown. */
  own?: string | null;
  /** Milliseconds, for tests. */
  now?: () => number;
  /**
   * Who looks, when the caller says that he does not know yet. "self": the call tells at once what there is to
   * see. "told": there is a scene in which somebody really has to look, and only `look()` opens what is hidden.
   */
  looks?: "self" | "told";
  /** 0 to 1, for the order of the answers. */
  random?: Random;
}

/** What the dispatcher says in one turn. The address the caller gave stands between recorded sentences. */
export interface Utterance {
  text: string;
  mood: MoodId;
  parts: (Spoken | { slot: "place"; text: string })[];
}

export type Entry =
  | { by: "dispatcher"; at: number; utterance: Utterance }
  | { by: "learner"; at: number; text: string; way: Way; understood: FactId[]; acts: ActId[] }
  /** Something changes, and the learner has to tell it. */
  | { by: "scene"; at: number; id: string; text: string };

export type Way = "spoken" | "typed" | "chosen";

export interface FactView {
  fact: FactId;
  /** "On Nguyễn Trãi Street", "Does not answer". */
  short: string;
  /** Given in the turn that has just passed. */
  fresh: boolean;
  enough: boolean;
}

export interface OfferedChoice {
  id: string;
  text: string;
}

export interface CallState {
  stage: "ringing" | "talking" | "ended";
  log: Entry[];
  /** What the dispatcher has just said. */
  now: Utterance | null;
  /** What the learner sees at this moment, if the call has a situation. */
  scene: string | null;
  facts: FactView[];
  asking: FactId | null;
  /** What still has to be told, the next question first. */
  open: FactId[];
  /** Four answers of one kind to what is asked now, in a new order each time. Nothing here tells which is true. */
  choices: OfferedChoice[];
  /** What these answers are about, so that a screen can lay out four numbers differently from four sentences. */
  asks: Topic | null;
  /** The dispatcher tells what to do with the hands. */
  helping: boolean;
  /** The dispatcher has allowed to hang up. */
  mayHangUp: boolean;
  review: Review | null;
}

export type CallEvent =
  | { type: "dispatcher"; utterance: Utterance }
  /** `right`: null where nobody can tell, in a call of the learner's own. */
  | { type: "fact"; fact: FactId; value: unknown; right: boolean | null }
  | { type: "scene"; id: string; text: string }
  | { type: "ended"; review: Review };

export interface Call {
  readonly state: CallState;
  readonly lang: Lang;
  /** The dispatcher picks up. */
  start(): void;
  /** What the learner said, typed or chose. Resolves when the dispatcher has an answer. */
  /** `others`: what recognition thought it might have been as well. */
  say(text: string, way?: Way, others?: string[]): Promise<Understanding>;
  choose(id: string): Promise<Understanding>;
  /** Nothing was heard for some seconds: the dispatcher asks whether somebody is there. */
  quiet(): void;
  /** The game changes the situation: the learner sees it and has to tell it. */
  change(change: SituationChange): void;
  /** The caller has looked, shaken or listened: what was hidden about this can be known from now on. */
  look(topic: Topic): void;
  /** Offers the answers anew, because the caller has seen something. Nobody speaks and no turn passes. */
  again(): void;
  /** The crew stands at the address that was told, and nobody is there: the dispatcher asks once more. */
  lost(): void;
  /** The learner ends the call. Before the dispatcher allows it, he is asked once to stay. */
  hangUp(): "stay" | "ended";
  onState(listener: (state: CallState) => void): () => void;
  onEvent(listener: (event: CallEvent) => void): () => void;
}

export function createCall(options: CallOptions): Call {
  return new OneCall(options);
}

const isSomewhere = (p: FactValues["place"]) => p.enough || p.lacks !== "all" || /home|house|flat|kitchen|garden|nhà|bếp|\bnha\b/iu.test(p.says);
const nothing = (): Understanding => ({ facts: {}, unknown: [], acts: [], who: null, body: { pregnant: null, large: null, wheelchair: null, cough: null }, self: null, panic: 0 });

class OneCall implements Call {
  readonly lang: Lang;
  state: CallState = { stage: "ringing", log: [], now: null, scene: null, facts: [], asking: null, open: [], choices: [], asks: null, helping: false, mayHangUp: false, review: null };
  private mind: Mind;
  private situation: Situation | null;
  private truth: Truth | null;
  private own: string | null;
  private began = 0;
  private now: () => number;
  private placeAt: number | null = null;
  private sureAt: number | null = null;
  private random: Random;
  private looks: "self" | "told";
  private topic: Topic | null = null;
  /** What the caller has looked at more closely. */
  private looked = new Set<Topic>();
  /** The address at which the crew found nobody. */
  private astray: string | null = null;
  private waiting: SituationChange[] = [];
  private shown: { change: SituationChange; told: boolean }[] = [];
  private active: SituationChange | null = null;
  private first: Partial<Record<FactId, { value: unknown; right: boolean | null }>> = {};
  private chosen: { choice: Choice; text: string }[] = [];
  private offered: Choice[] = [];
  private askedToStay = false;
  private turnsAfterAll = 0;
  private idle = 0;
  private turnsSince = 0;
  private ticket = 0;
  private stateListeners = new Set<(s: CallState) => void>();
  private eventListeners = new Set<(e: CallEvent) => void>();

  constructor(o: CallOptions) {
    this.lang = o.lang;
    this.situation = o.situation === undefined || o.situation === null ? null : typeof o.situation === "string" ? byId(o.situation) : o.situation;
    this.truth = this.situation ? { ...this.situation.truth } : null;
    this.own = o.own ?? null;
    if (this.truth && this.own !== null) this.truth.place = null;
    this.mind = mind(o.lang, this.situation?.form ?? "n");
    this.now = o.now ?? (() => performance.now());
    this.random = o.random ?? Math.random;
    this.looks = o.looks ?? "self";
    this.waiting = [...(this.situation?.changes ?? [])];
    this.state.scene = this.situation?.see[o.lang] ?? null;
  }

  onState(l: (s: CallState) => void) {
    this.stateListeners.add(l);
    return () => void this.stateListeners.delete(l);
  }
  onEvent(l: (e: CallEvent) => void) {
    this.eventListeners.add(l);
    return () => void this.eventListeners.delete(l);
  }
  private set(s: Partial<CallState>) {
    this.state = { ...this.state, ...s };
    for (const l of this.stateListeners) l(this.state);
  }
  private emit(e: CallEvent) {
    for (const l of this.eventListeners) l(e);
  }
  private at() {
    return Math.round(this.now() - this.began);
  }

  start() {
    if (this.state.stage !== "ringing") return;
    this.began = this.now();
    this.set({ stage: "talking" });
    this.speak(open(this.mind));
  }

  async say(text: string, way: Way = "spoken", others: string[] = []): Promise<Understanding> {
    const empty = nothing();
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean || this.state.stage !== "talking") return empty;
    const ticket = ++this.ticket;
    const asked = this.mind.check ?? this.mind.asking;
    const u = await understandWith({ text: clean, others, lang: this.lang, asked, self: this.mind.self ? true : this.mind.turn ? false : null });
    // Whoever speaks twice quickly is heard twice; an answer of a slow model that comes too late is dropped.
    if (ticket !== this.ticket || this.state.stage !== "talking") return u;
    this.take(clean, way, u);
    return u;
  }

  async choose(id: string): Promise<Understanding> {
    const n = Number(id.split("-")[1]);
    const choice = this.offered[n];
    if (!choice) return nothing();
    const text = this.words(choice.text[this.lang]);
    this.chosen.push({ choice, text });
    if (!choice.means || !Object.keys(choice.means).length || this.state.stage !== "talking") return this.say(text, "chosen");
    this.ticket++;
    const u = this.meant(choice.means, text);
    this.take(text, "chosen", u, choice);
    return u;
  }

  /** A button tells its meaning itself. */
  private meant(means: Means, text: string): Understanding {
    const own = (x: Means["street"]) => (typeof x === "string" ? x : x?.[this.lang]);
    const topic = this.topic;
    const acts = means.acts ?? [];
    const part = (["street", "number", "near"] as const).flatMap((kind) => (own(means[kind]) ? [{ kind, says: own(means[kind])! }] : []))[0];
    const fact = topic === "street" || topic === "number" || topic === "near" || topic === "somewhere" || topic === "find-out" ? "place" : (this.mind.asking ?? null);
    const s = this.situation;
    const who = topic === "happened" && s ? { says: s.who[this.lang], sex: s.form === "m" ? ("male" as const) : s.form === "f" ? ("female" as const) : null, grown: !["baby", "child"].includes(s.truth.age.group) } : null;
    const facts: Means["facts"] = {
      // "He has passed out" tells the state as well, also where a button names only the event.
      ...(acts.includes("passed-out") && { awake: "no" }),
      ...(acts.includes("woke-up") && { awake: "yes" }),
      ...(acts.includes("stopped-breathing") && { breathing: "none" }),
      ...(acts.includes("breathes-again") && { breathing: "yes" }),
      ...means.facts,
    };
    return {
      ...nothing(), acts, part, who, said: text, amiss: means.amiss, sure: true,
      facts: Object.fromEntries(Object.entries(facts).map(([f, value]) => [f, { value, quote: text }])),
      unknown: acts.includes("dont-know") && fact ? [fact] : [],
      body: { ...nothing().body, ...means.body },
      self: s ? false : null,
    };
  }

  private take(text: string, way: Way, u: Understanding, choice?: Choice) {
    const m = this.mind;
    const known = { ...m.known };
    const answer = hear(m, { ...u, said: text });
    const at = this.at();
    // A wrong address is none: only from the right one on somebody knows where to go.
    if (!m.known.place?.value.enough || this.placeRight() === false) this.placeAt = null;
    else this.placeAt ??= at;
    if (!m.placeSure) this.sureAt = null;
    else this.sureAt ??= at;
    for (const f of answer.fresh) {
      if (f === "place" && !m.known.place?.value.enough) continue;
      const right = this.isRight(f);
      if (!this.first[f]) this.first[f] = { value: m.known[f]?.value, right };
      this.emit({ type: "fact", fact: f, value: m.known[f]?.value, right });
    }
    // What is not true leaves the change open: it can still be told.
    if (choice?.worth !== "bad") this.told(u, known);
    const looks = this.topic;
    this.set({
      log: [...this.state.log, { by: "learner", at, text, way, understood: Object.keys(u.facts) as FactId[], acts: u.acts }],
    });
    this.speak(answer.say, answer.fresh);
    const unsure = u.acts.includes("dont-know") || u.unknown.length > 0 || (looks === "confirm" && u.acts.includes("hold-on"));
    // Somebody was told to stop the cars: whatever the caller answers, he sees now what has come of it.
    if (looks && !m.over && this.looks === "self" && (unsure || (looks === "safe" && !this.looked.has("safe") && !!this.situation?.hidden?.safe))) this.look(looks);
    if (m.over) this.set({ mayHangUp: true, choices: [], asks: null });
    else this.goOn();
  }

  /** Whether the learner has told what has just changed. */
  private told(u: Understanding, before: Mind["known"]) {
    const a = this.active;
    if (!a) return;
    const byAct = a.tells.some((t) => u.acts.includes(t));
    const byFact = (Object.keys(a.truth) as (keyof Truth)[]).some((f) => {
      const v = u.facts[f as FactId]?.value;
      return v !== undefined && JSON.stringify(v) === JSON.stringify(a.truth[f]) && JSON.stringify(before[f as FactId]?.value) !== JSON.stringify(v);
    });
    if (byAct || byFact) {
      this.shown.find((s) => s.change === a)!.told = true;
      this.active = null;
    }
  }

  /** The situation goes on: something changes, or the crew arrives. */
  private goOn() {
    if (!this.situation || this.active) return;
    const next = this.waiting[0];
    // After a wrong answer the dispatcher may have nothing left to tell. The scene goes on all the same.
    const idle = (this.mind.said["end.wait"] ?? 0) > 0 && this.mind.asking === null ? ++this.idle : 0;
    // Nor does it wait for ever for somebody who has told something else than there is to see.
    const long = this.mind.placeSure && ++this.turnsSince >= 18;
    if (next && this.mind.placeSure && (this.mind.told >= next.after || idle >= 2 || long)) {
      this.waiting.shift();
      this.turnsSince = 0;
      this.change(next);
      return;
    }
    const m = this.mind;
    const through = !this.waiting.length && m.placeSure && !missing(m).some((f) => f !== "phone") && m.check === null && (m.plan === null || !!m.said["end.wait"] || !!m.said["heart.on"] || (m.said["choke.out"] ?? 0) > 0);
    if ((through && ++this.turnsAfterAll >= 2) || (long && !this.waiting.length)) {
      // Nobody comes to an address that is wrong. The crew calls back once, and then has to search.
      if (this.astray === null && this.placeRight() === false) this.lost();
      else this.change(ARRIVAL);
    }
  }

  lost() {
    if (this.state.stage !== "talking" || this.mind.over || this.astray !== null) return;
    this.astray = prettyPlace(this.mind.known.place?.value.says ?? "", this.lang);
    this.turnsAfterAll = this.turnsSince = 0;
    this.placeAt = null;
    this.speak(lost(this.mind));
  }

  look(topic: Topic) {
    const s = this.situation;
    if (!s || this.state.stage !== "talking") return;
    const text = s.hidden?.[topic]?.[this.lang] ?? (this.shown.length && !["street", "number", "near", "confirm", "age"].includes(topic) ? null : s.see[this.lang]);
    this.looked.add(topic);
    if (topic === "confirm") this.looked.add("number");
    if (text && text !== this.state.scene) {
      this.set({ scene: text, log: [...this.state.log, { by: "scene", at: this.at(), id: `look-${topic}`, text }] });
      this.emit({ type: "scene", id: `look-${topic}`, text });
    }
    this.offer();
  }

  again() {
    if (this.state.stage === "talking") this.offer();
  }

  change(change: SituationChange) {
    this.active = change;
    this.shown.push({ change, told: false });
    if (this.truth) this.truth = { ...this.truth, ...change.truth };
    const text = change.see[this.lang];
    this.set({ scene: text, log: [...this.state.log, { by: "scene", at: this.at(), id: change.id, text }] });
    this.offer();
    this.emit({ type: "scene", id: change.id, text });
  }

  quiet() {
    if (this.state.stage !== "talking" || this.mind.over) return;
    this.speak(quiet(this.mind));
    this.goOn();
  }

  hangUp(): "stay" | "ended" {
    if (this.state.stage === "ended") return "ended";
    if (this.state.stage === "talking" && !this.mind.over && !this.askedToStay) {
      this.askedToStay = true;
      this.speak(hangsUp(this.mind));
      return "stay";
    }
    const result = review({
      mind: this.mind,
      situation: this.situation,
      lang: this.lang,
      own: this.own || null,
      placeAt: this.placeAt,
      hungUp: this.state.stage === "talking" && !this.mind.over,
      shown: this.shown.map(({ change, told }) => ({ id: change.id, see: change.see[this.lang], told })),
      first: this.first,
      chosen: this.chosen,
      place: this.mind.known.place?.value.enough ? { says: prettyPlace(this.mind.known.place.value.says, this.lang), right: this.placeRight(), sureAfter: this.sureAt } : null,
      astray: this.astray,
    });
    this.ticket++;
    this.set({ stage: "ended", review: result, choices: [], asks: null, asking: null });
    this.emit({ type: "ended", review: result });
    return "ended";
  }

  /* ------------------------------------------------------------ the inside */

  private speak(say: Say[], fresh: FactId[] = []) {
    const form: Form = this.mind.form;
    const parts = say.map((s) => (typeof s === "string" ? spoken(s, this.lang, form) : s));
    const mood = (parts.find((p): p is Spoken => "mood" in p)?.mood ?? "calm") as MoodId;
    const utterance: Utterance = { text: parts.map((p) => ("slot" in p ? `${p.text}.` : p.text)).join(" "), mood, parts };
    const m = this.mind;
    const order = missing(m);
    this.set({
      log: [...this.state.log, { by: "dispatcher", at: this.at(), utterance }],
      now: utterance,
      asking: m.asking,
      open: order,
      helping: m.plan !== null && m.told > 0,
      // What was said when the place was asked for is no address as long as nobody could find it.
      facts: (Object.keys(m.known) as FactId[]).filter((f) => m.known[f]!.quote && (f !== "place" || isSomewhere(m.known.place!.value))).map((f) => ({ fact: f, short: f === "place" ? prettyPlace(m.known.place!.value.says, this.lang) : shortOf(f, m.known[f]!.value as FactValues[typeof f], this.lang), fresh: fresh.includes(f), enough: f !== "place" || !!m.known.place?.value.enough })),
    });
    this.offer();
    this.emit({ type: "dispatcher", utterance });
  }

  private words(text: string): string {
    return fill(text, this.lang, this.truth?.place ?? this.situation?.truth.place ?? null, this.own || null);
  }

  /** The address of the situation in two halves, unless the learner uses the own one. */
  private address(): Address | null {
    const s = this.situation;
    return this.own === null ? (s?.address ?? null) : null;
  }

  /** What the next answer is about. */
  private about(): Topic {
    const m = this.mind;
    if (this.active) return "change";
    if (m.check) return m.check;
    if (m.asking && m.asking !== "place") return m.asking;
    if (!m.asking) {
      const last = m.lastSaid.filter((s): s is Exclude<Say, object> => typeof s === "string").at(-1);
      return (last && QUESTION_OF[last]) ?? (m.plan ? "doing" : "wait");
    }
    const { street, number, near } = m.halves;
    const place = m.known.place?.value;
    const lacksStreet = (number || near) && !street;
    const lacksDoor = !lacksStreet && (!!street || place?.lacks === "number") && !place?.enough;
    const address = this.address();
    if (!this.situation) return place && place.lacks !== "all" ? "find-out" : m.turn && place ? "find-out" : "somewhere";
    if (lacksDoor) return address && !address.number ? "near" : "number";
    return "street";
  }

  /** Four answers of one kind, always in another order, and without a mark which one is true. */
  private offer() {
    const m = this.mind;
    if (m.over) {
      this.offered = [];
      this.set({ choices: [], asks: null });
      return;
    }
    const s = this.situation;
    const topic = (this.topic = this.about());
    const now: Moment = { asking: m.asking, check: m.check, turn: m.turn, place: m.known.place?.value ?? null, change: this.active?.id ?? null, helping: m.plan !== null && m.told > 0 };
    let list = s?.choices?.(now)?.slice(0, 4);
    if (!list && topic === "change") list = this.active!.say;
    if (!list && m.asking && !m.check) list = m.turn === 0 ? (s?.say?.first ?? s?.say?.[m.asking]) : s?.say?.[m.asking];
    this.offered = list
      ? shuffled(list, this.random)
      : answersTo({ topic, situation: this.address() || !["street", "number", "near"].includes(topic) ? s : null, truth: this.truth, form: s?.form ?? "n", amiss: this.amiss(), hidden: !!s?.hidden?.[topic] && !this.looked.has(topic) && this.situationUnchanged(topic), random: this.random });
    this.set({ asks: topic, choices: this.offered.map((c, i) => ({ id: `${m.turn}.${this.state.log.length}-${i}`, text: this.words(c.text[this.lang]) })) });
  }

  /** After something has changed the caller sees the state of the person without looking closer. */
  private situationUnchanged(topic: Topic) {
    return topic === "awake" || topic === "breathing" ? !this.shown.some((x) => x.change.truth[topic]) : true;
  }

  private placeRight(): boolean | null {
    return this.isRight("place");
  }

  /** The half of the address on the notes that is not the one of the scene. */
  private amiss(): Means["amiss"] | null {
    if (this.placeRight() !== false) return null;
    const { street } = this.mind.halves;
    const address = this.address();
    if (!address || !street) return "street";
    return leadsTo({ street: address.street }, street, this.lang) ? "number" : "street";
  }

  /** What the learner has said against what is to be seen. */
  private isRight(f: FactId): boolean | null {
    const truth = this.truth;
    const said = (this.mind.known[f] as Known | undefined)?.value;
    if (!truth || said === undefined || f === "phone") return null;
    switch (f) {
      case "place":
        return this.isPlace((said as FactValues["place"]).says);
      case "breathing": {
        const bad = (v: string) => v === "none" || v === "odd";
        const a = said as FactValues["breathing"];
        if (truth.awake === "no" && truth.breathing === "hard") return true;
        return bad(a) === bad(truth.breathing) && !(a === "normal" && truth.breathing === "hard");
      }
      case "awake":
        return (said === "no") === (truth.awake === "no");
      case "people":
        return said === truth.people || (said === "many" && truth.people > 3);
      case "age": {
        const a = said as FactValues["age"];
        return a.years !== null && truth.age.years !== null ? Math.abs(a.years - truth.age.years) <= Math.max(8, truth.age.years * 0.2) : a.group === truth.age.group;
      }
      case "bleeding":
        return (said === "none") === (truth.bleeding === "none");
      case "danger":
        return ((said as unknown[]).length === 0) === (truth.danger.length === 0);
      default:
        return (said as string[]).some((p) => (truth.happened as string[]).includes(p)) || null;
    }
  }

  private isPlace(says: string): boolean | null {
    const real = this.truth?.place?.[this.lang];
    if (!real) return null;
    const address = this.address();
    if (address) return leadsTo(address, says, this.lang);
    // Another number is another door, however much the rest is alike.
    const numbers = (x: string): string[] => x.match(/\d+/g) ?? [];
    return numbers(says).every((n) => numbers(real).includes(n)) && (samePlace(says, real) || real.toLowerCase().includes(says.toLowerCase().slice(0, 12)));
  }
}
