import * as THREE from "three";
import { Hand, loadHands, type HandPose } from "@/gl/hands";
import { loadLetters, type Letter } from "@/gl/letters";
import { clothMaterial, letterDepth, letterMaterial, skinMaterial, TONES, type Give } from "@/gl/skin";
import { Stage } from "@/gl/stage";

const V = THREE.Vector3;
const clamp = THREE.MathUtils.clamp;
const THICK = 0.25; // half of the thickness of a letter
const HAND = 5.1; // a capital is as high as a hand is long

/** Two hands as they lie for chest compressions: the heel of the lower one works, the upper one holds its fingers. */
const LOWER: HandPose = { thumb: [-4, 2, 6, 4], index: [5, -7, 6, 4], middle: [1, -8, 6, 4], ring: [-4, -7, 7, 4], little: [-10, -4, 9, 5], wrist: [0, 0, 0] };
const UPPER: HandPose = { thumb: [-2, 10, 14, 10], index: [6, 26, 40, 22], middle: [2, 28, 42, 22], ring: [-3, 28, 42, 22], little: [-8, 24, 40, 22], wrist: [0, 0, 0] };

interface Soft {
  letter: Letter;
  mesh: THREE.Mesh;
  give: Give;
  /** Movement of the letter as a whole: how flat it is, and how it leans. */
  flat: number;
  speed: number;
  lean: THREE.Vector2;
  leanSpeed: THREE.Vector2;
  warm: number;
}

export interface PressState {
  pushes: number;
  /** Pushes per minute over the last few, or 0. */
  rate: number;
}

export interface PressOptions {
  onPush?: (state: PressState) => void;
  reduced?: boolean;
}

/** The first screen: the name lies in front of you, soft, and your own hands push it. */
export class PressScene {
  readonly stage: Stage;
  private letters: Soft[] = [];
  private right!: Hand;
  private left!: Hand;
  private arms = new THREE.Group();
  private light = new THREE.DirectionalLight("#fff1dc", 3.6);
  private ground!: THREE.Mesh;
  /** Where the hands rest when nobody asks anything of them: below the name, so that it can be read. */
  private home = new THREE.Vector2(0.02, -0.78);
  private aim = this.home.clone();
  private at = new THREE.Vector2(0.02, -1.5);
  private height = 0;
  private atSpeed = new THREE.Vector2();
  private want = 0;
  private depth = 0;
  private depthSpeed = 0;
  private drift = new THREE.Vector2();
  private look = new THREE.Vector2();
  private rows: { letters: number[]; y: number }[] = [];
  private portrait = false;
  private stamps: number[] = [];
  private pushes = 0;
  private hello = 0;
  private touched = false;
  private bend = new Map<Hand, { bone: THREE.Bone; rest: THREE.Quaternion; axis: THREE.Vector3 }>();
  ready = false;

  constructor(
    canvas: HTMLCanvasElement,
    private options: PressOptions = {},
  ) {
    this.stage = new Stage(canvas);
    Object.assign(this.stage.look, { shade: 1, reach: 0.42, glow: 0.1, glowFrom: 1.1, blur: 7, focus: 4, range: 2.6, edge: 0.25, grain: 0.02, saturation: 1.06, contrast: 1.05 });
    this.stage.look.shadeColor.set("#5a1c14");
  }

  async load() {
    const [name, hands] = await Promise.all([loadLetters(), loadHands()]);
    const { scene } = this.stage;
    scene.background = new THREE.Color("#f3b49a");
    this.lights();
    const cool = new THREE.Color("#e8432a"), hot = new THREE.Color("#ff7a3a");
    for (const letter of name.letters) {
      const give: Give = { uPalm: { value: new THREE.Vector4(0, 0.5, 0, 0.3) }, uWhole: { value: 0 }, uTilt: { value: new THREE.Vector2() }, uWarm: { value: 0 } };
      const material = letterMaterial(cool, hot, give);
      Object.assign(material, {});
      const mesh = new THREE.Mesh(letter.geometry, material);
      mesh.customDepthMaterial = letterDepth(give);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.rotation.x = -Math.PI / 2;
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.letters.push({ letter, mesh, give, flat: 0, speed: 0, lean: new THREE.Vector2(), leanSpeed: new THREE.Vector2(), warm: 0 });
    }
    this.right = hands.right;
    this.left = hands.left;
    this.setHand(this.left, LOWER, "#1f5c5a", 0);
    this.setHand(this.right, UPPER, "#1f5c5a", 1);
    scene.add(this.arms);
    this.ready = true;
  }

  private lights() {
    const { scene, renderer } = this.stage;
    // a room of soft lamps, only for reflections and fill
    const room = new THREE.Scene();
    const box = (color: string, power: number, w: number, h: number, p: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    room.background = new THREE.Color("#f0b79c").multiplyScalar(0.62);
    box("#fff3e0", 7, 5, 3, [-4, 6, -3]);
    box("#bfe6dc", 2.2, 3, 6, [7, 3, 1]);
    box("#ffd1a6", 1.6, 6, 2, [0, 5, 6]);
    box("#d98f74", 0.8, 14, 14, [0, -4, 0]);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(room, 0.03).texture;
    scene.environmentIntensity = 0.75;
    pmrem.dispose();

    const l = this.light;
    l.position.set(-3.4, 5.2, -2.6);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.radius = 5;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.012;
    scene.add(l, l.target);

    const g = new THREE.PlaneGeometry(40, 40);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: "#f3b49a", roughness: 0.94, envMapIntensity: 0.6 });
    this.ground = new THREE.Mesh(g, m);
    this.ground.receiveShadow = true;
    scene.add(this.ground);
  }

  private setHand(hand: Hand, pose: HandPose, cloth: string, order: number) {
    const skin = skinMaterial(order === 0 ? TONES.chestnut : TONES.chestnut);
    skin.userData.scale.value = HAND;
    const sleeve = clothMaterial(cloth);
    sleeve.userData.scale.value = HAND;
    hand.skin.material = skin;
    hand.sleeve.material = sleeve;
    for (const m of [hand.skin, hand.sleeve]) m.castShadow = m.receiveShadow = true;
    hand.pose(pose);
    hand.root.updateWorldMatrix(true, true);
    // measure the resting arm, then turn it so that it comes from the viewer and the palm lies flat
    const p = (n: string) => hand.bone(n).getWorldPosition(new V());
    const wrist = p("wrist"), elbow = p("lowerarm01");
    const arm = wrist.clone().sub(elbow).normalize();
    const across = p("finger5-1").sub(p("finger2-1")); // from the index finger to the little finger
    across.addScaledVector(arm, -across.dot(arm)).normalize();
    const m = hand.side === "L" ? 1 : -1; // little finger of the left hand is on its left
    const dirArm = new V(hand.side === "L" ? 0.16 : -0.16, -0.62, -0.74).normalize();
    const dirAcross = new V(-m, 0, 0);
    dirAcross.addScaledVector(dirArm, -dirAcross.dot(dirArm)).normalize();
    const basis = (f: THREE.Vector3, a: THREE.Vector3) => new THREE.Matrix4().makeBasis(a, f, new V().crossVectors(a, f));
    const turn = new THREE.Quaternion().setFromRotationMatrix(basis(dirArm, dirAcross).multiply(basis(arm, across).invert()));
    hand.root.quaternion.copy(turn);
    hand.root.scale.setScalar(HAND);
    hand.root.updateWorldMatrix(true, true);
    // bend the wrist until the palm is level
    const bone = hand.bone("wrist");
    const worldAxis = dirAcross.clone();
    const fingers = p("finger3-1").sub(p("wrist")).normalize();
    const flat = new V(fingers.x, 0, fingers.z).normalize();
    const angle = Math.atan2(new V().crossVectors(fingers, flat).dot(worldAxis), fingers.dot(flat));
    const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
    const localAxis = worldAxis.applyQuaternion(parent).normalize();
    bone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(localAxis, angle + (order === 0 ? 0.02 : -0.03)));
    this.bend.set(hand, { bone, rest: bone.quaternion.clone(), axis: localAxis });
    hand.root.updateWorldMatrix(true, true);
    // put the heel of the palm to the origin of the group
    const heel = p("wrist").lerp(p("finger3-1"), 0.36);
    hand.root.position.sub(heel);
    hand.root.position.y += order === 0 ? 0.1 : 0.24;
    hand.root.position.x += order === 0 ? 0 : 0.015;
    hand.root.position.z += order === 0 ? 0 : 0.03;
    this.arms.add(hand.root);
  }

  resize(width: number, height: number) {
    const { stage } = this;
    if (!this.letters.length) return;
    stage.resize(width, height);
    this.portrait = width / height < 0.8;
    const all = this.letters.map((_, i) => i);
    this.rows = [{ letters: all.slice(0, 4), y: 1.13 }, { letters: all.slice(4), y: 0 }];
    let widest = 0;
    for (const row of this.rows) {
      const first = this.letters[row.letters[0]].letter, last = this.letters[row.letters[row.letters.length - 1]].letter;
      const from = first.x - first.width / 2, to = last.x + last.width / 2;
      widest = Math.max(widest, to - from);
      for (const i of row.letters) {
        const s = this.letters[i];
        s.mesh.position.set(s.letter.x - (from + to) / 2, THICK, -row.y);
      }
    }
    const cam = stage.camera;
    cam.fov = this.portrait ? 40 : 30;
    const middle = this.portrait ? -1.0 : -0.86;
    const pitch = this.portrait ? 1.05 : 1.02;
    const need = (widest * 1.14) / 2 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect);
    const dist = Math.max(need, this.portrait ? 4.4 : 5.6);
    this.base = { dist, pitch, middle };
    cam.updateProjectionMatrix();
    const s = this.light.shadow.camera;
    Object.assign(s, { left: -2.6, right: 2.6, top: 2.4, bottom: -2.2, near: 1, far: 14 });
    s.updateProjectionMatrix();
  }

  private base = { dist: 5, pitch: 0.9, middle: -0.5 };

  /** The pointer in the picture, -1 to 1. */
  point(x: number, y: number) {
    this.look.set(x, y);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x, y), this.stage.camera);
    const hit = ray.ray.intersectPlane(new THREE.Plane(new V(0, 1, 0), -THICK * 1.6), new V());
    if (!hit) return;
    const first = this.letters[0].mesh, last = this.letters[this.letters.length - 1].mesh;
    const reach = Math.max(Math.abs(first.position.x), Math.abs(last.position.x)) + 0.1;
    this.touched = true;
    if (-hit.z < -0.12) this.aim.copy(this.home).setX(clamp(hit.x * 0.35, -0.5, 0.5));
    else this.aim.set(clamp(hit.x, -reach, reach), clamp(-hit.z, 0.12, 2.0));
  }

  push(on: boolean) {
    if (on === this.want > 0) return;
    this.want = on ? 1 : 0;
    this.touched = true;
    if (!on) return;
    const now = performance.now();
    if (this.stamps.length && now - this.stamps[this.stamps.length - 1] > 2000) this.stamps = [];
    this.stamps.push(now);
    if (this.stamps.length > 6) this.stamps.shift();
    this.pushes++;
    const n = this.stamps.length;
    this.options.onPush?.({ pushes: this.pushes, rate: n > 2 ? Math.round(60000 / ((this.stamps[n - 1] - this.stamps[0]) / (n - 1))) : 0 });
  }

  frame(t: number, dt: number) {
    if (!this.ready) return;
    const h = Math.min(dt, 0.05);
    // on arrival the hands show the movement themselves
    if (!this.touched && !this.options.reduced) {
      this.hello += h;
      const beat = (this.hello - 2.1) * (110 / 60);
      if (this.hello < 1.2 || beat > 6.4) this.aim.copy(this.home);
      else this.aim.set(0.14, 0.5);
      this.want = beat > 0 && beat < 6 && beat % 1 < 0.45 ? 1 : 0;
    }
    const steps = Math.max(1, Math.ceil(h / 0.008));
    for (let i = 0; i < steps; i++) this.step(h / steps);

    const cam = this.stage.camera;
    this.drift.x += (this.look.x - this.drift.x) * (1 - Math.exp(-h * 2.2));
    this.drift.y += (this.look.y - this.drift.y) * (1 - Math.exp(-h * 2.2));
    const { dist, pitch, middle } = this.base;
    const yaw = this.drift.x * 0.05, tip = pitch + this.drift.y * 0.03;
    cam.position.set(Math.sin(yaw) * dist, Math.sin(tip) * dist - this.depth * 0.03, middle + Math.cos(tip) * dist);
    cam.lookAt(this.drift.x * 0.05, 0.12, middle + (this.portrait ? 0.3 : 0.16));
    this.stage.look.focus = dist * 0.99;

    const over = THREE.MathUtils.smoothstep(this.at.y, -0.42, -0.02);
    this.height += ((over * (THICK * 2 + 0.12) + (1 - over) * 0.03) - this.height) * (1 - Math.exp(-h * 12));
    const hover = over * (1 - Math.min(1, Math.max(0, this.depth) * 3)) * (0.1 + Math.min(0.3, this.atSpeed.length() * 0.09));
    const breathe = Math.sin(t * 1.3) * 0.01;
    this.arms.position.set(this.at.x, this.height + hover + breathe - this.depth * 0.36 * over, -this.at.y);
    this.arms.rotation.set(-this.atSpeed.y * 0.02, 0, -this.atSpeed.x * 0.03);
    for (const [, b] of this.bend) b.bone.quaternion.copy(b.rest).premultiply(new THREE.Quaternion().setFromAxisAngle(b.axis, this.depth * 0.1));
    for (const s of this.letters) {
      s.give.uWhole.value = s.flat;
      s.give.uTilt.value.copy(s.lean);
      s.give.uWarm.value = s.warm;
      const p = s.give.uPalm.value;
      p.set(this.at.x - s.mesh.position.x, this.at.y + s.mesh.position.z, Math.max(0, this.depth) * over, 0.3);
    }
    this.stage.render(t);
  }

  private step(h: number) {
    const pull = this.want > 0 ? 40 : 150;
    this.atSpeed.x += ((this.aim.x - this.at.x) * pull - this.atSpeed.x * 19) * h;
    this.atSpeed.y += ((this.aim.y - this.at.y) * pull - this.atSpeed.y * 19) * h;
    this.at.addScaledVector(this.atSpeed, h);
    const before = this.depth;
    this.depthSpeed += ((this.want - this.depth) * 900 - this.depthSpeed * (this.want ? 46 : 38)) * h;
    this.depth += this.depthSpeed * h;
    const hit = (this.depth - before) / h;
    // the letters hang together: a push runs through the word and comes back
    const L = this.letters;
    for (let i = 0; i < L.length; i++) {
      const s = L[i];
      const d = Math.hypot(this.at.x - s.mesh.position.x, this.at.y + s.mesh.position.z - 0.5);
      const near = Math.exp(-((d / 0.55) ** 2));
      const a = L[i - 1], b = L[i + 1];
      const link = 90 * ((a ? a.flat - s.flat : 0) + (b ? b.flat - s.flat : 0));
      s.speed += (near * Math.max(0, this.depth) * 95 - s.flat * 260 + link - s.speed * 9) * h;
      s.flat = clamp(s.flat + s.speed * h, -0.25, 0.6);
      const away = Math.sign(s.mesh.position.x - this.at.x || 1);
      s.leanSpeed.x += (away * hit * 0.55 * Math.exp(-((d / 1.3) ** 2)) * (1 - near) - s.lean.x * 210 - s.leanSpeed.x * 7.5) * h;
      s.lean.x += s.leanSpeed.x * h;
      s.warm += ((near * this.depth) - s.warm) * (1 - Math.exp(-h * (near * this.depth > s.warm ? 16 : 2.2)));
    }
  }

  dispose() {
    this.stage.dispose();
  }
}
