import * as THREE from "three";
import { loadFigure, Person } from "../figure";
import { ground, Pulse, wall } from "../ground";
import { clothFor, type Palette } from "../material";
import { type Pose, solve, wear } from "../pose";
import { CASTS, Lamp, type Shot } from "../studio";

export type View = { from: [number, number, number]; at: [number, number, number]; fov: number };
type Solved = ReturnType<typeof solve>;

/** What the tasks of a lesson can ask of its picture. A room answers only what its lesson needs. */
export interface LessonScene extends Shot {
  load(): Promise<void>;
  tick(dt: number, still?: boolean): void;
  show(picture: string, atOnce?: boolean): void;
  /** Every picture of the lesson, to be drawn once before it begins. */
  states(): (() => void)[];
  /** The learner has done what the button says. */
  jolt?(): void;
  /** A number on the phone. */
  dial?(number: string): void;
  /** One of several short scenes begins. */
  breathe?(show: string): void;
  /** The learner has chosen an answer, or has put a step in its place. */
  picked?(i: number): void;
  push?(): boolean;
  release?(): void;
  reach?(x: number, y: number): void;
  move?(x: number, z: number): void;
  off?(): { along: number; across: number };
  /** Brings the hands to exactly the right place, once they are close to it. */
  snap?(): void;
  /** Things that the learner carries to their place on the body. */
  carry?: Carry;
}

export interface Carry {
  /** Takes the next thing to where the pointer is, 0 to 1 across the picture. */
  to(x: number, y: number): void;
  /** Lets go. Null: it is in its place. Otherwise the distance to the place, in centimetres. */
  drop(): number | null;
  /** Puts the next thing where it belongs, for whoever does not use a pointer. */
  put(): void;
}

/** Somebody in a room, who goes over from one pose into the next one. */
export class Actor {
  private poses: [Solved, Solved];
  private before: Solved | null = null;
  private blend = 1;
  private readonly known = new Map<Pose, Solved>();

  constructor(
    readonly person: Person,
    first: Pose,
  ) {
    const s = this.solved(first);
    this.poses = [s, s];
  }

  private solved(pose: Pose): Solved {
    let s = this.known.get(pose);
    if (!s) this.known.set(pose, (s = solve(this.person, pose)));
    return s;
  }

  /** One pose, or two between which `tick` moves to and fro. */
  to(a: Pose, b: Pose = a, atOnce = false) {
    const next: [Solved, Solved] = [this.solved(a), this.solved(b)];
    if (atOnce) this.blend = 1;
    if (next[0] === this.poses[0] && next[1] === this.poses[1]) return;
    this.before = this.poses[0];
    this.poses = next;
    if (!atOnce) this.blend = 0;
  }

  /** Follows the pointer: a pose that is made anew for this very moment. */
  now(pose: Pose) {
    const s = solve(this.person, pose);
    this.poses = [s, s];
  }

  /** `k` runs from the first pose of the pair, 0, to the second one, 1. */
  tick(dt: number, k = 0) {
    this.blend = Math.min(1, this.blend + dt / 0.6);
    const t = this.blend * this.blend * (3 - 2 * this.blend);
    if (t < 1 && this.before) wear(this.person, this.before, this.poses[0], t);
    else wear(this.person, this.poses[0], this.poses[1], k);
  }
}

/** The room in which every lesson takes place, with the camera that goes from picture to picture. */
export abstract class Room implements Shot {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  readonly lamp = new Lamp(new THREE.Vector3(0.6, 1, 0.62), new THREE.Vector3(0.05, 0.35, -0.1), 1.7, new THREE.Vector3(-0.8, 0.35, -0.5), "#A6F2D9");
  protected readonly pulse = new Pulse();
  protected clock = 0;
  protected picture: string;
  private readonly view: View;
  private fromView: View;
  private glide = 1;
  /** The camera of another picture, while this one shows what belongs to that. */
  private angle: string | null = null;

  constructor(
    protected readonly views: Record<string, View>,
    first: string,
    land: { ground?: Parameters<typeof ground>[3]; wall?: Parameters<typeof wall>[1] } = {},
  ) {
    this.picture = first;
    this.view = structuredClone(views[first]);
    this.fromView = structuredClone(views[first]);
    this.scene.add(ground(this.lamp, this.pulse, 0, land.ground), wall(this.lamp, land.wall));
  }

  protected put<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
    o.position.set(x, y, z);
    o.traverse((m) => m.layers.enable(CASTS));
    this.scene.add(o);
    return o;
  }

  protected async join(figure: string, look: Palette): Promise<Person> {
    const p = new Person(await loadFigure(figure), clothFor(look, this.lamp.light));
    p.mesh.layers.enable(CASTS);
    this.scene.add(p.mesh);
    return p;
  }

  /** Brings the people and things of the room into the picture that begins now. */
  protected abstract set(picture: string, atOnce: boolean): void;

  show(picture: string, atOnce = false) {
    if (!(picture in this.views) || (picture === this.picture && !atOnce)) return;
    this.picture = picture;
    this.angle = null;
    this.fromView = structuredClone(this.view);
    this.glide = atOnce ? 1 : 0;
    this.clock = 0;
    this.set(picture, atOnce);
  }

  /** Within one picture: goes to where the present step can be seen, or back to the whole of it. */
  protected turnTo(view: string | null) {
    if (view === this.angle) return;
    this.angle = view;
    this.fromView = structuredClone(this.view);
    this.glide = 0;
  }

  protected look(dt: number) {
    this.glide = Math.min(1, this.glide + dt / 1.1);
    const g = this.glide < 0.5 ? 4 * this.glide ** 3 : 1 - (-2 * this.glide + 2) ** 3 / 2;
    const to = this.views[this.angle ?? this.picture];
    for (let i = 0; i < 3; i++) {
      this.view.from[i] = this.fromView.from[i] + (to.from[i] - this.fromView.from[i]) * g;
      this.view.at[i] = this.fromView.at[i] + (to.at[i] - this.fromView.at[i]) * g;
    }
    this.view.fov = this.fromView.fov + (to.fov - this.fromView.fov) * g;
    this.camera.position.set(...this.view.from);
    this.camera.fov = this.view.fov;
    this.camera.lookAt(...this.view.at);
  }

  /** The line of sight through a point of the picture, 0 to 1 across it. */
  protected sight(x: number, y: number): THREE.Ray {
    this.camera.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    return ray.ray;
  }
}
