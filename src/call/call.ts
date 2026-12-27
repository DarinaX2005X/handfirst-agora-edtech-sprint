import { heardAmong, leadsTo, type Address } from "./address";
import { answersTo, QUESTION_OF, shuffled, type Means, type Random, type Topic } from "./answers";
import { hangsUp, hear, lost, mind, missing, open, quiet, type Known, type Mind, type Say } from "./dispatcher";
import { spoken, type Form, type MoodId, type Spoken } from "./lines";
import { review, type Review } from "./review";
import { ARRIVAL, fill, situation as byId, type Choice, type Moment, type Situation, type SituationChange, type Truth } from "./situations";
import type { ActId, FactId, FactValues, Lang, Text, Understanding } from "./types";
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
  /** The dispatcher still believes it, and it is not so any more: something has changed, and nobody has told it. */
  was: boolean;
}

export interface OfferedChoice {
  id: string;
  text: string;
  /** What has just happened. It belongs above the answers to the question, set apart from them. */
  news?: true;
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
  /**
   * Four answers of one kind to what is asked now, in a new order each time. Nothing here tells which is true.
   * When something has happened that nobody has told yet, the news stands before them.
   */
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
  /** The caller has told that somebody runs for a defibrillator. */
  | { type: "act"; act: "aed-coming" }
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
  /**
   * Somebody has been sent for a defibrillator in the scene. The dispatcher does not ask for one any more. If he is
   * just asking, that is the answer.
   */
  fetching(): void;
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
const FETCHING = { en: "Somebody runs to look for one", vi: "Có người chạy đi kiếm rồi" };
const WORSE: ActId[] = ["passed-out", "stopped-breathing", "got-worse"];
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
  /** What the scene itself has told is no news for the scene. */
  private silent = false;
  private looks: "self" | "told";
  private topic: Topic | null = null;
  /** What the caller has looked at more closely. */
  private looked = new Set<Topic>();
  /** The address at which the crew found nobody. */
  private astray: string | null = null;
  private waiting: SituationChange[] = [];
  private shown: { change: SituationChange; told: boolean }[] = [];
  /** What has happened and has not been told, the latest first. */
  private untold: SituationChange[] = [];
  private ignored = 0;
  private outdated = new Set<FactId>();
  private hidden: Partial<Record<Topic, Text>> = {};
  private crew: { fact: FactId | null; question: string | null } | null = null;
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
    this.hidden = { ...this.situation?.hidden };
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
    const here = this.inScene(clean, u);
    this.take(clean, way, here);
    return here;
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
    const news = choice?.worth === "bad" ? null : this.newsIn(u);
    if (news) u = this.asNews(u, news);
    const question = this.question();
    const fact = m.asking;
    const answer = hear(m, { ...u, said: text });
    if (m.over) this.crew = { fact, question };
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
    const looks = this.topic;
    this.set({
      log: [...this.state.log, { by: "learner", at, text, way, understood: Object.keys(u.facts) as FactId[], acts: u.acts }],
    });
    if (u.acts.includes("aed-coming") && !this.silent) this.emit({ type: "act", act: "aed-coming" });
    this.speak(answer.say, answer.fresh);
    const unsure = u.acts.includes("dont-know") || u.unknown.length > 0 || (looks === "confirm" && u.acts.includes("hold-on"));
    // Somebody was told to stop the cars: whatever the caller answers, he sees now what has come of it.
    if (looks && !m.over && this.looks === "self" && (unsure || (looks === "safe" && !this.looked.has("safe") && !!this.hidden.safe))) this.look(looks);
    if (m.over) this.set({ mayHangUp: true, choices: [], asks: null });
    else this.goOn();
  }

  /** Which news this sentence tells, if any: by naming it, or by telling the state that has come of it. */
  private newsIn(u: Understanding): SituationChange | null {
    const known = this.mind.known;
    return (
      this.untold.find((c) => {
        if (c.tells.some((t) => u.acts.includes(t))) return true;
        if (c.tells.includes("fit-over") && u.acts.includes("got-better")) return true;
        // "It comes through the cloth" is told as blood once more, and not as "worse".
        if (c.tells.includes("got-worse") && u.facts.bleeding?.value === "heavy" && known.bleeding?.value === "heavy") return true;
        if (c.truth.awake === "no" && u.facts.happened?.value.includes("collapse") && known.happened) return true;
        return (Object.keys(c.truth) as FactId[]).some((f) => {
          const v = u.facts[f]?.value;
          return v !== undefined && JSON.stringify(v) === JSON.stringify(c.truth[f as keyof Truth]) && JSON.stringify(known[f]?.value) !== JSON.stringify(v);
        });
      }) ?? null
    );
  }

  private asNews(u: Understanding, c: SituationChange): Understanding {
    const m = this.mind;
    this.untold = this.untold.filter((x) => x !== c);
    this.shown.find((s) => s.change === c)!.told = true;
    // What the change has touched has to be told anew. The dispatcher asks for it after the news.
    for (const f of Object.keys(c.truth) as FactId[]) {
      this.outdated.delete(f);
      if (u.facts[f] || !m.known[f]) continue;
      delete m.known[f];
      m.asked[f] = 0;
      m.givenUp.delete(f);
    }
    return { ...u, news: true, acts: c.tells.some((t) => u.acts.includes(t)) || !c.tells.length ? u.acts : [...u.acts, c.tells[0]] };
  }

  /** The question that stands on the screen, in the words of the dispatcher. */
  private question(): string | null {
    const parts = this.state.now?.parts ?? [];
    const last = parts.filter((p): p is Spoken => "id" in p && p.text.includes("?")).at(-1);
    return last ? (last.text.match(/[^.!?]*\?(?=[^?]*$)/u)?.[0].trim() ?? last.text) : null;
  }

  /** The situation goes on: something changes, or the crew arrives. */
  private goOn() {
    if (!this.situation || this.untold.some((c) => c.id === ARRIVAL.id)) return;
    // Whoever does not tell what has happened is given some time. Then the scene goes on without it.
    if (this.untold.length && ++this.ignored < 6) {
      this.turnsSince++;
      return;
    }
    const next = this.waiting[0];
    // After a wrong answer the dispatcher may have nothing left to tell. The scene goes on all the same.
    const idle = (this.mind.said["end.wait"] ?? 0) > 0 && this.mind.asking === null ? ++this.idle : 0;
    // Nor does it wait for ever for somebody who has told something else than there is to see.
    const long = this.mind.placeSure && ++this.turnsSince >= 14;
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

  fetching() {
    const m = this.mind;
    if (this.state.stage !== "talking" || m.over) return;
    if (this.topic !== "aed") {
      if (m.aed === "unknown") m.aed = "asked";
      return;
    }
    const text = FETCHING[this.lang];
    this.ticket++;
    this.silent = true;
    this.take(text, "chosen", { ...nothing(), acts: ["aed-coming"], said: text, sure: true });
    this.silent = false;
  }

  /** What a sentence means in this scene: the names of the streets are known, and the caller is not the one who is ill. */
  private inScene(text: string, u: Understanding): Understanding {
    const s = this.situation;
    if (!s) return u;
    if (u.self) u = { ...u, self: false };
    const m = this.mind;
    const wanted = !m.known.place?.value.enough || m.check === "confirm" || m.lastSaid.includes("place.read");
    const address = this.address();
    if (!wanted || !address) return u;
    const own = (x: Text | string | undefined) => (typeof x === "string" ? x : x?.[this.lang]);
    const names = (["street", "number", "near"] as const).flatMap((kind) => [address[kind], ...(s.asks?.[kind] ?? []).map((a) => a.means[kind])].flatMap((x) => (own(x) ? [{ kind, says: own(x)! }] : [])));
    const parts = heardAmong(text, names);
    return parts.length ? { ...u, parts } : u;
  }

  look(topic: Topic) {
    const s = this.situation;
    if (!s || this.state.stage !== "talking") return;
    const text = this.hidden[topic]?.[this.lang] ?? (this.shown.length && !["street", "number", "near", "confirm", "age"].includes(topic) ? null : s.see[this.lang]);
    this.looked.add(topic);
    if (topic === "confirm") this.looked.add("number");
    // The cars stand still, and the dispatcher still thinks that they drive.
    if (topic === "safe" && this.mind.known.danger?.value.length) this.outdated.add("danger");
    if (text && text !== this.state.scene) {
      this.set({ scene: text, facts: this.facts(), log: [...this.state.log, { by: "scene", at: this.at(), id: `look-${topic}`, text }] });
      this.emit({ type: "scene", id: `look-${topic}`, text });
    }
    this.offer();
  }

  again() {
    if (this.state.stage === "talking") this.offer();
  }

  change(change: SituationChange) {
    if (this.state.stage !== "talking" || this.mind.over) return;
    const before = this.truth;
    this.untold.unshift(change);
    this.ignored = 0;
    this.shown.push({ change, told: false });
    if (this.truth) this.truth = { ...this.truth, ...change.truth };
    for (const f of Object.keys(change.truth) as (keyof Truth & FactId)[]) {
      const believed = this.mind.known[f]?.value;
      if (believed !== undefined && JSON.stringify(change.truth[f]) !== JSON.stringify(before?.[f]) && JSON.stringify(believed) !== JSON.stringify(change.truth[f])) this.outdated.add(f);
      // Now it can be seen from where one stands, unless the change says something else.
      delete this.hidden[f as Topic];
      this.looked.delete(f as Topic);
    }
    Object.assign(this.hidden, change.hidden);
    const text = change.see[this.lang];
    this.set({ scene: text, facts: this.facts(), log: [...this.state.log, { by: "scene", at: this.at(), id: change.id, text }] });
    this.offer();
    this.emit({ type: "scene", id: change.id, text });
  }

  /** The news on its button: "Wait, she has just fallen down!" */
  private news(): Choice | null {
    const c = this.untold[0];
    const own: Pick<Choice, "text" | "means"> | undefined = c?.news ?? c?.say?.[0];
    if (!c || !own) return null;
    const small = (x: string) => x[0].toLowerCase() + x.slice(1);
    const text = c.news ? own.text : { en: `Wait, ${small(own.text.en)}!`, vi: `Khoan, ${small(own.text.vi)}!` };
    return { text, means: own.means ?? { acts: c.tells.slice(0, 1) }, worth: "good", why: { en: "", vi: "" } };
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
      crew: this.crew,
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
      facts: this.facts(fresh),
    });
    this.offer();
    this.emit({ type: "dispatcher", utterance });
  }

  private facts(fresh: FactId[] = []): FactView[] {
    const m = this.mind;
    for (const f of fresh) this.outdated.delete(f);
    return (
      (Object.keys(m.known) as FactId[])
        // What was said when the place was asked for is no address as long as nobody could find it.
        .filter((f) => m.known[f]!.quote && (f !== "place" || isSomewhere(m.known.place!.value)))
        .map((f) => ({ fact: f, short: f === "place" ? prettyPlace(m.known.place!.value.says, this.lang) : shortOf(f, m.known[f]!.value as FactValues[typeof f], this.lang), fresh: fresh.includes(f), enough: f !== "place" || !!m.known.place?.value.enough, was: this.outdated.has(f) }))
    );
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
    if (m.check) return m.check;
    if (m.asking && m.asking !== "place") return m.asking;
    if (!m.asking) {
      const last = this.state.now?.parts.flatMap((p) => ("id" in p ? [p.id as string] : [])).at(-1);
      return (last ? QUESTION_OF[last] : undefined) ?? (m.plan ? "doing" : "wait");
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
    const now: Moment = { asking: m.asking, check: m.check, turn: m.turn, place: m.known.place?.value ?? null, change: this.untold[0]?.id ?? null, helping: m.plan !== null && m.told > 0 };
    let list = s?.choices?.(now)?.slice(0, 4);
    if (!list && m.asking && !m.check) list = m.turn === 0 ? (s?.say?.first ?? s?.say?.[m.asking]) : s?.say?.[m.asking];
    const answers = list
      ? shuffled(list, this.random)
      : answersTo({
          topic, situation: this.address() || !["street", "number", "near"].includes(topic) ? s : null, truth: this.truth, form: s?.form ?? "n", amiss: this.amiss(),
          hidden: !!this.hidden[topic] && !this.looked.has(topic), worse: this.untold.some((c) => c.tells.some((t) => WORSE.includes(t))), better: this.untold.some((c) => c.tells.includes("fit-over")), random: this.random,
        });
    const news = this.news();
    this.offered = news ? [news, ...answers] : answers;
    this.set({ asks: topic, choices: this.offered.map((c, i) => ({ id: `${m.turn}.${this.state.log.length}-${i}`, text: this.words(c.text[this.lang]), ...(c === news && { news: true as const }) })) });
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
