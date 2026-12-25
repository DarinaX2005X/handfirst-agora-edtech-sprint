/**
 * The ill person, as a handful of numbers that move with time and with everything one does. It is a
 * teaching model: the order of events and what helps are real, the exact numbers are chosen so that
 * minutes feel like minutes. All shares run from 0 to 1.
 */

export type Heart = "beats" | "shivers" | "still";
export type Breath = "calm" | "fast" | "gasping" | "none" | "choking";

/** How the thing in the throat and the wound stand at the beginning. */
export type Trouble = { heart?: boolean; plug?: number; wound?: number };

const toward = (v: number, goal: number, dt: number, seconds: number) => v + (goal - v) * (1 - Math.exp(-dt / seconds));
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** What good compressions can move, as a share of what a beating heart moves. */
const BY_HAND = 0.35;

export class Body {
  heart: Heart = "beats";
  /** How strongly the heart shivers. A shock needs something to stop; without blood it dies away. */
  shiver = 0;
  /** How well a heart that beats again does its work. */
  strength = 1;
  /** What blocks the throat: 1 stuck fast, 0 gone. */
  plug = 0;
  /** Blood in the vessels. */
  blood = 1;
  /** Blood lost in a second while nobody presses. */
  wound = 0;
  /** How well somebody presses on the wound at this moment. */
  pressed = 0;
  /** The share of the bleeding that hands can stop at all. A deep wound comes through any cloth. */
  holds = 0.93;
  tourniquet = false;
  /** Seconds of firm pressure without letting go. */
  held = 0;

  /** Blood moved by the hands. */
  byHand = 0;
  /** Pressure in the vessels of the heart: it takes many pushes to build and is lost in seconds. */
  pressure = 0;
  /** Oxygen in the lungs and in the blood. */
  air = 1;
  /** Oxygen that reaches the brain now. */
  brain = 1;
  /** What the brain still has before it is harmed for good. */
  reserve = 1;
  awake = true;
  /** Seconds since the heart stopped, and since the person stopped answering. */
  stopped = 0;
  out = 0;
  time = 0;
  /** Everything a shock or a blow leaves to chance comes from here, so that a run can be repeated. */
  private dice: number;

  constructor(seed = 1) {
    this.dice = (seed * 48271) % 2147483647 || 1;
  }

  private chance() {
    this.dice = (this.dice * 48271) % 2147483647;
    return this.dice / 2147483647;
  }

  begin(t: Trouble) {
    if (t.heart) this.arrest();
    if (t.plug) this.plug = t.plug;
    if (t.wound) this.wound = t.wound;
  }

  arrest(shivering = true) {
    this.heart = shivering ? "shivers" : "still";
    this.shiver = shivering ? 1 : 0;
    this.stopped = 0;
  }

  /** Blood that moves now, by the heart or by hand. */
  get flow() {
    const full = clamp((this.blood - 0.42) / 0.3);
    return Math.max(this.heart === "beats" ? this.strength * full : 0, this.byHand * full);
  }

  get breath(): Breath {
    if (this.heart !== "beats") {
      // For the first minutes the body still gasps now and then. It is not breathing.
      return this.reserve > 0.72 || (this.pressure > 0.6 && this.reserve > 0.4) ? "gasping" : "none";
    }
    if (this.plug > 0.35) return this.awake ? "choking" : "none";
    if (this.blood < 0.78 || this.air < 0.85) return "fast";
    return "calm";
  }

  /** One push on the chest. `depth` 1 is five to six centimetres, `up` is how far the chest came back. */
  push(depth: number, up: number, gap: number) {
    const deep = depth > 1.25 ? 0.85 : clamp((depth - 0.25) / 0.6);
    const pace = 60 / clamp(gap, 0.2, 4);
    // Faster than 120 a minute the heart has no time to fill.
    const speed = pace < 100 ? clamp(pace / 100) ** 1.2 : pace <= 124 ? 1 : clamp(1 - (pace - 124) / 90, 0.35);
    const good = deep * (0.45 + 0.55 * clamp(up)) * speed;
    this.byHand = Math.min(BY_HAND, this.byHand + good * BY_HAND * 0.42);
    if (this.plug > 0) this.loosen(0.035 * deep);
    return good;
  }

  /** A blow on the back or a thrust into the belly. `force` 1 is a firm one. */
  loosen(by: number) {
    if (this.plug <= 0) return false;
    this.plug -= by * (0.55 + 0.9 * this.chance());
    if (this.plug < 0.3) {
      this.plug = 0;
      return true;
    }
    return false;
  }

  /** The shock of a defibrillator. It stops the shivering, and then the heart may find its beat. */
  shock(): "none" | "failed" | "worked" {
    if (this.heart !== "shivers") return "none";
    const ready = this.shiver * 0.7 + this.pressure * 0.5;
    if (ready + this.chance() * 0.1 > 0.72) {
      this.heart = "beats";
      this.strength = 0.45;
      return "worked";
    }
    this.shiver *= 0.92;
    return "failed";
  }

  step(dt: number) {
    this.time += dt;
    this.byHand = toward(this.byHand, 0, dt, 1.1);
    this.pressure = this.byHand > 0.2 ? toward(this.pressure, clamp(this.byHand / 0.3), dt, 11) : toward(this.pressure, 0, dt, 5.5);

    if (this.wound > 0) {
      const leak = this.tourniquet ? 0.02 : 1 - this.holds * clamp(this.pressed);
      this.blood = clamp(this.blood - this.wound * leak * (0.35 + 0.65 * clamp(this.flow * 1.4)) * dt);
      this.held = this.pressed > 0.6 ? this.held + dt : 0;
    }
    if (this.heart === "beats") this.strength = toward(this.strength, 1, dt, 40);
    else {
      this.stopped += dt;
      if (this.heart === "shivers") {
        this.shiver -= (dt / 560) * (1 - 0.72 * this.pressure);
        if (this.shiver < 0.12) this.heart = "still";
      }
    }

    const open = 1 - clamp(this.plug * 1.6);
    const draws = this.heart === "beats" && this.brain > 0.12;
    if (draws && open > 0.4) this.air = toward(this.air, 1, dt, 5);
    else this.air = clamp(this.air - dt * (this.flow > 0.5 ? 1 / 105 : 1 / 520));

    this.brain = toward(this.brain, this.flow * clamp(this.air * 1.25), dt, this.flow > this.brain ? 7 : 6);
    if (this.brain < 0.5) this.reserve = clamp(this.reserve - (dt / 480) * (1 - clamp(this.brain / 0.36) * 0.86));

    if (this.awake && this.brain < 0.5) this.awake = false;
    // Waking up needs a heart of one's own, some time, and a brain that has not been without blood too long.
    if (!this.awake) {
      this.out += dt;
      if (this.heart === "beats" && this.brain > 0.8 && this.reserve > 0.55 && this.strength > 0.72) this.awake = true;
    }
    // A heart without oxygen or without blood stops as well, and then it does not shiver.
    if (this.heart === "beats" && ((this.air < 0.16 && this.brain < 0.2) || this.blood < 0.46)) this.arrest(false);
  }

  /** How grey the skin is. */
  get pale() {
    return clamp(1 - this.flow * 1.15 * clamp(this.air * 1.1) - (this.byHand > 0 ? this.pressure * 0.3 : 0));
  }
}
