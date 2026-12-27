import * as THREE from "three";
import type { Shout, StateId } from "@/lessons/rules";
import type { Actor } from "../people/actor";
import { collapse, HITS } from "../people/falls";
import { between, hold, through } from "../people/moves";
import { BONE, stance, type Stance } from "../people/rig";
import { ADVICE_BY, ON_SPEAKER, shout } from "./lines";
import { ramp, Run, WALK } from "./run";
import { CHANGES } from "./situations";
import type { Theatre } from "./theatre";
import type { Account, Level, Option, Text, View } from "./types";
import { C, W } from "./words";

/** Where he stands when he cannot stay on his stool, and which way he looks. */
const STAND = { x: 1.05, z: 2.75, yaw: -0.6 };
/** Where his friend stands when she has got up. */
const BESIDE: [number, number] = [0.1, 3.35];
/** Seconds a cough still gets some air past, and the time after which his friend begins to scream. */
const COUGHS = 9;
const SCREAM = 21;

type Hit = { kind: "blows" | "thrusts"; firm: boolean };

/**
 * A man laughs with his mouth full. It is a quiet emergency: nobody falls, nobody shouts,
 * the others go on eating. One has to see it.
 */
export class Choking extends Run {
  readonly emergency = "choking";
  private readonly friend: Actor;
  private coughing = true;
  private asksDone = false;
  private advised = false;
  /** Standing beside him, near enough to do something. */
  private beside = false;
  private kind: Hit["kind"] = "blows";
  /** Blows or pulls of the present five. */
  private five = 0;
  readonly given: Hit[] = [];
  private firstHit = -1;
  /** The arm: 0 raised, 1 landed. */
  private arm = 1;
  private raised = 0;
  private landing = -1;
  private jolt = 0;
  private said: Text = C.hit;
  private clearedAt = -1;
  private bite: { x: number; y: number; z: number; vx: number; vy: number; vz: number } | null = null;
  private noAir = 0;

  constructor(stage: Theatre, level: Level) {
    super(stage, level, "eater");
    this.noticed = false;
    this.since = C.since;
    this.friend = this.kin = stage.actors.get("friend")!;
    this.history = { en: "No, he is healthy. He takes no medicines.", vi: "Không, ảnh khỏe mà. Không uống thuốc gì hết." };
    const { friend, him } = this;
    him.gaze = { x: friend.root.x, y: 1, z: friend.root.z };
    friend.gaze = { x: him.root.x, y: 1, z: him.root.z };
    him.attention = friend.attention = 0.8;
    him.cheer = friend.cheer = 0.9;
    const at = (id: string, x: number, z: number, yaw: number) => stage.actors.get(id)!.order({ go: [x, z], speed: 1.0 }, { face: yaw }, { move: hold("standOther", 0.2), for: 900 });
    at("seller", 11.4, 1.5, -1.2);
    at("nurse", -4.6, 3.6, 1.2);
    // Father and daughter only walk past this evening, and away from the tables: nobody crosses the view when it begins.
    for (const [id, z, wait] of [["father", 4.0, 0.2], ["daughter", 3.5, 0.6]] as const) stage.actors.get(id)!.order({ until: () => this.now > wait }, { go: [-9.6, z - 0.5], speed: 1.1 }, { face: 1 }, { move: hold("stand", 0.2), for: 900 });
  }

  /* -------------------------------------------------------------- it begins */

  protected wait() {
    if (this.now > 1.6 && !this.joke) {
      this.joke = true;
      this.speak("eater", C.laughs, 3.4);
      this.later(3.2, () => this.speak("friend", C.friendLaughs, 2.6));
    }
    if (this.now > 5) this.makeRoom(STAND.x, STAND.z, 1);
    if (this.now > 7) this.swallow();
  }
  private joke = false;

  private swallow() {
    const him = this.him;
    this.phase = "down";
    this.begun = true;
    this.fallAt = this.now;
    this.body.begin({ plug: 0.32 });
    this.stage.film.begin();
    this.stood = this.now;
    him.cheer = 0;
    him.gaze = null;
    him.fear = 0.35;
    him.order({ move: hold("eating", 0), for: 0.6, fade: 0.25 }, { move: hold("sitting", 0), for: 0.7, fade: 0.3 }, { go: [STAND.x, STAND.z], speed: 0.9 }, { face: () => [this.stage.me.root.x, this.stage.me.root.z] }, { run: () => this.stands() });
    him.mouth = 0.3;
    him.over = (p, dt) => this.sway(p, dt);
    this.him.ignores = this.stage.me;
    // One hears somebody cough and looks there, as anybody would. What it means one has to see oneself.
    this.later(1.1, () => {
      this.summon([STAND.x - 0.3, 1.25, STAND.z], 1.9);
      this.stage.eyes.zoom = 0.72;
    });
    this.later(5.4, () => (this.stage.eyes.zoom = this.noticed ? 1 : 0.86));
    // She gets up beside him, so that one sees who is speaking.
    this.friend.order({ until: () => this.clock > 0.9 }, { go: BESIDE, speed: 1.2 }, { face: () => [him.root.x, him.root.z] }, { move: hold("standOther", 0.4), for: 900 });
    this.later(1.8, () => this.speak("friend", C.friendWonders, 3));
    this.later(COUGHS, () => this.stuck());
    this.later(SCREAM, () => this.body.awake && this.body.plug > 0 && this.alarm());
    this.advise();
    this.touch();
  }

  private stands() {
    this.frame = { ...STAND };
    this.standing = true;
    if (this.body.awake && this.mode !== "hit") this.him.enter({ ...STAND, yaw: this.him.root.yaw }, hold(this.coughing ? "coughing" : "clutching", this.coughing ? 1.4 : 0.8), 0.4);
    this.him.chest = [STAND.x, 1.2, STAND.z];
    this.touch();
  }

  private standing = false;

  /** He has eaten at this table, whatever happens to him later. */
  protected get whereX() {
    return STAND.x;
  }

  /** Whoever cannot speak turns to somebody who might understand: his hands and his face are for the player to see. */
  private pleads(dt: number) {
    if (!this.standing || !this.body.awake || this.body.plug <= 0 || this.mode === "hit" || this.him.walking) return;
    const me = this.stage.me.root, r = this.him.root;
    this.him.turnTo(Math.atan2(me.x - r.x, me.z - r.z), dt, 1.6);
  }

  /** The cough gets weak and stops. From now on he makes no sound at all. */
  private stuck() {
    if (this.body.plug <= 0) return;
    this.coughing = false;
    this.body.plug = 1;
    this.him.fear = 1;
    this.him.mouth = 0.55;
    if (this.mode !== "hit") this.him.play(hold("clutching", 0.8), 0.35);
    this.friend.fear = 0.5;
    this.friend.order({ until: () => this.clock > COUGHS + 1.4 }, { go: BESIDE, speed: 1.2 }, { face: () => [this.him.root.x, this.him.root.z] }, { move: hold("stepping", 0.7), for: 900 });
    this.touch();
  }

  /** His friend understands and screams, and now everybody looks. */
  private alarm() {
    if (this.alarmed) return;
    this.alarmed = this.noticed = true;
    this.friend.fear = 1;
    this.speak("friend", C.friendScreams, 3.6, "shout");
    const facing = (): readonly [number, number] => [this.him.root.x, this.him.root.z];
    const places: Record<string, [number, number]> = { cook: [-0.1, 1.75], granny: [-1.2, 2.05], mechanic: [2.6, 1.7], driver: [3.6, 3.4], filmer: [3.3, 2.4], nurse: [-1.7, 3.9] };
    for (const [id, to] of Object.entries(places)) {
      const a = this.stage.actors.get(id)!;
      const wait = this.clock + 0.4 + Math.random() * 1.2;
      a.gaze = { x: STAND.x, y: 1.3, z: STAND.z };
      a.cheer = 0;
      this.later(0.4, () => (a.fear = id === "filmer" ? 0.3 : 0.8));
      a.order({ until: () => this.clock > wait }, { go: to, speed: 1.7 }, { face: facing }, { move: hold(id === "filmer" ? "filming" : id === "granny" ? "shouting" : "standOther", 0.5), for: 900 });
    }
    for (const id of ["kid", "elder", "father", "daughter"]) {
      const a = this.stage.actors.get(id)!;
      a.gaze = { x: STAND.x, y: 1.3, z: STAND.z };
      a.fear = 0.6;
    }
  }
  private alarmed = false;

  private advise() {
    // Not everything they shout is wrong.
    for (const at of [14, 33, 52]) this.later(at, () => !this.advice && this.call?.stage === "talk" && !this.call.speaker && this.offerAdvice("mechanic", shout(ON_SPEAKER)));
    for (const [id, who, at] of ADVICE_BY.choking) {
      // The ball of rice is the advice of one country only.
      if (id === "swallow-rice" && this.stage.place.id !== "saigon") continue;
      this.later(at, () => this.body.awake && this.body.plug > 0 && this.offerAdvice(who, shout(id)));
    }
  }

  /* ------------------------------------------------------------ what one sees */

  state(): StateId {
    const b = this.body;
    if (this.phase === "before") return "awake-unwell";
    if (b.awake) return b.plug <= 0 ? "choking-cleared" : this.coughing ? "awake-coughing" : "awake-cannot-cough";
    return super.state();
  }

  /** He stands and fights for air until he goes down. */
  protected get lying() {
    return this.wentDown ? [this.frame] : [];
  }
  private wentDown = false;

  protected get armsSeen() {
    if (this.mode !== "hit") return super.armsSeen;
    // Raised for the blow the arm is behind the eyes.
    return this.kind === "thrusts" ? "both" : this.arm > 0.4 ? "right" : "none";
  }

  protected get vital() {
    return this.body.air;
  }

  colour(vital: number) {
    return ramp(vital, 0.2, 0.98);
  }

  /** His body while he stands: the jolt of a blow, and the shaking of somebody without air. */
  private sway(p: Stance, dt: number) {
    if (!this.body.awake) {
      this.lie(p, dt);
      return;
    }
    const need = 1 - this.body.air;
    p[3] += Math.sin(this.now * 9) * 0.02 * need;
    p[5] += Math.sin(this.now * 5.3) * 0.05 * need;
    p[1] -= need * 0.05;
    if (this.coughing && this.body.plug > 0) this.him.mouth = 0.25 + Math.max(0, Math.sin(this.now * 8.8)) * 0.6;
  }

  /* ------------------------------------------------------------ blows and pulls */

  private begin(kind: Hit["kind"]) {
    const s = this.stage;
    this.act(kind === "blows" ? "back-blows" : "abdominal-thrusts");
    this.frame = { ...STAND };
    this.speak("me", kind === "blows" ? C.meBlows : C.meThrusts, 2.4, "me");
    this.kind = kind;
    this.five = 0;
    this.arm = 1;
    this.landing = -1;
    this.raised = 0;
    s.me.order();
    this.mode = "hit";
    this.selected = null;
    this.said = kind === "blows" ? C.hit : C.pull;
    if (s.phoneInHand) this.putPhoneAway();
    s.me.enter(STAND, between(kind === "blows" ? "striking" : "pulling", () => (kind === "blows" ? this.arm : this.jolt)), 0.5);
    this.him.order();
    this.him.enter(STAND, between(kind === "blows" ? "bent" : "held", () => this.jolt), 0.5);
    s.eyes.bend(false);
    this.touch();
  }

  private letGo() {
    if (this.mode !== "hit") return;
    this.mode = "free";
    this.down = false;
    this.stage.me.leave(hold("stand", 0.2), 0.5);
    this.stage.eyes.seat(null);
    // A step to the side and in front of him, to see his face.
    this.stage.me.order({ go: this.at(0.85, 0.75), speed: 1.6 });
    this.stage.eyes.attend([STAND.x, 1.35, STAND.z], 1.8, 0.9);
    if (this.body.awake && this.body.plug > 0) this.him.play(hold(this.coughing ? "coughing" : "clutching", 0.8), 0.4);
    this.touch();
  }

  /** Holding raises the hand or gathers strength; letting go is the blow. */
  press(down: boolean) {
    if (this.mode !== "hit") {
      super.press(down);
      return;
    }
    if (down) {
      if (this.landing < 0) this.down = true;
    } else if (this.down) {
      this.down = false;
      this.landing = 0;
    }
  }

  private swing(dt: number) {
    const blows = this.kind === "blows";
    if (this.down) this.raised = Math.min(1, this.raised + dt / 0.42);
    if (this.landing >= 0) {
      this.landing += dt / 0.11;
      if (this.landing >= 1) {
        this.landing = -1;
        this.land(this.raised);
        this.raised = 0;
      }
    }
    const goal = this.down ? 1 - this.raised : 1;
    const speed = this.landing >= 0 ? 34 : 12;
    this.arm += (goal - this.arm) * (1 - Math.exp(-dt * speed));
    this.jolt *= Math.exp(-dt * (blows ? 7 : 5));
  }

  private land(power: number) {
    const firm = power > 0.62;
    const blows = this.kind === "blows";
    this.given.push({ kind: this.kind, firm });
    this.knock?.(firm);
    if (this.firstHit < 0) this.firstHit = this.clock;
    this.five++;
    this.jolt = 0.35 + power * 0.75;
    this.stage.eyes.shake(0.15 + power * 0.3);
    this.stage.feel.pulse = 0.4 + power * 0.6;
    this.stage.wave(STAND.x, STAND.z, 0.3 + power * 0.7);
    // After five of one kind the other kind does more.
    const worn = this.five > 5 ? 0.5 : 1;
    const out = this.coughing ? false : this.body.loosen((blows ? 0.078 : 0.098) * power * worn);
    if (out) {
      this.out();
      return;
    }
    this.said = !firm ? (blows ? C.weak : C.weakPull) : this.five >= 5 ? (blows ? C.nowThrusts : C.nowBlows) : C.firm;
    this.touch();
  }

  protected get strikes(): View["strike"] {
    if (this.mode !== "hit") return null;
    return { kind: this.kind, n: Math.min(5, this.five), power: this.raised, at: this.spot(-0.05, 1.62, 0.34), note: this.said };
  }

  /** It flies out. Air. */
  private out() {
    this.clearedAt = this.clock;
    this.call?.happens(CHANGES.out);
    const him = this.him;
    const m = this.stage.crowd.matrix(him.row, BONE.head, new THREE.Matrix4());
    const v = new THREE.Vector3(0, 1.5, 0.12).applyMatrix4(m);
    const f = [Math.sin(STAND.yaw), Math.cos(STAND.yaw)];
    this.bite = { x: v.x, y: v.y, z: v.z, vx: f[0] * 2.1, vy: 0.9, vz: f[1] * 2.1 };
    this.jolt = 1;
    // Whoever was about to cry for help sees it as well.
    this.alarmed = true;
    this.bubbles = this.bubbles.filter((b) => b.who !== "friend");
    him.fear = 0.2;
    him.mouth = -1;
    this.later(0.35, () => {
      if (this.mode === "hit") this.letGo();
      him.play(hold("relieved", 0.55), 0.5);
      this.speak("eater", C.free, 3);
    });
    this.later(3.2, () => {
      this.friend.fear = 0.1;
      this.friend.cheer = 0.8;
      this.speak("friend", C.friendRelief, 3.4, "shout");
      for (const a of this.stage.everyone) a.fear *= 0.3;
    });
    this.later(6.5, () => {
      him.play(hold("standOther", 0.3), 1);
      him.cheer = 0.5;
      this.speak("eater", C.thanks, 3.6);
      him.gaze = { x: this.stage.me.root.x, y: 1.5, z: this.stage.me.root.z };
    });
    this.later(20, () => this.end("cleared"));
    this.touch();
  }

  /* ----------------------------------------------------------- when it is too late */

  /** His knees give way: from here it is a cardiac arrest like any other. */
  private faint() {
    const him = this.him;
    if (this.mode === "hit") this.letGo();
    this.shockAt = this.now - 0.9;
    this.call?.happens(CHANGES.faints);
    him.order();
    const f = [Math.sin(STAND.yaw), Math.cos(STAND.yaw)];
    this.frame = { x: STAND.x - f[0] * 1.08, z: STAND.z - f[1] * 1.08, yaw: STAND.yaw - Math.PI / 2 };
    this.wentDown = true;
    him.enter(this.frame, hold("lying"), 0.01);
    const start: Stance = stance();
    start.set(him.pose);
    const keys = collapse(start);
    // Somebody who has fought for air does not stagger first: he goes down at once.
    him.play(through([keys[0], ...keys.slice(3).map((k) => ({ ...k, at: k.at - 1.0 }))]), 0.01);
    him.chest = this.spot(0, 0.2, 0);
    him.eyesShut = 1;
    him.mouth = 0.3;
    him.fear = 0;
    this.downAt = this.now + 1.4;
    this.asked = true;
    this.seen = "nothing";
    this.later(HITS[0] - 1, () => this.strike(this.at(0.5, 0), false));
    this.later(HITS[1] - 1, () => this.strike(this.at(-0.2, 0), true));
    this.alarm();
    this.later(1.4, () => this.speak("friend", C.friendDown, 3, "shout"));
    this.stage.eyes.attend(this.spot(0.2, 0.5, 0), 1.6, 0.8);
    const [kx, kz] = this.at(-0.46, 0.01);
    this.friend.order({ until: () => this.now > this.downAt + 0.8 }, { go: this.at(-1.0, 0.4), speed: 1.8 }, { run: () => this.friend.enter({ x: kx, z: kz, yaw: this.frame.yaw + Math.PI / 2 }, hold("cradling", 0.35), 0.8) }, { move: hold("cradling", 0.35), for: 900, fade: 0.6 });
    for (const [id, x, z] of [["cook", 0.2, 1.95], ["mechanic", -1.0, 1.9], ["driver", 1.6, 2.0]] as const)
      this.stage.actors.get(id)!.order({ go: this.at(x, z), speed: 1.4 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("leaning", 0.4), for: 900 });
    this.touch();
  }

  protected kinRests() {
    return hold("cradling", 0.35);
  }

  /** The pushes have driven it out, and he breathes: on his side, until the crew is there. */
  private freedLying = false;

  protected happen(dt: number) {
    this.pleads(dt);
    const was = this.body.awake;
    super.happen(dt);
    const b = this.body;
    if (b.plug > 0.35) this.noAir += dt;
    if (was && !b.awake && b.plug > 0) this.faint();
    this.swing(dt);
    if (!b.awake && b.plug <= 0 && !this.freedLying) {
      this.freedLying = true;
      if (b.heart === "beats") this.later(4, () => this.lives());
    }
    if (this.mode === "hit") {
      // The eyes stand where the own head would be, and look at the back or over the shoulder.
      const from = this.kind === "blows" ? this.spot(0.27, 1.64, -0.02) : this.spot(0.3, 1.68, -0.02);
      const to = this.kind === "blows" ? this.spot(0.0, 1.14, 0.16) : this.spot(0.0, 0.98, 0.42);
      this.stage.eyes.seat(from);
      this.stage.eyes.face(...this.towards(from, to), 0.2);
    }
    const q = this.bite;
    if (q) {
      q.vy -= 9.8 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.y < 0.03) {
        q.y = 0.03;
        q.vx = q.vy = q.vz = 0;
      }
      this.stage.crumb = [q.x, q.y, q.z];
    }
    const me = this.stage.me.root;
    // One has seen it when one stands near and looks at him.
    if (!this.noticed && Math.hypot(me.x - this.him.root.x, me.z - this.him.root.z) < 2.8) {
      const e = this.stage.eyes;
      const dx = this.him.root.x - me.x, dz = this.him.root.z - me.z;
      if ((dx * e.ahead.x + dz * e.ahead.z) / Math.max(0.01, Math.hypot(dx, dz)) > 0.86) {
        this.noticed = true;
        e.zoom = 1;
        this.touch();
      }
    }
    this.beside = Math.hypot(me.x - this.him.root.x, me.z - this.him.root.z) < 1.5;
  }

  protected lives() {
    super.lives();
    if (this.revived) this.speak("friend", C.friendRelief, 3.4, "shout");
  }

  /* ------------------------------------------------------------ what is possible */

  private goTo() {
    if (this.mode !== "free" && this.mode !== "going") return;
    const [x, z] = [STAND.x + 0.72, STAND.z + 0.42];
    this.mode = "going";
    this.stage.eyes.zoom = 1;
    this.stage.eyes.attend([this.him.root.x, 1.35, this.him.root.z], 2, 0.7);
    this.stage.me.order({ go: [x, z], speed: WALK }, { run: () => {
      this.mode = "free";
      this.stage.eyes.attend([this.him.root.x, 1.35, this.him.root.z], 1.5, 1);
      this.touch();
    } });
    this.touch();
  }

  /** Whoever clicks on him has seen that something is wrong. */
  select(id: string | null) {
    if (id === "eater" && this.phase === "down" && this.body.awake) {
      this.noticed = true;
      if (!this.beside) this.goTo();
      return;
    }
    super.select(id);
  }

  protected offers(): Option[] {
    if (this.over) return [];
    const { list, add } = this.sheet();
    if (!this.noticed) {
      // Nobody has understood it yet. That one can go to him is no secret, what is wrong with him one has to see.
      if (this.standing && (this.mode === "free" || this.mode === "going")) add("go", C.go, () => this.select("eater"), [this.him.root.x, 0.22, this.him.root.z]);
      return list;
    }
    if (this.phase === "before") return [];
    if (this.phase === "crew") {
      this.crewOffers(add);
      return list;
    }
    const step = this.step();
    const b = this.body;
    const free = this.mode === "free" || this.mode === "going";
    this.replyOffers(add);
    if (b.awake) {
      const r = this.him.root;
      // Everything one can do with him stands beside him, in one list.
      const c = this.stage.eyes;
      const side = this.stage.wide ? ([r.x - Math.cos(c.yaw) * 0.62, 1.32, r.z + Math.sin(c.yaw) * 0.62] as const) : ([r.x, 0.8, r.z] as const);
      if (free && !this.beside && b.plug > 0) add("go", C.go, () => this.goTo(), [r.x, 0.22, r.z], step === "go");
      if (free && this.beside && b.plug > 0) {
        if (!this.asksDone) add("ask", C.ask, () => this.ask(), side, step === "ask", "him");
        add("cough", C.cough, () => {
          this.act("encourage-cough");
          this.speak("me", C.meCough, 2.4, "me");
          this.him.play(hold(this.coughing ? "coughing" : "clutching", 1.6), 0.3);
        }, side, step === "cough", "him");
        add("blows", C.blows, () => this.begin("blows"), side, step === "blows", "him");
        add("thrusts", C.thrusts, () => this.begin("thrusts"), side, step === "thrusts", "him");
        if (this.level !== "easy" && !this.coughing) add("finger", C.finger, () => {
          this.act("blind-finger-sweep");
          this.worse();
          this.speak("friend", C.friendScreams, 2.4, "shout");
        }, side, false, "him");
      }
      if (this.mode === "hit") {
        if (this.five >= 5) add("switch", this.kind === "blows" ? C.thrusts : C.blows, () => this.begin(this.kind === "blows" ? "thrusts" : "blows"), undefined, true);
        add("let-go", C.letGo, () => this.letGo());
      }
      if (b.plug <= 0 && this.clock > this.clearedAt + 6 && !this.advised) add("doctor-after", C.doctorAfter, () => {
        this.advised = true;
        this.act("reassure");
        this.speak("me", C.meDoctor, 3.4, "me");
        this.later(4.5, () => this.end("cleared"));
      }, side, true, "him");
    } else {
      if (free) add("go", C.go, () => this.approach(), this.spot(0, 0.34, 0), true);
      this.bodyOffers(add, step);
      this.pushOffers(add, step);
    }
    if (b.plug > 0 || !b.awake) {
      this.voiceOffers(add, step);
      this.personOffers(add, step);
    }
    return list;
  }

  private ask() {
    this.act("ask-choking");
    this.asksDone = true;
    this.speak("me", C.meAsk, 2.6, "me");
    this.him.gaze = { x: this.stage.me.root.x, y: 1.5, z: this.stage.me.root.z };
    this.later(1.5, () => this.body.awake && this.speak("eater", this.coughing ? C.answers : C.nods, 3));
    this.touch();
  }

  protected step(): string {
    const b = this.body;
    if (b.awake) {
      if (!this.beside) return "go";
      if (!this.asksDone) return "ask";
      if (this.coughing) return "cough";
      return this.given.length % 10 >= 5 ? "thrusts" : "blows";
    }
    if (this.onSide) return "stay";
    if (this.revived) return this.seen === "breathes" ? "side" : "breath";
    return this.mode !== "push" && !this.pusher?.on ? "push" : this.did("call-ambulance", "send-someone-to-call") ? "keep" : "call";
  }

  protected guide(): Text | null {
    return null;
  }

  protected outcome() {
    super.outcome();
    if (this.freedLying && this.body.heart === "beats") this.result = "beats";
  }

  /** Out before anybody could have come: then nobody had to be called. */
  protected counts(matter: string) {
    return !(matter === "call-soon" && this.clearedAt >= 0 && this.clearedAt < 90);
  }

  protected report() {
    const { en, vi } = this.ago, n = this.given.length, p = this.pushed;
    const with_ = (blows: Text, then: Text): Text => ({ en: `${blows.en} ${then.en}`, vi: `${blows.vi} ${then.vi}` });
    const hit: Text = n ? { en: `${n} blows and pulls.`, vi: `Vỗ lưng và ép bụng ${n} lần.` } : { en: "No blows and no pulls.", vi: "Chưa vỗ lưng, chưa ép bụng." };
    const not: Text = n ? { en: "No blows and no pulls.", vi: "Chưa vỗ lưng, chưa ép bụng." } : { en: "10 blows and pulls.", vi: "Vỗ lưng và ép bụng 10 lần." };
    return {
      first: {
        right: { en: `A man, about thirty. He choked on food ${en} and then lost consciousness.`, vi: `Anh này khoảng ba mươi tuổi, bị nghẹn đồ ăn ${vi}, sau đó bất tỉnh.` },
        wrong: [
          { en: `A man, about thirty. He held his chest ${en} and then lost consciousness.`, vi: `Anh này khoảng ba mươi tuổi, ôm ngực ${vi}, sau đó bất tỉnh.` },
          { en: `A man, about sixty. He choked on food ${en} and was awake the whole time.`, vi: `Chú này khoảng sáu mươi tuổi, bị nghẹn đồ ăn ${vi}, từ đó tới giờ vẫn tỉnh.` },
        ],
      },
      done: { right: with_(hit, p.right), wrong: [with_(not, p.right), with_(hit, p.wrong[0])] },
    };
  }

  /** Water or fingers push the thing deeper. */
  /** It has gone down deeper: he doubles up, and one sees that it was no help. */
  private worse() {
    this.body.plug = Math.min(1.25, this.body.plug + 0.2);
    this.jolt = 0.4;
    if (!this.body.awake || this.mode === "hit") return;
    this.him.play(hold("coughing", 2.4), 0.15);
    this.later(2.2, () => this.body.awake && this.mode !== "hit" && this.him.play(hold("clutching", 1.3), 0.4));
  }

  protected listened({ act }: Shout) {
    if (act !== "give-water" && act !== "blind-finger-sweep") return;
    this.worse();
    this.later(1.6, () => this.body.awake && this.speak("friend", C.friendScreams, 2.4, "shout"));
  }

  account(): Account {
    const firm = this.given.filter((h) => h.firm).length;
    const cleared = this.result === "cleared";
    return {
      title: cleared ? C.cleared : this.result === "beats" ? C.back : W.going,
      line: cleared ? (this.given.length ? C.clearedLine : C.selfCleared) : this.result === "beats" ? C.backLine : C.goingLine,
      figures: [
        { value: this.firstHit < 0 ? "–" : this.minutes(this.firstHit), label: C.fFirst },
        { value: String(this.given.length), label: C.fHits },
        { value: String(firm), label: C.fFirm },
        { value: `${Math.round(this.noAir)} s`, label: C.fAir },
      ],
      most: this.most(this.arrestAt === null ? {} : { arrestAt: this.arrestAt }),
      band: C.bandAir,
      opening: C.begins,
    };
  }

  /** When he stopped answering. */
  private get arrestAt(): number | null {
    return this.body.awake && !this.revived && !this.onSide ? null : this.downAt > 0 ? this.downAt - this.fallAt - 1.4 : null;
  }
}
