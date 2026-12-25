import type { Actor } from "../people/actor";
import { hold } from "../people/moves";
import type { Theatre } from "./theatre";

/**
 * Somebody who takes the pavement to get past the jam. He sees nobody lying there. Whoever looks around
 * sees his light in time and can stop him.
 */
export class Passer {
  state: "comes" | "brakes" | "stands" | "gone" = "comes";
  private readonly bike;
  private speed = 5.2;
  private passed = false;

  constructor(
    private readonly stage: Theatre,
    private readonly him: Actor,
    from: number,
    private readonly lane: number,
    /** Where he stops when somebody stops him, and where he would ride past the one on the ground. */
    private readonly halt: number,
    private readonly past: number,
    private readonly near: () => void,
  ) {
    this.bike = { x: from, z: lane, y: 0, yaw: -Math.PI / 2, color: "#FFB13D", siren: false };
    stage.visitors.push(this.bike);
    him.visible = true;
    him.play(hold("riding", 0), 0.01);
    this.sit();
  }

  get x() {
    return this.bike.x;
  }

  private sit() {
    Object.assign(this.him.root, { x: this.bike.x, y: this.bike.y, z: this.bike.z, yaw: this.bike.yaw });
  }

  stop() {
    if (this.state === "comes") this.state = "brakes";
  }

  /** True as long as he can still be stopped. */
  get open() {
    return this.state === "comes" && this.bike.x > this.halt + 0.6;
  }

  update(dt: number) {
    if (this.state === "stands" || this.state === "gone") return;
    const b = this.bike;
    if (this.state === "brakes") {
      this.speed = Math.max(0, Math.min(this.speed, (b.x - this.halt) * 2.4));
      if (b.x - this.halt < 0.06) {
        // He puts the motorbike across the pavement and stays: now it is a barrier.
        this.state = "stands";
      }
    } else if (b.x < this.past + 1.2 && !this.passed) {
      this.passed = true;
      this.near();
    }
    b.x -= this.speed * dt;
    // At the last moment he sees the legs and swerves.
    const swerve = this.state === "comes" ? Math.exp(-(((b.x - this.past) / 1.6) ** 2)) * 0.38 : 0;
    b.yaw = -Math.PI / 2 - (this.state === "brakes" ? Math.min(0.5, Math.max(0, 2.5 - (b.x - this.halt)) * 0.2) : swerve * 0.5);
    b.z = this.lane + swerve;
    this.sit();
    if (b.x < -30) {
      this.state = "gone";
      this.him.visible = false;
      this.stage.visitors.splice(this.stage.visitors.indexOf(b), 1);
    }
  }
}
