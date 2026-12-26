import * as THREE from "three";
import { bone } from "../bones";
import { type Light, type Palette, thingFor } from "../material";
import { LOOKS } from "../people";
import { between, type HandPose, type Pose } from "../pose";
import { dialled, phone } from "../props";
import { mouthOf } from "./mouth";
import { lying } from "./poses";
import { Actor, type LessonScene, Room, type View } from "./room";

type Picture = "side-who" | "side-arm" | "side-cheek" | "side-knee" | "side-roll" | "side-head" | "side-watch" | "side-round";

const VIEWS: Record<Picture, View> = {
  "side-who": { from: [-0.4, 1.35, 2.75], at: [0.0, 0.2, 0.0], fov: 29 },
  "side-arm": { from: [0.25, 2.2, 2.55], at: [-0.12, 0.26, -0.08], fov: 31 },
  "side-cheek": { from: [1.74, 1.34, 0.85], at: [-0.04, 0.24, 0.13], fov: 29 },
  "side-knee": { from: [1.8, 1.45, 0.85], at: [-0.16, 0.3, -0.12], fov: 31 },
  "side-roll": { from: [0.07, 1.15, 2.5], at: [-0.12, 0.34, -0.11], fov: 32 },
  "side-head": { from: [-0.4, 0.62, 1.55], at: [0.02, 0.13, 0.32], fov: 23 },
  "side-watch": { from: [0.3, 1.75, 2.5], at: [-0.12, 0.3, 0.0], fov: 31 },
  "side-round": { from: [0.25, 2.35, 2.45], at: [-0.14, 0.24, -0.02], fov: 31 },
};

const MAN: Palette = { ...LOOKS.minh, top: ["#39B083", "#136355"], trim: ["#7FD6B5", "#2C8468"], trousers: ["#4B2A46", "#22101F"], shoe: ["#FFF3E6", "#D9A9A0"] };

const Q = Math.PI / 2;
const EASY: HandPose["bend"] = [0.3, 0.3, 0.36, 0.42, 0.48];
/** The two are turned towards the reader, so that his face can be seen when he rolls. */
const TURN = 1.98;

const OUT: HandPose = { at: [-0.44, 0.05, -0.43], fingers: [-0.95, 0.05, -0.2], palm: [0.05, 1, 0], elbow: [0.35, -0.3, -1], bend: EASY, spread: 0.4 };
/** The back of the far hand flat on the near cheek, the fingers towards the temple. */
const CHEEK: HandPose = { at: [-0.311, 0.2, -0.075], fingers: [-0.695, -0.609, -0.382], palm: [-0.069, 0.585, -0.808], elbow: [0.46, 0.672, 0.671], bend: [0.12, 0.12, 0.16, 0.2, 0.14] };

export const HIM = {
  flat: lying,
  arm: { ...lying, handL: OUT } as Pose,
  cheek: { ...lying, handL: OUT, handR: CHEEK } as Pose,
  knee: {
    ...lying,
    handL: OUT,
    handR: CHEEK,
    footR: { at: [0.66, 0.085, 0.09], toe: [1, 0.05, 0.05], sole: [0, -1, 0], knee: [0.1, 1, 0.12] },
  } as Pose,
  /** On his side, looking at the one who has rolled him. */
  side: {
    hips: [0.275, 0.165, -0.1],
    turn: [Math.PI, 0.05, -Q],
    spine: [0, 0.1, -0.04],
    chest: [0, 0.1, -0.05],
    neck: [0, 0.12, -0.12],
    head: [0, 0.1, -0.1],
    shoulders: [0.05, 0.08],
    handL: { at: [-0.42, 0.045, -0.5], fingers: [-0.9, 0.02, -0.35], palm: [0.05, 1, 0], elbow: [0.4, -0.3, -1], bend: EASY, spread: 0.4 },
    handR: { at: [-0.3, 0.062, -0.27], fingers: [-0.85, -0.05, 0.45], palm: [0, -1, 0], elbow: [0.6, 0.5, -0.8], bend: [0.1, 0.06, 0.06, 0.08, 0.12] },
    footL: { at: [1.1, 0.075, -0.02], toe: [0.45, 0, -0.9], sole: [1, 0, 0.2], knee: [0.1, 0, -1] },
    footR: { at: [0.72, 0.09, -0.5], toe: [0.25, -0.1, -1], sole: [1, -0.25, 0.1], knee: [-0.35, 0.05, -1] },
  } as Pose,
  tilted: null as unknown as Pose,
};
HIM.tilted = { ...HIM.side, neck: [0, -0.28, -0.1], head: [0, -0.4, -0.08] };

const knees = (x: number, z: number): Pick<Pose, "footL" | "footR"> => ({
  footL: { at: [x + 0.13, 0.085, z], toe: [0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [0.12, -0.2, 1] },
  footR: { at: [x - 0.13, 0.085, z], toe: [-0.05, -0.7, -0.6], sole: [0, 0.65, -0.75], knee: [-0.12, -0.2, 1] },
});
const over = (x: number, z: number, lean: number): Pick<Pose, "hips" | "turn" | "spine" | "chest" | "neck" | "head" | "shoulders" | "footL" | "footR"> => ({
  hips: [x, 0.44, z],
  turn: [0, lean, 0],
  spine: [0, 0.18, 0],
  chest: [0, 0.12, 0],
  neck: [0, 0.02, 0],
  head: [0, 0.04, 0.03],
  shoulders: [0.05, 0.05],
  ...knees(x, z - 0.32),
});
const grip = (at: HandPose["at"], fingers: HandPose["fingers"], palm: HandPose["palm"], side: 1 | -1): HandPose => ({ at, fingers, palm, elbow: [side, 0.15, -0.35], bend: [0.35, 0.45, 0.48, 0.5, 0.54] });

/** She kneels at his waist; her left hand is on the side of his feet, her right hand on the side of his head. */
export const HER = {
  kneels: {
    ...over(0.02, -0.68, 0.24),
    handL: { at: [0.2, 0.42, -0.36], fingers: [-0.1, -0.3, 0.9], palm: [0, -1, -0.3], elbow: [1, 0, -0.4], bend: EASY },
    handR: { at: [-0.14, 0.42, -0.36], fingers: [0.15, -0.3, 0.9], palm: [0, -1, -0.3], elbow: [-1, 0, -0.4], bend: EASY },
  } as Pose,
  arm: { ...over(-0.08, -0.74, 0.5), handL: grip([-0.14, 0.13, -0.42], [-0.4, -0.55, 0.6], [-0.2, -0.9, -0.3], 1), handR: grip([-0.38, 0.14, -0.52], [0.1, -0.7, 0.6], [0.3, -0.8, -0.3], -1) } as Pose,
  /** Her palm lies on his palm and holds it at the cheek. */
  cheek: {
    ...over(-0.317, -0.721, 0.831),
    turn: [-0.064, 0.831, 0],
    chest: [0, 0.3, 0],
    head: [0, 0.24, 0.03],
    handL: grip([0.06, 0.34, -0.18], [-0.4, -0.4, 0.8], [-0.1, -0.9, -0.4], 1),
    handR: { at: [-0.384, 0.235, -0.157], fingers: [0.432, -0.86, 0.272], palm: [-0.396, -0.13, 0.909], elbow: [-1, 0.15, -0.35], bend: [0.4, 0.38, 0.34, 0.42, 0.42] },
  } as Pose,
  /** One palm on his palm, the other one on top of the far knee. */
  knee: {
    ...over(-0.089, -0.548, 1.12),
    hips: [-0.089, 0.468, -0.548],
    turn: [0.127, 1.12, 0],
    spine: [0.085, 0.099, 0],
    chest: [0, 0.274, 0],
    neck: [0.36, 0.021, 0],
    head: [-0.016, 0.237, 0.03],
    shoulders: [0.112, 0.026],
    handL: { at: [0.545, 0.537, 0.099], fingers: [0.498, -0.235, 0.834], palm: [-0.187, -0.969, -0.161], elbow: [1, 0.15, -0.35], bend: [0.2, 0.44, 0.44, 0.46, 0.46] },
    handR: { at: [-0.339, 0.201, -0.18], fingers: [-0.424, 0.091, 0.901], palm: [0.556, -0.759, 0.339], elbow: [-1, 0.15, -0.35], bend: [0.08, 0.36, 0.42, 0.44, 0.38] },
    footL: { ...over(-0.089, -0.548, 1.12).footL, at: [0.041, 0.09, -0.888] },
    footR: { ...over(-0.089, -0.548, 1.12).footR, at: [-0.219, 0.09, -0.888] },
  } as Pose,
  /** She leans back and pulls. */
  roll: { ...over(0.06, -0.86, 0.36), handL: grip([0.5, 0.2, -0.56], [-0.1, -0.4, 0.9], [0, -0.9, -0.4], 1), handR: { at: [-0.17, 0.36, -0.3], fingers: [-0.25, -0.3, 0.92], palm: [-0.1, -0.94, -0.3], elbow: [-1, 0.15, -0.35], bend: [0.2, 0.28, 0.3, 0.32, 0.34], spread: 0.4 } } as Pose,
  /** Fingertips under the chin, the other hand on the forehead. */
  /** At his head: one hand on the forehead, two fingers under the chin, and nothing crosses his face. */
  chin: {
    ...over(-0.606, -0.776, 1.019),
    hips: [-0.606, 0.438, -0.776],
    turn: [0.342, 1.019, 0],
    spine: [-0.119, 0.319, 0],
    chest: [-0.009, 0.28, 0],
    neck: [0.285, 0.02, 0],
    head: [0.038, 0.04, 0.03],
    shoulders: [0.05, 0.05],
    handL: { at: [-0.189, 0.11, -0.393], fingers: [-0.629, 0.088, 0.772], palm: [0.433, 0.864, 0.255], elbow: [1, 0.2, -0.3], bend: [-0.2, -0.04, 0.02, 0.92, 0.88] },
    handR: { at: [-0.479, 0.121, -0.188], fingers: [-0.271, -0.917, 0.293], palm: [0.417, 0.163, 0.894], elbow: [-1, 0.2, -0.3], bend: [0.3, 0.2, 0.08, 0.12, 0.34] },
    footL: { ...over(-0.606, -0.776, 1.019).footL, at: [-0.476, 0.09, -1.116] },
    footR: { ...over(-0.606, -0.776, 1.019).footR, at: [-0.736, 0.09, -1.116] },
  } as Pose,
  watch: {
    ...over(-0.2, -1.02, 0.3),
    handL: { at: [0.0, 0.42, -0.7], fingers: [-0.1, -0.3, 0.9], palm: [0, -1, -0.3], elbow: [1, 0, -0.4], bend: EASY },
    handR: { at: [-0.34, 0.4, -0.7], fingers: [0.15, -0.3, 0.9], palm: [0, -1, -0.3], elbow: [-1, 0, -0.4], bend: EASY },
  } as Pose,
};

/** A ladder that has fallen over. */
function ladder(light: Light) {
  const all = new THREE.Group();
  const wood = thingFor("#FFB13D", "#C9562C", light);
  const bar = (l: number, r: number) => new THREE.CylinderGeometry(r, r, l, 14);
  for (const x of [-0.19, 0.19]) all.add(new THREE.Mesh(bar(2.1, 0.024).translate(x, 0, 0), wood));
  for (let i = 0; i < 7; i++) all.add(new THREE.Mesh(bar(0.38, 0.016).rotateZ(Q).translate(0, -0.9 + i * 0.3, 0), wood));
  return all;
}

/** The sixth movement of the hands: somebody who breathes and does not answer is turned onto the side. */
export class SideRoom extends Room implements LessonScene {
  private lan!: Actor;
  private man!: Actor;
  private mouth!: (open: number) => void;
  private readonly ladder: THREE.Group;
  private readonly mobile: THREE.Group;
  private readonly jacket: THREE.Mesh;
  private breathing = "breathes";
  private breathAt = 0;
  /** Seconds since he began to roll; the hand of the helper goes with his. */
  private rolling = 9;

  constructor() {
    super(VIEWS, "side-who");
    const light = this.lamp.light;
    this.ladder = this.put(ladder(light), 0.75, 0.03, -0.35);
    this.ladder.rotation.set(Q, 0, 0.5);
    this.mobile = this.put(phone(light, dialled("115")), 0.42, 0.006, 0.62);
    this.mobile.rotation.y = 0.5;
    const cloth = new THREE.PlaneGeometry(0.62, 1, 36, 48);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const v = p.getY(i) * 2;
      const a = v * 1.62;
      const fold = 0.007 * Math.sin(x * 23 + v * 5) + 0.004 * Math.sin(x * 37 - v * 7);
      p.setXYZ(i, x, Math.max(0.008, Math.cos(a) * (0.37 + fold) + 0.02), Math.sin(a) * (0.235 + fold));
    }
    cloth.setIndex([...cloth.index!.array].reverse());
    cloth.computeVertexNormals();
    this.jacket = this.put(new THREE.Mesh(cloth, thingFor("#FF5B5C", "#B3173E", light)), 0, 0, 0);
    (this.jacket.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
  }

  async load() {
    const [lan, man] = await Promise.all([this.join("lan", LOOKS.lan), this.join("minh", MAN)]);
    this.lan = new Actor(lan, HER.kneels);
    this.man = new Actor(man, HIM.flat);
    this.mouth = mouthOf(man, this.lamp.light);
    this.set("side-who", true);
    this.tick(0);
  }

  /** What has been done before a picture begins, and what the button then does. */
  private readonly plan: Record<Picture, [him: Pose, her: Pose, him2?: Pose, her2?: Pose]> = {
    "side-who": [HIM.flat, HER.kneels],
    "side-arm": [HIM.flat, HER.kneels, HIM.arm, HER.arm],
    "side-cheek": [HIM.arm, HER.kneels, HIM.cheek, HER.cheek],
    "side-knee": [HIM.cheek, HER.cheek, HIM.knee, HER.knee],
    "side-roll": [HIM.knee, HER.knee, HIM.side, HER.roll],
    "side-head": [HIM.side, HER.roll, HIM.tilted, HER.chin],
    "side-watch": [HIM.tilted, HER.watch],
    "side-round": [HIM.flat, HER.kneels],
  };

  protected set(picture: string, atOnce: boolean) {
    const [him, her] = this.plan[picture as Picture];
    this.man.to(him, undefined, atOnce);
    this.lan.to(her, undefined, atOnce);
    this.breathing = "breathes";
    this.rolling = 9;
  }

  states() {
    const all = (Object.keys(VIEWS) as Picture[]).map((m) => () => {
      this.show(m, true);
      this.tick(0.05);
    });
    return [...all, () => this.show("side-who", true)];
  }

  jolt() {
    const [, , him, her] = this.plan[this.picture as Picture];
    if (him) this.man.to(him);
    if (her) this.lan.to(her);
    this.rolling = him === HIM.side ? 0 : 9;
  }

  /**
   * While he rolls, her right palm stays on his palm and keeps it at the cheek, and her left hand pulls at the knee.
   * Only when he lies on the side does she let go.
   */
  private follows(): Pose {
    const { mesh, bones } = this.man.person;
    mesh.updateMatrixWorld(true);
    const here = (name: string, x: number, y: number, z: number) => mesh.worldToLocal(bones[bone(name)].localToWorld(new THREE.Vector3(x, y, z)));
    const palm = here("handR", -0.039, -0.057, 0);
    const looks = here("handR", 0.032, -0.128, 0).sub(palm).normalize();
    const knee = here("shinR", 0, 0.02, 0.05);
    const p = looks.clone().negate();
    const f = new THREE.Vector3(-0.2, 0.02, 0.98).addScaledVector(p, -new THREE.Vector3(-0.2, 0.02, 0.98).dot(p)).normalize();
    const at = palm.clone().addScaledVector(looks, 0.028).addScaledVector(f, -0.068);
    const k = Math.min(1, this.rolling / 1.15);
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const body = between(HER.knee, HER.roll, smooth(k));
    const holds: Pose = {
      ...body,
      handL: { ...HER.knee.handL, at: [knee.x - 0.034, knee.y + 0.046, knee.z - 0.044] },
      handR: { ...HER.knee.handR, at: at.toArray(), fingers: f.toArray(), palm: p.toArray() },
    };
    return between(holds, HER.roll, smooth(Math.min(1, Math.max(0, (k - 0.72) / 0.28))));
  }

  breathe(show: string) {
    this.breathing = show;
    this.breathAt = 0;
  }

  picked(i: number) {
    if (this.picture === "side-head" && i === 0) this.jolt();
    if (this.picture !== "side-round") return;
    const steps: [Pose, Pose][] = [
      [HIM.arm, HER.arm],
      [HIM.cheek, HER.cheek],
      [HIM.knee, HER.knee],
      [HIM.side, HER.roll],
      [HIM.tilted, HER.chin],
    ];
    const now = steps[i];
    if (!now) return;
    this.man.to(now[0]);
    this.lan.to(now[1]);
    this.rolling = now[0] === HIM.side ? 0 : 9;
  }

  tick(dt: number, still = false) {
    if (!this.lan) return;
    const m = this.picture as Picture;
    this.clock += dt;
    this.breathAt += dt;
    this.pulse.tick(dt);
    const who = m === "side-who";
    const her = this.lan.person.mesh;
    const him = this.man.person.mesh;
    her.rotation.y = him.rotation.y = who ? 0 : TURN;
    her.visible = !who;
    this.ladder.visible = who && this.breathing === "ladder";
    this.jacket.visible = m === "side-watch";
    this.jacket.rotation.y = TURN;
    this.jacket.position.set(0.02, 0, -0.06).applyAxisAngle(new THREE.Vector3(0, 1, 0), TURN);
    this.mobile.visible = m === "side-watch" || m === "side-round";
    this.man.tick(dt);
    this.rolling += dt;
    if (this.rolling < 1.15) this.lan.now(this.follows());
    else if (this.rolling < 9) {
      this.lan.to(HER.roll, undefined, true);
      this.rolling = 9;
    }
    this.lan.tick(dt);

    let lift = 0;
    let open = 0;
    if (this.breathing === "gasps") {
      const v = this.breathAt % 5.2;
      const pull = still ? 0 : v > 0.7 && v < 1.75 ? Math.sin(((v - 0.7) / 1.05) * Math.PI) ** 0.7 : 0;
      lift = pull * 0.02;
      open = pull;
      this.man.person.bones[bone("neck")].rotateX(-pull * 0.07);
      this.man.person.bones[bone("head")].rotateX(-pull * 0.09);
    } else {
      const v = (this.breathAt / 3.4) % 1;
      lift = 0.028 * (v < 0.4 ? Math.sin((v / 0.4) * Q) ** 2 : v < 0.9 ? Math.cos(((v - 0.4) / 0.5) * Q) ** 2 : 0);
    }
    ((this.man.person.mesh.material as THREE.ShaderMaterial).uniforms.breath.value as THREE.Vector4).w = lift;
    this.mouth(open);
    this.look(dt);
  }
}
