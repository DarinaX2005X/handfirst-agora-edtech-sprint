import * as THREE from "three";
import { judge, SHOUTS, type Facts, type Shout, type StateId } from "@/lessons/rules";
import { feel } from "../engine/picture";
import type { Actor } from "../people/actor";
import { collapse, gasp, HITS } from "../people/falls";
import { between, hold, holdMirrored, through } from "../people/moves";
import { AT, stance, type Stance } from "../people/rig";
import { Body } from "../sim/body";
import { Hands, RATE } from "../sim/hands";
import { Call } from "./call";
import type { Theatre } from "./theatre";
import type { ActId, Bubble, EmergencyId, Entry, Level, Option, Question, Text, View } from "./types";
import { fill, NAMES, W } from "./words";

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const dist = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);

/** What the player's body is busy with. */
type Mode = "free" | "going" | "kneel" | "push" | "busy" | "phone";

/** Somebody else whose hands are on the chest, with the mistakes they make until they are told. */
type Pusher = { id: string; rate: number; depth: number; up: number; clock: number; ready: boolean; on: boolean; beat: number; done: number };

/** Where he will lie: the breastbone, with the feet towards the road. */
const FRAME = { x: 2.6, z: 2.7, yaw: -Math.PI / 2 };
/** Who can be asked to do something. */
const ABLE = ["cook", "mechanic", "driver", "eater", "friend", "filmer", "nurse", "daughter", "seller"];

export class Run {
  readonly emergency: EmergencyId = "cardiac-arrest";
  view: View;
  private readonly watchers = new Set<() => void>();
  private dirty = true;
  private painted = 0;

  phase: View["phase"] = "before";
  /** Seconds of play, and seconds since it happened. */
  now = 0;
  clock = 0;
  private pace = 1;
  private paceGoal = 1;
  private readonly plans: { at: number; run: () => void }[] = [];
  readonly body: Body;
  readonly hands = new Hands();
  readonly log: Entry[] = [];
  private mode: Mode = "free";
  private doing: View["doing"] = null;
  private question: Question | null = null;
  private bubbles: Bubble[] = [];
  private bubble = 0;
  selected: string | null = null;
  call: Call | null = null;

  private readonly him: Actor;
  private readonly daughter: Actor;
  private asked = false;
  private seen: null | "gasps" | "nothing" | "breathes" = null;
  private safe = false;
  private fallAt = -1;
  private hits = 0;
  private arrived = false;
  private stood = -1;

  /* the own hands on the chest */
  private down = false;
  private downSince = 0;
  private deep = 0;
  private peak = 0;
  private low = 0;
  private counted = true;
  private tired = 0;
  private note: Text | null = null;
  private noted = 0;
  private lastPush = -9;

  /* the others */
  private pusher: Pusher | null = null;
  private readonly errands = new Map<string, string>();
  private advice: { who: string; shout: Shout } | null = null;
  answered = 0;
  private nurse = false;
  private asking = false;
  private told = false;
  /** Somebody has given the ambulance a wrong number, and nobody has noticed yet. */
  private misled = false;
  private corrected = false;

  /* the crew and the machine */
  private crewAt: number | null = null;
  private crewStage = 0;
  private wantsClear = false;
  private ambulance: Theatre["visitors"][number] | null = null;
  private aed: NonNullable<Facts["aed"]> = "none";
  private aedBack: number | null = null;
  machineAt: number | undefined;
  shocks = 0;
  private bared = false;
  private cleared = false;
  /** What became of him. Nobody dies here: the heart beats again, or they go on and take him along. */
  result: "beats" | "going" = "going";
  mistook = 0;

  /* how his body moves */
  private nextGasp = 4;
  private gasping = -1;
  private shaken = 0;
  private jerk = 0;
  private tilt = 0;
  private tilted = false;

  private readonly keys = { x: 0, z: 0 };
  private readonly was = new THREE.Vector2();
  private readonly target = feel();

  constructor(
    readonly stage: Theatre,
    readonly level: Level,
    readonly number = "115",
    seed = 7,
  ) {
    this.body = new Body(seed);
    this.him = stage.actors.get("father")!;
    this.daughter = stage.actors.get("daughter")!;
    this.view = this.draw();
    this.begin();
  }

  /* ------------------------------------------------------------- the frame */

  subscribe = (f: () => void) => {
    this.watchers.add(f);
    return () => void this.watchers.delete(f);
  };
  snapshot = () => this.view;
  private touch() {
    this.dirty = true;
  }

  private later(seconds: number, run: () => void) {
    this.plans.push({ at: this.now + seconds, run });
  }

  /** From the frame of the breastbone to the world. */
  private at(x: number, z: number): [number, number] {
    const c = Math.cos(FRAME.yaw), s = Math.sin(FRAME.yaw);
    return [FRAME.x + c * x + s * z, FRAME.z - s * x + c * z];
  }
  private spot(x: number, y: number, z: number): [number, number, number] {
    const [wx, wz] = this.at(x, z);
    return [wx, y, wz];
  }

  get over() {
    return this.phase === "over";
  }

  update(real: number) {
    const s = this.stage;
    this.pace += (this.paceGoal - this.pace) * (1 - Math.exp(-real * 7));
    const dt = real * this.pace;
    this.now += dt;
    if (this.phase === "down" || this.phase === "crew") this.clock += dt;
    for (let i = this.plans.length - 1; i >= 0; i--)
      if (this.plans[i].at <= this.now) {
        const [p] = this.plans.splice(i, 1);
        p.run();
      }
    if (this.phase === "before") this.wait();
    else this.happen(dt);
    this.move(dt);
    this.pushing(dt);
    this.helper(dt);
    this.call?.pass(dt);
    this.crew(dt);

    s.me.update(dt, s.ways, []);
    for (const a of s.everyone) if (a.visible) a.update(dt, s.ways, s.everyone);
    let walked = Math.hypot(s.me.root.x - this.was.x, s.me.root.z - this.was.y);
    if (walked > 0.5) walked = 0;
    this.was.set(s.me.root.x, s.me.root.z);
    this.sense(real);
    const push = this.mode === "push";
    s.eyes.reach = push ? 0.62 : 0.06;
    // The chest gives way under the hands, and the head goes down a little with every push.
    s.eyes.seat(push ? this.spot(-0.02, 0.98 - this.deep * 0.022, -0.21) : null);
    s.eyes.update(real, s.me, s.crowd, walked, s.wide);
    if (this.phase === "before") s.centre.set(s.me.root.x - 2.6, 0.6, 2.6);
    else s.centre.set(FRAME.x, 0.6, FRAME.z);
    s.frame(dt);

    const n = this.bubbles.length;
    this.bubbles = this.bubbles.filter((b) => b.until > this.now);
    if (n !== this.bubbles.length) this.touch();
    if (this.dirty || this.now - this.painted > 0.25) {
      this.dirty = false;
      this.painted = this.now;
      this.view = this.draw();
      for (const f of this.watchers) f();
    }
  }

  private draw(): View {
    const other = !!this.pusher?.on;
    return {
      phase: this.phase,
      clock: this.clock,
      now: this.now,
      options: this.offers(),
      bubbles: this.bubbles,
      question: this.question,
      guide: this.level === "easy" ? this.guide() : null,
      doing: this.doing,
      phone: this.call && this.call.stage !== "ended" ? this.call.view(this.mode === "phone" || this.stage.phoneInHand) : null,
      push: this.mode === "push" || other ? { count: this.hands.pushes.length, rate: this.hands.rate(this.now), note: this.mode === "push" ? this.note : null, tired: this.tired > 0.55, other: this.mode !== "push" } : null,
      selected: this.selected,
    };
  }

  /* ------------------------------------------------------------- speaking */

  speak(who: string, text: Text, seconds = 0, tone: Bubble["tone"] = "talk") {
    const long = seconds || 1.8 + text.en.length * 0.052;
    this.bubbles = this.bubbles.filter((b) => b.who !== who);
    this.bubbles.push({ id: ++this.bubble, who, name: who === "me" ? null : (NAMES[who] ?? null), text, until: this.now + long, tone });
    this.stage.actors.get(who)?.say(Math.min(long, 0.6 + text.en.length * 0.055));
    const me = this.stage.me.root;
    if (who === "me") for (const a of this.stage.everyone) if (a !== this.him && !a.walking && dist(a.root, me.x, me.z) < 7) this.glance(a);
    this.touch();
  }

  /** People look at whoever speaks, and then back. */
  private glance(a: Actor) {
    const me = this.stage.me.root;
    a.gaze = { x: me.x, y: 1.1, z: me.z };
    this.later(1.6 + Math.random(), () => {
      if (this.phase !== "before") a.gaze = { x: FRAME.x, y: 0.3, z: FRAME.z };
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

  private act(act: ActId, by?: string) {
    const j = judge(this.emergency, this.state(), act, {
      done: this.log.map((e) => e.act),
      seconds: this.clock,
      aed: this.aed,
      helpers: 6,
      pushing: this.mode === "push" ? "player" : this.pusher?.on ? "other" : "nobody",
      crew: this.crewStage > 1,
    });
    this.log.push({ act, at: this.clock, verdict: j?.verdict ?? "useless", why: j?.why ?? null, skill: j?.skill ?? "compressions", by });
  }
  private did(...acts: ActId[]) {
    return this.log.some((e) => acts.includes(e.act));
  }

  /* -------------------------------------------------------- the evening before */

  private begin() {
    const s = this.stage;
    s.reset();
    this.him.figure = s.figures.get("man")!;
    const walk = (id: string, x: number, z: number, wait: number, yaw: number) =>
      s.actors.get(id)!.order(
        { until: () => this.now > wait },
        { go: [x, z], speed: 1.12 },
        { face: yaw },
        { run: () => void (id === "father" && (this.arrived = true)) },
        { move: hold(id === "father" ? "stand" : "standOther", 0.2), for: 900 },
      );
    walk("father", FRAME.x + 0.02, FRAME.z + 1.09, 0.3, 0);
    walk("daughter", FRAME.x - 0.95, FRAME.z + 0.95, 0.5, 0.35);
    this.daughter.gaze = { x: FRAME.x, y: 1.5, z: FRAME.z + 1 };
    // Whoever passes by, passes by.
    s.actors.get("seller")!.order({ until: () => this.now > 1 }, { go: [-11, 3.5], speed: 0.85 }, { move: hold("carrying", 0.3), for: 900 });
    s.actors.get("nurse")!.order({ until: () => this.now > 6 }, { go: [-4.6, 3.6], speed: 0.95 }, { move: hold("reading", 0.2), for: 900 });
    for (const [a, b] of [["eater", "friend"], ["granny", "kid"]]) {
      const [p, q] = [s.actors.get(a)!, s.actors.get(b)!];
      p.gaze = { x: q.root.x, y: 1.0, z: q.root.z };
      q.gaze = { x: p.root.x, y: 1.0, z: p.root.z };
      p.attention = q.attention = 0.6;
    }
    this.was.set(s.me.root.x, s.me.root.z);
  }

  /** It happens when both stand there and the player can see it, or after a while in any case. */
  private wait() {
    if (!this.arrived) return;
    if (this.stood < 0) this.stood = this.now;
    const e = this.stage.eyes;
    const p = e.camera.position;
    const dx = this.him.root.x - p.x, dz = this.him.root.z - p.z;
    const d = Math.hypot(dx, dz);
    const sees = d < 9 && (dx * e.ahead.x + dz * e.ahead.z) / Math.max(0.01, d) > 0.75;
    const t = this.now - this.stood;
    if ((t > 1.6 && sees) || t > 8) this.fall();
  }

  /* ----------------------------------------------------------------- the fall */

  private fall() {
    const s = this.stage;
    this.phase = "down";
    this.fallAt = this.now;
    this.body.begin({ heart: true });
    const him = this.him;
    him.order();
    him.enter(FRAME, hold("lying"), 0.01);
    const start: Stance = stance();
    start.set(him.pose);
    him.play(through(collapse(start)), 0.01);
    him.gaze = null;
    him.fear = 0.9;
    him.keep = 1;
    him.chest = this.spot(0, 0.2, 0);
    him.over = (p, dt) => this.lie(p, dt);
    s.eyes.attend(this.spot(0.9, 1.1, 0), 1.5, 0.85);
    this.later(1.2, () => {
      this.paceGoal = 0.34;
      s.eyes.attend(this.spot(0.3, 0.35, 0), 1.6, 0.9);
      s.eyes.zoom = 0.82;
    });
    this.later(1.35, () => (him.eyesShut = 1));
    this.later(2.35, () => this.speak("daughter", W.daughterFall, 3.2, "shout"));
    this.later(2.6, () => {
      this.paceGoal = 1;
      s.eyes.zoom = 1;
      him.fear = 0;
      him.mouth = 0.22;
    });
    s.traffic.stare = { x: FRAME.x, share: 0.75 };
    this.later(0.9, () => this.alarm());
    this.touch();
  }

  /** What a body does that cannot help itself: it gasps, it is shaken, it gives way under hands. */
  private lie(p: Stance, dt: number) {
    const b = this.body;
    const him = this.him;
    const t = this.now - this.fallAt;
    if (t > 3.2 && b.heart !== "beats" && b.breath === "gasping") {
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
    } else if (b.heart === "beats" && t > 3) {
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
    this.tilt = Math.min(1, Math.max(0, this.tilt + (this.tilted ? dt : -dt) * 2));
    p[AT.neck + 1] -= 0.16 * this.tilt;
    p[AT.head + 1] -= 0.14 * this.tilt;
    if (b.awake && t > 5) him.eyesShut = 0.35;
  }

  /** Everybody around takes it in their own way. */
  private alarm() {
    const s = this.stage;
    const chest = { x: FRAME.x, y: 0.35, z: FRAME.z };
    const free: [number, number][] = [this.at(0.2, 1.95), this.at(-1.05, 1.75), this.at(1.45, 1.6), this.at(-1.9, 0.9), this.at(1.75, 0.7), this.at(0.75, 2.7), this.at(-0.4, 2.8), this.at(-1.3, 2.7)];
    const take = (a: Actor): [number, number] => {
      let best = 0, far = Infinity;
      free.forEach(([x, z], i) => {
        const d = dist(a.root, x, z);
        if (d < far) {
          far = d;
          best = i;
        }
      });
      return free.splice(best, 1)[0] ?? [a.root.x, a.root.z];
    };
    const facing = (): readonly [number, number] => [FRAME.x, FRAME.z];

    const girl = this.daughter;
    girl.fear = 1;
    girl.gaze = chest;
    const [hx, hz] = this.at(-0.42, 0);
    girl.order(
      { move: hold("afraid", 1.2), for: 1.2, fade: 0.25 },
      { go: this.at(-0.5, 0.95), speed: 2.6 },
      { run: () => girl.enter({ x: hx, z: hz, yaw: FRAME.yaw + Math.PI }, holdMirrored("shaking", 1.7), 0.5) },
      { run: () => void (this.shaken = 5) },
      { until: () => this.clock > 9 },
      { move: hold("kneeling", 0.6), for: 900, fade: 0.5 },
    );
    this.later(9, () => this.phase === "down" && this.speak("daughter", W.daughterPlead, 3.4, "shout"));

    for (const part of s.cast) {
      const a = s.actors.get(part.id)!;
      if (part.waits || part.id === "father" || part.id === "daughter") continue;
      a.gaze = chest;
      a.attention = 1;
      a.cheer = 0;
      const wake = 0.2 + dist(a.root, FRAME.x, FRAME.z) * 0.12 + Math.random() * 0.7;
      this.later(wake, () => (a.fear = part.temper === "films" ? 0.3 : 0.85));
      const after = (seconds: number) => ({ until: () => this.clock > wake + seconds });
      switch (part.temper) {
        case "comes":
          a.order(after(0.9), { move: hold("stepping", 0.6), for: 0.7, fade: 0.3 }, { go: take(a), speed: 1.9 }, { face: facing }, { move: hold("leaning", 0.4), for: 5 }, { move: hold("standOther", 0.4), for: 900 });
          if (part.id === "cook") this.later(wake + 2.4, () => this.speak("cook", W.cookRuns, 2.6));
          break;
        case "freezes":
          a.order(after(0.4), { face: facing }, { move: hold("afraid", 0.8, Math.random()), for: 900 });
          break;
        case "films":
          a.order(after(2), { go: take(a), speed: 1.4 }, { face: facing }, { move: hold("filming", 0.3), for: 900 });
          break;
        case "shouts":
          a.order(after(1.4), { go: take(a), speed: part.id === "granny" ? 1.0 : 1.7 }, { face: facing }, { move: hold("shouting", 0.9), for: 4 }, { move: hold("standOther", 0.4), for: 900 });
          break;
        case "helps":
          a.order(after(2), { go: this.at(1.2, 2.9), speed: 1.5 }, { face: facing }, { move: hold("asking", 0.5), for: 900 });
      }
    }
    this.advise();
  }

  /** Frightened people know everything better. How many of them speak up depends on the level. */
  private advise() {
    if (this.level === "easy") return;
    const by: Record<string, string> = { "take-my-motorbike": "driver", "prick-fingers": "granny", "give-water": "cook", "sit-him-up": "eater", "still-breathing": "friend" };
    const ids = this.level === "medium" ? ["give-water", "take-my-motorbike"] : ["prick-fingers", "sit-him-up", "take-my-motorbike", "still-breathing"];
    ids.forEach((id, i) => {
      const shout = SHOUTS.find((s) => s.id === id);
      if (shout) this.later(12 + i * (this.level === "hard" ? 13 : 22), () => this.offerAdvice(by[id], shout));
    });
  }

  private offerAdvice(who: string, shout: Shout) {
    const a = this.stage.actors.get(who)!;
    if (this.phase !== "down" || !a.visible || this.pusher?.id === who) return;
    this.advice = { who, shout };
    a.play(hold("shouting", 1.1), 0.3);
    this.speak(who, shout.shout, 6, "shout");
    this.later(9, () => {
      if (this.advice?.shout === shout) this.advice = null;
      this.touch();
    });
  }

  /* --------------------------------------------------------- since it happened */

  private happen(dt: number) {
    const b = this.body;
    if (!this.over) b.step(dt);
    if (this.mode !== "push" && !this.pusher?.on && b.heart !== "beats" && this.crewStage < 3) this.hands.step(dt);
    const him = this.him;
    him.face.pale += (Math.min(1, b.pale * 1.05) - him.face.pale) * (1 - Math.exp(-dt / 2.5));
    const t = this.now - this.fallAt;
    while (this.hits < HITS.length && t > HITS[this.hits]) {
      const hard = this.hits === HITS.length - 1;
      const [x, z] = hard ? this.at(-0.2, 0) : this.at(0.5, 0);
      this.stage.eyes.shake(hard ? 0.9 : 0.4);
      for (let i = 0; i < 6; i++) this.stage.puff("dust", x + (Math.random() - 0.5) * 0.6, 0.05, z + (Math.random() - 0.5) * 0.6, 0.22);
      this.stage.wave(x, z, hard ? 1.1 : 0.6);
      this.hits++;
    }
    if (this.aedBack !== null && this.now > this.aedBack) this.machineArrives();
    if (this.call) this.call.eta = this.crewAt === null ? null : Math.max(0, this.crewAt - this.now);
  }

  /** From what happens to what one sees and feels. */
  private sense(dt: number) {
    const g = this.target;
    const f = this.stage.feel;
    const t = this.now - this.fallAt;
    const fresh = this.fallAt >= 0 ? Math.max(0, 1 - Math.max(0, t - 2.2) / 5) * smooth((t - 0.9) / 0.6) : 0;
    const scared = this.level === "hard" ? 0.34 : this.level === "medium" ? 0.22 : 0.12;
    const doing = this.mode === "push" ? 0.16 + this.tired * 0.3 : this.mode === "busy" ? 0.14 : 0;
    const calm = this.phase === "before" || this.over;
    g.narrow = calm ? 0 : fresh * 0.7 + (1 - fresh) * (scared * Math.max(0.35, 1 - this.clock / 90) + doing);
    g.rush = this.pace < 0.7 ? 0.5 : 0;
    g.blur = calm ? 0 : this.mode === "free" || this.mode === "going" ? fresh * 0.6 : 0.42;
    g.swim = Math.max(0, this.tired - 0.6) * 0.5;
    const k = 1 - Math.exp(-dt * 4);
    for (const n of ["narrow", "rush", "blur", "swim"] as const) f[n] += (g[n] - f[n]) * k;
    const p = this.stage.eyes.camera.position;
    f.focus += (Math.max(0.45, Math.hypot(p.x - FRAME.x, p.y - 0.3, p.z - FRAME.z)) - f.focus) * k;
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

  private move(dt: number) {
    const s = this.stage, me = s.me;
    const { x, z } = this.keys;
    if ((!x && !z) || this.over) return;
    if (this.mode === "kneel" && z < 0) this.rise();
    if (this.mode === "going") {
      me.order();
      this.mode = "free";
    }
    if (this.mode !== "free") return;
    const yaw = s.eyes.yaw;
    const l = (1.9 * dt) / (Math.hypot(x, z) || 1);
    const vx = (Math.sin(yaw) * z - Math.cos(yaw) * x) * l, vz = (Math.cos(yaw) * z + Math.sin(yaw) * x) * l;
    me.root.yaw = yaw;
    if (s.ways.free(me.root.x + vx, me.root.z)) me.root.x += vx;
    if (s.ways.free(me.root.x, me.root.z + vz)) me.root.z += vz;
  }

  walkTo(x: number, z: number) {
    if (this.over || (this.mode !== "free" && this.mode !== "going")) return;
    this.mode = "going";
    this.stage.me.order({ go: [x, z], speed: 1.9 }, { run: () => void (this.mode = "free") });
    this.touch();
  }

  private approach() {
    if (this.mode !== "free" && this.mode !== "going") return;
    this.mode = "going";
    this.stage.eyes.attend(this.spot(0, 0.3, 0), 2.4, 0.6);
    this.stage.me.order({ go: this.at(0, -0.95), speed: 2.3 }, { run: () => this.kneel() });
    this.touch();
  }

  private kneel() {
    const s = this.stage;
    s.me.enter(FRAME, hold("kneeling", 0.25), 0.8);
    s.eyes.bend(true);
    s.eyes.face(FRAME.yaw - 0.1, -0.96, 1.2);
    this.mode = "kneel";
    this.touch();
  }

  private rise() {
    if (this.mode !== "kneel") return;
    this.stage.me.leave(hold("stand", 0.2), 0.8);
    this.stage.eyes.bend(false);
    this.mode = "free";
    this.touch();
  }

  /** Something that takes a moment and cannot be hurried. */
  private busy(label: Text, seconds: number, done: () => void) {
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

  private lookAround() {
    this.act("check-safety");
    const e = this.stage.eyes;
    const p = e.camera.position;
    this.stage.me.order();
    this.mode = "busy";
    this.doing = { label: W.looking, from: this.now, seconds: 2.6 };
    e.attend([p.x - 4, 1.0, 6.5], 0.85, 1);
    this.later(0.85, () => e.attend([p.x - 6, 1.1, 1], 0.85, 1));
    this.later(1.7, () => e.attend(this.spot(0, 0.3, 0), 0.9, 1));
    this.later(2.6, () => {
      this.doing = null;
      this.mode = "free";
      this.safe = true;
      this.speak("me", W.meGrill, 3, "me");
    });
    this.touch();
  }

  private shake() {
    this.act("shake-and-shout");
    const s = this.stage;
    s.me.play(hold("shaking", 2.4), 0.35);
    s.eyes.face(FRAME.yaw - 0.32, -1.2, 0.9);
    this.later(0.4, () => {
      this.shaken = 1.9;
      this.speak("me", W.meShake, 2.8, "me");
    });
    this.busy(W.shaking, 2.7, () => {
      this.asked = true;
      s.me.play(hold("kneeling", 0.25), 0.5);
    });
  }

  private check() {
    this.act("check-breathing");
    const s = this.stage;
    this.mode = "busy";
    this.tilted = true;
    s.me.play(hold("bowing", 0.3), 0.6);
    // The eyes look along the chest, past the mouth.
    s.eyes.face(FRAME.yaw + 0.62, -0.98, 1.3);
    if (this.body.breath === "gasping") this.nextGasp = Math.min(this.nextGasp, 2.4);
    const since = this.now;
    const answer = (breathes: boolean) => {
      this.question = null;
      this.seen = breathes ? "breathes" : this.body.breath === "gasping" ? "gasps" : "nothing";
      if (breathes !== (this.body.heart === "beats")) this.mistook++;
      this.doing = null;
      s.eyes.face(FRAME.yaw - 0.1, -0.96, 0.8);
      s.me.play(hold("kneeling", 0.25), 0.6);
      this.mode = "kneel";
      this.touch();
    };
    this.later(1.4, () => {
      this.question = { title: W.question, line: W.questionLine, since, seconds: 10, answers: [{ label: W.breathesNot, run: () => answer(false) }, { label: W.breathes, run: () => answer(true) }] };
      this.touch();
    });
    this.doing = { label: W.checking, from: since, seconds: 10 };
    this.touch();
  }

  private feelPulse() {
    this.act("check-pulse");
    this.stage.me.play(hold("bowing", 0.2), 0.5);
    this.busy(W.feeling, 6, () => this.stage.me.play(hold("kneeling", 0.25), 0.5));
  }

  private turnOver() {
    this.act("recovery-position");
    this.busy(W.turning, 3, () => undefined);
  }

  /* ------------------------------------------------------------ the own hands */

  private startPushing() {
    if (this.pusher?.on) this.rest(this.pusher);
    this.act(this.hands.pushes.length ? "resume-compressions" : "compress");
    if (this.stage.phoneInHand) this.layPhone();
    this.mode = "push";
    this.selected = null;
    this.tilted = false;
    this.stage.me.play(between("pushing", () => this.deep), 0.45);
    this.stage.eyes.face(FRAME.yaw - 0.1, -1.08, 0.9);
    this.note = W.begin;
    this.noted = this.now;
    this.touch();
  }

  private stopPushing() {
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
    return this.mode === "push";
  }

  /** 0 the chest at rest, 1 five to six centimetres deep. */
  get depth() {
    return Math.max(this.deep, this.pusher?.on ? this.pusher.clock : 0);
  }

  private pushing(dt: number) {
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

  private count() {
    this.counted = true;
    const at = this.downSince;
    const gap = Math.min(4, at - this.lastPush);
    this.lastPush = at;
    const up = 1 - Math.max(0, this.low);
    this.low = 1;
    const { rate } = this.hands.add(at, this.peak, up);
    const good = this.body.push(this.peak, up, gap);
    let note: Text = W.good;
    if (up < 0.7) note = W.noRelease;
    else if (this.peak < 0.8) note = W.tooShallow;
    else if (rate === null) note = W.begin;
    else if (rate < RATE.min - 3) note = W.tooSlow;
    else if (rate > RATE.max + 4) note = W.tooFast;
    else if (this.tired > 0.6) note = W.tired;
    if (note !== this.note && this.now - this.noted > 1.1) {
      this.note = note;
      this.noted = this.now;
    }
    const s = this.stage;
    s.wave(FRAME.x, FRAME.z, 0.35 + good * 0.6);
    s.feel.pulse = 0.5 + good * 0.5;
    s.eyes.shake(0.1);
    this.touch();
  }

  /* --------------------------------------------------------- somebody else pushes */

  private helper(dt: number) {
    const p = this.pusher;
    if (!p?.on) return;
    p.beat += (dt * p.rate) / 60;
    const u = p.beat % 1;
    p.clock = (u < 0.42 ? Math.sin((u / 0.42) * 1.571) ** 2 : u < 0.92 ? Math.cos(((u - 0.42) / 0.5) * 1.571) ** 2 : 0) * p.depth;
    if (p.up < 1) p.clock = Math.max(p.clock, 0.35);
    if (Math.floor(p.beat - 0.36) > p.done) {
      p.done = Math.floor(p.beat - 0.36);
      this.hands.add(this.now, p.depth, p.up);
      const good = this.body.push(p.depth, p.up, 60 / p.rate);
      this.stage.wave(FRAME.x, FRAME.z, 0.2 + good * 0.35);
      this.touch();
    }
  }

  private rest(p: Pusher) {
    p.on = false;
    this.stage.actors.get(p.id)!.play(hold("kneeling", 0.4), 0.4);
  }

  private seatHelper(id: string) {
    const a = this.stage.actors.get(id)!;
    const nurse = id === "nurse";
    const easy = this.level === "easy";
    this.speak(id, W.yesSwap, 2.4);
    const p: Pusher = { id, rate: nurse ? 110 : easy ? 104 : 88, depth: nurse ? 1 : easy ? 0.95 : 0.66, up: nurse || this.level !== "hard" ? 1 : 0, clock: 0, ready: false, on: false, beat: 0, done: 0 };
    this.pusher = p;
    a.order({ go: this.at(0.1, 0.95), speed: 2 }, {
      run: () => {
        a.enter({ x: FRAME.x, z: FRAME.z, yaw: FRAME.yaw + Math.PI }, hold("kneeling", 0.4), 0.7);
        p.ready = true;
        this.touch();
      },
    });
    this.selected = null;
    this.touch();
  }

  private swapNow() {
    const p = this.pusher;
    if (!p?.ready) return;
    this.act("swap");
    this.stopPushing();
    Object.assign(p, { on: true, beat: 0, done: 0 });
    this.stage.actors.get(p.id)!.play(between("pressing", () => p.clock), 0.35);
    if (p.id === "nurse") this.speak("nurse", W.nursePush, 3);
    this.touch();
  }

  private coach(what: "faster" | "deeper" | "release") {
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

  private takePhone() {
    const kneels = this.mode === "kneel";
    if (kneels) this.mode = "phone";
    this.stage.phoneInHand = true;
    this.stage.me.play(hold(kneels ? "phoning" : "reading", 0.5), 0.5);
    if (kneels) {
      this.stage.eyes.face(FRAME.yaw - 0.3, -0.78, 1);
    }
    this.call = new Call({
      number: this.number,
      asked: () => this.asked,
      looked: () => this.seen,
      pushing: () => this.mode === "push" || !!this.pusher?.on,
      say: (text) => this.speak("phone", text, 0, "phone"),
      log: (what) => this.act(what === "called" ? "call-ambulance" : "speaker-on"),
      dispatched: () => this.dispatch(),
      changed: () => this.touch(),
    });
    this.touch();
  }

  /** The phone lies on the ground beside him, and both hands are free. */
  private layPhone() {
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
    if (this.call?.stage === "dial") this.call = null;
    this.touch();
  }

  private dispatch() {
    if (this.crewAt !== null) return;
    const way = this.level === "easy" ? 150 : this.level === "medium" ? 165 : 185;
    this.crewAt = this.now + way - (this.errands.has("meet") ? 15 : 0);
  }

  /* ---------------------------------------------------------------- the errands */

  private errand(id: string, what: "call" | "aed" | "meet" | "space") {
    const s = this.stage;
    const a = s.actors.get(id)!;
    this.errands.set(what, id);
    this.selected = null;
    const facing = (): readonly [number, number] => [FRAME.x, FRAME.z];
    if (what === "call") {
      this.act("send-someone-to-call");
      this.speak(id, W.yesCall, 2);
      s.holding.add(id);
      const wrong = this.level === "hard";
      a.order({ move: hold("calling", 0.4), for: 5 }, { run: () => this.speak(id, wrong ? W.callerWrong : W.callerRight, 5) }, { move: hold("calling", 0.4), for: 900, fade: 0.1 });
      this.later(9, () => {
        if (wrong) this.misled = true;
        else this.dispatch();
        this.touch();
      });
    } else if (what === "aed") {
      this.act("send-for-aed");
      if (id === "driver") {
        this.speak(id, W.yesMetro, 3);
        a.order({ go: [8.3, 2.9], speed: 2.8 }, { run: () => this.rideAway(a) });
        this.aedBack = this.now + (this.level === "easy" ? 75 : 100);
      } else {
        this.speak(id, W.yesGo, 2);
        const home = [a.root.x, a.root.z] as const;
        a.order({ go: [-5.6, 0.9], speed: 2.8 }, { face: () => [-5.6, -2.2] }, { move: hold("asking", 0.6), for: 1.6 }, {
          run: () => {
            this.speak("pharmacist", W.pharmacyNo, 5, "shout");
            this.errands.delete("aed");
          },
        }, { go: home, speed: 2 }, { face: facing }, { move: hold("standOther", 0.3), for: 900 });
      }
    } else if (what === "meet") {
      this.act("send-someone-to-meet-ambulance");
      this.speak(id, W.yesGo, 2);
      if (this.crewAt !== null) this.crewAt -= 15;
      a.order({ go: [9.2, 3.95], speed: 2.4 }, { face: 1.2 }, { run: () => void (a.gaze = { x: 30, y: 1.4, z: 6 }) }, { move: hold("waving", 1.5), for: 900 });
    } else {
      this.act("clear-space");
      this.speak(id, W.yesSpace, 3, "shout");
      a.order({ go: this.at(0.4, 1.75), speed: 1.8 }, { face: () => [FRAME.x - 3, FRAME.z + 0.2] }, { move: hold("keepingAway", 0.5), for: 900 });
      for (const other of ["cook", "eater", "filmer", "granny"]) {
        const o = s.actors.get(other)!;
        if (other === id || this.pusher?.id === other || [...this.errands.values()].includes(other)) continue;
        const dx = o.root.x - FRAME.x, dz = o.root.z - FRAME.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d < 3.2) o.order({ go: [FRAME.x + (dx / d) * 3.3, FRAME.z + (dz / d) * 3.3], speed: 1 }, { face: facing }, { move: hold("standOther", 0.3), for: 900 });
      }
    }
    this.touch();
  }

  /** The driver on his way to the metro and back, for as long as he can be seen. */
  private away: Theatre["visitors"][number] | null = null;
  private rideAway(a: Actor) {
    a.visible = false;
    this.away = { x: 8.6, z: 5.3, y: -0.14, yaw: Math.PI / 2, color: "#1F8F7A", siren: false };
    this.stage.visitors.push(this.away);
  }

  private machineArrives() {
    this.aedBack = null;
    const s = this.stage;
    const a = s.actors.get("driver")!;
    Object.assign(a.root, { x: 8.6, z: 4.2, yaw: -Math.PI / 2 });
    a.visible = true;
    const [x, z] = this.at(0.55, -1.15);
    a.order({ go: [x + 0.4, z], speed: 3 }, {
      run: () => {
        const [mx, mz] = this.at(-0.62, -0.5);
        s.aed = { x: mx, z: mz, yaw: FRAME.yaw + 0.4 };
        this.aed = "here";
        this.machineAt = this.clock;
        this.speak("driver", W.machineHere, 2.4, "shout");
      },
    }, { go: this.at(1.9, -1.0), speed: 1.2 }, { face: () => [FRAME.x, FRAME.z] }, { move: hold("standOther", 0.3), for: 900 });
    this.touch();
  }

  private askDoctor() {
    this.act("ask-for-doctor");
    this.asking = true;
    this.speak("me", W.doctorAsk, 3, "me");
    const nurse = this.stage.actors.get("nurse")!;
    this.later(this.level === "easy" ? 2.6 : 5, () => {
      this.nurse = true;
      nurse.fear = 0;
      this.speak("nurse", W.nurseIs, 3);
      nurse.order({ go: this.at(1.15, 1.25), speed: 2.2 }, { face: () => [FRAME.x, FRAME.z] }, { move: hold("leaning", 0.3), for: 900 });
      this.selected = "nurse";
      this.touch();
    });
    this.touch();
  }

  /* ----------------------------------------------------------- the defibrillator */

  private openShirt() {
    this.act("bare-chest");
    this.stage.me.play(hold("padding", 1.6), 0.4);
    this.busy(W.opening, 2.2, () => {
      this.bare();
      this.stage.me.play(hold("kneeling", 0.25), 0.4);
    });
  }
  private bare() {
    this.bared = true;
    this.him.figure = this.stage.figures.get("man-bare")!;
  }

  private stick() {
    this.act("place-pads");
    this.stage.me.play(hold("padding", 1.1), 0.4);
    this.busy(W.padding, 4, () => {
      this.padsDown();
      this.stage.me.play(hold("kneeling", 0.25), 0.4);
      this.analyse();
    });
  }

  /** One pad under the right collarbone, one on the left side below the armpit. */
  private padsDown() {
    const place = (x: number, y: number, z: number, roll: number, turn: number) => {
      const [wx, wz] = this.at(x, z);
      return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(roll, FRAME.yaw + turn, 0, "YXZ")).setPosition(wx, y, wz);
    };
    this.stage.padsOn = [place(-0.1, 0.232, 0.095, 0.16, 0.5), place(0.1, 0.19, -0.14, -0.75, 0.2)];
    this.aed = "pads-on";
  }

  private analyse() {
    this.aed = "analysing";
    this.speak("machine", W.mAnalyse, 4.5, "machine");
    this.stopPushing();
    if (this.pusher?.on) {
      this.pusher.on = false;
      this.stage.actors.get(this.pusher.id)!.play(hold("clear", 0.5), 0.4);
    }
    this.later(4.5, () => {
      if (this.over) return;
      const shivers = this.body.heart === "shivers";
      this.aed = shivers ? "shock-advised" : "no-shock";
      this.speak("machine", shivers ? W.mShock : W.mNone, shivers ? 20 : 5, "machine");
    });
    this.touch();
  }

  private everybodyClear() {
    this.act("stand-clear");
    this.speak("me", W.meClear, 2.2, "me");
    this.stage.me.play(hold("clear", 0.6), 0.35);
    this.cleared = true;
    this.daughter.play(hold("clear", 0.5), 0.4);
    this.touch();
  }

  private fire(by?: string) {
    this.act("shock", by);
    const s = this.stage;
    this.body.shock();
    this.shocks++;
    this.jerk = 1;
    s.feel.flash = 0.9;
    s.eyes.shake(0.7);
    s.wave(FRAME.x, FRAME.z, 1.6);
    this.cleared = false;
    this.aed = "pads-on";
    this.bubbles = this.bubbles.filter((b) => b.who !== "machine");
    this.later(1.2, () => this.speak("machine", W.mGo, 4, "machine"));
    if (!by) s.me.play(hold("kneeling", 0.25), 0.5);
    this.daughter.play(hold("kneeling", 0.6), 0.6);
    this.touch();
  }

  /* ------------------------------------------------------------------- the crew */

  private crew(dt: number) {
    const s = this.stage;
    if (this.away) {
      this.away.x += Math.min(9, 1.5 + (this.away.x - 8.6) * 0.9) * dt;
      if (this.away.x > 46) {
        s.visitors.splice(s.visitors.indexOf(this.away), 1);
        this.away = null;
      }
    }
    if (this.crewAt === null || this.over) return;
    const [one, two] = [s.actors.get("crew")!, s.actors.get("crew2")!];
    if (this.crewStage === 0 && this.crewAt - this.now < 7) {
      this.crewStage = 1;
      this.ambulance = { x: FRAME.x + 46, z: 5.5, y: -0.14, yaw: -Math.PI / 2, color: "#F2F6FF", siren: true };
      s.visitors.push(this.ambulance);
      one.visible = two.visible = true;
      one.play(hold("riding", 0), 0.01);
      two.play(hold("riding", 0), 0.01);
    }
    if (this.crewStage !== 1) return;
    const a = this.ambulance!;
    const goal = FRAME.x + 1.4;
    a.x -= Math.min(a.x - goal, Math.min(9, 0.8 + (a.x - goal) * 1.4) * dt);
    Object.assign(one.root, { x: a.x, y: a.y, z: a.z, yaw: a.yaw });
    Object.assign(two.root, { x: a.x + 0.42, y: a.y + 0.03, z: a.z, yaw: a.yaw });
    if (a.x - goal > 0.08) return;
    this.crewStage = 2;
    this.phase = "crew";
    for (const [m, x, z] of [[one, -0.75, 1.0], [two, 0.12, 0.98]] as const) {
      Object.assign(m.root, { y: 0, z: 4.35 });
      m.gaze = { x: FRAME.x, y: 0.3, z: FRAME.z };
      m.play(hold("stand"), 0.5);
      m.order({ go: this.at(x, z), speed: 2.4 }, { run: () => this.crewKneels(m === one) });
    }
    this.act("hand-over");
    this.speak("crew", W.crewHere, 4);
    const p = this.pusher;
    if (p && !p.on) {
      this.pusher = null;
      if (p.ready) s.actors.get(p.id)!.leave(hold("standOther", 0.3));
    }
    this.daughter.leave(hold("afraid", 0.8));
    this.daughter.order({ go: this.at(-1.7, 0.9), speed: 1.2 }, { face: () => [FRAME.x, FRAME.z] }, { move: hold("afraid", 0.7), for: 900 });
    this.touch();
  }

  private crewKneels(first: boolean) {
    const a = this.stage.actors.get(first ? "crew" : "crew2")!;
    const [x, z] = this.at(first ? -0.4 : 0, 0);
    a.enter({ x, z, yaw: FRAME.yaw + Math.PI }, hold(first ? "padding" : "kneeling", 0.7), 0.7);
    if (first) return;
    this.crewStage = 3;
    this.later(1.5, () => !this.bared && this.bare());
    this.later(4.5, () => {
      if (!this.stage.padsOn.length) this.padsDown();
      this.speak("crew", W.crewClear, 3.4, "shout");
      this.wantsClear = true;
      this.touch();
    });
    const shock = () => {
      if (this.mode === "push") {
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

  private crewPushes() {
    this.stopPushing();
    const p: Pusher = { id: "crew2", rate: 112, depth: 1, up: 1, clock: 0, ready: true, on: true, beat: 0, done: 0 };
    this.pusher = p;
    this.stage.actors.get("crew2")!.play(between("pressing", () => p.clock), 0.4);
    this.speak("crew", W.crewAsk, 5);
    this.later(6, () => this.outcome());
    this.touch();
  }

  private outcome() {
    if (this.body.heart === "beats") {
      this.result = "beats";
      if (this.pusher) this.rest(this.pusher);
      this.speak("crew", W.crewBeat, 4);
      this.daughter.fear = 0.4;
    } else this.speak("crew", W.crewOn, 5);
    this.later(4.5, () => this.speak("crew", W.thanks, 5));
    this.later(9, () => {
      this.phase = "over";
      this.touch();
    });
    this.touch();
  }

  /* ------------------------------------------------------------ what is possible now */

  select(id: string | null) {
    if (this.phase !== "down") return;
    this.selected = id && ABLE.includes(id) ? id : null;
    this.touch();
  }

  private offers(): Option[] {
    if (this.phase === "before" || this.over || this.now - this.fallAt < 3) return [];
    const list: Option[] = [];
    const easy = this.level === "easy";
    const n = { number: this.number };
    const add = (id: string, label: Text, run: () => void, at?: Option["at"], next = false, person?: string) => list.push({ id, label, at, run, next: easy && next, person });
    const above = (id: string) => {
      const r = this.stage.actors.get(id)!.root;
      return [r.x, 1.25, r.z] as const;
    };
    const chest = this.spot(0, 0.34, 0);
    const step = this.step();
    const p = this.pusher;

    if (this.phase === "crew") {
      if (this.wantsClear && this.mode === "push") add("clear", W.stopPushing, () => this.stopPushing(), chest, true);
      if (this.mode === "kneel" && !this.wantsClear && !p?.on && this.shocks === 0) add("push", W.pushOn, () => this.startPushing(), chest, true);
      return list;
    }

    if (this.mode === "free" || this.mode === "going") {
      if (!this.safe) add("look", W.look, () => this.lookAround(), undefined, step === "look");
      add("go", W.go, () => this.approach(), chest, step === "go");
    }
    const a = this.advice;
    if (a && this.mode !== "busy")
      add("reply", a.shout.reply, () => {
        this.speak("me", a.shout.reply, 2.6, "me");
        const who = this.stage.actors.get(a.who)!;
        who.play(hold("standOther", 0.3), 0.4);
        who.fear = 0.3;
        this.answered++;
        this.advice = null;
        this.touch();
      }, above(a.who), false, a.who);
    if (this.misled && !this.corrected) {
      const id = this.errands.get("call")!;
      add("correct", W.correct, () => {
        this.corrected = true;
        this.speak(id, W.callerRight, 4);
        this.dispatch();
      }, above(id), false, id);
    }

    if (this.mode === "kneel") {
      const waits = this.aed === "analysing" || this.aed === "shock-advised";
      if (!this.asked) add("shake", W.shake, () => this.shake(), this.spot(-0.2, 0.32, 0.3), step === "shake");
      if (!this.seen || (!easy && !this.hands.pushes.length)) add("breath", W.breath, () => this.check(), this.spot(-0.44, 0.3, 0.02), step === "breath");
      if (this.aed === "here") {
        if (!this.bared) add("bare", W.bare, () => this.openShirt(), this.spot(0.14, 0.34, 0.02), step === "machine");
        else add("pads", W.pads, () => this.stick(), this.spot(0.14, 0.36, 0.05), step === "machine");
      }
      if (this.aed === "shock-advised") {
        if (!this.cleared) add("everybody", W.clear, () => this.everybodyClear(), undefined, true);
        const m = this.stage.aed!;
        add("shock", W.shock, () => this.fire(), [m.x, 0.25, m.z], this.cleared);
      }
      if (!waits && !p?.on && (!easy || this.seen)) add("push", this.hands.pushes.length ? W.pushOn : W.push, () => this.startPushing(), chest, step === "push");
      if (!waits && p?.on) add("take", W.takeBack, () => this.startPushing(), chest);
      if (!easy && !this.hands.pushes.length) {
        add("side", W.side, () => this.turnOver(), this.spot(0.42, 0.3, 0.02));
        add("pulse", W.pulse, () => this.feelPulse(), this.spot(-0.62, 0.22, 0.2));
      }
    }
    if (p?.on && p.id !== "nurse") {
      const over = this.spot(0.1, 1.05, 0.75);
      if (p.rate < RATE.min) add("faster", W.faster, () => this.coach("faster"), over, true);
      else if (p.depth < 0.85) add("deeper", W.deeper, () => this.coach("deeper"), over, true);
      else if (p.up < 0.7) add("release", W.release, () => this.coach("release"), over, true);
    }
    if (this.mode === "push") {
      if (p?.ready && !p.on) add("swap", W.askSwapNow, () => this.swapNow(), this.spot(0, 0.95, 0.7), true);
      add("stop", W.stopPushing, () => this.stopPushing());
    }

    // The voice and the phone are always there.
    if (this.mode !== "busy" && this.mode !== "phone") {
      if (!this.call && !this.errands.has("call") && this.mode !== "push") add("call", fill(W.call, n), () => this.takePhone(), undefined, step === "call");
      if (!this.asking && this.clock > 5) add("doctor", W.doctor, () => this.askDoctor());
      if (this.mode === "kneel") add("stand", W.stand, () => this.rise());
    }
    const id = this.selected;
    if (id && this.mode !== "busy") {
      const at = above(id);
      const err = (key: string, label: Text, run: () => void, next = false) => add(key, label, run, at, next, id);
      if (id === "daughter") {
        if (!this.told)
          err("history", W.askHistory, () => {
            this.told = true;
            this.selected = null;
            this.daughter.fear = 0.6;
            this.speak("daughter", W.daughterHistory, 5);
          });
      } else if (![...this.errands.values()].includes(id) && p?.id !== id) {
        if (!this.errands.has("call") && this.call?.stage !== "talk") err("ask-call", fill(W.askCall, n), () => this.errand(id, "call"), step === "call");
        if (!this.errands.has("aed") && this.aed === "none") err("ask-aed", W.askAed, () => this.errand(id, "aed"), step === "aed");
        if (!p && this.hands.pushes.length > 0) err("ask-swap", W.askSwap, () => this.seatHelper(id), step === "swap");
        if (!this.errands.has("meet") && this.crewAt !== null) err("ask-meet", W.askMeet, () => this.errand(id, "meet"));
        if (!this.errands.has("space") && !easy) err("ask-space", W.askSpace, () => this.errand(id, "space"));
      }
    }
    return list;
  }

  /** The next thing that matters most, for the level that shows it. */
  private step(): string {
    if (this.phase !== "down") return "";
    if (this.mode === "free" || this.mode === "going") return this.safe ? "go" : "look";
    if (!this.asked) return "shake";
    if (!this.did("call-ambulance", "send-someone-to-call")) return "call";
    if (!this.seen) return "breath";
    const other = !!this.pusher?.on;
    if (this.aed === "here" && (other || this.bared)) return "machine";
    if (this.aed === "analysing" || this.aed === "shock-advised") return "clear";
    if (this.mode !== "push" && !other) return "push";
    if (this.hands.pushes.length > 20 && !this.errands.has("aed") && this.aed === "none") return "aed";
    if (this.tired > 0.5 && !this.pusher) return "swap";
    return "keep";
  }

  private guide(): Text | null {
    if (this.phase === "before") return W.gWait;
    if (this.phase !== "down" || this.now - this.fallAt < 3 || this.question || this.mode === "busy") return null;
    switch (this.step()) {
      case "look": return W.gLook;
      case "go": return W.gGo;
      case "shake": return W.gShake;
      case "call": return this.call ? null : W.gHelp;
      case "breath": return W.gBreath;
      case "push": return this.aed === "here" ? W.gMachine : W.gPush;
      case "aed": return W.gAed;
      case "swap": return W.gSwap;
      case "machine": return W.gMachine;
      case "clear": return W.gClear;
      default: return this.hands.pushes.length < 12 && this.mode === "push" ? W.gRhythm : W.gKeep;
    }
  }
}
