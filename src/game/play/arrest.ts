import { SHOUTS } from "@/lessons/rules";
import type { Actor, Task } from "../people/actor";
import { collapse, HITS } from "../people/falls";
import { hold, holdMirrored, through, type Move } from "../people/moves";
import { stance, type Stance } from "../people/rig";
import { Passer } from "./passer";
import { Run } from "./run";
import type { Theatre } from "./theatre";
import type { Account, Level, Option, Text } from "./types";
import { W, WHY } from "./words";

const dist = (a: Actor, x: number, z: number) => Math.hypot(a.root.x - x, a.root.z - z);

/** A father stands at the kerb with his daughter and collapses: his heart has stopped. */
export class Arrest extends Run {
  readonly emergency = "cardiac-arrest";
  private readonly daughter: Actor;
  private arrived = false;
  private passer: Passer | null = null;

  constructor(stage: Theatre, level: Level) {
    super(stage, level, "father");
    const s = stage;
    this.daughter = this.kin = s.actors.get("daughter")!;
    this.him.figure = s.figures.get("man")!;
    const { x, z } = this.frame;
    const walk = (a: Actor, to: [number, number], wait: number, yaw: number, stays: Move) =>
      a.order({ until: () => this.now > wait }, { go: to, speed: 1.12 }, { face: yaw }, { run: () => void (a === this.him && (this.arrived = true)) }, { move: stays, for: 900 });
    // They are nearly there already, and they do not make way for whoever stands in theirs.
    Object.assign(this.him.root, { x: x - 4.4, z: 3.95 });
    Object.assign(this.daughter.root, { x: x - 5.2, z: 3.5 });
    this.him.ignores = this.daughter.ignores = s.me;
    walk(this.him, [x + 0.02, z + 1.09], 0.3, 0, hold("stand", 0.2));
    walk(this.daughter, [x - 0.95, z + 0.95], 0.5, 0.35, hold("standOther", 0.2));
    this.daughter.gaze = { x, y: 1.5, z: z + 1 };
    this.evening();
  }

  /** Whoever passes by, passes by, and those who eat together talk to one another. */
  private evening() {
    const s = this.stage;
    s.actors.get("seller")!.order({ until: () => this.now > 1 }, { go: [11.4, 1.5], speed: 0.85 }, { face: -1.2 }, { move: hold("carrying", 0.3), for: 900 });
    s.actors.get("nurse")!.order({ until: () => this.now > 6 }, { go: [-4.6, 3.6], speed: 0.95 }, { move: hold("reading", 0.2), for: 900 });
    for (const [a, b] of [["eater", "friend"], ["granny", "kid"]]) {
      const [p, q] = [s.actors.get(a)!, s.actors.get(b)!];
      p.gaze = { x: q.root.x, y: 1.0, z: q.root.z };
      q.gaze = { x: p.root.x, y: 1.0, z: p.root.z };
      p.attention = q.attention = 0.6;
    }
  }

  /** It happens as soon as he stands there and the player looks that way, and soon in any case. */
  protected wait() {
    const { x, z } = this.frame;
    if (this.arrived || this.now > 3) this.makeRoom(x, z + 0.4, 1.3);
    if (!this.arrived) return;
    if (this.stood < 0) this.stood = this.now;
    const e = this.stage.eyes;
    const p = e.camera.position;
    const dx = this.him.root.x - p.x, dz = this.him.root.z - p.z;
    const d = Math.hypot(dx, dz);
    const sees = d < 9 && (dx * e.ahead.x + dz * e.ahead.z) / Math.max(0.01, d) > 0.75;
    const t = this.now - this.stood;
    if ((t > 1.2 && sees) || t > 2.4) this.fall();
  }

  private fall() {
    const s = this.stage, him = this.him;
    this.phase = "down";
    this.begun = this.goesDown = true;
    this.fallAt = this.shockAt = this.now;
    this.body.begin({ heart: true });
    him.order();
    him.enter(this.frame, hold("lying"), 0.01);
    const start: Stance = stance();
    start.set(him.pose);
    him.play(through(collapse(start)), 0.01);
    him.gaze = null;
    him.fear = 0.9;
    him.keep = 1;
    him.chest = this.spot(0, 0.2, 0);
    this.downAt = this.now + 2.3;
    him.over = (p, dt) => this.lie(p, dt);
    this.makeRoom(this.frame.x, this.frame.z, 1.5);
    this.summon(this.spot(0.9, 1.1, 0), 1.5);
    this.later(1.2, () => {
      this.paceGoal = 0.34;
      this.summon(this.spot(0.3, 0.35, 0), 1.6);
      s.eyes.zoom = 0.82;
    });
    this.later(1.35, () => (him.eyesShut = 1));
    this.later(HITS[0], () => this.strike(this.at(0.5, 0), false));
    this.later(HITS[1], () => this.strike(this.at(-0.2, 0), true));
    this.later(2.35, () => this.speak("daughter", W.daughterFall, 3.2, "shout"));
    this.later(2.6, () => {
      this.paceGoal = 1;
      s.eyes.zoom = 1;
      him.fear = 0;
      him.mouth = 0.22;
    });
    s.traffic.stare = { x: this.frame.x, share: 0.75 };
    this.later(0.9, () => this.alarm());
    this.later(3.6, () => {
      this.danger = true;
      this.passer = new Passer(s, s.actors.get("rogue")!, 34, 4.12, 6.9, this.frame.x, () => this.nearly());
    });
    this.touch();
  }

  /** Nobody has stopped him: the motorbike tears past the legs of the man on the ground. */
  private nearly() {
    const { x } = this.frame;
    this.danger = false;
    if (this.safe) this.missed("check-safety", WHY.seen, W.stopFirst);
    else this.missed("check-safety", WHY.motorbike);
    this.speak("rogue", W.riderHorn, 2.2, "shout");
    this.stage.eyes.shake(1);
    this.stage.eyes.attend([x - 0.5, 0.9, 4.2], 0.9, 1);
    this.stage.feel.rush = 0.8;
    this.noise?.("rush");
    for (let i = 0; i < 8; i++) this.stage.puff("dust", x + 1.4 - i * 0.35, 0.05, 4.1, 0.25);
    this.jerk = Math.max(this.jerk, 0.5);
    this.later(1.1, () => this.speak("daughter", W.daughterScream, 3, "shout"));
  }

  protected kinRests() {
    return hold("cradling", 0.35);
  }

  /** Everybody around takes it in their own way. */
  private alarm() {
    const s = this.stage;
    const { x, z, yaw } = this.frame;
    const chest = { x, y: 0.35, z };
    const free = [this.at(0.2, 1.95), this.at(-0.9, 1.85), this.at(0.95, 2.2), this.at(-1.9, 1.3), this.at(0.5, 2.85), this.at(-0.4, 2.8), this.at(-1.3, 2.7), this.at(1.5, 2.8)];
    const take = (a: Actor): [number, number] => {
      let best = 0, far = Infinity;
      free.forEach(([fx, fz], i) => {
        // Nobody takes the place between the player and him.
        const d = dist(a, fx, fz) + (this.offView(fx, fz) < 0.7 ? 6 : 0);
        if (d < far) {
          far = d;
          best = i;
        }
      });
      return free.splice(best, 1)[0] ?? [a.root.x, a.root.z];
    };
    const facing = (): readonly [number, number] => [x, z];

    const girl = this.daughter;
    girl.fear = 1;
    girl.gaze = chest;
    const [cx, cz] = this.at(-0.42, 0), [hx, hz] = this.at(-0.46, 0.01);
    girl.order(
      { move: hold("afraid", 1.2), for: 1.2, fade: 0.25 },
      { go: this.at(-0.5, 0.95), speed: 2.6 },
      { run: () => girl.enter({ x: cx, z: cz, yaw: yaw + Math.PI }, holdMirrored("shaking", 1.7), 0.5) },
      { run: () => void (this.shaken = 4) },
      { until: () => this.clock > 8 },
      // Then she takes his head in her hands and stays there.
      { run: () => girl.enter({ x: hx, z: hz, yaw: yaw + Math.PI / 2 }, this.kinRests(), 1.1) },
      { move: this.kinRests(), for: 900, fade: 0.9 },
    );
    this.later(9.4, () => this.phase === "down" && this.speak("daughter", W.daughterPlead, 3.4, "shout"));

    for (const part of s.cast) {
      const a = s.actors.get(part.id)!;
      if (part.waits || a === this.him || a === girl) continue;
      a.gaze = chest;
      a.attention = 1;
      a.cheer = 0;
      const wake = 0.2 + dist(a, x, z) * 0.12 + Math.random() * 0.7;
      this.later(wake, () => (a.fear = part.temper === "films" ? 0.3 : 0.85));
      const after = (seconds: number): Task => ({ until: () => this.clock > wake + seconds });
      const stays: Task = { move: hold("standOther", 0.4), for: 900 };
      switch (part.temper) {
        case "comes":
          a.order(after(0.9), { move: hold("stepping", 0.6), for: 0.7, fade: 0.3 }, { go: take(a), speed: 1.9 }, { face: facing }, { move: hold("leaning", 0.4), for: 5 }, stays);
          if (part.id === "cook") this.later(wake + 2.4, () => this.speak("cook", W.cookRuns, 2.6));
          break;
        case "freezes":
          a.order(after(0.4), { face: facing }, { move: hold("afraid", 0.8, Math.random()), for: 900 });
          break;
        case "films":
          a.order(after(2), { go: take(a), speed: 1.4 }, { face: facing }, { move: hold("filming", 0.3), for: 900 });
          break;
        case "shouts":
          a.order(after(1.4), { go: take(a), speed: part.id === "granny" ? 1.0 : 1.7 }, { face: facing }, { move: hold("shouting", 0.9), for: 4 }, stays);
          break;
        case "helps":
          a.order(after(2), { go: this.at(1.2, 2.9), speed: 1.5 }, { face: facing }, { move: hold("asking", 0.5), for: 900 });
      }
    }
    if (this.level === "easy") return;
    // Frightened people know everything better.
    const by: Record<string, string> = { "take-my-motorbike": "driver", "prick-fingers": "granny", "give-water": "cook", "sit-him-up": "eater", "still-breathing": "friend" };
    ["give-water", "take-my-motorbike", "prick-fingers", "still-breathing"].forEach((id, i) => {
      const shout = SHOUTS.find((q) => q.id === id);
      if (shout) this.later(14 + i * 19, () => this.offerAdvice(by[id], shout));
    });
  }

  protected lives() {
    super.lives();
    if (!this.revived) return;
    if (this.pusher) this.speak(this.pusher.id, W.stopsHere, 3);
    this.later(1.4, () => this.speak("daughter", W.daughterBreath, 4));
    this.daughter.fear = 0.5;
  }

  protected happen(dt: number) {
    super.happen(dt);
    this.passer?.update(dt);
  }

  protected offers(): Option[] {
    if (this.phase === "before" || this.over || this.now - this.fallAt < 3) return [];
    const { list, add } = this.sheet();
    if (this.phase === "crew") {
      this.crewOffers(add);
      return list;
    }
    const step = this.step();
    const free = this.mode === "free" || this.mode === "going";
    if (free) {
      if (this.safe && this.passer?.open) add("stop-it", W.stopIt, () => this.halt(), [Math.min(this.passer.x, 14), 1.35, 4.12], true);
      if (!this.safe) add("look", W.look, () => this.lookAround(() => this.speak("me", this.passer?.open ? W.meMotorbike : W.meGrill, 3, "me")), undefined, step === "look");
      add("go", W.go, () => this.approach(), this.before(), step === "go");
    }
    this.replyOffers(add);
    this.bodyOffers(add, step);
    this.pushOffers(add);
    this.voiceOffers(add, step);
    this.personOffers(add, step);
    return list;
  }

  private halt() {
    this.passer!.stop();
    this.danger = false;
    this.speak("me", W.meStop, 2.4, "me");
    this.later(1.6, () => this.speak("rogue", W.riderSorry, 4));
    this.touch();
  }

  protected report() {
    const { en, vi } = this.ago, late = this.minutesAgo(Math.round(this.clock / 60) + 9);
    return {
      first: {
        right: { en: `A man, about sixty. He collapsed ${en} and did not breathe normally.`, vi: `Bác trai khoảng sáu mươi tuổi, ngã quỵ ${vi}, thở không bình thường.` },
        wrong: [
          { en: `A man, about sixty. He choked on food ${en} and then lost consciousness.`, vi: `Bác trai khoảng sáu mươi tuổi, mắc nghẹn đồ ăn ${vi}, sau đó bất tỉnh.` },
          { en: `A man, about forty. He collapsed ${late.en} and breathed evenly the whole time.`, vi: `Anh khoảng bốn mươi tuổi, ngã quỵ ${late.vi}, từ đó tới giờ vẫn thở đều.` },
        ],
      },
      done: this.pushed,
    };
  }

  account(): Account {
    const good = this.result === "beats";
    return { title: good ? W.beats : W.going, line: good ? W.beatsLine : W.goingLine, figures: this.pushFigures(), most: this.most(), band: W.bandBlood, opening: W.falls };
  }

  protected step(): string {
    if (this.phase !== "down") return "";
    if (this.mode === "free" || this.mode === "going") return !this.safe ? "look" : this.passer?.open ? "halt" : "go";
    if (this.onSide) return "stay";
    if (!this.asked) return "shake";
    if (!this.did("call-ambulance", "send-someone-to-call")) return "call";
    if (!this.seen) return "breath";
    if (this.seen === "breathes" && this.body.heart === "beats") return "side";
    const other = !!this.pusher?.on;
    if (this.aed === "here" && (other || this.bared)) return "machine";
    if (this.aed === "analysing" || this.aed === "shock-advised") return "clear";
    if (this.mode !== "push" && !other) return "push";
    if (this.hands.pushes.length > 20 && !this.errands.has("aed") && this.aed === "none") return "aed";
    if (this.tired > 0.5 && !this.pusher) return "swap";
    return "keep";
  }

  protected guide(): Text | null {
    if (this.phase !== "down" || this.now - this.fallAt < 3 || this.question || this.mode === "busy") return null;
    if (this.call?.wantsPlace && this.phoneNear) return W.gPlace;
    switch (this.step()) {
      case "look": return W.gLook;
      case "halt": return W.gStop;
      case "go": return W.gGo;
      case "shake": return W.gShake;
      case "call": return this.call ? null : W.gHelp;
      case "breath": return this.revived ? W.gAgain : W.gBreath;
      case "side": return W.gSide;
      case "stay": return W.gStay;
      case "push": return this.aed === "here" ? W.gMachine : W.gPush;
      case "aed": return W.gAed;
      case "swap": return W.gSwap;
      case "machine": return W.gMachine;
      case "clear": return W.gClear;
      default: return this.mode !== "push" ? W.gKeep : this.hands.pushes.length < 10 ? (this.stage.fingers ? W.gRhythmTouch : W.gRhythm) : null;
    }
  }
}
