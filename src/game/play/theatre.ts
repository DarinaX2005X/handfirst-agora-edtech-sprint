import * as THREE from "three";
import { Air } from "../engine/air";
import { Field } from "../engine/field";
import { Glows, rainfall } from "../engine/glows";
import { groundOf } from "../engine/ground";
import { LAYER } from "../engine/layers";
import { Mason } from "../engine/mason";
import { feel, Picture } from "../engine/picture";
import { sky } from "../engine/sky";
import { WorldPaint, type Herd } from "../engine/world";
import { Actor } from "../people/actor";
import { Crowd } from "../people/crowd";
import { FIGURES, loadFigure, type Figure, type FigureName } from "../people/figures";
import { ME } from "../people/look";
import { hold } from "../people/moves";
import { ends } from "../people/poses";
import { Ways } from "../people/ways";
import { Wardrobe, type Worn } from "../people/worn";
import { SECOND, type Place } from "../places/place";
import { SIGNS } from "../places/signs";
import type { Part } from "../places/saigon.cast";
import { defibrillator, OWN } from "../places/things";
import { Traffic, Tram } from "../places/traffic";
import { tram } from "../places/rua.things";
import { Eyes } from "./eyes";
import { Film } from "./film";
import { Loose } from "./loose";

const FONTS = [
  ["800 60px 'Phudu Variable'", "Nhà thuốc Cơm tấm Sườn Farmácia"],
  ["700 60px 'Signika Variable'", "NGUYỄN TRÃI 86"],
  ["600 20px 'Signika Variable'", "Ép tim Người đàn ông"],
] as const;

/** Lets the browser breathe between two heavy pieces of work, so that the loading screen keeps moving. */
/** The empty street: its air, its colours and the scene in which everything is put. */
function settingOf(place: Place) {
  const air = new Air(place.mood);
  return { scene: new THREE.Scene(), air, paint: new WorldPaint(air) };
}

/** What the opening has reached, for the tools of the browser. */
const mark = (what: string) => performance.mark(`game: ${what}`);
const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

type Puff = { x: number; y: number; z: number; age: number; life: number; size: number; vx: number; vy: number; vz: number; seed: number; kind: "smoke" | "dust" };

/** The people belong to every place, and so does the picture into which all of them are drawn. */
const figures = new Map<FigureName, Figure>();
let picture: Picture | null = null;

/** The place with all its people, built once. A run only moves what stands here. */
export class Theatre {
  readonly scene: THREE.Scene;
  readonly air: Air;
  readonly field: Field;
  readonly paint: WorldPaint;
  readonly crowd: Crowd;
  readonly wardrobe: Wardrobe;
  readonly traffic: Traffic;
  readonly glows: Glows;
  readonly rain: THREE.Mesh;
  readonly ways: Ways;
  readonly eyes = new Eyes();
  readonly actors = new Map<string, Actor>();
  readonly everyone: Actor[] = [];
  /** The people of the place and the player among them. */
  readonly all: Actor[];
  readonly tram: Tram | null = null;
  readonly film: Film;
  readonly cast: Part[];
  /** The scene is looked at from outside, so the player is a whole person in it. */
  outside = false;
  readonly me: Actor;
  /** My own shadow and my reflection need a head, which my own eyes must not see. */
  private readonly shell: Figure;
  private readonly riders: Actor[] = [];
  private readonly machine: Herd;
  private readonly pads: Herd;
  readonly feel = feel();
  readonly centre = new THREE.Vector3(3, 0.6, 2.6);
  time = 0;
  private readonly puffs: Puff[] = [];
  private smoke = 0;
  /** Where the defibrillator stands, if it is here. */
  aed: { x: number; z: number; yaw: number; y?: number } | null = null;
  /** Pads on the chest of the patient, in the frame of the breast bone. */
  padsOn: THREE.Matrix4[] = [];
  /** What somebody has coughed up. */
  crumb: readonly [number, number, number] | null = null;
  private readonly crumbs: Herd;
  readonly loose: Loose;
  /** How hard it rains, 0 to 1; the picture follows slowly. */
  rainGoal = 0;
  /** Whoever no longer carries what they came with. */
  readonly dropped = new Set<string>();
  /** Hats and bags that lie about on their own. */
  readonly lying: { what: Worn; at: THREE.Matrix4 }[] = [];
  phoneAt: THREE.Matrix4 | null = null;
  /** The motorbike of the ambulance, and that of the driver when he is on the way. */
  readonly visitors: { x: number; z: number; y: number; yaw: number; roll?: number; color: string; siren: boolean }[] = [];
  driverGone = false;
  wide = true;

  static async open(place: Place, progress: (share: number) => void) {
    let done = 0;
    const all = FIGURES.length + FONTS.length;
    const count = <T,>(p: Promise<T>) => p.then((v) => (progress((++done / all) * 0.5), v));
    const people = Promise.all(FIGURES.map((n) => count(figures.has(n) ? Promise.resolve(figures.get(n)!) : loadFigure(n)).then((f) => figures.set(n, f))));
    // The street needs only its fonts. It is built while the people are still on their way.
    await Promise.all(FONTS.map(([f, t]) => count(document.fonts.load(f, t))));
    // All places share one picture and the same people.
    picture ??= new Picture();
    const setting = settingOf(place);
    await breathe();
    place.build(setting.scene, setting.paint, setting.air);
    // The card works on its programs beside everything else.
    const programs = picture.prepare(setting.scene);
    mark("street");
    await people;
    mark("people");
    await breathe();
    const t = new Theatre(picture, place, figures, setting);
    for (const n of FIGURES) t.crowd.prepare(n);
    progress(0.62);
    await breathe();
    await Promise.all([programs, picture.prepare(t.scene)]);
    mark("programs");
    progress(0.74);
    t.field.prepare(picture.renderer);
    return t;
  }

  private constructor(
    readonly picture: Picture,
    readonly place: Place,
    readonly figures: Map<FigureName, Figure>,
    setting = settingOf(place),
  ) {
    this.cast = place.cast;
    this.scene = setting.scene;
    this.air = setting.air;
    this.paint = setting.paint;
    this.field = new Field(this.air, place.lit, place.lamps);
    this.crowd = new Crowd(this.air, figures);
    this.scene.add(sky(this.air), groundOf(this.air, place.floors, place.paving, place.marks, picture.mirror), this.crowd.group);
    this.wardrobe = new Wardrobe(this.scene, this.paint);
    this.traffic = new Traffic(this.scene, this.paint, place.riders.length, { near: 4.75, far: 12.65, y: -0.14, from: -44, to: 44, oneWay: place.tram !== null });
    if (place.tram !== null) this.tram = new Tram(this.scene, this.paint, tram, place.tram, -0.14);
    this.glows = new Glows(this.air);
    this.rain = rainfall(this.air);
    this.rain.visible = false;
    this.scene.add(this.glows.mesh, this.rain);
    this.ways = new Ways(place.walk, place.solid);
    const box = new Mason(512);
    defibrillator(box);
    this.machine = this.paint.herd(this.scene, box, 2, { shadow: true, mirror: true });
    const pad = new Mason(256);
    pad.use({ color: "#FFF6F0" });
    pad.box(0, 0, 0, 0.115, 0.005, 0.085, 0.002);
    pad.use({ color: "#9FF0D6" });
    pad.box(0, 0.004, 0, 0.09, 0.003, 0.06, 0.001);
    pad.use({ color: OWN });
    pad.tube([[0.05, 0.004, 0], [0.12, 0.02, 0.05], [0.2, 0.0, 0.16]], 0.003, 5);
    this.pads = this.paint.herd(this.scene, pad, 4);

    const bite = new Mason(128);
    bite.use({ color: place.bite });
    bite.box(0, -0.008, 0, 0.026, 0.016, 0.034, 0.006);
    this.crumbs = this.paint.herd(this.scene, bite, 1);

    this.loose = new Loose(this.scene, this.paint);

    this.shell = figures.get("bun")!;
    this.me = new Actor(this.crowd, figures.get("me")!, ME, { x: 5.7, z: 2.95, yaw: -Math.PI / 2 }, { rest: hold("stand", 0.2) });
    this.me.attention = 0;
    this.me.brisk = true;
    for (const p of this.cast) this.put(p);
    for (const r of place.riders) {
      const a = new Actor(this.crowd, figures.get(r.figure)!, r.look, { x: 0, z: 0, yaw: 0, size: r.size }, { rest: hold("riding", 0) });
      a.pose.set(ends("riding")[0]);
      this.riders.push(a);
    }
    this.all = [...this.everyone, this.me];
    this.film = new Film(this.all);
  }

  private put(p: Part) {
    const a = new Actor(this.crowd, this.figures.get(p.figure)!, p.look, p.at, { rest: p.rest?.(), loop: p.loop });
    a.visible = !p.waits;
    a.cheer = p.cheer ?? 0.2;
    this.actors.set(p.id, a);
    this.everyone.push(a);
  }

  /** Everybody back to where the evening began. */
  reset() {
    this.ways.lay([]);
    this.addresses = false;
    for (const p of this.cast) this.actors.get(p.id)!.figure = this.figures.get(p.figure)!;
    for (const p of this.cast) this.actors.get(p.id)!.reset(p.at, p.rest?.(), p.cheer ?? 0.2, !p.waits);
    this.me.reset({ x: 5.7, z: 2.95, yaw: -Math.PI / 2 }, hold("stand", 0.2), 0, true);
    this.puffs.length = 0;
    this.outside = false;
    this.aed = null;
    this.padsOn = [];
    this.phoneAt = null;
    this.aedGone = false;
    this.crumb = null;
    this.loose.reset();
    this.dropped.clear();
    this.lying.length = 0;
    this.rainGoal = 0;
    this.traffic.halt = null;
    this.visitors.length = 0;
    this.driverGone = false;
    this.traffic.stare = null;
    Object.assign(this.feel, feel());
    this.air.uniforms.drain.value = 0;
    this.air.uniforms.rain.value = 0;
    for (const r of this.air.uniforms.rings.value) r.set(0, 0, 99, 0);
    this.eyes.home();
  }

  puff(kind: "smoke" | "dust", x: number, y: number, z: number, size = 0.3) {
    if (this.puffs.length > 60) return;
    const a = Math.random() * 6.28;
    this.puffs.push(
      kind === "smoke"
        ? { kind, x: x + (Math.random() - 0.5) * 0.7, y, z: z + (Math.random() - 0.5) * 0.2, age: 0, life: 3.4 + Math.random() * 1.6, size, vx: 0.12 + Math.random() * 0.1, vy: 0.55 + Math.random() * 0.25, vz: 0.06, seed: Math.random() }
        : { kind, x, y, z, age: 0, life: 1.1 + Math.random() * 0.7, size, vx: Math.cos(a) * 0.9, vy: 0.25 + Math.random() * 0.3, vz: Math.sin(a) * 0.9, seed: Math.random() },
    );
  }

  private ring = 0;
  /** A push runs over the tiles as a wave of light. */
  wave(x: number, z: number, strength: number) {
    const r = this.air.uniforms.rings.value;
    r[this.ring++ % r.length].set(x, z, 0, strength);
  }

  private readonly v = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly lean = new THREE.Euler();
  private readonly tones = {
    lamp: new THREE.Color("#FFD79A"), warm: new THREE.Color("#FFB45E"), mint: new THREE.Color("#7DFFE0"), smoke: new THREE.Color("#C9B6C9"), dust: new THREE.Color("#C8A79A"), red: new THREE.Color("#FF2A3C"), blue: new THREE.Color("#3C7BFF"), head: new THREE.Color("#FFE9BE"),
  };

  /** Lets time pass without drawing: for a machine that is too slow for all pictures. */
  pass(dt: number) {
    this.time += dt;
    for (const r of this.air.uniforms.rings.value) r.z += dt;
    this.loose.update(dt);
    this.traffic.update(dt);
    this.tram?.update(dt, this.traffic.stare);
    for (const a of this.everyone) a.write(this.crowd);
    this.me.write(this.crowd);
  }

  /** Moves everything that lives by itself and draws one picture. `dt` is already slowed when time is slow. */
  frame(dt: number) {
    this.time += dt;
    const { field, crowd, glows, eyes, tones, place } = this;
    this.air.uniforms.time.value = this.time;
    for (const r of this.air.uniforms.rings.value) r.z += dt;
    const rain = this.air.uniforms.rain;
    rain.value += (this.rainGoal - rain.value) * (1 - Math.exp(-dt / 2.5));
    this.rain.visible = rain.value > 0.01;
    this.loose.update(dt);
    this.loose.draw();
    const cam = eyes.camera;
    const p = cam.position;

    field.begin();
    glows.begin();
    crowd.begin();
    this.wardrobe.begin();
    this.traffic.update(dt);
    this.tram?.update(dt, this.traffic.stare);
    this.tram?.draw();

    for (const a of this.everyone) a.write(crowd);
    for (const a of this.everyone) a.show(crowd, p, eyes.ahead, this.centre, this.light);
    this.me.write(crowd);
    if (this.outside) crowd.show(this.me.row, this.shell, 1, LAYER.eye);
    else crowd.show(this.me.row, this.me.figure, 0, LAYER.eye);
    crowd.show(this.me.row, this.shell, 2, LAYER.shadow);
    crowd.show(this.me.row, this.shell, 2, LAYER.mirror);
    this.traffic.rides.forEach((r, i) => {
      const a = this.riders[i];
      if (!a) return;
      Object.assign(a.root, { x: r.x, y: r.y, z: r.z, yaw: r.yaw });
      a.write(crowd);
      if (this.light > 1 && Math.abs(r.x - p.x) > 14) return;
      a.show(crowd, p, eyes.ahead, this.centre, this.light);
      this.wardrobe.wear(crowd, a, "helmet", place.riders[i].helmet);
    });
    crowd.end();

    for (const part of this.cast) for (const w of part.worn ?? []) if (this.wears(part.id, w.what)) this.wardrobe.wear(crowd, this.actors.get(part.id)!, w.what, w.color);
    if (this.phoneInHand) this.wardrobe.wear(crowd, this.me, "phone");
    if (this.phoneAt) this.wardrobe.lay("phone", this.phoneAt);
    for (const l of this.lying) this.wardrobe.lay(l.what, l.at);
    this.wardrobe.end();

    this.traffic.draw(field, place.day, (herd) => {
      for (const v of this.visitors) {
        herd.add(this.m.makeRotationFromEuler(this.lean.set(0, v.yaw, v.roll ?? 0, "YXZ")).setPosition(v.x, v.y, v.z), v.color);
        if (v.siren) {
          const beat = (this.time * 2.6) % 1;
          const c = beat < 0.5 ? tones.red : tones.blue;
          const s = Math.abs(Math.sin(this.time * 2.6 * Math.PI * 2));
          // In the sun one sees the lamp turn, but it does not colour the street.
          field.shine(v.x, 1.3, v.z, c, (place.day ? 0.45 : 2.6) * s, place.day ? 1.6 : 3.4);
          glows.add("halo", v.x, 1.3, v.z, 1.1, c, (place.day ? 0.9 : 1.6) * s);
        }
        if (!place.day) field.shine(v.x + Math.sin(v.yaw) * 0.5, 0.75, v.z + Math.cos(v.yaw) * 0.5, tones.head, 1.4, 1.7, Math.sin(v.yaw), Math.cos(v.yaw), 0.55);
      }
    });

    this.machine.begin();
    this.pads.begin();
    if (this.aed) {
      this.machine.add(this.m.makeRotationY(this.aed.yaw).setPosition(this.aed.x, this.aed.y ?? 0, this.aed.z));
      field.shine(this.aed.x, 0.4, this.aed.z, tones.mint, 0.35, 0.5);
    }
    // As long as nobody has needed it, it hangs upright behind its door.
    const wall = place.aed;
    if (wall && !this.aedGone) this.machine.add(this.m.makeRotationX(Math.PI / 2).setPosition(wall.x, wall.y, wall.z));
    for (const m of this.padsOn) this.pads.add(m, "#8A93B4");
    this.machine.end();
    this.pads.end();
    this.crumbs.begin();
    if (this.crumb) this.crumbs.add(this.m.makeRotationY(this.time * 9).setPosition(...this.crumb));
    this.crumbs.end();

    // A plate that somebody looks for.
    if (this.lit) {
      const [lx, ly, lz] = this.lit, beat = 0.75 + 0.25 * Math.sin(this.time * 4.2);
      field.shine(lx, ly, lz + 0.9, tones.head, 1.9 * beat, 1.1);
      glows.add("halo", lx, ly, lz + 0.12, 0.75, tones.lamp, 0.55 * beat);
    }

    // Lamps shine into the damp air.
    for (const l of this.place.lamps) {
      if (l.at[1] < 5) continue;
      glows.add("halo", l.at[0], l.at[1], l.at[2], 1.5, tones.lamp, 0.8);
      glows.add("cone", l.at[0], l.at[1] - 3.1, l.at[2], 3.2, tones.lamp, 0.13, 0, 0.62);
    }
    for (const r of this.traffic.rides) {
      const hx = r.x + Math.sin(r.yaw) * 0.55, hz = r.z + Math.cos(r.yaw) * 0.55;
      const facing = (p.x - r.x) * Math.sin(r.yaw) + (p.z - r.z) * Math.cos(r.yaw);
      if (place.day) continue;
      if (facing > 0) glows.add("halo", hx, 0.73, hz, 0.55, tones.head, 0.9 * Math.min(1, facing / 6));
      else glows.add("halo", r.x - Math.sin(r.yaw) * 0.9, 0.57, r.z - Math.cos(r.yaw) * 0.9, 0.24, tones.red, 0.7);
    }
    this.smoke -= dt;
    if (this.smoke < 0 && place.smokes) {
      this.smoke = 0.3;
      this.puff("smoke", ...place.smokes, 0.22);
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const q = this.puffs[i];
      q.age += dt;
      if (q.age > q.life) {
        this.puffs.splice(i, 1);
        continue;
      }
      const u = q.age / q.life;
      const slow = q.kind === "dust" ? Math.exp(-q.age * 2.6) : 1;
      q.x += q.vx * slow * dt;
      q.y += q.vy * slow * dt;
      q.z += q.vz * slow * dt;
      glows.add(q.kind, q.x, q.y, q.z, q.size * (1 + u * (q.kind === "dust" ? 1.8 : 3.4)), q.kind === "dust" ? tones.dust : tones.smoke, Math.sin(Math.min(1, u * 4) * 1.57) * (1 - u) * (q.kind === "dust" ? 0.5 : 0.26), q.seed * 6 + u * 0.7, 1, q.seed);
    }
    glows.end();
    cam.aspect = this.picture.width / Math.max(1, this.picture.height);
    cam.updateProjectionMatrix();
    this.picture.render({ scene: this.scene, camera: cam, air: this.air, field, centre: this.centre, dry: this.light > 0 || (place.paving.wet === 0 && rain.value < 0.01), light: this.light }, this.feel, this.time);
  }

  phoneInHand = false;
  /** Somebody has taken the defibrillator out of its cabinet. */
  aedGone = false;
  /** A plate in the street that gets a light. */
  lit: readonly [number, number, number] | null = null;
  /** Whether the plate of the street round the corner hangs in sight as well. */
  set secondPlate(on: boolean) {
    const plate = this.scene.getObjectByName(SECOND);
    if (plate) plate.visible = on;
  }

  /** Whether the boards and doors tell the address. On the entrance they do not: finding it is the task. */
  set addresses(on: boolean) {
    this.scene.traverse((o) => {
      if (o.name === SIGNS && o instanceof THREE.Mesh) o.geometry.setDrawRange(0, on ? o.userData.all : o.userData.plain);
    });
  }

  /** What is left out on a slow machine: 0 nothing, 1 mirrors and blur, 2 also fine bodies and those far away. */
  light = 0;
  /** Whether the player touches the picture instead of using a mouse and keys. */
  fingers = false;
  /** Things that are only held while somebody does what they are for. */
  private wears(id: string, what: Worn) {
    if (this.dropped.has(`${id} ${what}`)) return false;
    if (what !== "phone") return true;
    return this.holding.has(id);
  }
  readonly holding = new Set<string>(["driver", "filmer"]);

  /** Draws everything a run can show once out of sight, so that nothing is compiled or uploaded later. */
  async warm(progress: (share: number) => void) {
    const { picture, eyes } = this;
    picture.size(320, 180);
    const views: [number, number, number, number][] = [[6, 1.6, 3.2, -1.57], [6, 1.6, 3.2, 0], [6, 1.6, 3.2, 1.57], [6, 1.6, 3.2, 3.14], [3, 0.8, 2.6, -1.57]];
    const all = views.length * 2;
    let n = 0;
    const f = this.feel;
    for (const deep of [false, true])
      for (const [x, y, z, yaw] of views) {
        eyes.camera.position.set(x, y, z);
        eyes.ahead.set(Math.sin(yaw), -0.2, Math.cos(yaw));
        eyes.camera.lookAt(x + eyes.ahead.x, y - 0.2, z + eyes.ahead.z);
        Object.assign(f, deep ? { narrow: 0.6, rush: 0.5, blur: 0.8, swim: 0.3, flash: 0.1, pulse: 0.5 } : feel());
        this.air.uniforms.rain.value = this.rainGoal = deep ? 1 : 0;
        this.aed = { x: 3, z: 2, yaw: 0 };
        this.padsOn = [new THREE.Matrix4().setPosition(3, 0.3, 2)];
        this.phoneAt = new THREE.Matrix4().setPosition(3, 0.1, 2.4);
        this.phoneInHand = true;
        this.crumb = [3, 0.5, 2.4];
        this.loose.show();
        this.visitors.push({ x: 4, z: 5, y: 0, yaw: 0, color: "#FFFFFF", siren: true });
        this.puff("dust", 3, 0.2, 3);
        // Every figure in every fineness, whether it is needed in this corner or not.
        this.frameAll();
        this.visitors.length = 0;
        progress(0.76 + (0.22 * ++n) / all);
        await breathe();
      }
    picture.renderer.getContext().finish();
    mark("warm");
    this.phoneInHand = false;
    this.reset();
  }

  /** One frame in which every figure is drawn in all finenesses. */
  private frameAll() {
    const show = this.crowd.end.bind(this.crowd);
    this.crowd.end = () => {
      for (const f of this.figures.values()) {
        for (const l of [0, 1, 2]) this.crowd.show(this.me.row, f, l, LAYER.eye);
        this.crowd.show(this.me.row, f, 2, LAYER.mirror);
        for (const l of [1, 2]) this.crowd.show(this.me.row, f, l, LAYER.shadow);
      }
      show();
    };
    this.frame(0.016);
    this.crowd.end = show;
  }

  /** Above the head of somebody, where their words appear. */
  headOf(a: Actor, bone: number): [number, number, number] {
    this.v.set(0, 1.78, 0.02).applyMatrix4(this.crowd.matrix(a.row, bone, this.m));
    return [this.v.x, this.v.y + 0.06, this.v.z];
  }

  /** The evening goes on while nobody plays: the eyes wander slowly along the shops. */
  idle(dt: number) {
    for (const a of this.everyone) if (a.visible) a.update(dt, this.ways, this.all);
    this.me.update(dt, this.ways, []);
    const e = this.eyes;
    const t = this.time * 0.07;
    e.camera.fov = this.wide ? 54 : 66;
    e.camera.position.set(5.9 + Math.sin(t) * 0.4, 1.6, 3.1 + Math.cos(t * 0.8) * 0.2);
    e.ahead.set(-1, 0.05 + Math.sin(t * 1.3) * 0.02, 0.06 + Math.sin(t * 0.9) * 0.08).normalize();
    e.camera.lookAt(this.v.copy(e.camera.position).add(e.ahead));
    this.centre.set(2.6, 0.6, 2.6);
    this.frame(dt);
  }

  /** A point in front of the eyes, as a share of the picture; null when it lies behind. */
  project(x: number, y: number, z: number): [number, number, number] | null {
    const v = this.v.set(x, y, z).applyMatrix4(this.eyes.camera.matrixWorldInverse);
    const depth = -v.z;
    if (depth < 0.15) return null;
    v.applyMatrix4(this.eyes.camera.projectionMatrix);
    return [v.x * 0.5 + 0.5, 0.5 - v.y * 0.5, depth];
  }

  /** The ground under a point of the picture. */
  groundAt(sx: number, sy: number): [number, number] | null {
    const v = this.v.set(sx * 2 - 1, 1 - sy * 2, 0.5).unproject(this.eyes.camera).sub(this.eyes.camera.position).normalize();
    if (v.y > -0.02) return null;
    const p = this.eyes.camera.position;
    const t = p.y / -v.y;
    return t > 40 ? null : [p.x + v.x * t, p.z + v.z * t];
  }
}
