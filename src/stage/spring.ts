/** A value that follows a goal with weight. */
export class Spring {
  value = 0;
  speed = 0;
  constructor(
    private readonly stiff = 900,
    private readonly damp = 46,
  ) {}

  step(goal: number, dt: number) {
    // Two half steps keep it calm when a frame comes late.
    for (let i = 0; i < 2; i++) {
      this.speed += ((goal - this.value) * this.stiff - this.speed * this.damp) * (dt / 2);
      this.value += this.speed * (dt / 2);
    }
    return this.value;
  }

  get resting() {
    return Math.abs(this.speed) < 0.01 && Math.abs(this.value) < 0.004;
  }
}

/** One push at a steady rate: down quickly, up a little slower, a short rest. 0 to 1 in time and in depth. */
export const stroke = (u: number) =>
  u < 0.42 ? Math.sin((u / 0.42) * (Math.PI / 2)) ** 2 : u < 0.92 ? Math.cos(((u - 0.42) / 0.5) * (Math.PI / 2)) ** 2 : 0;
