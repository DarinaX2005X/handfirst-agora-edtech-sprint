import type { Run, Scenery } from "./run";

/** The run seen again from above the street, as often as one likes and from any moment. */
export class LookBack {
  at: number;
  playing = true;
  readonly from: number;
  readonly to: number;
  private angle = 0.5;
  private goal = 0.35;
  private turn = 0;
  private started = 0;
  private readonly driver = { x: 0, z: 5.3, y: -0.14, yaw: Math.PI / 2, color: "#1F8F7A", siren: false };
  private readonly ambulance = { x: 0, z: 5.5, y: -0.14, yaw: -Math.PI / 2, color: "#F2F6FF", siren: true };

  constructor(readonly run: Run) {
    const f = run.stage.film;
    this.from = f.times[0];
    this.to = f.times[Math.max(0, f.length - 1)];
    this.at = Math.max(this.from, run.fallAt + 0.9);
    run.stage.outside = true;
    Object.assign(run.stage.feel, { narrow: 0, rush: 0, blur: 0, swim: 0, pulse: 0, flash: 0, dark: 0 });
    run.stage.air.uniforms.drain.value = 0;
    run.stage.phoneInHand = false;
  }

  seek(at: number) {
    this.at = Math.min(this.to, Math.max(this.from, at));
    // From another side every time, so that one sees that the moment has changed.
    this.turn++;
    this.goal = [0.35, -0.55, 0.75, -0.15][this.turn % 4];
  }

  play(on = !this.playing) {
    if (on && this.at >= this.to) this.at = this.from;
    this.playing = on;
  }

  /** Straight to a moment, without a new side: for a hand that draws along the line of time. */
  move(at: number) {
    this.at = Math.min(this.to, Math.max(this.from, at));
  }

  update(dt: number) {
    const { stage, hands } = this.run;
    const before = this.at;
    if (this.playing) this.at = Math.min(this.to, this.at + dt * 1.6);
    if (this.at >= this.to) this.playing = false;
    const film = stage.film;
    const picture = film.find(this.at);
    film.show(picture);

    let now: Scenery = this.run.changes[0];
    for (const c of this.run.changes) if (c.at <= this.at) now = c;
    stage.aed = now.aed;
    stage.padsOn = now.pads;
    stage.phoneAt = now.phone;
    const him = this.run.him;
    him.figure = now.figure;
    him.dent = film.now[2] * 0.055;
    him.keep = 0;
    stage.visitors.length = 0;
    if (!Number.isNaN(film.now[0])) stage.visitors.push(Object.assign(this.ambulance, { x: film.now[0] }));
    if (!Number.isNaN(film.now[1])) stage.visitors.push(Object.assign(this.driver, { x: film.now[1] }));
    this.run.restage(this.at, film.flow[Math.floor(picture)]);
    if (this.at > before) for (const p of hands.pushes) if (p.at > before && p.at <= this.at) stage.wave(him.chest[0], him.chest[2], 0.7);

    // The eyes rise from where the player knelt.
    this.started = Math.min(1, this.started + dt / 2.6);
    const up = this.started * this.started * (3 - 2 * this.started);
    this.angle += (this.goal - this.angle) * (1 - Math.exp(-dt * 1.3));
    const a = this.angle + Math.sin(stage.time * 0.12) * 0.12;
    const r = 2.6 + 1.7 * up, h = 1.9 + 1.5 * up;
    const cam = stage.eyes.camera;
    const [x, , z] = him.chest;
    cam.position.set(x + Math.sin(a) * r, h, z + Math.cos(a) * r);
    // He lies a little above the middle, where nothing covers him.
    const low = (stage.wide ? -0.55 : -1.5) + Math.max(0, him.pose[1] - 0.2) * 0.9;
    stage.eyes.ahead.set(x - cam.position.x, low - h, z - 0.1 - cam.position.z).normalize();
    cam.lookAt(x, low, z - 0.1);
    cam.fov = stage.wide ? 50 : 62;
    stage.centre.set(x, 0.6, z);
    stage.frame(dt);
  }
}
