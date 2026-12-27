import * as THREE from "three";
import { HANDOVER, judge, MATTERS, type HandoverFact, type Facts, type Log, type Shout, type StateId } from "@/lessons/rules";
import { feel } from "../engine/picture";
import type { Actor } from "../people/actor";
import { gasp } from "../people/falls";
import { between, hold, type Move } from "../people/moves";
import { AT, stance, type Stance } from "../people/rig";
import { Body } from "../sim/body";
import { Hands, RATE } from "../sim/hands";
import { Call } from "./call";
import type { Theatre } from "./theatre";
import type { Said } from "@/lessons/types";
import { houseAt, leadsTo, plateOf } from "../places/address";
import type { Account, ActId, Bubble, EmergencyId, Entry, Level, Option, Question, Report, Text, Told, View } from "./types";
import { CHANGES } from "./situations";
import type { Noise } from "./sound";
import { CALL, fill, HELPS, NAMES, NEVER, speakAs, W, WHY } from "./words";

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Seconds after which somebody calls without having been asked, and after which a call without an address counts as lost. */
const UNASKED = 70;
/** How far along the street one can go before it happens. */
const NEAR = [-6, 10.5] as const;
/** Metres a second. Faster than anybody strolls: whoever clicks wants to be there. */
export const WALK = 3;
/** The longest step in which people still move sensibly, and the longest time that is made up for between two pictures. */
const STEP = 0.05;
const MISSED = 1;
const LOST = 130;

/** 0 up to `a`, 1 from `b` on, and softly in between. */
export const ramp = (v: number, a: number, b: number) => smooth((v - a) / (b - a));
/** The lesson that belongs to what has happened. */
const AT_ONCE = { "cardiac-arrest": "calledAtOnce", choking: "calledWithBlows", bleeding: "calledWithPressure" } as const;
const SKILL = { "cardiac-arrest": "compressions", choking: "back-blows", bleeding: "wound-pressure" } as const;

/** "We began to push after 40 seconds. The machine has shocked once." */
function pushedAfter(s: number, n: number, machine: "none" | "unused" | "used" = "none"): Text {
  const [en, vi] = s < 60 ? [`${s} seconds`, `${s} giây`] : [`${Math.round(s / 60)} minute${s < 90 ? "" : "s"}`, `${Math.round(s / 60)} phút`];
  const it = n
    ? { en: `The machine has shocked ${n === 1 ? "once" : `${n} times`}.`, vi: `Máy đã sốc ${n} lần.` }
    : machine === "unused"
      ? { en: "The defibrillator is here, but nobody has switched it on.", vi: "Có máy sốc tim ở đây mà chưa ai bật." }
      : machine === "used"
        ? { en: "The machine has given no shock.", vi: "Máy chưa sốc lần nào." }
        : { en: "We had no defibrillator.", vi: "Không có máy sốc tim." };
  return { en: `We began to push after ${en}. ${it.en}`, vi: `Tụi em bắt đầu ép tim sau ${vi}. ${it.vi}` };
}

/** In another order each time, so that nobody learns where the right one stands. */
export function mixed<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const dist = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);

export type Scenery = { at: number; aed: Theatre["aed"]; pads: THREE.Matrix4[]; phone: THREE.Matrix4 | null; figure: Actor["figure"] };

/** What the player's body is busy with. */
export type Mode = "free" | "going" | "kneel" | "push" | "hit" | "busy" | "phone" | "aside";

/** Somebody else whose hands are on the chest, with the mistakes they make until they are told. */
export type Pusher = { id: string; rate: number; depth: number; up: number; clock: number; ready: boolean; on: boolean; beat: number; done: number };

/** Who can be asked to do something. */
const ABLE = ["cook", "mechanic", "driver", "eater", "friend", "filmer", "nurse", "daughter", "seller"];

/**
 * What every emergency has in common: time, the player's feet and hands, voices, the phone, errands, the
 * defibrillator, the crew, and the film of it all. What happens and who does what stands in the file
 * of each emergency.
 */
export abstract class Run {
  abstract readonly emergency: EmergencyId;
  /** Where the ill person lies: the breastbone, the feet towards +x of this frame, the player on -z. */
  frame = { x: 2.6, z: 2.7, yaw: -Math.PI / 2 };
  view: View;
  protected readonly watchers = new Set<() => void>();
  protected dirty = true;
  protected painted = 0;

  private moment: View["phase"] = "before";
  get phase(): View["phase"] {
    return this.moment;
  }
  /** A run goes on from here to there. It is over only through `end`, and then nothing brings it back. */
  protected set phase(next: Exclude<View["phase"], "over">) {
    if (this.moment !== "over") this.moment = next;
  }
  /** Seconds of play, and seconds since it happened. */
  now = 0;
  clock = 0;
  protected pace = 1;
  protected paceGoal = 1;
  protected readonly plans: { at: number; run: () => void }[] = [];
  readonly body: Body;
  readonly hands = new Hands();
  readonly log: Entry[] = [];
  protected mode: Mode = "free";
  protected doing: View["doing"] = null;
  protected question: Question | null = null;
  protected bubbles: Bubble[] = [];
  protected bubble = 0;
  selected: string | null = null;
  call: Call | null = null;

  readonly him: Actor;
  /** Whoever belongs to the ill person, if somebody does. */
  protected kin: Actor | null = null;
  protected asked = false;
  protected seen: null | "gasps" | "nothing" | "breathes" = null;
  protected safe = false;
  fallAt = -1;
  /** When the world goes grey for a moment. A quiet emergency has no such moment. */
  protected shockAt = -1;
  /** Nothing on the screen gives it away before the player has seen it. */
  protected noticed = true;
  /** What the clock counts from. */
  protected since: Text = W.sinceFall;
  /** Since when the film runs. */
  protected stood = -1;

  /* the own hands on the chest */
  protected down = false;
  protected downSince = 0;
  protected deep = 0;
  protected peak = 0;
  protected low = 0;
  protected counted = true;
  protected tired = 0;
  protected note: Text | null = null;
  protected noted = 0;
  protected lastPush = -9;

  /* the others */
  protected pusher: Pusher | null = null;
  protected readonly errands = new Map<string, string>();
  protected advice: { who: string; shout: Shout } | null = null;
  /** The bubble in which it is said. */
  private adviceIn = 0;
  answered = 0;
  protected nurse = false;
  protected asking = false;
  protected told = false;
  /** Somebody has given the ambulance a wrong number, and nobody has noticed yet. */
  protected misled = false;
  protected corrected = false;

  /* the crew and the machine */
  protected crewAt: number | null = null;
  protected crewStage = 0;
  protected wantsClear = false;
  /** When it stood beside him. */
  private crewCame = 0;
  protected ambulance: Theatre["visitors"][number] | null = null;
  protected aed: NonNullable<Facts["aed"]> = "none";
  protected aedBack: number | null = null;
  machineAt: number | undefined;
  shocks = 0;
  /** Those of the machine that somebody had fetched. The crew has its own. */
  private ownShocks = 0;
  bared = false;
  /** When things on the scene changed: the machine, the pads, the shirt, the phone on the ground. */
  readonly changes: Scenery[] = [];
  protected cleared = false;
  /** What became of him. Nobody dies here: the heart beats again, or they go on and take him along. */
  result: "beats" | "going" | "cleared" | "held" = "going";
  mistook = 0;

  /* how his body moves */
  protected nextGasp = 4;
  protected gasping = -1;
  protected shaken = 0;
  protected jerk = 0;
  protected stirs = 0;
  /** Since when he lies there. */
  protected downAt = 0;
  protected tilt = 0;
  protected tilted = false;

  protected readonly keys = { x: 0, z: 0 };
  protected readonly was = new THREE.Vector2();
  protected readonly target = feel();

  /** Which number brings an ambulance here. */
  readonly number: string;

  constructor(
    readonly stage: Theatre,
    readonly level: Level,
    who: string,
    seed = 7,
  ) {
    speakAs(stage.place.tongue);
    this.number = stage.place.number;
    this.body = new Body(seed);
    stage.reset();
    stage.secondPlate = level === "hard";
    stage.addresses = true;
    stage.film.begin();
    this.him = stage.actors.get(who)!;
    this.him.held = true;
    this.view = this.draw();
    this.was.set(stage.me.root.x, stage.me.root.z);
  }

  /** The evening before it happens. */
  protected abstract wait(dt: number): void;
  /** What can be done now, the most important first. */
  protected abstract offers(): Option[];
  /** The next thing that matters most, for the level that shows it. */
  protected abstract step(): string;
  protected abstract guide(): Text | null;

  /* ------------------------------------------------------------- the frame */

  subscribe = (f: () => void) => {
    this.watchers.add(f);
    return () => void this.watchers.delete(f);
  };
  snapshot = () => this.view;
  protected touch() {
    this.dirty = true;
  }

  protected later(seconds: number, run: () => void) {
    this.plans.push({ at: this.now + seconds, run });
  }

  /** From the frame of the breastbone to the world. */
  protected at(x: number, z: number): [number, number] {
    const c = Math.cos(this.frame.yaw), s = Math.sin(this.frame.yaw);
    return [this.frame.x + c * x + s * z, this.frame.z - s * x + c * z];
  }
  /** On the ground between him and the player: what stands there covers neither his face nor his hands. */
  protected before(): [number, number, number] {
    const { x, z } = this.frame, me = this.stage.me.root;
    const d = Math.max(1, Math.hypot(me.x - x, me.z - z)), by = Math.min(0.95, d * 0.4);
    return [x + ((me.x - x) / d) * by, 0.05, z + ((me.z - z) / d) * by];
  }

  protected spot(x: number, y: number, z: number): [number, number, number] {
    const [wx, wz] = this.at(x, z);
    return [wx, y, wz];
  }

  get over() {
    return this.phase === "over";
  }

  /**
   * The one door through which every run goes out: won, lost, left, begun anew or broken. Behind it nobody
   * listens and nobody speaks any more.
   */
  end(result?: Run["result"]) {
    this.call?.end();
    this.silence?.();
    this.plans.length = 0;
    if (this.over) return;
    if (result) this.result = result;
    this.tidy();
    this.moment = "over";
    this.show();
  }

  /** The look back tells only what was so: what was made good was late and not missed, and nobody has pushed who never pushed. */
  private tidy() {
    const { log } = this, drop = (e: Entry) => log.splice(log.indexOf(e), 1);
    for (const m of log.filter((e) => e.verdict === "missed")) {
      const done = log.find((e) => e.verdict !== "missed" && e.act === m.act && (e.label?.en ?? "") === (m.label?.en ?? ""));
      if (!done) continue;
      drop(m);
      if (done.at > m.at) Object.assign(done, { verdict: "too-late", why: m.why });
    }
    if (!this.hands.own.length) for (const e of log.filter((x) => x.act === "compress" || x.act === "resume-compressions")) drop(e);
  }

  /** Hands the state of things to the screen. */
  private show() {
    this.dirty = false;
    this.painted = this.now;
    this.view = this.draw();
    for (const f of this.watchers) f();
  }

  /**
   * So many seconds have passed. A slow machine draws fewer pictures, but nothing in the street takes longer:
   * the time between two pictures is walked through in small steps, and only the last one is drawn.
   */
  advance(seconds: number) {
    const all = Math.min(MISSED, seconds), n = Math.ceil(all / STEP);
    for (let i = 1; i <= n && !this.over; i++) this.update(all / n, i === n);
  }

  update(real: number, drawn = true) {
    if (this.over) return;
    const s = this.stage;
    this.pace += (this.paceGoal - this.pace) * (1 - Math.exp(-real * 7));
    const dt = real * this.pace;
    this.now += dt;
    if (this.phase === "down" || this.phase === "crew") this.clock += dt;
    for (let i = this.plans.length - 1; i >= 0; i--)
      if (this.plans[i].at <= this.now) {
        const [p] = this.plans.splice(i, 1);
        p.run();
        // It may have been the end, and with it all other plans are gone.
        if (this.over) break;
      }
    if (this.phase === "before") {
      this.wait(dt);
      this.stones(dt);
    } else this.happen(dt);
    this.find(dt);
    this.openView(dt);
    this.clearGround();
    this.volunteers();
    this.showPlate(dt);
    this.turnBack();
    this.move(dt);
    this.pushing(dt);
    this.helper(dt);
    if (this.call) {
      const { awake, breathing } = this.knows();
      if (awake) this.call.sees("awake");
      if (breathing) this.call.sees("breathing");
      this.call.pass(dt, this.phoneNear);
    }
    this.unasked();
    this.crew(dt);

    s.me.update(dt, s.ways, []);
    for (const a of s.everyone) if (a.visible) a.update(dt, s.ways, s.all);
    let walked = Math.hypot(s.me.root.x - this.was.x, s.me.root.z - this.was.y);
    if (walked > 0.5) walked = 0;
    this.was.set(s.me.root.x, s.me.root.z);
    this.sense(real);
    const push = this.mode === "push";
    s.eyes.reach = push ? 0.62 : 0.06;
    // The chest gives way under the hands, and the head goes down a little with every push.
    // Whoever has been relieved sits back on the heels, and sees the other one at work instead of his hair.
    const relieved = (!!this.pusher?.on || this.phase === "crew") && (this.mode === "kneel" || this.mode === "phone");
    if (relieved && !this.satBack) s.eyes.face(this.frame.yaw, -0.46, 1.1);
    this.satBack = relieved;
    if (this.mode !== "hit") s.eyes.seat(push ? this.spot(-0.02, 0.98 - this.deep * 0.022, -0.21) : relieved ? this.spot(0.12, 1.16, -0.74) : null);
    s.eyes.update(real, s.me, s.crowd, walked, s.wide, this.armsSeen);
    if (this.phase === "before") s.centre.set(s.me.root.x - 2.6, 0.6, 2.6);
    else s.centre.set(this.frame.x, 0.6, this.frame.z);
    if (drawn) s.frame(dt);
    else s.pass(dt);
    this.remember(dt);

    const n = this.bubbles.length;
    this.bubbles = this.bubbles.filter((b) => b.until > this.now);
    if (this.advice && !this.bubbles.some((b) => b.id === this.adviceIn)) this.advice = null;
    if (n !== this.bubbles.length) this.touch();
    if (this.dirty || this.now - this.painted > 0.25) this.show();
  }

  /** Which of the own arms the eyes can see. */
  protected get armsSeen(): "none" | "both" | "right" {
    return this.stage.phoneInHand ? "both" : "none";
  }

  /** What the band of the look back shows, 0 to 1: here the blood that moves. */
  protected get vital() {
    return this.body.flow;
  }

  /** How much colour the street has in the look back when so much of it is left: 0 none, 1 all. */
  colour(vital: number) {
    return ramp(vital, 0.015, 0.2);
  }

  /** Blows or pulls that are being given now. */
  protected get strikes(): View["strike"] {
    return null;
  }

  /** Says a line aloud and tells how long it takes, or null when it has not been recorded. */
  voice: ((who: string, text: Text, tone: Bubble["tone"]) => number | null) | null = null;
  /** The sound of hands on a body. */
  knock: ((good: boolean) => void) | null = null;

  /** The language one speaks on the phone. */
  lang: "en" | "vi" = "en";

  /** Something that makes a noise. */
  noise: ((what: Noise) => void) | null = null;
  /** Lets everybody fall silent. */
  silence: (() => void) | null = null;

  /** In the hand, or on the ground with the speaker on. */
  protected get phoneNear() {
    return this.mode === "phone" || this.stage.phoneInHand || !!this.call?.speaker;
  }

  /** Every run is filmed, to be looked at again from outside. */
  protected remember(dt: number) {
    if (this.stood < 0 || this.over) return;
    const s = this.stage;
    if (this.mode === "push") {
      this.correct.sample(0, this.seenAs);
      s.me.outside = this.seenAs;
    } else s.me.outside = null;
    s.film.add(dt, this.now, this.vital, this.ambulance?.x ?? NaN, this.away?.x ?? NaN, this.depth);
    const c = this.changes[this.changes.length - 1];
    if (!c || c.aed !== s.aed || c.pads !== s.padsOn || c.phone !== s.phoneAt || c.figure !== this.him.figure) this.changes.push({ at: this.now, aed: s.aed, pads: s.padsOn, phone: s.phoneAt, figure: this.him.figure });
  }
  protected readonly correct = between("pressing", () => this.deep);
  protected readonly seenAs: Stance = stance();

  protected draw(): View {
    const other = !!this.pusher?.on, rate = this.hands.rate(this.now);
    return {
      phase: this.phase,
      clock: this.noticed && this.phase !== "before" ? this.clock : null,
      since: this.since,
      now: this.now,
      options: this.offers(),
      bubbles: this.bubbles,
      question: this.question,
      guide: this.phase === "before" ? (this.begun ? null : this.stage.fingers ? W.gWaitTouch : W.gWait) : this.level === "easy" ? this.guide() : this.first(),
      doing: this.doing,
      phone: this.call && this.call.stage !== "ended" ? this.call.view(this.mode === "phone" || this.stage.phoneInHand) : null,
      push: (this.mode === "push" && !this.wantsClear) || other ? { count: this.hands.pushes.length, rate: rate === null ? null : Math.min(199, rate), note: this.mode === "push" ? this.note : null, tired: this.tired > 0.55, other: this.mode !== "push" } : null,
      strike: this.strikes,
      selected: this.selected,
      kneels: ["kneel", "busy", "aside", "phone"].includes(this.mode) && this.phase === "down" && !this.reads,
    };
  }

  /* ------------------------------------------------------------- speaking */

  speak(who: string, text: Text, seconds = 0, tone: Bubble["tone"] = "talk") {
    // A recorded voice decides how long its words stay.
    const heard = this.voice?.(who, text, tone) ?? 0;
    const long = Math.max(seconds || (heard ? 0 : 1.8 + text.en.length * 0.052), heard && heard + 0.35);
    this.bubbles = this.bubbles.filter((b) => b.who !== who);
    this.bubbles.push({ id: ++this.bubble, who, name: who === "me" ? null : (NAMES[who] ?? null), text, until: this.now + long, tone });
    this.stage.actors.get(who)?.say(Math.min(long, 0.6 + text.en.length * 0.055));
    const a = this.stage.actors.get(who);
    // Whoever is spoken to looks up, also with both hands on a chest.
    if (a && this.mode === "push" && !who.startsWith("crew") && dist(a.root, this.frame.x, this.frame.z) < 2.6) this.stage.eyes.lift(1.5);
    if (a && a === this.kin) {
      const m = this.stage.me.root;
      a.gaze = { x: m.x + 0.3, y: 1.0, z: m.z };
      this.later(long, () => (a.gaze = { x: this.frame.x, y: 0.25, z: this.frame.z }));
    }
    const me = this.stage.me.root;
    if (who === "me") for (const a of this.stage.everyone) if (a !== this.him && !a.walking && dist(a.root, me.x, me.z) < 7) this.glance(a);
    this.touch();
  }

  /** People look at whoever speaks, and then back. */
  protected glance(a: Actor) {
    const me = this.stage.me.root;
    a.gaze = { x: me.x, y: 1.1, z: me.z };
    this.later(1.6 + Math.random(), () => {
      if (this.phase !== "before") a.gaze = { x: this.frame.x, y: 0.3, z: this.frame.z };
    });
  }

  /* --------------------------------------------------------- right or wrong */

  state(): StateId {
    const b = this.body;
    if (b.awake) return this.phase === "before" ? "awake-unwell" : "answers-again";
    if (b.heart === "beats") return "unresponsive-breathing";
    if (!this.seen && !this.nurse) return "unresponsive-unchecked";
    return b.breath === "gasping" ? "unresponsive-gasping" : "unresponsive-not-breathing";
  }

  private known: StateId | null = null;
  private stateSince = 0;
  /** Something at this place can still hurt somebody. */
  protected danger = false;

  /** What else is true here and matters for right and wrong. */
  protected get facts(): Partial<Facts> {
    return {};
  }

  /** The screen asks for what is being done right now. Then the look back does not call it no help. */
  private wished = false;

  protected act(act: ActId, by?: string, who?: string) {
    if (!by) this.acted = this.now;
    const j = judge(this.emergency, this.state(), act, {
      // What nobody did is in the list as well, and has not been done.
      done: this.log.filter((e) => e.verdict !== "missed").map((e) => e.act),
      seconds: this.clock - this.stateSince,
      danger: this.danger,
      aed: this.aed,
      helpers: 6,
      pushing: this.mode === "push" ? "player" : this.pusher?.on ? "other" : "nobody",
      crew: this.crewStage > 1,
      ...this.facts,
    });
    // Whoever calls at once does right. The look back only tells what goes together with it.
    const early = j?.verdict === "too-early" && (act === "call-ambulance" || act === "send-someone-to-call");
    const asked = this.wished && (j?.verdict === "useless" || j?.verdict === "too-early");
    this.log.push({ act, at: this.clock, verdict: early || asked ? "right" : (j?.verdict ?? "useless"), why: early ? WHY[AT_ONCE[this.emergency]] : (j?.why ?? null), skill: j?.skill ?? "compressions", by, who, ...(by && act === "shock" && { label: W.crewShock }) });
  }
  /** Something that was left undone and has had its price. */
  protected missed(act: ActId, why: Said, label?: Text) {
    this.log.push({ act, at: this.clock, verdict: "missed", why, skill: "compressions", label });
  }
  protected did(...acts: ActId[]) {
    return this.log.some((e) => acts.includes(e.act));
  }

  /** Somebody shouts what should be done. Most of it is wrong, and one has to answer. */
  protected offerAdvice(who: string, shout: Shout) {
    const a = this.stage.actors.get(who)!;
    if (this.phase !== "down" || !a.visible || this.pusher?.id === who || this.revived) return;
    this.advice = { who, shout };
    a.play(hold("shouting", 1.1), 0.3);
    // The answers stand there for as long as the words do.
    this.speak(who, shout.shout, 9, "shout");
    this.adviceIn = this.bubble;
  }

  /* ------------------------------------------------------------- the ill body */

  /** What a body does that cannot help itself: it gasps, it is shaken, it gives way under hands. */
  protected lie(p: Stance, dt: number) {
    const b = this.body;
    const him = this.him;
    const t = this.now - this.downAt;
    if (t > 1 && b.heart !== "beats" && b.breath === "gasping") {
      this.nextGasp -= dt;
      if (this.nextGasp < 0 && this.gasping < 0) {
        this.gasping = 0;
        this.nextGasp = 5 + Math.random() * 4 + this.clock * 0.03;
      }
    }
    him.breath = 0;
    if (this.gasping >= 0) {
      this.gasping += dt / 1.25;
      const up = gasp(p, this.gasping);
      him.breath = up * 0.012;
      him.mouth = 0.22 + up * 0.75;
      if (this.gasping > 1) this.gasping = -1;
    } else if (b.heart === "beats" && b.breath !== "choking" && b.breath !== "none") {
      const k = Math.sin(this.now * 1.7);
      him.breath = 0.008 + k * 0.009;
      him.mouth = 0.16 + k * 0.05;
    }
    const deep = Math.max(this.deep, this.pusher?.on ? this.pusher.clock : 0);
    p[AT.neck + 1] -= deep * 0.05;
    p[AT.head + 1] += deep * 0.03;
    if (this.shaken > 0) {
      this.shaken -= dt;
      const w = Math.sin(this.now * 17) * 0.05 * Math.min(1, this.shaken * 3);
      p[AT.chest + 2] += w;
      p[AT.neck] += w * 1.6;
      p[AT.head] += w * 1.4;
    }
    if (this.jerk > 0) {
      this.jerk -= dt * 2.4;
      const j = Math.sin(Math.max(0, this.jerk) * Math.PI);
      p[1] += j * 0.05;
      p[AT.chest + 1] -= j * 0.16;
      p[AT.shoulders] += j * 0.3;
      p[AT.shoulders + 1] += j * 0.3;
      p[AT.handL + 1] += j * 0.12;
      p[AT.handR + 1] += j * 0.12;
    }
    if (this.stirs > 0) {
      // Signs of life: a deep breath, a hand that moves.
      this.stirs = Math.max(0, this.stirs - dt / 3.5);
      const w = Math.sin(this.stirs * Math.PI);
      p[AT.handR + 1] += w * 0.09;
      p[AT.handR] -= w * 0.06;
      p[AT.head] += w * 0.22;
      him.breath += w * 0.02;
    }
    this.tilt = Math.min(1, Math.max(0, this.tilt + (this.tilted ? dt : -dt) * 2));
    p[AT.neck + 1] -= 0.16 * this.tilt;
    p[AT.head + 1] -= 0.14 * this.tilt;
    if (b.awake && this.revived) him.eyesShut = 0.35;
  }

  /* --------------------------------------------------------- since it happened */

  protected happen(dt: number) {
    const b = this.body;
    if (!this.over) b.step(dt);
    if (b.heart === "beats") this.hands.excuse(this.now);
    const state = this.state();
    if (state !== this.known) {
      this.known = state;
      this.stateSince = this.clock;
    }
    if (this.mode !== "push" && !this.pusher?.on && b.heart !== "beats" && this.crewStage < 3) this.hands.step(dt);
    const him = this.him;
    him.face.pale += (Math.min(1, b.pale * 1.05) - him.face.pale) * (1 - Math.exp(-dt / 2.5));
    if (this.aedBack !== null && this.now > this.aedBack) this.machineArrives();
    if (this.call) this.call.eta = this.crewAt === null ? null : Math.max(0, this.crewAt - this.now);
  }

  /** What the player has found out about him with his own hands and eyes. */
  protected knows(): { awake: boolean; breathing: boolean } {
    return { awake: this.asked, breathing: this.seen !== null };
  }

  /** Everybody who needs help. They are never blurred. */
  inNeed(): { x: number; z: number }[] {
    return [this.frame];
  }

  /** From what happens to what one sees and feels. */
  protected sense(dt: number) {
    const g = this.target;
    const f = this.stage.feel;
    const t = this.now - this.shockAt;
    const fresh = this.shockAt >= 0 ? Math.max(0, 1 - Math.max(0, t - 2.2) / 5) * smooth((t - 0.9) / 0.6) : 0;
    const scared = this.level === "hard" ? 0.34 : this.level === "medium" ? 0.22 : 0.12;
    const doing = this.mode === "push" ? 0.16 + this.tired * 0.3 : this.mode === "busy" ? 0.14 : 0;
    const calm = this.phase === "before" || this.over;
    g.narrow = calm ? 0 : fresh * 0.7 + (1 - fresh) * (scared * Math.max(0.35, 1 - this.clock / 90) + doing);
    g.rush = this.pace < 0.7 ? 0.5 : 0;
    // Whoever looks for a number needs sharp eyes.
    g.blur = calm || this.reads ? 0 : this.mode === "free" || this.mode === "going" ? fresh * 0.6 : 0.42;
    g.swim = Math.max(0, this.tired - 0.6) * 0.5;
    const k = 1 - Math.exp(-dt * 4);
    for (const n of ["narrow", "rush", "blur", "swim"] as const) f[n] += (g[n] - f[n]) * k;
    const p = this.stage.eyes.camera.position;
    let furthest = 0.45;
    for (const at of this.inNeed()) furthest = Math.max(furthest, Math.hypot(p.x - at.x, p.y - 0.3, p.z - at.z));
    f.focus += (furthest - f.focus) * k;
    f.pulse *= Math.exp(-dt * 7);
    f.flash *= Math.exp(-dt * 5);
    const u = this.stage.air.uniforms;
    u.drain.value += (fresh * 0.85 - u.drain.value) * k;
  }

  /* ------------------------------------------------------------------ the feet */

  steer(x: number, z: number) {
    this.keys.x = x;
    this.keys.z = z;
  }

  /* --------------------------------------------------------- it finds the player */

  /** The first sign of it. From now on it has to be seen. */
  begun = false;
  /** Until then nobody walks on: the feet have stopped with the fright. */
  private still = -1;
  private seenFor = 0;
  private unseen = 0;
  private stone = 0;

  /** Whatever the player does: what happens is heard, the feet stop, and the head turns there. */
  protected summon(at: [number, number, number], seconds: number) {
    if (this.mode === "going") this.mode = "free";
    if (this.mode === "free") this.stage.me.order();
    this.stage.eyes.attend(at, seconds, 1);
    this.unseen = 0;
    this.still = this.now + Math.min(seconds, 1.2);
  }

  /** Until it has really been seen, it calls again and again. */
  private find(dt: number) {
    if (!this.begun || this.seenFor > 1 || this.phase === "crew") return;
    if (this.mode !== "free" && this.mode !== "going") {
      this.seenFor = 2;
      return;
    }
    const e = this.stage.eyes, p = e.camera.position, r = this.him.root;
    const dx = r.x - p.x, dz = r.z - p.z;
    const sees = (dx * e.ahead.x + dz * e.ahead.z) / Math.max(0.01, Math.hypot(dx, dz)) > 0.8;
    if (sees) this.seenFor += dt;
    else this.unseen += dt;
    if (this.unseen > 2.6) this.summon([r.x, Math.max(0.5, this.him.pose[1]), r.z], 1.6);
  }

  /** How far a spot is from the line between the eyes of the player and what has happened. */
  protected offView(x: number, z: number) {
    const p = this.stage.eyes.camera.position, h = this.him.root;
    const dx = h.x - p.x, dz = h.z - p.z, l = Math.max(0.01, Math.hypot(dx, dz));
    const along = ((x - p.x) * dx + (z - p.z) * dz) / l;
    return along < 0.3 || along > l - 1 ? Infinity : Math.abs((x - p.x) * dz - (z - p.z) * dx) / l;
  }

  /** Until the player kneels beside him nobody stands in between: whoever does takes a step to the side. */
  private openView(dt: number) {
    if (this.mode !== "free" && this.mode !== "going") this.reached = true;
    this.viewed -= dt;
    if (this.reached || this.viewed > 0) return;
    this.viewed = 0.25;
    const s = this.stage, p = s.eyes.camera.position, h = this.him.root;
    const l = Math.max(0.01, Math.hypot(h.x - p.x, h.z - p.z)), nx = (h.z - p.z) / l, nz = -(h.x - p.x) / l;
    for (const [id, a] of s.actors) {
      if (a === this.him || a === this.kin || !a.visible || a.walking || a.root.z > 4.6 || this.errands.has(id)) continue;
      // Over somebody who sits one can still see a man who stands, but not one who falls.
      if (!a.upright && !this.goesDown) continue;
      const off = this.offView(a.root.x, a.root.z);
      if (off > 0.5) continue;
      const side = (a.root.x - p.x) * nx + (a.root.z - p.z) * nz >= 0 ? 1 : -1;
      for (const e of [side, -side]) {
        const by = e * 0.95 - (e === side ? e * off : -e * off);
        const x = a.root.x + nx * by, z = a.root.z + nz * by;
        if (!s.ways.free(x, z)) continue;
        if (a.upright) a.stepAside(s.ways, x, z, [h.x, h.z]);
        else a.order({ go: [x, z], speed: 1.9 }, { face: Math.atan2(h.x - x, h.z - z) }, { move: hold("stand", 0.3), for: 900 });
        break;
      }
    }
  }
  private reached = false;
  /** He goes down or lies. */
  protected goesDown = false;
  private viewed = 0;

  /** Somebody or something needs the ground on which the player stands: he steps aside. */
  protected makeRoom(x: number, z: number, wide: number) {
    const me = this.stage.me.root;
    const dx = me.x - x, dz = me.z - z, d = Math.hypot(dx, dz);
    if (d > wide || (this.mode !== "free" && this.mode !== "going")) return;
    for (let k = 0; k < 16; k++) {
      // Straight away from it if that is free, else further round.
      const a = Math.atan2(dx, dz || -0.01) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4;
      const [gx, gz] = [x + Math.sin(a) * (wide + 0.25), z + Math.cos(a) * (wide + 0.25)];
      if (!this.stage.ways.free(gx, gz)) continue;
      this.mode = "free";
      this.stage.me.order({ go: [gx, gz], speed: 2.6 });
      return;
    }
  }

  /** Whoever lies on the ground, from the moment of the fall. */
  protected get lying(): { x: number; z: number; yaw: number }[] {
    return this.fallAt >= 0 ? [this.frame] : [];
  }
  private around = "";

  /** Everybody goes around those who lie there, and whoever stands where somebody falls steps aside. */
  private clearGround() {
    const bodies = this.lying, where = bodies.map((b) => `${b.x} ${b.z}`).join();
    const { ways, everyone } = this.stage;
    if (where !== this.around) {
      this.around = where;
      ways.lay(bodies);
      for (const a of everyone) a.replan(ways);
    }
    if (!where) return;
    const me = this.stage.me.root, up = this.mode === "free" || this.mode === "going";
    for (const a of everyone) {
      if (a === this.him || !a.visible || !a.upright || a.walking) continue;
      // Nobody stands right before the eyes of somebody who gets up.
      const d = dist(a.root, me.x, me.z);
      if (up && d < 0.8) {
        const [x, z] = ways.near(me.x + ((a.root.x - me.x) / (d || 1)) * 1.35, me.z + ((a.root.z - me.z) / (d || 1)) * 1.35);
        a.stepAside(ways, x, z, [this.frame.x, this.frame.z]);
        continue;
      }
      if (!ways.lies(a.root.x, a.root.z)) continue;
      const [x, z] = ways.near(a.root.x, a.root.z);
      a.stepAside(ways, x, z, [this.frame.x, this.frame.z]);
    }
  }

  /** Before anything happens nobody gets so far away that it could happen without him. */
  private within(x: number) {
    return this.phase === "before" ? Math.min(NEAR[1], Math.max(NEAR[0], x)) : x;
  }

  /** Where to click first: the stones ahead light up, one step after the other. */
  private stones(dt: number) {
    this.stone -= dt;
    if (this.stone > 0 || this.begun) return;
    this.stone = 1.15;
    const me = this.stage.me.root;
    this.stage.wave(Math.max(-3, me.x - 2.7), Math.min(3.6, Math.max(2.6, me.z)), 1.5);
  }

  protected move(dt: number) {
    const s = this.stage, me = s.me;
    const { x, z } = this.keys;
    if ((!x && !z) || this.over || this.now < this.still) return;
    if (this.mode === "kneel" && z < 0) this.rise();
    this.riseTalking();
    if (this.mode === "going") {
      me.order();
      this.mode = "free";
    }
    if (this.mode !== "free") return;
    const yaw = s.eyes.yaw;
    const l = (WALK * dt) / (Math.hypot(x, z) || 1);
    const vx = (Math.sin(yaw) * z - Math.cos(yaw) * x) * l, vz = (Math.cos(yaw) * z + Math.sin(yaw) * x) * l;
    me.root.yaw = yaw;
    if (s.ways.free(me.root.x + vx, me.root.z) && this.within(me.root.x + vx) === me.root.x + vx) me.root.x += vx;
    if (s.ways.free(me.root.x, me.root.z + vz)) me.root.z += vz;
  }

  walkTo(x: number, z: number) {
    if (this.over || this.now < this.still) return;
    this.riseTalking();
    if (this.mode !== "free" && this.mode !== "going") return;
    this.mode = "going";
    this.stage.me.order({ go: [this.within(x), z], speed: WALK }, { run: () => void (this.mode = "free") });
    this.touch();
  }

  protected approach() {
    if (this.mode !== "free" && this.mode !== "going") return;
    this.mode = "going";
    this.stage.eyes.attend(this.spot(0, 0.3, 0), 2.4, 0.6);
    const [x, z] = this.seat;
    this.stage.me.order({ go: this.at(x, z - 0.95), speed: WALK }, { run: () => this.kneel() });
    this.touch();
  }

  /** Where one kneels, in his frame: beside the chest. */
  protected get seat(): readonly [number, number] {
    return [0, 0];
  }

  /** On the knees, at the place that belongs to what has to be done. */
  protected sit(seconds: number) {
    const [x, z] = this.at(...this.seat);
    this.stage.me.enter({ x, z, yaw: this.frame.yaw }, hold("kneeling", 0.25), seconds);
  }

  protected kneel() {
    const s = this.stage;
    this.sit(0.8);
    s.eyes.bend(true);
    s.eyes.face(this.frame.yaw - this.toFace, -0.96, 1.2);
    this.mode = "kneel";
    this.touch();
  }

  protected rise() {
    if (this.mode !== "kneel") return;
    this.stage.me.leave(hold("stand", 0.2), 0.8);
    this.stage.eyes.bend(false);
    this.mode = "free";
    this.touch();
  }

  /** Something that takes a moment and cannot be hurried. */
  protected busy(label: Text, seconds: number, done: () => void) {
    this.mode = "busy";
    this.doing = { label, from: this.now, seconds };
    this.touch();
    this.later(seconds, () => {
      this.doing = null;
      if (this.mode === "busy") this.mode = "kneel";
      done();
      this.touch();
    });
  }

  /* -------------------------------------------------------------- what one does */

  /** Something heavy meets the ground. */
  protected strike([x, z]: readonly [number, number], hard: boolean) {
    this.stage.eyes.shake(hard ? 0.9 : 0.4);
    for (let i = 0; i < 6; i++) this.stage.puff("dust", x + (Math.random() - 0.5) * 0.6, 0.05, z + (Math.random() - 0.5) * 0.6, 0.22);
    this.stage.wave(x, z, hard ? 1.1 : 0.6);
    this.noise?.(hard ? "falls" : "sinks");
  }

  /** The eyes go once around. What they find is told by `found`. */
  protected lookAround(found: () => void) {
    this.act("check-safety");
    const e = this.stage.eyes;
    const p = e.camera.position;
    this.stage.me.order();
    this.mode = "busy";
    this.doing = { label: W.looking, from: this.now, seconds: 3.4 };
    e.attend([p.x - 5, 0.9, 1], 0.8, 1);
    this.later(0.85, () => e.attend([p.x - 4, 1.0, 6.8], 0.8, 1));
    this.later(1.7, () => e.attend([p.x + 8, 1.0, 4.4], 1.5, 1));
    this.later(3.4, () => {
      this.doing = null;
      this.mode = "free";
      this.safe = true;
      // Whatever has been found, he is what it is about.
      e.attend(this.whereHeIs, 1.2, 0.9);
      found();
      this.touch();
    });
    this.touch();
  }

  protected shake() {
    this.act("shake-and-shout");
    const s = this.stage;
    s.me.play(hold("shaking", 2.4), 0.35);
    s.eyes.face(this.frame.yaw - 0.32, -1.2, 0.9);
    this.later(0.4, () => {
      this.shaken = 1.9;
      this.speak("me", W.meShake, 2.8, "me");
    });
    this.busy(W.shaking, 2.7, () => {
      this.asked = true;
      s.me.play(hold("kneeling", 0.25), 0.5);
    });
  }

  protected check() {
    this.act("check-breathing");
    const s = this.stage, look = this.log[this.log.length - 1];
    this.mode = "busy";
    this.tilted = true;
    s.me.play(hold("bowing", 0.3), 0.6);
    // The eyes look along the chest, past the mouth.
    s.eyes.face(this.frame.yaw + 0.62, -0.98, 1.3);
    if (this.body.breath === "gasping") this.nextGasp = Math.min(this.nextGasp, 2.4);
    const since = this.now;
    const answer = (seen: "gasps" | "nothing" | "breathes") => {
      this.question = null;
      this.seen = seen;
      // The operator hears it as well: nobody has to say it twice.
      if (this.phoneNear) this.call?.tells(seen);
      // A gasp taken for nothing leads to the same help. Taken for breathing it costs a life.
      const lives = this.body.heart === "beats";
      if ((seen === "breathes") !== lives) {
        this.mistook++;
        // The look was right, and what was seen in it was not.
        Object.assign(look, { verdict: "useless", label: lives ? W.missedBreath : W.tookForBreath, why: lives ? WHY.breathesAgain : this.body.breath === "gasping" ? WHY.gasp : WHY.still });
      }
      this.doing = null;
      s.eyes.face(this.frame.yaw - this.toFace, -0.96, 0.8);
      s.me.play(hold("kneeling", 0.25), 0.6);
      this.mode = "kneel";
      this.touch();
    };
    this.later(1.4, () => {
      this.question = { title: W.question, line: W.questionLine, since, seconds: 10, answers: mixed([{ label: W.breathes, run: () => answer("breathes") }, { label: W.gasps, run: () => answer("gasps") }, { label: W.breathesNot, run: () => answer("nothing") }]) };
      this.touch();
    });
    this.doing = { label: W.checking, from: since, seconds: 10 };
    this.touch();
  }

  protected feelPulse() {
    this.act("check-pulse");
    this.stage.me.play(hold("bowing", 0.2), 0.5);
    this.busy(W.feeling, 6, () => this.stage.me.play(hold("kneeling", 0.25), 0.5));
  }

  protected turnOver() {
    this.act("recovery-position");
    const well = this.body.heart === "beats";
    this.stage.me.play(hold("padding", 0.9), 0.5);
    // Bent over him one looks straight down.
    this.stage.eyes.face(this.frame.yaw - 0.1, -1.3, 3);
    this.him.play(hold("side"), 1.8);
    this.onSide = true;
    this.busy(W.turning, 3, () => {
      this.stage.me.play(hold("kneeling", 0.25), 0.5);
      // Whoever does not breathe has to lie on the back again.
      if (!well) {
        // Turned over one sees it: this was no breathing. From here on it goes the right way again.
        this.seen = this.body.breath === "gasping" ? "gasps" : "nothing";
        this.speak("me", W.meBack, 3, "me");
        this.him.play(hold("lying"), 1.4);
        this.onSide = false;
      }
      this.touch();
    });
  }

  /* ------------------------------------------------------------ the own hands */

  protected startPushing() {
    if (this.pusher?.on) this.rest(this.pusher);
    this.act(this.hands.pushes.length ? "resume-compressions" : "compress");
    if (this.stage.phoneInHand) this.layPhone();
    // Whoever begins to push no longer believes that he breathes.
    if (this.seen === "breathes" && this.body.heart !== "beats") this.seen = "nothing";
    this.mode = "push";
    this.selected = null;
    this.tilted = false;
    this.stage.me.play(between("pushing", () => this.deep), 0.45);
    this.stage.eyes.face(...this.overChest, 0.9);
    this.note = W.begin;
    this.noted = this.now;
    this.touch();
  }

  /** How far one turns to his face while one kneels beside his chest. On a narrow screen it would be cut off else. */
  private get toFace() {
    return this.stage.wide ? 0.1 : 0.3;
  }

  /** Where one looks while one pushes. A narrow screen is turned a little to his face, which would be cut off else. */
  private get overChest(): [yaw: number, pitch: number] {
    return this.stage.wide ? [this.frame.yaw - 0.1, -1.08] : this.towards(this.spot(-0.02, 0.98, -0.21), this.spot(-0.2, 0.16, 0.06));
  }

  protected stopPushing() {
    if (this.mode !== "push") return;
    this.mode = "kneel";
    this.down = false;
    this.stage.me.play(hold("kneeling", 0.25), 0.5);
    this.touch();
  }

  /** A press of the mouse, the finger or the space bar. */
  press(down: boolean) {
    if (down && this.mode === "push") {
      this.down = true;
      this.downSince = this.now;
      this.peak = 0;
      this.counted = false;
    } else this.down = false;
  }

  /** The whole window is the chest now: every press is a push. */
  get pushes() {
    return this.mode === "push" || this.mode === "hit";
  }

  /** 0 the chest at rest, 1 five to six centimetres deep. */
  get depth() {
    return Math.max(this.deep, this.pusher?.on ? this.pusher.clock : 0);
  }

  protected pushing(dt: number) {
    if (this.mode !== "push") {
      this.deep *= Math.exp(-dt * 16);
      this.tired = Math.max(0, this.tired - dt / 45);
    } else {
      // Even a quick tap is a whole push: the hands go down for a moment at least.
      const held = this.now - this.downSince;
      const goes = this.down || held < (this.level === "easy" ? 0.17 : 0.13);
      const reach = 1.06 - this.tired * 0.42 * Math.max(0, 1 - Math.max(0, held - 0.2) * 3);
      this.deep += ((goes ? reach : 0) - this.deep) * (1 - Math.exp(-dt / (goes ? 0.052 : 0.062)));
      if (goes) this.peak = Math.max(this.peak, this.deep);
      else this.low = Math.min(this.low, this.deep);
      if (!this.counted && (this.peak > 0.9 || !goes) && this.peak > 0.2) this.count();
      this.tired = Math.min(1, this.tired + dt / (this.level === "easy" ? 190 : 150));
    }
    this.him.dent = this.depth * 0.055;
  }

  protected count() {
    this.counted = true;
    const at = this.downSince;
    const gap = Math.min(4, at - this.lastPush);
    this.lastPush = at;
    const up = 1 - Math.max(0, this.low);
    this.low = 1;
    // Pushing begins with the first push, and not when the hands are laid on the chest.
    const begins = this.hands.own.length ? null : this.log.findLast((e) => e.act === "compress");
    if (begins) begins.at = at - this.fallAt;
    const { rate } = this.hands.add(at, this.peak, up);
    const good = this.body.push(this.peak, up, gap);
    let note: Text = W.good;
    if (up < 0.7) note = W.noRelease;
    else if (this.peak < 0.8) note = W.tooShallow;
    else if (rate === null) note = W.begin;
    else if (rate < RATE.min - 3) note = W.tooSlow;
    else if (rate > RATE.max + 4) note = W.tooFast;
    else if (this.tired > 0.6) note = W.tired;
    this.knock?.(note === W.good || note === W.begin);
    if (note !== this.note && this.now - this.noted > 1.1) {
      this.note = note;
      this.noted = this.now;
    }
    const s = this.stage;
    s.wave(this.frame.x, this.frame.z, 0.35 + good * 0.6);
    s.feel.pulse = 0.5 + good * 0.5;
    s.eyes.shake(0.1);
    this.touch();
  }

  /* --------------------------------------------------------- somebody else pushes */

  protected helper(dt: number) {
    const p = this.pusher;
    if (!p?.on) return;
    p.beat += (dt * p.rate) / 60;
    const u = p.beat % 1;
    p.clock = (u < 0.42 ? Math.sin((u / 0.42) * 1.571) ** 2 : u < 0.92 ? Math.cos(((u - 0.42) / 0.5) * 1.571) ** 2 : 0) * p.depth;
    if (p.up < 1) p.clock = Math.max(p.clock, 0.35);
    if (Math.floor(p.beat - 0.36) > p.done) {
      p.done = Math.floor(p.beat - 0.36);
      this.hands.add(this.now, p.depth, p.up, p.id.startsWith("crew") ? "crew" : "other");
      const good = this.body.push(p.depth, p.up, 60 / p.rate);
      this.stage.wave(this.frame.x, this.frame.z, 0.2 + good * 0.35);
      this.touch();
    }
  }

  protected rest(p: Pusher) {
    p.on = false;
    this.stage.actors.get(p.id)!.play(hold("kneeling", 0.4), 0.4);
  }

  protected seatHelper(id: string) {
    const a = this.stage.actors.get(id)!;
    const nurse = id === "nurse";
    const easy = this.level === "easy";
    this.speak(id, W.yesSwap, 2.4);
    const p: Pusher = { id, rate: nurse ? 110 : easy ? 104 : 88, depth: nurse ? 1 : easy ? 0.95 : 0.66, up: nurse || this.level !== "hard" ? 1 : 0, clock: 0, ready: false, on: false, beat: 0, done: 0 };
    this.pusher = p;
    a.order({ go: this.at(0.1, 0.95), speed: 2 }, {
      run: () => {
        a.enter({ x: this.frame.x, z: this.frame.z, yaw: this.frame.yaw + Math.PI }, hold("kneeling", 0.4), 0.7);
        p.ready = true;
        this.touch();
      },
    });
    this.selected = null;
    this.touch();
  }

  protected swapNow() {
    const p = this.pusher;
    if (!p?.ready) return;
    this.act("swap", undefined, p.id);
    this.stopPushing();
    Object.assign(p, { on: true, beat: 0, done: 0 });
    this.stage.actors.get(p.id)!.play(between("pressing", () => p.clock), 0.35);
    if (p.id === "nurse") this.speak("nurse", W.nursePush, 3);
    this.touch();
  }

  protected coach(what: "faster" | "deeper" | "release") {
    const p = this.pusher!;
    this.speak("me", W[what], 1.6, "me");
    this.later(0.7, () => {
      if (what === "faster") p.rate = 108;
      else if (what === "deeper") p.depth = 1;
      else p.up = 1;
      this.touch();
    });
  }

  /* ------------------------------------------------------------------ the phone */

  protected takePhone() {
    const kneels = this.mode === "kneel";
    if (kneels) this.mode = "phone";
    this.stage.phoneInHand = true;
    this.stage.me.play(hold(kneels ? "phoning" : "reading", 0.5), 0.5);
    if (kneels) {
      this.stage.eyes.face(this.frame.yaw - 0.3, -0.78, 1);
    }
    this.call = new Call({
      number: this.number,
      emergency: this.emergency,
      address: this.stage.place.address,
      x: this.whereX,
      hard: this.level === "hard",
      lang: this.lang,
      say: (text) => this.speak("phone", text, 0, "phone"),
      log: (what) => this.act(what === "called" ? "call-ambulance" : "speaker-on"),
      dispatched: (right) => this.addressed(right),
      runs: () => this.sendsRunner(),
      changed: () => this.touch(),
    });
    if (this.errands.has("aed")) this.call.fetches();
    this.touch();
  }

  /** Where along the street it has happened. The house there is the one the crew has to find. */
  protected get whereX() {
    return this.frame.x;
  }

  private satBack = false;

  /** Whoever kneels with the phone at the ear gets up with it: the plates hang where the feet have to go. */
  private riseTalking() {
    if (this.mode !== "phone") return;
    this.stage.me.leave(hold("reading", 0.5), 0.6);
    this.stage.eyes.bend(false);
    this.mode = "free";
    this.touch();
  }

  /** What the player has to read in the street now: for the own call, or for whoever calls for him. */
  protected get reads(): "street" | "number" | null {
    const own = this.phoneNear ? (this.call?.wantsPlace ?? null) : null;
    return own ?? (this.misled && !this.corrected ? "number" : null);
  }
  /** For how many seconds whoever calls for him has been waiting for the number. */
  private unanswered = 0;

  /** On easy the plate gets a light when somebody looks for it a while, and a little later the head turns there. */
  private showPlate(dt: number) {
    const what = this.reads, own = this.phoneNear && !!this.call?.wantsPlace;
    this.unanswered = what && !own ? this.unanswered + dt : 0;
    const waited = own ? this.call!.waited : this.unanswered;
    this.stage.lit = null;
    if (!what || this.level !== "easy" || waited < 5) return;
    const at = plateOf(this.stage.place.address, houseAt(this.stage.place.address, this.whereX), what);
    this.stage.lit = at;
    if (waited < 9 || waited - dt >= 9) return;
    this.stage.eyes.attend(this.higher(at), 1.6, 0.55);
    // With both hands on the chest it is a look up, and back again.
    if (this.mode === "push") this.later(3.6, () => this.mode === "push" && this.backToHim());
  }

  /** On a narrow screen the phone and the buttons cover the lower half. What has to be seen stands higher up in the picture there. */
  private higher([x, y, z]: readonly [number, number, number]): [number, number, number] {
    if (this.stage.wide) return [x, y, z];
    const e = this.stage.eyes.camera.position, far = Math.hypot(x - e.x, z - e.z);
    return [x, e.y + far * Math.tan(Math.max(-1.35, Math.atan2(y - e.y, far) - 0.23)), z];
  }

  private read = false;

  /** As soon as the address stands, the head goes back to the one who needs help: the next question is about him. */
  private turnBack() {
    const reads = !!this.reads, done = this.read && !reads;
    this.read = reads;
    if (done) this.backToHim();
  }

  /** Whatever has drawn the eyes away: it is all about him. */
  protected backToHim() {
    if ((this.phase !== "down" && this.phase !== "crew") || this.over) return;
    const e = this.stage.eyes, yaw = this.frame.yaw;
    if (this.mode === "phone") e.face(yaw - 0.3, -0.78, 1.2);
    else if (this.mode === "kneel" || this.mode === "busy") e.face(yaw - this.toFace, this.pusher?.on ? -0.46 : -0.96, 1.2);
    else if (this.mode === "push") e.face(...this.overChest, 0.9);
    else if (this.mode === "free") e.attend(this.stage.phoneInHand ? this.higher(this.whereHeIs) : this.whereHeIs, 1.8, 0.8);
  }
  protected get whereHeIs(): [number, number, number] {
    return this.body.awake && this.emergency === "choking" ? [this.him.root.x, 1.35, this.him.root.z] : [...this.spot(0, 0.3, 0)] as [number, number, number];
  }

  /** The phone lies on the ground beside him, and both hands are free. */
  protected layPhone() {
    const [x, z] = this.at(-0.42, -0.42);
    this.stage.phoneInHand = false;
    this.stage.phoneAt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.6)).setPosition(x, 0.008, z);
  }

  /** Hands free again; the operator stays on the line, and can be heard if the speaker is on. */
  putPhoneAway() {
    if (this.mode === "phone") {
      this.layPhone();
      this.stage.me.play(hold("kneeling", 0.25), 0.5);
      this.mode = "kneel";
    } else if (this.stage.phoneInHand) {
      this.stage.phoneInHand = false;
      this.stage.me.play(hold("stand", 0.2), 0.4);
    }
    if (this.call && !this.call.speaker) this.call.listen(false);
    if (this.call?.stage === "dial") {
      this.call.end();
      this.call = null;
    }
    this.touch();
  }

  /**
   * An address was given on the phone, or put right. With a wrong one the ambulance drives as well, only to
   * another door, and from there it has to find the way here.
   */
  private addressed(right: boolean) {
    this.dispatch();
    // Somebody else has already told them the right door.
    if (right === !this.astray || (!right && this.errands.has("call") && !this.misled)) return;
    this.astray = !right;
    if (this.astray) this.astraySince = this.now;
    else if (this.crewAt !== null && !this.over) {
      // On the way it costs a turn. At the wrong door it costs the way from there.
      const lost = this.stranded ? Math.max(0, this.now + 22 - this.promised) : Math.min(20, (this.now - this.astraySince) * 0.4);
      this.crewAt = this.stranded ? this.now + 22 : this.crewAt + lost;
      this.tellCost(lost);
      this.stranded = false;
    }
  }
  private astray = false;
  private astraySince = 0;
  /** The crew stands at the wrong door. */
  private stranded = false;
  /** When it would have been here with the right address. */
  private promised = 0;

  /** The ambulance reaches the address it was given. When that is another door, nobody is there. */
  private wrongDoor() {
    if (!this.astray || this.stranded || this.crewAt === null || this.crewAt - this.now > 8) return;
    this.stranded = true;
    this.promised = this.crewAt;
    this.crewAt = this.now + 70;
    const c = this.call;
    if (c && c.stage === "talk" && this.phoneNear) c.lost();
    else this.speak("phone", CALL.lost, 5, "phone");
    // They search the street from door to door when nobody tells them.
    this.later(52, () => {
      if (!this.stranded || this.over || this.crewAt === null) return;
      this.stranded = this.astray = false;
      this.tellCost(this.crewAt - this.promised);
    });
  }

  private tellCost(seconds: number) {
    const n = Math.round(seconds);
    if (n < 5) return;
    this.log.push({ act: "call-ambulance", at: this.clock, verdict: "missed", why: WHY.ownAddress, skill: "compressions", label: fill(W.wrongDoor, { n: String(n) }) });
  }

  protected dispatch() {
    if (this.crewAt !== null) return;
    const way = this.level === "easy" ? 150 : this.level === "medium" ? 150 : 115;
    this.crewAt = this.now + way - (this.errands.has("meet") ? 15 : 0);
  }

  /**
   * Everybody thinks that somebody else has called. In the end one of them does, as it happens in life, only
   * much later than if he had been asked. So every run finds its end, whatever the player does.
   */
  private unasked() {
    if (this.phase !== "down" || this.crewAt !== null || this.errands.has("call")) return;
    const talks = this.call && this.call.stage !== "ended" && this.call.stage !== "dial";
    if (this.clock < (talks ? LOST : UNASKED)) return;
    const id = ["cook", "eater", "mechanic", "granny"].find((x) => this.pusher?.id !== x && ![...this.errands.values()].includes(x) && this.stage.actors.get(x) !== this.him)!;
    this.errands.set("call", id);
    if (!talks) this.log.push({ act: "send-someone-to-call", at: this.clock, verdict: "missed", why: WHY.uncalled, skill: "compressions", label: W.nobodyCalled, who: id });
    this.speak(id, W.callsAtLast, 4.4, "shout");
    this.stage.holding.add(id);
    this.stage.actors.get(id)!.order({ move: hold("calling", 0.4), for: 900 });
    this.later(7, () => this.dispatch());
    this.touch();
  }

  /* ---------------------------------------------------------------- the errands */

  protected errand(id: string, what: "call" | "aed" | "meet" | "space") {
    const s = this.stage;
    const a = s.actors.get(id)!;
    this.errands.set(what, id);
    this.selected = null;
    const facing = (): readonly [number, number] => [this.frame.x, this.frame.z];
    if (what === "call") {
      // One phone is enough. The own one goes back into the pocket when nobody has been reached with it.
      if (this.call?.stage === "dial") this.putPhoneAway();
      this.act("send-someone-to-call", undefined, id);
      this.speak(id, W.yesCall, 2);
      s.holding.add(id);
      // Nobody in the crowd reads the plate for the player: he has to find the number and call it out.
      const wrong = this.level === "hard";
      a.order({ move: hold("calling", 0.4), for: 5 }, { run: () => this.speak(id, wrong ? W.callerWrong : W.callerAsks, 5, wrong ? "talk" : "shout") }, { move: hold("calling", 0.4), for: 900, fade: 0.1 });
      this.later(wrong ? 9 : 6, () => {
        this.misled = true;
        // He did not get the right one: he finds it himself in the end, and it has cost time.
        this.later(wrong ? 70 : 50, () => {
          if (this.corrected || this.over) return;
          this.corrected = true;
          this.log.push({ act: "call-ambulance", at: this.clock, verdict: "missed", why: wrong ? WHY.address : WHY.unread, skill: "compressions", label: W.wrongNumber });
          this.speak(id, W.callerLate, 5, "shout");
          this.dispatch();
          this.touch();
        });
        this.touch();
      });
    } else if (what === "aed") {
      this.act("send-for-aed", undefined, id);
      this.call?.fetches();
      const wall = s.place.aed;
      if (wall) {
        this.takeFromWall(id, wall.stand);
        return;
      }
      if (id === "driver") {
        this.speak(id, W.yesMetro, 3);
        a.order({ go: [8.3, 2.9], speed: 2.8 }, { run: () => this.rideAway(a) });
        this.aedBack = this.now + (this.level === "easy" ? 75 : 100);
      } else {
        // On foot it takes longer than with the motorbike.
        this.speak(id, W.yesGo, 2);
        a.order({ go: [8.3, 2.9], speed: 2.9 }, { run: () => void (a.visible = false) });
        this.aedBack = this.now + (this.level === "easy" ? 95 : 125);
      }
    } else if (what === "meet") {
      this.act("send-someone-to-meet-ambulance", undefined, id);
      this.speak(id, W.yesGo, 2);
      if (this.crewAt !== null) this.crewAt -= 15;
      a.order({ go: [9.2, 3.95], speed: 2.4 }, { face: 1.2 }, { run: () => void (a.gaze = { x: 30, y: 1.4, z: 6 }) }, { move: hold("waving", 1.5), for: 900 });
    } else {
      this.act("clear-space");
      this.speak(id, W.yesSpace, 3, "shout");
      a.order({ go: this.at(0.4, 1.75), speed: 1.8 }, { face: () => [this.frame.x - 3, this.frame.z + 0.2] }, { move: hold("keepingAway", 0.5), for: 900 });
      for (const other of ["cook", "eater", "filmer", "granny", "friend", "mechanic"]) {
        const o = s.actors.get(other)!;
        if (other === id || this.pusher?.id === other || [...this.errands.values()].includes(other)) continue;
        const dx = o.root.x - this.frame.x, dz = o.root.z - this.frame.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d < 3.2) o.order({ go: [this.frame.x + (dx / d) * 3.3, this.frame.z + (dz / d) * 3.3], speed: 1 }, { face: facing }, { move: hold("standOther", 0.3), for: 900 });
      }
    }
    this.touch();
  }

  /** Who can go for the machine: the driver with his motorbike, or whoever stands nearest to the way there. */
  private get runner(): string | null {
    const wall = this.stage.place.aed, [x, z] = wall?.stand ?? [8.3, 2.9];
    if (!wall && this.hasTime.includes("driver")) return "driver";
    return this.nearest(x, z);
  }

  /** Whoever can be asked for something: up, in sight, and not busy with something else for him. */
  protected get hasTime(): string[] {
    const taken = [...this.errands.values(), this.pusher?.id];
    return ABLE.filter((id) => {
      const a = this.stage.actors.get(id)!;
      return a.visible && a !== this.him && a !== this.kin && id !== "nurse" && !taken.includes(id);
    });
  }
  protected nearest(x = this.frame.x, z = this.frame.z, among: readonly string[] = ABLE): string | null {
    const far = (id: string) => dist(this.stage.actors.get(id)!.root, x, z);
    return this.hasTime.filter((id) => among.includes(id)).sort((a, b) => far(a) - far(b))[0] ?? null;
  }

  /** Somebody has to run for the machine, and nobody does so far. */
  protected get wantsRunner() {
    return this.emergency !== "bleeding" && this.phase === "down" && !this.errands.has("aed") && this.aed === "none" && !this.body.awake && !this.revived;
  }

  /** The player has told the dispatcher that somebody is running for it. Then somebody does. */
  private sendsRunner() {
    const id = this.wantsRunner ? this.runner : null;
    if (id) this.errand(id, "aed");
  }

  /** It hangs in sight. Whoever is asked runs there, opens the door and comes back with it. */
  private takeFromWall(id: string, stand: readonly [number, number]) {
    const s = this.stage, a = s.actors.get(id)!;
    this.speak(id, W.yesMetro, 2.4);
    a.order({ go: stand, speed: 2.9 }, { face: Math.PI }, { run: () => (s.aedGone = true) }, { move: hold("asking", 0.7), for: 1.6 }, { run: () => this.brings(id) });
    this.touch();
  }

  /** The driver on his way to the metro and back, for as long as he can be seen. */
  protected away: Theatre["visitors"][number] | null = null;
  protected rideAway(a: Actor) {
    a.visible = false;
    this.away = { x: 8.6, z: 5.3, y: -0.14, yaw: Math.PI / 2, color: "#1F8F7A", siren: false };
    this.stage.visitors.push(this.away);
  }

  protected machineArrives() {
    this.aedBack = null;
    const s = this.stage;
    const id = this.errands.get("aed")!, a = s.actors.get(id)!;
    Object.assign(a.root, { x: 8.6, z: 4.2, yaw: -Math.PI / 2 });
    a.visible = true;
    this.brings(id);
  }

  /** Somebody comes running with the machine and sets it down beside his head. */
  private brings(id: string) {
    const s = this.stage, a = s.actors.get(id)!;
    const [x, z] = this.at(0.55, -1.15);
    a.order({ go: [x + 0.4, z], speed: 3 }, {
      run: () => {
        const [mx, mz] = this.at(-0.62, -0.5);
        s.aed = { x: mx, z: mz, yaw: this.frame.yaw + 0.4 };
        this.aed = "here";
        this.machineAt = this.clock;
        this.call?.happens(CHANGES.machine);
        this.speak(id, W.machineHere, 2.4, "shout");
      },
    }, { go: this.at(1.9, -1.0), speed: 1.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("standOther", 0.3), for: 900 });
    this.touch();
  }

  protected askDoctor() {
    this.act("ask-for-doctor");
    this.asking = true;
    this.speak("me", W.doctorAsk, 3, "me");
    const nurse = this.stage.actors.get("nurse")!;
    this.later(this.level === "easy" ? 2.6 : 5, () => {
      this.nurse = true;
      nurse.fear = 0;
      this.speak("nurse", W.nurseIs, 3);
      nurse.order({ go: this.at(1.15, 1.25), speed: 2.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("leaning", 0.3), for: 900 });
      this.selected = "nurse";
      this.touch();
    });
    this.touch();
  }

  /* ----------------------------------------------------------- the defibrillator */

  protected openShirt() {
    this.act("bare-chest");
    this.stage.me.play(hold("padding", 1.6), 0.4);
    this.busy(W.opening, 2.2, () => {
      this.bare();
      this.stage.me.play(hold("kneeling", 0.25), 0.4);
    });
  }
  protected bare() {
    this.bared = true;
    this.him.figure = this.stage.figures.get("man-bare")!;
  }

  protected stick() {
    this.act("place-pads");
    this.stage.me.play(hold("padding", 1.1), 0.4);
    this.busy(W.padding, 4, () => {
      this.padsDown();
      this.stage.me.play(hold("kneeling", 0.25), 0.4);
      this.analyse();
    });
  }

  /** One pad under the right collarbone, one on the left side below the armpit. */
  protected padsDown() {
    const place = (x: number, y: number, z: number, roll: number, turn: number) => {
      const [wx, wz] = this.at(x, z);
      return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(roll, this.frame.yaw + turn, 0, "YXZ")).setPosition(wx, y, wz);
    };
    this.stage.padsOn = [place(-0.1, 0.232, 0.095, 0.16, 0.5), place(0.1, 0.19, -0.14, -0.75, 0.2)];
    this.aed = "pads-on";
  }

  protected analyse() {
    this.aed = "analysing";
    this.speak("machine", W.mAnalyse, 4.5, "machine");
    this.noise?.("looks");
    this.stopPushing();
    if (this.pusher?.on) {
      this.pusher.on = false;
      this.stage.actors.get(this.pusher.id)!.play(hold("clear", 0.5), 0.4);
    }
    this.later(4.5, () => {
      if (this.over) return;
      const shivers = this.body.heart === "shivers";
      this.aed = shivers ? "shock-advised" : "no-shock";
      if (!shivers) this.hands.excuse(this.now + 1.5);
      else this.noise?.("charges");
      this.speak("machine", shivers ? W.mShock : W.mNone, shivers ? 20 : 5, "machine");
    });
    this.touch();
  }

  protected everybodyClear() {
    this.act("stand-clear");
    this.speak("me", W.meClear, 2.2, "me");
    this.stage.me.play(hold("clear", 0.6), 0.35);
    this.cleared = true;
    this.kin?.play(hold("clear", 0.5), 0.4);
    this.touch();
  }

  protected fire(by?: string) {
    if (!by) this.act("shock");
    else this.log.push({ act: "shock", at: this.clock, verdict: "right", why: null, skill: "defibrillator-round", by });
    const s = this.stage;
    const worked = this.body.shock() === "worked";
    this.shocks++;
    if (!by) this.ownShocks++;
    this.jerk = 1;
    s.feel.flash = 0.9;
    this.noise?.("shock");
    s.eyes.shake(0.7);
    s.wave(this.frame.x, this.frame.z, 1.6);
    this.cleared = false;
    this.aed = "pads-on";
    this.bubbles = this.bubbles.filter((b) => b.who !== "machine");
    this.later(1.2, () => this.speak("machine", W.mGo, 4, "machine"));
    if (!by) s.me.play(hold("kneeling", 0.25), 0.5);
    this.kin?.play(this.kinRests(), 0.6);
    this.hands.excuse(this.now + 1.5);
    if (worked && !by) this.later(10, () => this.lives());
    this.touch();
  }

  /** How whoever belongs to the ill person stays beside him. */
  protected kinRests(): Move {
    return hold("kneeling", 0.6);
  }

  /** The heart has found its beat: he breathes, he moves, and nobody has to push any more. */
  protected lives() {
    this.call?.happens(CHANGES.breathes);
    if (this.phase !== "down" || this.body.heart !== "beats") return;
    this.stirs = 1;
    this.seen = null;
    this.revived = true;
    if (this.pusher?.on) this.rest(this.pusher);
    this.touch();
  }
  protected revived = false;
  protected onSide = false;

  /* ------------------------------------------------------------------- the crew */

  protected crew(dt: number) {
    const s = this.stage;
    if (this.away) {
      this.away.x += Math.min(9, 1.5 + (this.away.x - 8.6) * 0.9) * dt;
      if (this.away.x > 46) {
        s.visitors.splice(s.visitors.indexOf(this.away), 1);
        this.away = null;
      }
    }
    if (this.crewAt === null || this.over) return;
    this.wrongDoor();
    const [one, two] = [s.actors.get("crew")!, s.actors.get("crew2")!];
    if (this.crewStage === 0 && this.crewAt - this.now < 7) {
      this.crewStage = 1;
      this.ambulance = { x: this.frame.x + 46, z: 5.5, y: -0.14, yaw: -Math.PI / 2, color: "#F2F6FF", siren: true };
      s.visitors.push(this.ambulance);
      one.visible = two.visible = true;
      one.play(hold("riding", 0), 0.01);
      two.play(hold("riding", 0), 0.01);
    }
    if (this.crewStage !== 1) return;
    const a = this.ambulance!;
    const goal = this.frame.x + 1.4;
    a.x -= Math.min(a.x - goal, Math.min(9, 0.8 + (a.x - goal) * 1.4) * dt);
    Object.assign(one.root, { x: a.x, y: a.y, z: a.z, yaw: a.yaw });
    Object.assign(two.root, { x: a.x + 0.42, y: a.y + 0.03, z: a.z, yaw: a.yaw });
    if (a.x - goal > 0.08) return;
    this.crewStage = 2;
    this.phase = "crew";
    this.crewCame = this.clock;
    this.call?.end();
    const beside = this.pusher?.on ? 0.62 : 0;
    for (const [m, x, z] of [[one, -0.8, 0.98], [two, beside + 0.05, 0.98]] as const) {
      Object.assign(m.root, { y: 0, z: 4.35 });
      m.gaze = { x: this.frame.x, y: 0.3, z: this.frame.z };
      m.play(hold("stand"), 0.5);
      m.order({ go: this.at(x, z), speed: 2.4 }, { run: () => this.crewKneels(m === one, beside) });
    }
    this.speak("crew", this.greeting, 4);
    // Everybody has waited for them, so the eyes go there for a moment, whatever the hands do.
    // Whoever has something to do there has only a glance to spare.
    const glance = this.mode === "free" || this.mode === "going" ? 2.6 : 0.75;
    s.eyes.attend([this.frame.x + 0.6, 1.2, 4.6], glance, 1);
    this.later(glance, () => this.backToHim());
    const p = this.pusher;
    if (p && !p.on) {
      this.pusher = null;
      if (p.ready) s.actors.get(p.id)!.leave(hold("standOther", 0.3));
    }
    this.kin?.leave(hold("afraid", 0.8));
    this.kin?.order({ go: this.at(-1.7, 0.9), speed: 1.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("afraid", 0.7), for: 900 });
    this.touch();
  }

  /** What the crew calls when it arrives. */
  protected get greeting(): Text {
    return this.body.heart === "beats" ? W.crewCome : W.crewHere;
  }

  protected crewKneels(first: boolean, beside: number) {
    const a = this.stage.actors.get(first ? "crew" : "crew2")!;
    const [x, z] = this.at(first ? -0.42 : beside, 0);
    a.enter({ x, z, yaw: this.frame.yaw + Math.PI }, hold("kneeling", 0.5), 0.7);
    if (first) return;
    this.crewStage = 3;
    if (this.body.heart === "beats") {
      // He breathes: they look after him, and nobody pushes any more.
      this.handOver();
      return;
    }
    this.later(1.5, () => !this.bared && this.bare());
    this.later(4.5, () => {
      if (!this.stage.padsOn.length) this.padsDown();
      this.speak("crew", W.crewClear, 3.4, "shout");
      this.wantsClear = true;
      this.touch();
    });
    let asked = 0;
    const shock = () => {
      // Three times they ask for it. Then they take his hands away.
      if (this.mode === "push" && asked++ < 3) {
        this.speak("crew", W.mTouch, 2, "shout");
        this.later(1.2, shock);
        return;
      }
      if (this.pusher?.on) this.rest(this.pusher);
      if (this.body.heart === "shivers") this.fire("crew");
      this.wantsClear = false;
      this.later(1, () => this.crewPushes());
    };
    this.later(7.2, shock);
  }

  protected crewPushes() {
    this.stopPushing();
    const other = this.pusher;
    if (other) {
      const a = this.stage.actors.get(other.id)!;
      a.leave(hold("standOther", 0.3));
      a.order({ go: this.at(1.5, 1.9), speed: 1.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("standOther", 0.3), for: 900 });
    }
    const p: Pusher = { id: "crew2", rate: 112, depth: 1, up: 1, clock: 0, ready: true, on: true, beat: 0, done: 0 };
    this.pusher = p;
    this.stage.actors.get("crew2")!.enter({ x: this.frame.x, z: this.frame.z, yaw: this.frame.yaw + Math.PI }, between("pressing", () => p.clock), 0.5);
    this.handOver();
    this.touch();
  }

  /** The crew asks, and the player tells: what was seen and what was done. The hands may go on meanwhile. */
  protected handOver() {
    const { first, done } = this.report();
    this.speak("crew", W.crewAsk, 4);
    const [cx, cz] = this.at(-0.42, 0.45);
    // With the hands on the chest their faces are too near to be looked at: then one only hears them.
    if (this.mode !== "push") this.stage.eyes.attend([cx, 0.75, cz], 3.5, 0.6);
    const fact = (id: HandoverFact["id"]) => HANDOVER.find((f) => f.id === id)!;
    const ask = (title: Text, { right, wrong }: Told, id: HandoverFact["id"], next: () => void) => {
      let wrongs = wrong;
      let closed = false;
      const close = (said: Text | null) => {
        if (closed || this.over) return;
        closed = true;
        this.question = this.doing = null;
        const well = said === right;
        this.log.push({ act: "hand-over", at: this.clock, verdict: well ? "right" : said ? "useless" : "missed", why: fact(well || id === "done" ? id : "found").why, skill: "compressions", label: well ? (id === "done" ? W.toldDone : W.toldFirst) : said ? W.toldVague : W.toldNothing });
        if (said) this.speak("me", said, 4.6, "me");
        // What does not fit is asked once more. Nobody else gives the answer for the player.
        const again = said && !well && wrongs.length > 1;
        if (again) {
          wrongs = wrongs.filter((w) => w !== said);
          this.later(2.4, () => this.speak("crew", W.crewPrecise, 3));
          this.later(3.6, open);
        } else this.later(said ? 3.4 : 1.2, next);
        this.touch();
      };
      const open = () => {
        if (this.over) return;
        closed = false;
        const since = this.now, seconds = 30;
        this.question = { title, since, seconds, tall: true, answers: mixed([right, ...wrongs].map((label) => ({ label, run: () => close(label) }))) };
        this.doing = { label: W.crewListens, from: since, seconds };
        this.later(seconds, () => this.question?.since === since && close(null));
        this.touch();
      };
      open();
    };
    this.later(1.6, () =>
      ask(W.qFirst, first, "what", () => {
        this.speak("crew", W.crewDone, 3);
        this.later(1.2, () => ask(W.qDone, done, "done", () => this.outcome()));
      }),
    );
  }

  /** What the player can tell about this run. */
  protected abstract report(): Report;

  protected get ago(): Text {
    return this.minutesAgo(Math.max(1, Math.round(this.clock / 60)));
  }
  protected minutesAgo(n: number): Text {
    return { en: n === 1 ? "one minute ago" : `${n} minutes ago`, vi: `cách đây ${n} phút` };
  }

  /** What was done at the chest, in words: the truth, and two others that differ only in what they tell. */
  protected get pushed(): Told {
    const pushes = this.hands.ours, n = this.ownShocks;
    if (!pushes.length) return { right: W.toldWatched, wrong: [pushedAfter(20, 0), pushedAfter(60, 1)] };
    const s = Math.max(10, Math.round((pushes[0].at - this.fallAt) / 10) * 10);
    const machine = this.machineAt === undefined ? "none" : this.log.some((e) => e.act === "place-pads" && !e.by) ? "used" : "unused";
    return { right: pushedAfter(s, n, machine), wrong: [pushedAfter(s < 70 ? s + 120 : 20, n, machine), pushedAfter(s, n ? 0 : 1)] };
  }

  protected outcome() {
    if (this.body.heart === "beats") {
      this.result = "beats";
      if (this.pusher) this.rest(this.pusher);
      this.speak("crew", W.crewBeat, 4);
      if (this.kin) this.kin.fear = 0.4;
    } else this.speak("crew", W.crewOn, 5);
    this.later(4.5, () => this.speak("crew", W.thanks, 5));
    this.later(9, () => this.end());
    this.touch();
  }

  /** The log as the rules want to see it. */
  protected get acts() {
    return this.log.filter((e) => e.by !== "crew" && !["too-early", "harmful", "missed"].includes(e.verdict)).map((e) => ({ act: e.act, at: e.at }));
  }

  /** The one thing that would have helped most: first what the rules say, then what had its price here. */
  protected most(more: Partial<Log> = {}): Account["most"] {
    const { longest } = this.hands, pushes = this.hands.ours;
    const rates = this.hands.own.map((p) => p.rate).filter((r) => r !== null).sort((a, b) => a - b);
    const log: Log = { acts: this.acts, longestPause: pushes.length ? longest : undefined, rate: rates.length ? rates[rates.length >> 1] : undefined, aedHereAt: this.machineAt, ...more };
    const m = MATTERS[this.emergency].find((x) => x.met(log) === false && this.counts(x.id));
    // It stood beside him, and nobody has switched it on: only no hands on the chest and no call weigh more.
    const lay = this.machineAt !== undefined && this.crewCame - this.machineAt > 20 && !this.log.some((e) => e.act === "place-pads" && !e.by);
    if (lay && m?.id !== "push-soon" && m?.id !== "call-soon") return { what: W.useMachine, missed: WHY.unused, skill: "defibrillator-round" };
    // Late is something else than never.
    const none = m && NEVER[m.id];
    const never = none && !log.acts.some((a) => none.acts.includes(a.act)) ? none.why : null;
    if (m) return { what: HELPS[m.id] ?? m.what, missed: never ?? m.missed, skill: m.skill };
    const undone = this.log.find((e) => e.verdict === "missed" && e.why);
    return undone ? { what: undone.label ?? W.lookFirst, missed: undone.why!, skill: undone.skill } : null;
  }

  /** Whether something could matter at all in this run. */
  protected counts(matter: string) {
    return matter !== "";
  }

  /** Sets the things of the scene to where they were at a moment, after the people stand there again. */
  restage(at: number, vital: number) {
    void [at, vital];
  }

  /** What the look back says about this run. */
  abstract account(): Account;

  protected minutes(seconds: number) {
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  }

  protected pushFigures(): Account["figures"] {
    const { ours, own, longest } = this.hands;
    return [
      { value: ours.length ? this.minutes(ours[0].at - this.fallAt) : "–", label: W.fFirstPush },
      { value: String(own.length), label: W.fPushes },
      { value: own.length ? `${Math.round(this.hands.shares().speed * 100)}%` : "–", label: W.fSpeed },
      { value: ours.length ? `${Math.round(longest)} s` : "–", label: W.fPause },
    ];
  }

  /** Where the eyes have to turn to see one point from another. */
  protected towards(from: readonly [number, number, number], to: readonly [number, number, number]): [yaw: number, pitch: number] {
    const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    return [Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z))];
  }

  /* ------------------------------------------------------------ what is possible now */

  /** Without a hint on every step one thing has to be known: the others can be asked. */
  private first(): Text | null {
    if (this.phase !== "down" || !this.noticed || this.turned || this.question || this.reads) return null;
    this.noticedAt ??= this.now;
    const t = this.now - this.noticedAt;
    return t > 2.5 && t < 14 ? (this.stage.fingers ? W.gPeopleTouch : W.gPeople) : null;
  }
  private noticedAt: number | null = null;
  /** The player has turned to somebody at least once. */
  private turned = false;

  /** When the player has last done something, and who offers himself because nothing happens. */
  private acted = 0;
  protected volunteer: string | null = null;
  private offered = 0;

  /** On medium and hard nobody is told what to do. But whoever could help says so when one hesitates. */
  private volunteers() {
    if (this.level === "easy" || this.phase !== "down" || !this.noticed || this.body.heart === "beats" && this.revived) return;
    const id = this.volunteer;
    if (id && (!this.hasTime.includes(id) || this.now > this.offered + 16)) this.volunteer = null;
    if (id || this.advice || this.misled || this.question || this.offered > this.now - 32 || this.now - this.acted < 11 || this.clock < 14) return;
    // It is the voice of a man.
    const who = this.nearest(undefined, undefined, ["mechanic", "driver", "eater", "filmer"]);
    if (!who) return;
    this.volunteer = who;
    this.offered = this.now;
    this.stage.actors.get(who)!.play(hold("asking", 0.6), 0.4);
    this.speak(who, W.offersHelp, 5);
    this.touch();
  }

  select(id: string | null) {
    if (this.phase !== "down") return;
    if (id) {
      this.turned = true;
      this.acted = this.now;
    }
    this.selected = id && ABLE.includes(id) ? id : null;
    this.touch();
  }

  protected above(id: string) {
    const r = this.stage.actors.get(id)!.root;
    return [r.x, 1.25, r.z] as const;
  }

  /** Collects what can be done, so that each emergency can put its list together from the same pieces. */
  protected sheet() {
    const list: Option[] = [];
    const easy = this.level === "easy";
    // As long as the address is missing, looking for it comes first, and nothing else calls for attention.
    const shows = easy && !this.reads;
    const add = (id: string, label: Text, run: () => void, at?: Option["at"], next = false, person?: string) => list.push({ id, label, at, next: shows && next, person, run: () => {
      this.wished = shows && next;
      run();
      this.wished = false;
    } });
    return { list, add };
  }

  /** The crew is there and gets ready. */
  protected crewOffers(add: Add) {
    const chest = this.spot(0, 0.34, 0);
    if (this.wantsClear && this.mode === "push") add("clear", W.stopPushing, () => this.stopPushing(), chest, true);
    if (this.mode === "kneel" && !this.wantsClear && !this.pusher?.on && this.shocks === 0 && this.body.heart !== "beats") add("push", W.pushOn, () => this.startPushing(), chest, true);
  }

  /** Answers to those who know better, and to a call that goes wrong. */
  protected replyOffers(add: Add) {
    const a = this.advice;
    if (a && this.mode !== "busy") {
      // Yes or no, and nothing tells which: some of what the crowd shouts is right.
      const at = this.above(a.who);
      add("reply", W.yes, () => this.replies(a, true), at, a.shout.good, a.who);
      add("reply-no", W.no, () => this.replies(a, false), at, !a.shout.good, a.who);
    }
    if (this.misled && !this.corrected) {
      const id = this.errands.get("call")!, at = this.above(id);
      // Whoever has understood it wrongly can be put right, or not. Whoever asks gets one of four numbers.
      const told = this.level === "hard" ? W.numberIs : W.numberTold;
      for (const n of this.numbers) {
        const right = leadsTo(this.stage.place.address, this.whereX, n);
        add(right ? "correct" : `correct-${n}`, fill(told, { n }), () => {
          this.speak("me", fill(told, { n }), 2.4, "me");
          this.corrected = this.misled = right;
          this.touch();
          if (!right) return;
          this.later(1.4, () => this.speak(id, W.callerComing, 4));
          this.dispatch();
        }, at, false, id);
      }
      if (this.level === "hard") add("correct-not", W.numberRight, () => {
        this.misled = false;
        this.touch();
      }, at, false, id);
    }
  }

  /** The number of this house among others of the street, in another order each time. */
  private get numbers(): string[] {
    if (!this.plates) {
      const { address } = this.stage.place, right = houseAt(address, this.whereX).number;
      const others = [...address.houses.map((h) => h.number), ...address.beyond].filter((n) => !leadsTo(address, this.whereX, n));
      this.plates = mixed([right, ...mixed(others).slice(0, this.level === "hard" ? 2 : 3)]);
    }
    return this.plates;
  }
  private plates: string[] | null = null;

  /** The player listens to somebody, or does not. */
  private replies(a: { who: string; shout: Shout }, yes: boolean) {
    const { who, shout } = a, person = this.stage.actors.get(who)!;
    this.advice = null;
    person.play(hold("standOther", 0.3), 0.4);
    person.fear = 0.3;
    if (yes === shout.good) {
      this.speak("me", shout.reply, 2.6, "me");
      this.answered++;
      if (shout.good) {
        if (shout.act === "speaker-on") this.call?.setSpeaker();
        else if (shout.act === "send-someone-to-meet-ambulance" && this.crewAt !== null && !this.errands.has("meet")) this.errand(who, "meet");
      }
    } else {
      this.speak("me", yes ? W.yes : W.no, 2, "me");
      this.log.push({ act: shout.act ?? "reassure", at: this.clock, verdict: yes ? "harmful" : "useless", why: shout.why, skill: SKILL[this.emergency], label: yes ? W.agreed : W.refused, who });
      if (yes) this.listened(shout);
    }
    this.touch();
  }
  /** What comes of bad advice. */
  protected listened(shout: Shout) {
    void shout;
  }

  /** What the hands can do at somebody who lies there and does not answer. */
  protected bodyOffers(put: Add, step: string) {
    const talks = this.mode === "phone" && this.call?.stage === "talk";
    if (this.mode !== "kneel" && !talks) return;
    // Whoever needs both hands lays the phone beside him.
    const add: Add = (id, label, run, at, next) => put(id, label, talks ? () => (this.putPhoneAway(), run()) : run, at, next);
    const easy = this.level === "easy";
    const p = this.pusher;
    const chest = this.spot(0, 0.34, 0);
    const waits = this.aed === "analysing" || this.aed === "shock-advised";
    if (!this.asked) add("shake", W.shake, () => this.shake(), this.spot(-0.2, 0.32, 0.3), step === "shake");
    // One look can be wrong, so one can always look again. Only while somebody pushes there is nothing to see.
    if (!this.onSide && !waits && !p?.on && (!easy || !this.seen || this.seen === "breathes" || this.revived)) add("breath", W.breath, () => this.check(), this.spot(-0.44, 0.3, 0.02), step === "breath");
    if (this.aed === "here" && !this.revived) {
      if (!this.bared) add("bare", W.bare, () => this.openShirt(), this.spot(0.14, 0.34, 0.02), step === "machine");
      else add("pads", W.pads, () => this.stick(), this.spot(0.14, 0.36, 0.05), step === "machine");
    }
    if (this.aed === "shock-advised") {
      if (!this.cleared) add("everybody", W.clear, () => this.everybodyClear(), undefined, true);
      const m = this.stage.aed!;
      add("shock", W.shock, () => this.fire(), [m.x, 0.25, m.z], this.cleared);
    }
    if (!waits && !p?.on && !this.onSide && (!easy || (this.seen && !this.revived))) add("push", this.hands.pushes.length ? W.pushOn : W.push, () => this.startPushing(), chest, step === "push");
    if (!waits && p?.on) add("take", W.takeBack, () => this.startPushing(), chest);
    if (!this.onSide && (this.seen === "breathes" || (!easy && !p?.on))) add("side", W.side, () => this.turnOver(), this.spot(0.42, 0.3, 0.02), step === "side");
    if (!easy && !this.hands.pushes.length) add("pulse", W.pulse, () => this.feelPulse(), this.spot(-0.62, 0.22, 0.2));
  }

  /** Somebody kneels opposite and can take over, or can be asked to. */
  protected get canSwap() {
    return this.pusher ? this.pusher.ready : !!this.nearest();
  }

  /** Hands on the chest, the own ones or those of others. */
  protected pushOffers(add: Add, step = "") {
    const p = this.pusher;
    if (p?.on && p.id !== "nurse") {
      const over = this.spot(0.1, 1.05, 0.75);
      if (p.rate < RATE.min) add("faster", W.faster, () => this.coach("faster"), over, true);
      else if (p.depth < 0.85) add("deeper", W.deeper, () => this.coach("deeper"), over, true);
      else if (p.up < 0.7) add("release", W.release, () => this.coach("release"), over, true);
    }
    if (this.mode === "push" && p?.ready && !p.on) add("swap", W.askSwapNow, () => this.swapNow(), this.spot(0, 0.95, 0.7), true);
    if (this.mode === "push" && this.revived) add("breath", W.breath, () => {
      this.stopPushing();
      this.check();
    }, this.spot(-0.44, 0.3, 0.02), step === "breath");
    if (this.mode === "push") add("stop", W.stopPushing, () => this.stopPushing());
    if ((this.mode !== "push" && this.mode !== "kneel") || this.selected) return;
    // Bent over him nobody is in sight to be clicked on, but everybody hears it.
    if (this.wantsRunner && this.hands.pushes.length > 6 && this.runner) add("send-aed", W.askAed, () => this.sendsRunner(), undefined, step === "aed");
    const other = !p && (this.aed === "here" || this.hands.pushes.length > 40) && this.body.heart !== "beats" ? this.nearest() : null;
    if (other && this.mode === "push") add("send-swap", W.askSwap, () => this.seatHelper(other), undefined, step === "swap" || step === "machine");
  }

  /** The voice and the phone are always there. */
  protected voiceOffers(add: Add, step: string) {
    if (this.mode === "busy" || this.mode === "phone") return;
    const hands = this.mode === "push" || this.mode === "hit", caller = this.nearest();
    if (!this.call && !this.errands.has("call")) {
      // With both hands on him nobody can dial. One person is asked by name and calls.
      if (!hands) add("call", fill(W.call, { number: this.number }), () => this.takePhone(), undefined, step === "call");
      else if (caller && !this.selected) add("send-call", fill(W.askCall, { number: this.number }), () => this.errand(caller, "call"), undefined, step === "call");
    }
    if (!this.asking && this.clock > 5) add("doctor", W.doctor, () => this.askDoctor());
    if (this.mode === "kneel") add("stand", W.stand, () => this.rise());
  }

  /** What one can ask of the person one has turned to. */
  protected personOffers(add: Add, step: string) {
    const id = this.selected, v = this.volunteer;
    if (v && !id && this.mode !== "busy") add("turn-to", W.giveTask, () => this.select(v), this.above(v), false, v);
    if (!id || this.mode === "busy") return;
    const at = this.above(id);
    const n = { number: this.number };
    const err = (key: string, label: Text, run: () => void, next = false) => add(key, label, run, at, next, id);
    if (this.kin && this.stage.actors.get(id) === this.kin) {
      if (!this.told)
        err("history", W.askHistory, () => {
          this.told = true;
          this.selected = null;
          this.kin!.fear = 0.6;
          this.speak(id, this.history, 5);
        });
      return;
    }
    if ([...this.errands.values()].includes(id) || this.pusher?.id === id) return;
    if (!this.errands.has("call") && this.crewAt === null && this.call?.stage !== "talk" && this.call?.stage !== "ringing") err("ask-call", fill(W.askCall, n), () => this.errand(id, "call"), step === "call");
    if (!this.errands.has("aed") && this.aed === "none" && !this.body.awake) err("ask-aed", W.askAed, () => this.errand(id, "aed"), step === "aed");
    if (!this.pusher && this.hands.pushes.length > 0) err("ask-swap", W.askSwap, () => this.seatHelper(id), step === "swap");
    if (!this.errands.has("meet") && this.crewAt !== null) err("ask-meet", W.askMeet, () => this.errand(id, "meet"));
    if (!this.errands.has("space") && this.level !== "easy") err("ask-space", W.askSpace, () => this.errand(id, "space"));
  }
  /** What the relative knows. */
  protected history: Text = W.daughterHistory;
}

export type Add = (id: string, label: Text, run: () => void, at?: Option["at"], next?: boolean, person?: string) => void;
