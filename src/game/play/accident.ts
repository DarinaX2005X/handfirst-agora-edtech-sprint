import * as THREE from "three";
import type { Facts, StateId } from "@/lessons/rules";
import type { Actor, Task } from "../people/actor";
import { between, hold, through } from "../people/moves";
import { ends } from "../people/poses";
import { BONE, stance, type Stance } from "../people/rig";
import { ADVICE_BY, shout } from "./lines";
import { mixed, ramp, Run, WALK, type Add } from "./run";
import { CHANGES } from "./situations";
import type { Theatre } from "./theatre";
import type { Account, ActId, Level, Option, Text, View } from "./types";
import { A, fill, W, WHY } from "./words";

/** Where the rider comes to lie: along the kerb, the wounded arm towards the shops. */
const LIES = { x: 1.7, z: 3.55, yaw: 0 };
/** The wound, in his frame. */
const WOUND = { x: -0.04, z: -0.52 };
const SELLER = { x: -1.05, z: 3.75, yaw: 0.9 };
/** Where she lies when the pain has been too much. */
const FAINTS = { x: -1.32, z: 3.72, yaw: 0 };
/** Where her hat ends up: on its rim beside the table. Its own place is that of a head 1.6 metres high. */
const HAT = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, 0.7, 0.05)).multiply(new THREE.Matrix4().makeTranslation(0, -1.6, 0)).premultiply(new THREE.Matrix4().makeTranslation(-2.5, 0.02, 4.15));
/** Seconds after which somebody else sees it, and after which it has been overlooked. */
const SEEN = 22;
const OVERLOOKED = 55;
/** Seconds of pressing after which the cloth is soaked through. */
const SOAKS = 14;

/**
 * Rain, a wet road, a motorbike that skids towards the fruit seller. Two people are on the ground: one
 * screams and has a broken ankle, the other one says that it is nothing, and bleeds.
 */
export class Accident extends Run {
  readonly emergency = "bleeding";
  private readonly seller: Actor;
  private bike: Theatre["visitors"][number] | null = null;
  private crashAt = -1;
  private hitSeller = false;
  private thrown = false;
  private nearlyAt = -1;
  private stopped = false;
  private late = false;

  /** Weight on the wound: it sinks, because arms get tired. */
  private grip = 0;
  private leaning = false;
  private pressedFor = 0;
  private through = false;
  private letGo = 0;
  private wasTight = false;
  private firstPress = -1;
  private throughAt: number | undefined;
  private bandAt = -1;
  private kit = false;
  private kitOn = false;
  private packed = false;
  private timed = false;
  private talked = 0;
  private presser: { id: string; on: boolean } | null = null;
  private atSeller = false;
  private sellerAsked = false;
  private kitAt = -1;
  private bindAt = -1;
  private bag: Theatre["loose"]["bag"] = null;
  private readonly baskets = [{ x: SELLER.x + 0.75, z: 3.95, tilt: 1.35 }, { x: SELLER.x - 0.65, z: 3.3, tilt: 0 }];
  private readonly jacket = new THREE.Matrix4();
  private readonly laid = new THREE.Matrix4();
  private readonly bound = new THREE.Matrix4();
  private readonly arm = new THREE.Matrix4();
  private readonly m = new THREE.Matrix4();

  constructor(stage: Theatre, level: Level) {
    super(stage, level, "rogue");
    this.since = A.since;
    this.seller = stage.actors.get("seller")!;
    this.history = W.daughterHistory;
    const s = stage;
    s.rainGoal = s.place.day ? 0 : 0.55;
    // The rain drives everybody under the awnings.
    const under: Record<string, [number, number, number]> = { granny: [-2.6, 0.75, 0.3], kid: [-2.0, 0.85, 0.2], eater: [-1.6, 0.7, 0.4], friend: [-0.9, 0.35, 0.6], nurse: [-5.2, 0.9, 0.5], father: [4.5, 0.55, -0.3], daughter: [5.0, 0.7, -0.3] };
    for (const [id, [x, z, yaw]] of Object.entries(under)) {
      const a = s.actors.get(id)!;
      Object.assign(a.root, { x, z, yaw });
      a.gaze = null;
      a.order({ move: hold(id === "granny" ? "armsCrossed" : id === "daughter" ? "reading" : "standOther", 0.2, Math.random()), for: 900 });
    }
    Object.assign(this.seller.root, { x: -6.4, z: 4.0, yaw: Math.PI / 2 });
    this.seller.order({ go: [SELLER.x + 0.2, 4.05], speed: 0.95 }, { move: hold(stage.place.wares.pose, 0.3), for: 900 });
    this.him.visible = true;
    this.him.play(hold("riding", 0), 0.01);
    this.bike = { x: 34, z: 5.25, y: -0.14, yaw: -Math.PI / 2, roll: 0, color: "#5BA7E8", siren: false };
    s.visitors.push(this.bike);
  }

  inNeed() {
    return [this.frame, this.seller.root];
  }

  /* -------------------------------------------------------------- it happens */

  protected wait(dt: number) {
    const s = this.stage, b = this.bike!;
    if (this.now > 4 && !s.place.day) s.rainGoal = 1;
    const ready = this.seller.root.x > SELLER.x - 0.9;
    if (this.crashAt < 0) {
      // He overtakes the player and comes into sight just before it happens.
      const v = b.x > 12 ? 9.5 : 8.6;
      if (ready || b.x > 15) b.x -= v * dt;
      Object.assign(this.him.root, { x: b.x, y: b.y, z: b.z, yaw: b.yaw });
      if (b.x < 5.6) {
        this.crashAt = this.now;
        this.begun = true;
        this.noise?.("crash");
        this.stood = this.now;
        s.film.begin();
        this.speak("seller", A.screech, 1.2, "shout");
        this.shockAt = this.now - 0.7;
        this.paceGoal = 0.42;
        this.summon([1.9, 0.6, 4.4], 2);
        s.eyes.zoom = 0.86;
        this.seller.play(hold("stepping", 2), 0.2);
      }
      return;
    }
    // Where the two come to lie nobody else can stand.
    this.makeRoom(LIES.x, LIES.z, 1.7);
    this.makeRoom(SELLER.x, SELLER.z, 1.2);
    const t = this.now - this.crashAt;
    this.slide(t);
    if (!this.thrown) {
      Object.assign(this.him.root, { x: b.x, y: b.y + 0.02, z: b.z, yaw: b.yaw });
      if (t > 0.2) this.fly();
    }
    if (t > 0.1 && t < 0.9 && Math.random() < 0.5) s.puff("dust", b.x, 0.0, b.z, 0.26);
    if (!this.hitSeller && t > 0.62) this.runInto();
    if (t > 1.45) this.begins();
  }

  /** The front wheel slides away, the machine lies down and spins towards the kerb. */
  private slide(seconds: number) {
    const b = this.bike!, t = Math.min(1.46, Math.max(0, seconds));
    b.roll = -1.42 * Math.min(1, t / 0.28);
    b.x = 5.6 - 8.6 * t + 2.55 * t * t;
    b.yaw = -Math.PI / 2 - t * 0.9;
    b.z = 5.25 - 0.28 * Math.min(1, t);
  }

  /** He leaves the saddle and slides over the pavement. */
  private fly() {
    this.thrown = true;
    const him = this.him;
    this.frame = { ...LIES };
    him.enter(LIES, hold("hurt"), 0.01);
    const start: Stance = stance();
    start.set(him.pose);
    const flung = ends("flung")[0], hurt = ends("hurt")[0], lying = ends("lying")[0];
    him.play(through([{ at: 0, pose: start }, { at: 0.34, pose: flung }, { at: 0.62, pose: lying, ease: "in" }, { at: 0.8, pose: flungLow(lying) }, { at: 1.4, pose: hurt }]), 0.01);
    him.chest = this.spot(0, 0.2, 0);
    him.fear = 0.6;
    this.later(0.62, () => this.strike(this.at(0, 0), true));
  }

  private runInto() {
    this.hitSeller = true;
    const s = this.stage, a = this.seller;
    s.dropped.add(`seller ${this.stage.place.wares.worn}`);
    const { tones, baskets } = s.place.wares;
    s.loose.basketsAt = baskets ? this.baskets : [];
    s.loose.spill(SELLER.x + 0.6, 4.0, 0.9, -0.5, tones[0], 17);
    s.loose.spill(SELLER.x + 0.2, 3.9, -0.4, -1.3, tones[1], 9);
    a.order();
    a.enter(SELLER, hold("ankle", 0.9), 0.55);
    a.fear = 1;
    this.strike([SELLER.x, SELLER.z], false);
  }

  private begins() {
    const s = this.stage;
    this.phase = "down";
    this.fallAt = this.now;
    this.danger = true;
    this.body.begin({ wound: 0.0052 });
    this.paceGoal = 1;
    s.eyes.zoom = 1;
    this.downAt = this.now;
    this.him.over = (p, dt) => this.ache(p, dt);
    this.him.play(hold("hurt", 0.16), 0.5);
    // The eyes followed the machine. Now they rest on the one who lies there, also where the picture is narrow.
    this.summon(this.spot(0, 0.45, 0), 1.5);
    this.speak("seller", A.sellerScream, 4, "shout");
    this.later(6, () => this.scream());
    this.later(8.5, () => this.body.awake && this.speak("rogue", A.riderWeak, 3.4));
    this.people();
    this.later(17, () => {
      if (this.stopped || this.over) return;
      // Somebody on the road sees the wreck too late.
      const r = s.traffic.rides.filter((q) => q.dir < 0 && q.x > this.frame.x + 9).sort((a, b) => a.x - b.x)[0];
      if (r) Object.assign(r, { lane: 4.92, wish: 9.5, speed: 9 });
      s.traffic.stare = null;
      this.late = true;
    });
    this.touch();
  }

  private scream() {
    if (this.sellerAsked || this.silentAt >= 0 || this.errands.has("seller") || this.over || this.phase !== "down") return;
    this.speak("seller", A.sellerAgain, 3.4, "shout");
    this.later(9, () => this.scream());
  }

  /** Those who stood in the dry come out into the rain. */
  private people() {
    const s = this.stage;
    const facing = (): readonly [number, number] => [0.4, 3.6];
    const to: Record<string, [number, number]> = { cook: [-0.35, 1.9], eater: [0.75, 1.95], mechanic: [2.9, 1.9], driver: [4.6, 1.75], filmer: [3.7, 1.55], friend: [-1.9, 2.2] };
    for (const [id, p] of Object.entries(to)) {
      const a = s.actors.get(id)!;
      const wake = 0.5 + Math.random() * 1.6;
      a.cheer = 0;
      a.gaze = { x: SELLER.x, y: 0.7, z: SELLER.z };
      this.later(wake, () => (a.fear = id === "filmer" ? 0.3 : 0.8));
      a.order({ until: () => this.clock > wake + 0.6 }, { go: p, speed: 1.8 }, { face: facing }, { move: hold(id === "filmer" ? "filming" : id === "friend" ? "afraid" : "standOther", 0.5), for: 900 });
    }
    for (const id of ["granny", "kid", "elder", "daughter", "nurse", "pharmacist"]) {
      const a = s.actors.get(id)!;
      a.fear = 0.6;
      a.cheer = 0;
      a.gaze = { x: 0.4, y: 0.6, z: 3.6 };
    }
    this.later(19, () => this.closeIn());
    for (const [id, who, at] of ADVICE_BY.bleeding) {
      this.later(at, () => (id === "loosen-tourniquet") === this.body.tourniquet && this.firstPress >= 0 && ![...this.errands.values()].includes(who) && this.presser?.id !== who && this.offerAdvice(who, shout(id)));
    }
  }

  /* ------------------------------------------------------------- what one sees */

  state(): StateId {
    const b = this.body;
    if (this.phase === "before") return "awake-unwell";
    if (this.about) return this.about;
    if (!b.awake) return super.state();
    if (b.tourniquet) return "bleeding-held";
    if (b.blood < 0.72) return "awake-pale-confused";
    if (this.through) return "awake-bleeding-through";
    return b.pressed > 0.6 ? "bleeding-held" : "awake-bleeding";
  }

  protected get vital() {
    return this.body.blood;
  }

  colour(vital: number) {
    return ramp(vital, 0.35, 0.95);
  }

  private ache(p: Stance, dt: number) {
    if (!this.body.awake) {
      this.lie(p, dt);
      return;
    }
    // He shivers more the more he has lost.
    const lost = 1 - this.body.blood;
    p[3] += Math.sin(this.now * 23) * 0.012 * lost;
    p[15] += Math.sin(this.now * 0.7) * 0.12;
    this.him.breath = 0.006 + Math.sin(this.now * (1.6 + lost * 3)) * 0.008;
    this.him.eyesShut = Math.min(0.62, lost * 1.5);
  }

  /* ---------------------------------------------------------------- the traffic */

  private stopTraffic(id: string) {
    const s = this.stage, a = s.actors.get(id)!;
    this.errands.set("traffic", id);
    this.selected = null;
    this.log.push({ act: "clear-space", at: this.clock, verdict: "right", why: WHY.closed, skill: "compressions", label: A.askTraffic, who: id });
    this.speak(id, A.yesTraffic, 3, "shout");
    a.order({ go: [5.4, 4.25], speed: 2.8 }, {
      run: () => {
        a.enter({ x: 5.3, y: -0.14, z: 5.35, yaw: Math.PI / 2 }, hold("stopping", 0.9), 0.7);
        s.traffic.halt = 6.3;
        this.stopped = true;
        this.danger = false;
        this.touch();
      },
    });
    this.touch();
  }

  /** The late rider splashes past between the wreck and the kerb. */
  private nearly(x: number) {
    if (this.nearlyAt >= 0) return;
    this.nearlyAt = this.clock;
    this.missed("check-safety", WHY.traffic, A.askTraffic);
    this.speak("cook", A.screech, 1.6, "shout");
    this.stage.eyes.shake(1);
    this.stage.feel.rush = 0.7;
    this.noise?.("rush");
    for (let i = 0; i < 9; i++) this.stage.puff("dust", x + 0.6 - i * 0.3, -0.08, 4.75, 0.24);
  }

  /* ---------------------------------------------------------------- the hands */

  /** Behind the wounded arm as long as he is awake; beside the chest when it comes to pushing. */
  protected get seat(): readonly [number, number] {
    return this.body.awake ? [WOUND.x, WOUND.z - 0.2] : [0, 0];
  }

  private startPress() {
    const s = this.stage;
    this.act("press-wound");
    if (s.phoneInHand) this.layDown();
    if (this.presser) this.release();
    this.mode = "hit";
    this.selected = null;
    this.grip = 0.4;
    if (this.firstPress < 0) {
      this.firstPress = this.clock;
      this.speak("me", A.mePress, 2.2, "me");
      this.him.fear = 1;
      this.later(1.5, () => (this.him.fear = 0.5));
    }
    const [x, z] = this.at(WOUND.x, WOUND.z);
    s.me.enter({ x, z, yaw: this.frame.yaw }, between("gripping", () => this.grip), 0.45);
    s.eyes.face(this.frame.yaw - 0.12, -1.05, 0.9);
    this.touch();
  }

  /** The phone goes to the ground, the call goes on. */
  private layDown() {
    this.putPhoneAway();
  }

  private stopPress(count = true) {
    if (this.mode !== "hit") return;
    if (count && !this.body.tourniquet && !this.presser?.on) this.letGo++;
    this.mode = "kneel";
    this.down = false;
    this.leaning = false;
    this.sit(0.6);
    this.touch();
  }

  private release() {
    const p = this.presser;
    if (!p) return;
    this.presser = null;
    this.stage.actors.get(p.id)!.leave(hold("standOther", 0.3));
  }

  press(down: boolean) {
    if (this.mode !== "hit") {
      super.press(down);
      return;
    }
    this.leaning = down;
    if (down) this.stage.eyes.shake(0.08);
  }

  private tire(dt: number) {
    const b = this.body;
    if (this.mode === "hit") {
      const goal = this.leaning ? 1.02 : 0;
      this.grip = this.leaning ? this.grip + (goal - this.grip) * (1 - Math.exp(-dt * 7)) : Math.max(0, this.grip - dt / 9);
    } else this.grip = 0;
    const own = this.mode === "hit" ? this.grip : 0;
    const other = this.presser?.on ? 0.86 : 0;
    b.pressed = Math.max(own, other) > 0.42 ? Math.max(own, other) : Math.max(own, other) * 0.5;
    const tight = b.pressed > 0.4;
    if (this.wasTight && !tight && this.mode === "hit") this.letGo++;
    this.wasTight = tight;
    if (tight && !b.tourniquet) {
      this.pressedFor += dt;
      this.stage.loose.soaked = Math.min(this.packed ? 0.35 : 1, this.pressedFor / SOAKS);
      if (!this.through && this.pressedFor > SOAKS) {
        // A deep wound: it comes through the cloth, and the hands alone do not hold it.
        this.through = true;
        this.throughAt = this.clock;
        b.holds = this.packed ? 0.8 : 0.62;
        this.touch();
      }
    }
  }

  protected get strikes(): View["strike"] {
    if (this.mode !== "hit") return null;
    const tight = this.grip > 0.42;
    const note = !tight ? A.sinks : this.through && !this.packed ? A.through : this.grip > 0.75 || this.body.tourniquet ? A.holds : A.lean;
    return { kind: "hold", n: 0, power: Math.min(1, this.grip), at: this.spot(WOUND.x + 0.02, 0.3, WOUND.z + 0.62), note };
  }

  protected get armsSeen() {
    return this.mode === "hit" ? ("both" as const) : super.armsSeen;
  }

  private more() {
    this.act("pack-wound");
    this.packed = true;
    this.stage.loose.soaked = 0.1;
    this.body.holds = this.through ? 0.8 : 0.93;
    this.grip = Math.max(this.grip, 0.8);
    this.touch();
  }

  /** Above the wound, never on the joint, and the stick is turned until it stops. */
  private bindArm() {
    this.act("tourniquet");
    // Whoever has asked to lift the cloth has his answer now.
    if (this.advice) this.bubbles = this.bubbles.filter((b) => b.who !== this.advice!.who);
    this.speak("me", A.meBand, 3.6, "me");
    const held = !!this.presser?.on;
    if (this.mode === "hit") {
      this.mode = "kneel";
      this.sit(0.4);
    }
    const [x, z] = this.at(WOUND.x, WOUND.z + 0.065);
    this.stage.me.enter({ x, z, yaw: this.frame.yaw }, hold("gripping", 1.5), 0.5);
    this.kitOn = true;
    this.bindAt = this.clock;
    this.stage.eyes.face(this.frame.yaw - 0.05, -1.3, 4.6);
    this.busy(A.turning, held ? 4.5 : 5.5, () => {
      this.body.tourniquet = true;
      this.bandAt = this.clock;
      this.sit(0.5);
      if (this.presser) this.release();
      this.him.fear = 0.3;
      // The arm is held. Now one sees his face again.
      this.stage.eyes.face(this.frame.yaw - 0.1, -0.86, 1.4);
    });
  }

  /* --------------------------------------------------------------- the errands */

  private fetchKit(id: string) {
    const s = this.stage, a = s.actors.get(id)!;
    this.errands.set("kit", id);
    this.selected = null;
    this.speak(id, A.yesKit, 2.2);
    const lays: Task[] = [{
      run: () => {
        const [x, z] = this.at(-0.62, -0.78);
        this.bag = s.loose.bag = { x, z, yaw: 0.5 };
        this.kit = true;
        this.kitAt = this.clock;
        this.errands.delete("kit");
        this.fetched = true;
        this.speak(id, A.kitHere, 2.6, "shout");
      },
    }, { go: [this.frame.x - 1.2, 2.2], speed: 1.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("standOther", 0.3), for: 900 }];
    a.order({ go: [-5.6, 0.95], speed: 3 }, { face: () => [-5.6, -2.2] }, { run: () => this.speak("pharmacist", A.pharmacyYes, 3.6, "shout") }, { move: hold("asking", 0.8), for: 2.2 }, { go: [this.frame.x - 2.6, 2.2], speed: 3 }, {
      run: () => {
        if (!this.crowded) {
          a.order({ go: this.at(-0.95, -0.85), speed: 3 }, ...lays);
          return;
        }
        // Whoever stands around to look stands in the way of what is needed.
        this.speak(id, A.letThrough, 2.6, "shout");
        a.order({ move: hold("shouting", 0.7), for: 3.2 }, { go: this.at(-0.95, -0.85), speed: 0.9 }, ...lays);
      },
    });
    this.touch();
  }
  private fetched = false;

  /** They mean no harm. They only want to see, and come closer and closer. */
  private crowded = false;
  private closeIn() {
    if (this.errands.has("space") || this.phase !== "down") return;
    this.crowded = true;
    const s = this.stage;
    const near: [string, number, number, "filming" | "leaning" | "afraid" | "standOther"][] = [["filmer", -0.12, 0.92, "filming"], ["eater", -1.05, -0.62, "leaning"], ["friend", -1.35, -0.1, "afraid"], ["cook", 0.95, 0.78, "leaning"]];
    for (const [id, x, z, pose] of near) {
      if ([...this.errands.values()].includes(id) || this.presser?.id === id || this.her.helper === id) continue;
      s.actors.get(id)!.order({ go: this.at(x, z), speed: 0.9 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold(pose, 0.6), for: 900 });
    }
    this.speak("filmer", A.letSee, 2.6);
    this.touch();
  }

  private seatPresser(id: string) {
    const a = this.stage.actors.get(id)!;
    this.selected = null;
    this.presser = { id, on: false };
    this.act("swap", undefined, id);
    const [x, z] = this.at(WOUND.x, WOUND.z);
    a.order({ go: this.at(WOUND.x - 0.95, WOUND.z), speed: 2.2 }, {
      run: () => {
        a.enter({ x, z, yaw: this.frame.yaw + Math.PI / 2 }, hold("holding", 0.3), 0.7);
        this.speak(id, A.yesPress, 2.2);
        this.later(1, () => {
          if (this.presser?.id !== id) return;
          this.presser.on = true;
          if (this.mode === "hit") {
            this.speak("me", A.mePull, 2.4, "me");
            this.stopPress(false);
          }
          this.touch();
        });
      },
    });
    this.touch();
  }

  /** Whoever has fainted says nothing. */
  speak(who: string, ...rest: Parameters<Run["speak"]> extends [string, ...infer R] ? R : never) {
    if (who !== "seller" || this.silentAt < 0 || this.her.awake) super.speak(who, ...rest);
  }

  private stayWithSeller(id: string) {
    const a = this.stage.actors.get(id)!;
    this.errands.set("seller", id);
    this.selected = null;
    this.act("reassure");
    const c = Math.cos(SELLER.yaw), d = Math.sin(SELLER.yaw);
    a.order({ go: [SELLER.x - c * 0.55 - d * 0.5, SELLER.z + d * 0.55 - c * 0.5], speed: 2 }, { face: () => [SELLER.x, SELLER.z] }, {
      run: () => {
        this.speak(id, A.yesStay, 2.8);
        this.later(3, () => this.speak("seller", A.sellerCalm, 3.4));
        this.seller.fear = 0.4;
      },
    }, { move: hold("leaning", 0.3), for: 900 });
    this.touch();
  }

  private goToSeller() {
    if (this.mode !== "free" && this.mode !== "going") return;
    this.mode = "going";
    this.stage.eyes.attend([SELLER.x, 0.7, SELLER.z], 2, 0.7);
    this.stage.me.order({ go: [SELLER.x + 0.75, SELLER.z - 0.75], speed: WALK }, {
      run: () => {
        this.mode = "free";
        this.atSeller = true;
        if (this.firstPress < 0) this.log.push({ act: "reassure", at: this.clock, verdict: "too-early", why: WHY.loud, skill: "wound-pressure", label: A.loudFirst });
        this.touch();
      },
    });
    this.touch();
  }

  /* ------------------------------------------------------- the loud one falls silent */

  /** When she fell silent; -1 as long as she can be heard. */
  private silentAt = -1;
  private her: { asked: boolean; breathes: boolean | null; side: boolean; awake: boolean; helper: string | null } = { asked: false, breathes: null, side: false, awake: false, helper: null };
  /** The rules are asked about her and not about him. */
  private about: StateId | null = null;
  private coveredAt = -1;

  protected get facts(): Partial<Facts> {
    // He was thrown from a motorbike; she only jumped aside. And her time is not his.
    return this.about ? { fell: false, seconds: this.clock - this.silentAt } : { fell: true };
  }

  /** Something that is done for her, judged by what is known about her. */
  private forHer(act: ActId, label: Text, who?: string) {
    const { her } = this;
    this.about = her.awake ? "answers-again" : her.breathes ? "unresponsive-breathing" : "unresponsive-unchecked";
    this.act(act, undefined, who);
    const e = this.log[this.log.length - 1];
    e.label = label;
    // The rules speak of him. She is somebody else.
    if (act === "shake-and-shout") e.why = WHY.herAsked;
    if (act === "check-breathing" || (act === "recovery-position" && e.verdict === "right")) e.why = WHY.herBreath;
    this.about = null;
  }

  /** Pain can be too much. It makes no noise at all: her voice is simply missing. */
  private fallSilent() {
    this.silentAt = this.clock;
    this.hat(true);
    const a = this.seller;
    this.bubbles = this.bubbles.filter((b) => b.who !== "seller");
    a.order();
    a.enter(FAINTS, hold("lying"), 1.3);
    a.fear = 0;
    a.eyesShut = 1;
    a.mouth = 0.18;
    const helper = this.errands.get("seller");
    if (helper) this.stage.actors.get(helper)!.fear = 0.8;
    this.later(helper ? 5 : SEEN, () => this.nobodyWithHer && this.speak(helper ?? "cook", A.sheIsSilent, 3.6, "shout"));
    this.later(OVERLOOKED, () => this.overlooked());
    this.touch();
  }

  /** Nobody has gone to her, or nobody has done what she needs. Then somebody from the street does. */
  private overlooked() {
    if (!this.nobodyWithHer) return;
    // Whoever has been with her knows that she is silent. Then it is the turn onto her side that is missing.
    const been = this.her.asked || this.log.some((e) => e.label === A.breathSaid);
    this.log.push({ act: "recovery-position", at: this.clock, verdict: "missed", why: been ? WHY.herBreath : WHY.silent, skill: "recovery-position", label: been ? A.sideMissed : A.silentMissed, who: "seller" });
    this.send(this.errands.get("seller") ?? (this.hasTime.includes("cook") ? "cook" : (this.nearest() ?? "cook")));
  }

  /** Her hat rolls away when she falls, and one sees her face. */
  private hat(off: boolean) {
    const { dropped, lying } = this.stage;
    dropped[off ? "add" : "delete"]("seller palmHat");
    lying.length = 0;
    if (off) lying.push({ what: "palmHat", at: HAT });
  }

  /** The player kneels beside her, or is on the way there. */
  private withHer = false;
  private get nobodyWithHer() {
    return this.silentAt >= 0 && !this.her.side && !this.her.helper && !this.withHer && !this.over;
  }

  /** Whether she can be left out of sight: he is held, and there has been time to breathe. */
  private get calm() {
    if (this.silentAt >= 0 || this.phase !== "down" || !this.body.awake) return false;
    return this.body.tourniquet ? this.clock > this.bandAt + 24 : this.firstPress >= 0 && this.clock > Math.max(80, this.firstPress + 55);
  }

  private goToHer() {
    if (this.mode === "hit") this.stopPress();
    if (this.mode === "kneel") this.rise();
    this.mode = "going";
    this.withHer = true;
    const s = this.stage;
    s.eyes.attend([FAINTS.x, 0.4, FAINTS.z], 2.6, 0.8);
    s.me.order({ go: [FAINTS.x + 0.05, FAINTS.z - 0.95], speed: WALK }, {
      run: () => {
        s.me.enter(FAINTS, hold("kneeling", 0.25), 0.8);
        s.eyes.bend(true);
        s.eyes.face(FAINTS.yaw - 0.15, -0.96, 1.2);
        this.mode = "aside";
        this.touch();
      },
    });
    this.touch();
  }

  /** The hands do something for her, for so many seconds. */
  private near(label: Text, seconds: number, then: () => void) {
    this.busy(label, seconds, () => {
      this.mode = "aside";
      this.stage.me.play(hold("kneeling", 0.25), 0.5);
      then();
    });
  }

  private askHer() {
    this.forHer("shake-and-shout", A.shakeSaid);
    this.stage.eyes.face(FAINTS.yaw - 0.36, -1.12, 0.9);
    this.stage.me.play(hold("shaking", 2.4), 0.35);
    this.speak("me", A.meHer, 2.4, "me");
    this.near(A.shakingHer, 2.4, () => {
      this.her.asked = true;
      this.stage.eyes.face(FAINTS.yaw - 0.15, -0.96, 0.9);
    });
  }

  private lookAtHer() {
    this.forHer("check-breathing", A.breathSaid);
    const s = this.stage, since = this.now;
    s.me.play(hold("bowing", 0.3), 0.6);
    s.eyes.face(FAINTS.yaw + 0.62, -0.98, 1.3);
    this.mode = "busy";
    this.doing = { label: W.checking, from: since, seconds: 10 };
    const answer = (breathes: boolean) => {
      this.question = this.doing = null;
      this.her.breathes = breathes;
      s.eyes.face(FAINTS.yaw - 0.15, -0.96, 0.8);
      s.me.play(hold("kneeling", 0.25), 0.6);
      this.mode = "aside";
      this.touch();
    };
    this.later(1.4, () => {
      this.question = { title: W.question, line: W.questionLine, since, seconds: 10, answers: mixed([{ label: A.sheDoes, run: () => answer(true) }, { label: A.sheGasps, run: () => answer(false) }, { label: A.sheDoesNot, run: () => answer(false) }]) };
      this.touch();
    });
    this.touch();
  }

  private turnHer() {
    this.forHer("recovery-position", A.lookedHer);
    this.stage.me.play(hold("padding", 0.9), 0.5);
    // Bent over her one looks straight down.
    this.stage.eyes.face(FAINTS.yaw - 0.1, -1.3, 3);
    this.onHerSide();
    this.near(A.turningHer, 3, () => undefined);
  }

  private onHerSide() {
    this.her.side = true;
    this.seller.play(hold("side"), 1.8);
    this.later(13, () => {
      this.her.awake = true;
      this.seller.eyesShut = 0;
      this.seller.fear = 0.3;
      this.speak("seller", A.sellerWakes, 3.6);
      this.later(3.4, () => this.mode === "aside" && this.speak("me", A.meLie, 3.4, "me"));
    });
    this.touch();
  }

  /** Somebody else looks after her, while the own hands are needed here. */
  private send(id: string, asked = false) {
    const a = this.stage.actors.get(id)!;
    this.her.helper = id;
    this.selected = null;
    if (asked) {
      this.her.breathes = true;
      this.forHer("recovery-position", A.lookedHer, id);
    }
    a.order({ go: [FAINTS.x, FAINTS.z - 0.95], speed: 2.4 }, {
      run: () => {
        a.enter(FAINTS, hold("bowing", 0.3), 0.8);
        this.later(3.2, () => {
          this.speak(id, A.helperBreath, 2.8);
          a.play(hold("padding", 0.8), 0.6);
          this.onHerSide();
          this.later(3, () => a.play(hold("kneeling", 0.3), 0.6));
        });
      },
    });
    this.touch();
  }

  /** He shivers. Somebody gives a jacket, and it lies over him until they come. */
  private coverHim(id: string) {
    const a = this.stage.actors.get(id)!;
    this.errands.set("jacket", id);
    this.selected = null;
    this.act("keep-warm", undefined, id);
    this.log[this.log.length - 1].label = A.coveredHim;
    this.speak(id, A.yesJacket, 2.2);
    a.order({ go: this.at(0.25, 0.85), speed: 2.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("leaning", 0.8), for: 0.9 }, {
      run: () => {
        this.coveredAt = this.clock;
        this.trace(this.body.blood, this.firstPress >= 0, this.kitOn);
        this.later(1.6, () => this.body.awake && this.speak("rogue", A.riderThanks, 2.4));
      },
    }, { move: hold("leaning", 0.4), for: 1.2 }, { go: this.at(0.5, 1.5), speed: 1.2 }, { face: () => [this.frame.x, this.frame.z] }, { move: hold("standOther", 0.3), for: 900 });
    this.touch();
  }

  /* ------------------------------------------------------------------ the frame */

  protected happen(dt: number) {
    const was = this.body.awake;
    this.tire(dt);
    super.happen(dt);
    const s = this.stage, b = this.body;
    this.trace(b.blood, this.firstPress >= 0, this.kitOn);
    if (was && !b.awake) this.faint();
    if (this.calm) this.fallSilent();
    if (b.awake && b.blood < 0.74 && this.talked === 0) {
      this.talked = 1;
      this.call?.happens(CHANGES.pale);
      this.speak("rogue", A.riderCold, 3);
    }
    if (this.late && this.nearlyAt < 0) {
      const r = s.traffic.rides.find((q) => q.dir < 0 && q.lane < 5 && q.x < this.frame.x + 1.8 && q.x > this.frame.x - 3);
      if (r) this.nearly(r.x);
    }
    if (this.atSeller && Math.hypot(s.me.root.x - SELLER.x, s.me.root.z - SELLER.z) > 1.7) this.atSeller = false;
    if (this.mode === "hit") {
      const from = this.spot(WOUND.x - 0.02, 0.9 - this.grip * 0.03, WOUND.z - 0.2);
      s.eyes.seat(from);
    }
  }

  /** What one sees of it: the sleeve, the stones, the cloth and the band, which go with the arm. */
  private trace(blood: number, cloth: boolean, band: boolean) {
    const { loose, crowd } = this.stage, lost = 1 - blood;
    // Enough to see where it comes from and that it goes on; more would be blood for its own sake.
    this.him.stain = Math.min(0.075, 0.03 + lost * 0.25);
    const [x, z] = this.at(WOUND.x + 0.02, WOUND.z - 0.06);
    loose.pool = { x, z, r: Math.min(0.26, 0.04 + lost * 0.9) };
    loose.cover = this.coveredAt >= 0 ? this.jacket.makeRotationY(this.frame.yaw).setPosition(this.frame.x, 0, this.frame.z) : null;
    crowd.matrix(this.him.row, BONE.lowerL, this.arm);
    loose.cloth = cloth ? this.laid.copy(this.arm).multiply(this.m.makeRotationZ(-Math.PI / 4).setPosition(0.485, 1.105, 0)) : null;
    loose.band = band ? this.bound.copy(this.arm).multiply(this.m.makeRotationZ(Math.PI / 4).setPosition(0.178 + Math.SQRT1_2 * 0.33, 1.345 - Math.SQRT1_2 * 0.33, -0.012)) : null;
    if (!loose.band) return;
    // The stick lies on top of the arm and across it, whichever way the arm is turned: there one sees it, and turns it.
    const [across, along, up] = this.axes, at = new THREE.Vector3().setFromMatrixPosition(loose.band);
    along.setFromMatrixColumn(loose.band, 1).normalize();
    up.set(0, 1, 0).addScaledVector(along, -along.y).normalize();
    across.crossVectors(along, up);
    loose.band.makeBasis(across, along, up).setPosition(at);
  }
  private readonly axes = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;

  restage(at: number, vital: number) {
    const { loose } = this.stage;
    const past = (t: number) => t >= 0 && at >= this.fallAt + t;
    this.slide(at - this.crashAt);
    this.stage.visitors.push(this.bike!);
    const fallen = at > this.crashAt + 0.62;
    this.stage.dropped[fallen ? "add" : "delete"](`seller ${this.stage.place.wares.worn}`);
    loose.basketsAt = fallen && this.stage.place.wares.baskets ? this.baskets : [];
    loose.bag = past(this.kitAt) ? this.bag : null;
    this.trace(vital, past(this.firstPress), past(this.bindAt));
    if (!past(this.coveredAt)) loose.cover = null;
    this.hat(past(this.silentAt));
    if (at < this.fallAt) loose.pool = null;
  }

  private faint() {
    this.him.play(hold("hurt", 0), 1.2);
    this.him.fear = 0;
    this.him.eyesShut = 1;
    this.him.mouth = 0.25;
    this.shockAt = this.now - 1.6;
    if (this.mode === "kneel") this.sit(0.8);
    this.speak("cook", W.cookRuns, 2.4, "shout");
    this.touch();
  }

  /* ------------------------------------------------------------ what is possible */

  protected offers(): Option[] {
    if (this.phase === "before" || this.over || this.clock < 1.6) return [];
    const { list, add } = this.sheet();
    if (this.phase === "crew") {
      if (this.body.heart !== "beats") this.crewOffers(add);
      return list;
    }
    const b = this.body;
    const free = this.mode === "free" || this.mode === "going";
    this.replyOffers(add);
    if (free) {
      if (!this.safe) add("look", W.look, () => this.lookAround(() => this.speak("me", A.meTraffic, 3.4, "me")));
      add("go", A.goRider, () => this.approach(), this.before());
      if (!this.sellerAsked && !this.atSeller && this.silentAt < 0) add("go-seller", A.goSeller, () => this.goToSeller(), [SELLER.x, 1.05, SELLER.z]);
      if (this.atSeller && !this.sellerAsked && this.silentAt < 0) add("ask-seller", A.askSeller, () => {
        this.sellerAsked = true;
        this.speak("me", A.meSeller, 2.4, "me");
        this.later(1.8, () => this.speak("seller", A.sellerSays, 5.4));
        this.seller.fear = 0.6;
      }, [SELLER.x, 1.05, SELLER.z]);
    }
    // She has fallen silent. Nothing points at it: only her screams are missing.
    const { her } = this;
    const lies = [FAINTS.x, 0.55, FAINTS.z] as const;
    if (this.silentAt >= 0 && !her.side && !her.helper && (free || this.mode === "kneel" || (this.mode === "hit" && b.tourniquet))) add("go-her", free && Math.hypot(this.stage.me.root.x - FAINTS.x, this.stage.me.root.z - FAINTS.z) < 1.9 ? A.kneelHer : A.goSeller, () => this.goToHer(), lies);
    if (this.mode === "aside") {
      if (!her.asked) add("shake-her", A.shakeHer, () => this.askHer(), lies);
      if (!her.side && her.breathes !== true) add("breath-her", A.breathHer, () => this.lookAtHer(), [FAINTS.x - 0.45, 0.4, FAINTS.z]);
      if (!her.side) add("side-her", A.sideHer, () => this.turnHer(), [FAINTS.x + 0.4, 0.4, FAINTS.z]);
      add("back-to-him", A.backToHim, () => {
        this.stage.me.leave(hold("stand", 0.2), 0.7);
        this.stage.eyes.bend(false);
        this.mode = "free";
        this.withHer = false;
        if (!this.her.side && this.clock > this.silentAt + OVERLOOKED - 6) this.later(6, () => this.overlooked());
        this.approach();
      }, her.side ? this.spot(0, 0.5, 0) : undefined);
    }
    const [wx, wz] = this.at(WOUND.x, WOUND.z);
    const wound = [wx, 0.24, wz] as const;
    if (this.mode === "kneel") {
      if (b.awake) {
        if (!b.tourniquet && !this.presser?.on) add("press", this.firstPress < 0 ? A.press : A.press, () => this.startPress(), wound);
        this.wounded(add, wound);
        add("talk", A.talk, () => this.talk(), this.spot(-0.44, 0.42, 0.02));
      } else {
        if (!b.tourniquet && !this.presser?.on && !this.hands.pushes.length) add("press", A.press, () => this.startPress(), wound);
        this.wounded(add, wound);
        this.bodyOffers(add, "");
      }
    }
    if (this.mode === "hit") {
      this.wounded(add, wound);
      if (b.awake) add("talk", A.talk, () => this.talk());
      add("let-go", A.letGo, () => this.stopPress());
    }
    this.pushOffers(add);
    if (this.mode !== "aside") this.voiceOffers(add, "");
    this.personOffers(add, "");
    return list;
  }

  private wounded(add: Add, at: readonly [number, number, number]) {
    if (this.kit && !this.packed && !this.body.tourniquet && this.mode === "hit") add("more", A.more, () => this.more(), at);
    if (this.kit && !this.body.tourniquet) add("band", A.band, () => this.bindArm(), at);
    if (this.body.tourniquet && !this.timed)
      add("time", A.time, () => {
        this.timed = true;
        this.log.push({ act: "dress-wound", at: this.clock, verdict: "right", why: null, skill: "wound-pressure", label: A.time });
        this.speak("me", fill(A.meTime, { time: this.stage.place.time }), 3.6, "me");
        this.touch();
      }, at);
  }

  private talk() {
    this.act("reassure");
    this.talked = 2;
    this.speak("me", A.meTalk, 2.8, "me");
    this.stage.eyes.attend(this.spot(-0.44, 0.2, 0), 2.4, 0.8);
    this.later(2.4, () => this.body.awake && this.speak("rogue", this.body.blood < 0.74 ? A.riderCold : A.riderThanks, 2.6));
  }

  protected get hasTime() {
    return super.hasTime.filter((id) => id !== "seller" && id !== this.presser?.id && id !== this.her.helper);
  }

  protected get lying() {
    return this.fallAt >= 0 ? [this.frame, { x: (SELLER.x + FAINTS.x) / 2, z: FAINTS.z, yaw: FAINTS.yaw }] : [];
  }

  protected errand(id: string, what: "call" | "aed" | "meet" | "space") {
    super.errand(id, what);
    if (what === "space") this.crowded = false;
  }

  protected personOffers(add: Add, step: string) {
    const id = this.selected;
    if (!id || this.mode === "busy" || id === "seller") return;
    const taken = [...this.errands.values()].includes(id) || this.presser?.id === id || this.pusher?.id === id;
    if (!taken) {
      const at = this.above(id);
      if (!this.stopped && !this.errands.has("traffic")) add("ask-traffic", A.askTraffic, () => this.stopTraffic(id), at, false, id);
      if (!this.kit && !this.errands.has("kit") && !this.fetched) add("ask-kit", A.askKit, () => this.fetchKit(id), at, false, id);
      if (!this.presser && !this.body.tourniquet && this.firstPress >= 0) add("ask-press", A.askPress, () => this.seatPresser(id), at, false, id);
      if (this.silentAt >= 0 && !this.her.side && !this.her.helper) add("ask-side", A.askSide, () => this.send(id, true), at, false, id);
      if (this.body.awake && this.body.blood < 0.93 && this.firstPress >= 0 && !this.errands.has("jacket")) add("ask-jacket", A.askJacket, () => this.coverHim(id), at, false, id);
      if (this.silentAt < 0 && !this.errands.has("seller")) add("ask-stay", A.askSeller2, () => this.stayWithSeller(id), at, false, id);
    }
    if (this.presser?.id !== id) super.personOffers(add, step);
  }

  protected step(): string {
    return "";
  }

  protected guide(): Text | null {
    return null;
  }

  /** They take over the arm, and he goes to the hospital. */
  protected outcome() {
    if (this.body.heart !== "beats") {
      super.outcome();
      return;
    }
    if (this.mode === "hit") this.stopPress(false);
    this.result = this.body.awake ? "held" : "beats";
    this.speak("crew", this.body.tourniquet ? A.crewTakes : A.crewTakes2, 4.4);
    this.later(6.5, () => this.end());
    this.touch();
  }

  protected get greeting() {
    return this.body.awake && !this.body.tourniquet && this.mode === "hit" ? A.crewKeep : super.greeting;
  }

  protected report() {
    const { en, vi } = this.ago, b = this.body, since = en.replace(" ago", ""), time = this.stage.place.time;
    const first = {
      right: { en: `Two people. He has a deep cut on his left forearm, for ${since}. She has hurt her ankle and is awake.`, vi: `Hai người. Anh này bị cắt sâu ở cẳng tay trái, ${vi}. Cô kia đau mắt cá chân, còn tỉnh.` },
      wrong: [
        { en: `Two people. She has a deep cut on her left forearm, for ${since}. He has hurt his ankle and is awake.`, vi: `Hai người. Cô kia bị cắt sâu ở cẳng tay trái, ${vi}. Anh này đau mắt cá chân, còn tỉnh.` },
        { en: `One person. He has a deep cut on his left thigh, for ${since}. Nobody else has been hurt.`, vi: `Một người. Anh này bị cắt sâu ở đùi trái, ${vi}. Không còn ai khác bị thương.` },
      ],
    };
    const [h, m] = time.split(":").map(Number), earlier = `${String(h).padStart(2, "0")}:${String((m + 40) % 60).padStart(2, "0")}`;
    const band = (at: string): Text => ({ en: `Pressure with both hands, then the tourniquet, on since ${at}.`, vi: `Đè bằng hai tay, sau đó cột ga rô lúc ${at}.` });
    const cloth: Text = { en: `Pressure with both hands, then a loose cloth, on since ${time}.`, vi: `Đè bằng hai tay, sau đó quấn khăn lỏng lúc ${time}.` };
    const press = (s: number): Text => ({ en: `Pressure on the wound since ${this.minutes(s)} after the accident.`, vi: `Bắt đầu đè vết thương lúc ${this.minutes(s)} sau tai nạn.` });
    const none: Text = { en: "Nobody has pressed on the wound yet.", vi: "Chưa ai đè vết thương." };
    const done = b.tourniquet
      ? { right: band(time), wrong: [band(earlier), cloth] }
      : this.firstPress >= 0
        ? { right: press(this.firstPress), wrong: [press(this.firstPress + 150), none] }
        : { right: none, wrong: [press(20), band(time)] };
    if (!this.hands.pushes.length) return { first, done };
    const p = this.pushed, and = (a: Text, c: Text): Text => ({ en: `${a.en} ${c.en}`, vi: `${a.vi} ${c.vi}` });
    return { first, done: { right: and(done.right, p.right), wrong: [and(done.right, p.wrong[0]), and(done.wrong[0], p.right)] } };
  }

  account(): Account {
    const held = this.result === "held", weak = this.result === "beats";
    return {
      title: held ? A.held : weak ? A.weak : W.going,
      line: held ? A.heldLine : weak ? A.weakLine : W.goingLine,
      figures: [
        { value: this.firstPress < 0 ? "–" : this.minutes(this.firstPress), label: A.fPress },
        { value: `${Math.round(this.body.blood * 100)}%`, label: A.fBlood },
        { value: String(this.letGo), label: A.fLetGo },
        { value: this.bandAt < 0 ? "–" : this.minutes(this.bandAt), label: A.fBand },
      ],
      most: this.most({ letGo: this.firstPress < 0 ? undefined : this.letGo, bleedsThroughAt: this.throughAt, ...(this.body.heart === "beats" ? {} : { arrestAt: this.downAt - this.fallAt }) }),
      band: A.bandLeft,
      opening: A.crash,
    };
  }
}

/** The bounce after the body has met the ground. */
function flungLow(lying: Stance): Stance {
  const s = stance();
  s.set(lying);
  s[1] = 0.2;
  s[4] += 0.12;
  s[5] = 0.16;
  s[13] = 0.1;
  return s;
}
