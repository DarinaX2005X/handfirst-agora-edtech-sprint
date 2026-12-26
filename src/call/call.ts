import { hangsUp, hear, mind, missing, open, quiet, type Known, type Mind, type Say } from "./dispatcher";
import { spoken, type Form, type MoodId, type Spoken } from "./lines";
import { review, type Review } from "./review";
import { ARRIVAL, fill, FREE, GENERAL, situation as byId, checkChoices, stateChoices, type Choice, type Situation, type SituationChange, type Truth } from "./situations";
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
  /** Three things one could say now. Not all of them are good, and nothing here tells which. */
  choices: OfferedChoice[];
  /** The dispatcher tells what to do with the hands. */
  helping: boolean;
  /** The dispatcher has allowed to hang up. */
  mayHangUp: boolean;
  review: Review | null;
}

export type CallEvent =
  | { type: "dispatcher"; utterance: Utterance }
  | { type: "fact"; fact: FactId; value: unknown }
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
  state: CallState = { stage: "ringing", log: [], now: null, scene: null, facts: [], asking: null, open: [], choices: [], helping: false, mayHangUp: false, review: null };
  private mind: Mind;
  private situation: Situation | null;
  private truth: Truth | null;
  private own: string | null;
  private began = 0;
  private now: () => number;
  private placeAt: number | null = null;
  private waiting: SituationChange[] = [];
  private shown: { change: SituationChange; told: boolean }[] = [];
  private active: SituationChange | null = null;
  private first: Partial<Record<FactId, { value: unknown; right: boolean | null }>> = {};
  private chosen: { choice: Choice; text: string }[] = [];
  private offered: Choice[] = [];
  private askedToStay = false;
  private turnsAfterAll = 0;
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
    return this.say(text, "chosen");
  }

  private take(text: string, way: Way, u: Understanding) {
    const m = this.mind;
    const known = { ...m.known };
    const answer = hear(m, { ...u, said: text });
    const at = this.at();
    if (this.placeAt === null && m.known.place?.value.enough) this.placeAt = at;
    for (const f of answer.fresh) {
      if (f === "place" && !m.known.place?.value.enough) continue;
      if (!this.first[f]) this.first[f] = { value: m.known[f]?.value, right: this.isRight(f) };
      this.emit({ type: "fact", fact: f, value: m.known[f]?.value });
    }
    this.told(u, known);
    this.set({
      log: [...this.state.log, { by: "learner", at, text, way, understood: Object.keys(u.facts) as FactId[], acts: u.acts }],
    });
    this.speak(answer.say, answer.fresh);
    if (m.over) this.set({ mayHangUp: true, choices: [] });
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
    if (next && this.mind.told >= next.after && this.mind.placeSure) {
      this.waiting.shift();
      this.change(next);
      return;
    }
    const m = this.mind;
    const through = !this.waiting.length && m.placeSure && !missing(m).some((f) => f !== "phone") && m.check === null && (m.plan === null || !!m.said["end.wait"] || !!m.said["heart.on"] || (m.said["choke.out"] ?? 0) > 0);
    if (through && ++this.turnsAfterAll >= 2) this.change(ARRIVAL);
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
    });
    this.ticket++;
    this.set({ stage: "ended", review: result, choices: [], asking: null });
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

  /** Three things to say now, always in another order, and without a mark which one is good. */
  private offer() {
    const m = this.mind;
    if (m.over) {
      this.offered = [];
      this.set({ choices: [] });
      return;
    }
    let list: Choice[] | undefined;
    const s = this.situation;
    if (this.active) list = this.active.say;
    else if (m.check === "confirm") list = GENERAL.confirm!.filter((c) => !c.text.en.includes("{place}") || !this.placeIsRight());
    else if (m.check) list = checkChoices(m.check, this.truth);
    else if (m.asking && !s && FREE[m.asking]) list = FREE[m.asking];
    else if (m.asking) list = m.turn === 0 && s?.say.first ? s.say.first : (s?.say[m.asking] ?? this.general(m.asking));
    else if (m.plan) list = GENERAL.doing;
    else list = GENERAL.wait;
    const usable = (list ?? []).filter((c) => this.own === null || this.own !== "" || !c.text.en.includes("{place}"));
    const shift = (m.turn + this.state.log.length) % Math.max(1, usable.length);
    this.offered = [...usable.slice(shift), ...usable.slice(0, shift)].slice(0, 3);
    this.set({ choices: this.offered.map((c, i) => ({ id: `${m.turn}.${this.state.log.length}-${i}`, text: this.words(c.text[this.lang]) })) });
  }

  private general(f: FactId): Choice[] | undefined {
    return f === "awake" || f === "breathing" ? stateChoices(f, this.truth) : GENERAL[f];
  }

  private placeIsRight() {
    const said = this.mind.known.place?.value.says;
    const real = this.truth?.place?.[this.lang];
    return !real || !said || samePlace(said, real) || real.toLowerCase().includes(said.toLowerCase().slice(0, 12));
  }

  /** What the learner has said against what is to be seen. */
  private isRight(f: FactId): boolean | null {
    const truth = this.truth;
    const said = (this.mind.known[f] as Known | undefined)?.value;
    if (!truth || said === undefined || f === "phone") return null;
    switch (f) {
      case "place":
        return truth.place ? samePlace((said as FactValues["place"]).says, truth.place[this.lang]) || this.placeIsRight() : null;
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
}
