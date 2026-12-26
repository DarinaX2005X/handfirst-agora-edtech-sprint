/**
 * What each step of a lesson is about, as points the learner has to see: `seen.test.ts` looks at them through the
 * camera of the step at both sizes of window. A picture in which they are hidden teaches nothing, however good it looks.
 */
type V = readonly [number, number, number];
export type Point =
  /** A point on the resting body of somebody (metres, as the figure stands), carried along by a bone. */
  | { who: string; on: string; at: V; slack?: number; wide?: number; name: string }
  /** A part of a hand. What lies on top of it may hide it by `slack`: the other hand, for example. `wide` is the radius of the disc that has to be free. */
  | { who: string; hand: "L" | "R"; part?: "heel" | "back" | "palm" | "index" | "thumb"; slack?: number; wide?: number; name: string }
  /** The middle of a thing. */
  | { thing: string; at?: V; slack?: number; wide?: number; name: string };

export type Look = {
  picture: string;
  /** What the learner has done before he looks: methods of the room, and how long ago. */
  after?: [method: string, value?: unknown][];
  wait?: number;
  see: Point[];
};

const mouth = (who: string): Point => ({ who, on: "head", at: [0, 1.509, 0.112], name: `mouth of ${who}` });
const nose = (who: string): Point => ({ who, on: "head", at: [0, 1.546, 0.13], name: `nose of ${who}` });
const chest = (who: string): Point => ({ who, on: "chest", at: [0, 1.25, 0.12], slack: 0.05, name: `chest of ${who}` });
const eyes = (who: string): Point => ({ who, on: "head", at: [0, 1.585, 0.105], slack: 0.04, name: `eyes of ${who}` });
/** Two hands on a chest: the back of the upper one, under which the other one presses. */
const press = (who: string): Point => ({ who, hand: "L", part: "back", slack: 0.05, name: `pressing hands of ${who}` });
/** The heel of the one hand that works. It is hidden by the hand itself, so that much is allowed. */
const heel = (who: string, hand: "L" | "R", slack = 0.075): Point => ({ who, hand, part: "heel", slack, name: `heel of the hand ${hand} of ${who}` });
/** Where two mouths meet. */
const kiss = (who: string): Point => ({ who, on: "head", at: [0, 1.509, 0.114], slack: 0.045, name: `mouth on mouth of ${who}` });
const hand = (who: string, side: "L" | "R", slack = 0.045): Point => ({ who, hand: side, part: "back", slack, name: `hand ${side} of ${who}` });
const thumb = (who: string, side: "L" | "R"): Point => ({ who, hand: side, part: "thumb", slack: 0.035, name: `thumb ${side} of ${who}` });
const finger = (who: string, side: "L" | "R"): Point => ({ who, hand: side, part: "index", slack: 0.035, name: `finger ${side} of ${who}` });
const knee = (who: string, side: "L" | "R"): Point => ({ who, on: `shin${side}`, at: [side === "L" ? 0.1 : -0.1, 0.47, 0.05], slack: 0.09, wide: 0.1, name: `knee ${side} of ${who}` });
const blades = (who: string): Point => ({ who, on: "chest", at: [0, 1.26, -0.122], slack: 0.08, name: `back of ${who}` });

export const MUST: Record<string, Look[]> = {
  compressions: [
    { picture: "found", see: [mouth("minh"), chest("minh")] },
    { picture: "answer", see: [hand("lan", "L"), hand("lan", "R", 0.07), mouth("minh")] },
    { picture: "call", see: [hand("lan", "L", 0.08), eyes("lan")] },
    { picture: "breath", see: [mouth("minh"), nose("minh"), chest("minh")] },
    { picture: "hands", see: [press("lan")] },
    { picture: "speed", see: [press("lan"), eyes("lan")] },
    { picture: "goon", see: [press("lan"), eyes("nam")] },
    { picture: "goon", after: [["picked", 0]], see: [press("lan")] },
    { picture: "goon", after: [["picked", 1]], see: [press("lan")] },
  ],
  "defibrillator-round": [
    { picture: "aed-arrives", see: [{ thing: "machine", at: [0, 0.05, 0], slack: 0.15, name: "machine" }, press("lan")] },
    { picture: "aed-switch-on", see: [finger("mai", "R"), press("lan")] },
    { picture: "aed-switch-on", after: [["jolt"]], wait: 0.17, see: [finger("mai", "R")] },
    { picture: "aed-bare-chest", see: [hand("mai", "L"), hand("mai", "R"), chest("dressed")] },
    { picture: "aed-pads", see: [{ thing: "marks.0", slack: 0.05, name: "place of the first pad" }, { thing: "marks.1", slack: 0.05, name: "place of the second pad" }] },
    { picture: "aed-clear", after: [["breathe", "relative-holds-hand"]], see: [hand("wife", "L", 0.1), hand("lan", "L"), hand("lan", "R"), chest("bared")] },
    { picture: "aed-clear", after: [["breathe", "all-clear"]], see: [chest("bared"), hand("lan", "L"), hand("lan", "R"), finger("mai", "R")] },
    { picture: "aed-after-shock", see: [hand("lan", "R", 0.08), chest("bared")] },
    { picture: "aed-after-shock", after: [["picked", 0]], see: [press("lan")] },
    { picture: "aed-no-shock", see: [press("lan"), { thing: "screen", slack: 0.05, name: "screen of the machine" }] },
  ],
  "child-compressions": [
    { picture: "child-found", see: [mouth("small"), hand("lan", "L")] },
    { picture: "child-call", see: [hand("lan", "L", 0.08), eyes("lan")] },
    { picture: "child-breath", see: [mouth("small"), nose("small"), chest("small"), eyes("lan")] },
    { picture: "child-breaths", see: [kiss("small"), chest("small")] },
    { picture: "child-hands", see: [hand("lan", "L", 0.06)] },
    { picture: "child-hands", after: [["picked", 1]], see: [press("lan")] },
    { picture: "child-depth", see: [hand("lan", "L", 0.06)] },
    { picture: "child-speed", see: [hand("lan", "L", 0.06), eyes("lan")] },
    { picture: "child-round", after: [["picked", 3]], see: [kiss("small"), chest("small")] },
    { picture: "child-round", after: [["picked", 4]], see: [hand("lan", "L", 0.06)] },
  ],
  "baby-compressions": [
    { picture: "baby-found", see: [mouth("small")] },
    { picture: "baby-call", see: [hand("lan", "L", 0.08)] },
    { picture: "baby-head", see: [mouth("small"), nose("small"), eyes("small")] },
    { picture: "baby-head", after: [["picked", 0]], see: [mouth("small"), nose("small"), eyes("small")] },
    { picture: "baby-breath", see: [mouth("small"), chest("small"), eyes("lan")] },
    { picture: "baby-breaths", see: [kiss("small"), chest("small")] },
    { picture: "baby-thumbs", after: [["to-place"]], see: [thumb("lan", "L"), thumb("lan", "R")] },
    { picture: "baby-depth", see: [thumb("lan", "L"), chest("small")] },
    { picture: "baby-speed", see: [thumb("lan", "L")] },
    { picture: "baby-home", see: [thumb("lan", "L"), thumb("lan", "R")] },
    { picture: "baby-round", after: [["picked", 3]], see: [kiss("small"), chest("small")] },
    { picture: "baby-round", after: [["picked", 4]], see: [thumb("lan", "L")] },
  ],
  "baby-choking": [
    { picture: "baby-choking-found", see: [mouth("babies.0")] },
    { picture: "baby-choking-call", see: [eyes("father")] },
    { picture: "baby-face-down", after: [["jolt"]], see: [blades("baby"), hand("lan", "L")] },
    { picture: "baby-blows", see: [blades("baby"), hand("lan", "R")] },
    { picture: "baby-blows", after: [["push"]], wait: 0.17, see: [heel("lan", "R")] },
    { picture: "baby-turn", after: [["jolt"]], see: [chest("baby")] },
    { picture: "baby-pushes", see: [{ ...finger("lan", "R"), slack: 0.06 }, mouth("baby")] },
    { picture: "baby-limp", see: [mouth("baby"), chest("baby")] },
    { picture: "baby-limp", after: [["picked", 0]], wait: 2.6, see: [thumb("lan", "L")] },
  ],
  "back-blows": [
    { picture: "choking-found", see: [mouth("guest"), hand("guest", "L")] },
    { picture: "choking-cough", see: [mouth("row.0")] },
    { picture: "choking-lean", after: [["jolt"]], see: [hand("lan", "L", 0.08), { who: "lan", hand: "R", part: "index", slack: 0.03, wide: 0.03, name: "her hand on the chest" }, mouth("guest")] },
    { picture: "choking-place", after: [["to-place"]], see: [heel("lan", "L")] },
    { picture: "choking-blows", see: [blades("guest")] },
    { picture: "choking-blows", after: [["push"]], wait: 0.18, see: [heel("lan", "L")] },
    { picture: "choking-next", after: [["picked", 0]], see: [{ thing: "his", slack: 0.1, name: "phone of the cook" }] },
    { picture: "choking-next", after: [["picked", 1]], see: [hand("lan", "L", 0.09)] },
  ],
  "abdominal-thrusts": [
    { picture: "thrust-who", see: [mouth("man")] },
    { picture: "thrust-behind", after: [["jolt"]], see: [hand("lan", "L", 0.03), heel("lan", "L", 0.05)] },
    { picture: "thrust-fist", see: [hand("lan", "R", 0.07)] },
    { picture: "thrust-fist", after: [["to-place"]], see: [hand("lan", "L")] },
    { picture: "thrust-pull", after: [["push"]], wait: 0.18, see: [hand("lan", "L", 0.03), heel("lan", "L", 0.05)] },
    { picture: "thrust-turns", after: [["picked", 1]], see: [blades("man")] },
    { picture: "thrust-turns", after: [["picked", 2]], see: [hand("lan", "L")] },
    { picture: "thrust-turns", after: [["picked", 3]], see: [{ thing: "mobile", slack: 0.09, name: "phone on the table" }] },
    { picture: "thrust-limp", see: [eyes("lan")] },
    { picture: "thrust-limp", after: [["picked", 0]], wait: 3.2, see: [press("lan")] },
    { picture: "thrust-after", see: [mouth("man")] },
  ],
  "recovery-position": [
    { picture: "side-who", see: [mouth("man"), chest("man")] },
    { picture: "side-arm", after: [["jolt"]], see: [hand("man", "L", 0.08), hand("lan", "R", 0.08)] },
    { picture: "side-cheek", after: [["jolt"]], see: [hand("lan", "R", 0.06), mouth("man")] },
    { picture: "side-knee", after: [["jolt"]], see: [knee("man", "R"), hand("lan", "L", 0.06), hand("lan", "R", 0.06)] },
    { picture: "side-roll", after: [["jolt"]], wait: 0.45, see: [hand("lan", "R", 0.09)] },
    { picture: "side-roll", after: [["jolt"]], wait: 2.4, see: [knee("man", "R")] },
    { picture: "side-head", after: [["picked", 0]], see: [mouth("man"), nose("man"), finger("lan", "L")] },
    { picture: "side-watch", see: [mouth("man")] },
  ],
  "wound-pressure": [
    { picture: "wounds", see: [{ thing: "wound", slack: 0.05, name: "wound" }] },
    { picture: "wound-press", after: [["push"]], see: [press("lan")] },
    { picture: "wound-call", after: [["picked", 0]], see: [{ thing: "hers", slack: 0.1, name: "phone" }, press("lan")] },
    { picture: "wound-glass", see: [{ thing: "glass", slack: 0.05, name: "glass" }] },
    { picture: "wound-glass", after: [["picked", 0]], see: [hand("lan", "L"), hand("lan", "R"), { thing: "glass", slack: 0.05, name: "glass" }] },
    { picture: "wound-soaked", after: [["picked", 0]], see: [press("lan"), { thing: "second", slack: 0.06, name: "second towel" }] },
    { picture: "wound-pale", after: [["picked", 0], ["picked", 1]], see: [press("lan"), { thing: "seat", at: [0, 0.3, 0], slack: 0.3, name: "stool under the legs" }, mouth("pale")] },
    { picture: "wound-band", after: [["picked", 0], ["picked", 1], ["picked", 2], ["picked", 3], ["picked", 4]], wait: 3, see: [press("lan"), { thing: "stick", slack: 0.05, name: "stick of the band" }] },
  ],
};
