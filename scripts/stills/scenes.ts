import { type Palette } from "@/stage/material";
import { LOOKS } from "@/stage/people";
import type { Pose } from "@/stage/pose";
import { cushion } from "@/stage/props";
import { inHand } from "@/stage/scenes/held";
import { BYSTANDERS, pressing } from "@/stage/scenes/poses";
import { Actor, type LessonScene, Room, type View } from "@/stage/scenes/room";

/** Two small scenes that no lesson has: somebody who calls, and two people at one cushion. */
const FATHER: Palette = { ...LOOKS.minh, top: ["#FFB13D", "#C9562C"], trim: ["#FFD27A", "#D9893F"], trousers: ["#4B2A46", "#22101F"] };
const FRIEND: Palette = { ...LOOKS.lan, top: ["#3FA9E0", "#1E5A9A"], trim: ["#8FD0F2", "#3F7FB5"], trousers: ["#3C5F8A", "#1E2F55"] };
const FAR: Record<string, View> = { call: { from: [0, 1.4, 3], at: [0, 1.2, 0], fov: 26 }, together: { from: [0, 1, 3], at: [0, 0.5, 0], fov: 26 } };

export class Caller extends Room implements LessonScene {
  private who!: Actor;
  constructor() {
    super(FAR, "call");
  }
  async load() {
    const nam = await this.join("nam", FATHER);
    inHand(nam, "handR", this.lamp.light);
    this.who = new Actor(nam, BYSTANDERS.calling(0.6));
  }
  protected set() {}
  states() {
    return [];
  }
  tick(dt: number) {
    this.who.tick(dt);
    this.look(dt);
  }
}

/** She counts and is ready to take over. */
const ready: Pose = {
  hips: [0, 0.42, -0.05],
  turn: [0, 0.24, 0],
  spine: [0, 0.14, 0],
  chest: [0, 0.1, 0],
  neck: [0, 0.02, 0],
  head: [0, 0.06, 0],
  shoulders: [0.03, 0.03],
  handL: { at: [0.15, 0.34, 0.24], fingers: [-0.1, -0.5, 0.85], palm: [0, -0.9, -0.5], elbow: [1, 0, -0.4], bend: [0.3, 0.3, 0.36, 0.42, 0.48] },
  handR: { at: [-0.15, 0.34, 0.24], fingers: [0.1, -0.5, 0.85], palm: [0, -0.9, -0.5], elbow: [-1, 0, -0.4], bend: [0.3, 0.3, 0.36, 0.42, 0.48] },
  footL: { at: [0.14, 0.09, -0.39], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.16, -0.2, 1] },
  footR: { at: [-0.14, 0.09, -0.39], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.16, -0.2, 1] },
};

export class Together extends Room implements LessonScene {
  private people: Actor[] = [];
  constructor() {
    super(FAR, "together");
    this.put(cushion(this.lamp.light), 0, 0.075, 0);
  }
  async load() {
    const [lan, mai] = await Promise.all([this.join("lan", LOOKS.lan), this.join("mai", FRIEND)]);
    mai.mesh.position.set(0.86, 0, 0.12);
    mai.mesh.rotation.y = -1.25;
    this.people = [new Actor(lan, pressing(0.5, 0.136)), new Actor(mai, ready)];
  }
  protected set() {}
  states() {
    return [];
  }
  tick(dt: number) {
    for (const p of this.people) p.tick(dt);
    this.look(dt);
  }
}
