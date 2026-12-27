/**
 * What a screen needs to know about a practice. How the hands are seen stays inside:
 * a screen that can show one practice can show all of them.
 */

export type PracticeId =
  | "compressions"
  | "child-compressions"
  | "baby-compressions"
  | "defibrillator-round"
  | "wound-pressure"
  | "back-blows"
  | "abdominal-thrusts";

/**
 * What does the measuring. Some practices can be done in more than one way. With "led" nothing is
 * measured: the practice says when, and the learner answers a question at the end.
 */
export type Way = "camera" | "phone" | "led";

export interface PracticeInfo {
  id: PracticeId;
  ways: Way[];
  /** Things from the home that the learner needs. Texts are in words.ts. */
  things: ThingCode[];
  /** How many repetitions end the practice by themselves. Null: it ends by time or by stop(). */
  target: number | null;
  /** Milliseconds after which it ends by itself. Null: it ends by count or by stop(). */
  length: number | null;
  /** Megabytes the first start loads, for an honest line beside the button. */
  loads: number;
  /**
   * What the counting has been tried on so far: films of real people doing exactly this, films of
   * something close to it, or only calculated movements. README.md has the numbers. "nothing" for
   * a practice that only leads.
   */
  tried: "films" | "close" | "calculated" | "nothing";
}

export type ThingCode = "cushion" | "small-cushion" | "towel" | "two-sheets" | "phone" | "floor" | "chair";

/* ------------------------------------------------------------------ state */

export type Stage =
  /** Nothing has been asked for yet. */
  | "idle"
  /** The browser is asking the person for the camera or the motion sensor. */
  | "asking"
  /** The models are on their way: see `loading`. */
  | "loading"
  /** The picture is there, but not everything can be seen yet: see `trouble`. */
  | "placing"
  /** Enough can be seen. The learner may begin. */
  | "ready"
  /** The movement has begun and is being measured. */
  | "doing"
  /** Over: `result` is there. */
  | "finished"
  /** It cannot go on: see `failure`. */
  | "failed";

export type FailureCode =
  | "camera-refused"
  | "camera-missing"
  | "camera-busy"
  | "motion-refused"
  | "motion-missing"
  | "needs-https"
  | "not-loaded"
  | "too-slow"
  | "broken";

/** Why the code cannot see enough at this moment, the most important first. */
export type TroubleCode =
  /** The camera is on, but its picture has stopped. The practice is starting it again by itself. */
  | "no-picture"
  /** The device is so busy that pushes fall between two pictures. */
  | "busy"
  | "nobody"
  | "too-dark"
  | "too-far"
  | "arms-hidden"
  | "hands-hidden"
  /** The whole picture moves: somebody carries the camera, or it stands on something soft. */
  | "camera-moves"
  | "phone-moved"
  | "phone-too-quiet";

/** One short thing to say to the learner while the hands are at work. */
export type HintCode =
  | "faster"
  | "slower"
  | "good-rhythm"
  | "go-on"
  | "straighten-arms"
  | "whole-body"
  | "swing-more"
  | "cushion-beside"
  | "press-again"
  | "both-hands"
  | "keep-holding"
  | "stand-clear"
  /** Everybody is away, and the machine has not decided yet. */
  | "machine-looks"
  /** The moment of the shock, and what comes at once after it. */
  | "shock-given"
  | "start-again";

export type Unit = "per-minute" | "times" | "seconds" | "share" | "degrees" | "metres-per-second";

/**
 * A number that is alive during the practice. `value` is null while it is not known,
 * and then the screen says so instead of showing an old number.
 */
export interface Reading {
  id: ReadingId;
  value: number | null;
  unit: Unit;
  /** The range to stay in, when there is one. */
  goal?: { min?: number; max?: number };
  /** Where the value stands against the goal. */
  stands: "below" | "inside" | "above" | "unknown";
}

export type ReadingId =
  | "count"
  | "rate"
  | "pause"
  | "arms"
  | "swing"
  | "held"
  | "left"
  /** Which movement is due now in a practice that leads. Nobody has counted it. */
  | "turn";

export interface PracticeState {
  stage: Stage;
  /** 0 to 1 while loading. */
  loading: number;
  failure: FailureCode | null;
  trouble: TroubleCode[];
  hint: HintCode | null;
  /** Milliseconds since the first counted movement. */
  elapsed: number;
  /** The main number first. */
  readings: Reading[];
  /** For practices with an order (the round with a defibrillator): what is due now. */
  step: StepCode | null;
  result: PracticeResult | null;
}

export type StepCode = "compress" | "touch" | "fist" | "pad-one" | "pad-two" | "clear" | "shock" | "hold" | "blows" | "thrusts";

/* ----------------------------------------------------------------- events */

/** Things that happen at one moment. A sound, a pulse or a mark on the screen hangs on these. */
export type PracticeEvent =
  /**
   * One compression, blow or thrust. `at` is the moment of the deepest point or the strike. The
   * first movements are told at once as "unsure", so that a learner sees that they are seen.
   */
  | ({ type: "rep"; n: number } & Rep)
  /** Now it is known what the first movements were: this is the whole list up to here, instead of what was told. */
  | { type: "recount"; at: number; reps: Rep[] }
  /** The movement stopped (`length` 0), or has begun again after a gap (`length` in milliseconds). */
  | { type: "pause"; at: number; length: number; over: boolean }
  | { type: "step"; at: number; step: StepCode; done: boolean }
  /** The moment for the next movement in a practice that leads. */
  | { type: "cue"; at: number; n: number; of: number }
  /** The code has stopped seeing enough, or sees enough again. */
  | { type: "sight"; at: number; enough: boolean; trouble: TroubleCode[] }
  | { type: "finished"; at: number; result: PracticeResult };

export type RepQuality = "good" | "too-fast" | "too-slow" | "weak" | "unsure";

/* ----------------------------------------------------------------- result */

/** One thing that was looked at. `verdict` is "unsure" whenever the code did not see enough to tell. */
export interface Finding {
  id: FindingId;
  verdict: "good" | "not-yet" | "unsure";
  value: number | null;
  unit: Unit;
  goal?: { min?: number; max?: number };
}

export type FindingId =
  | "count"
  | "rate"
  | "in-rhythm"
  | "longest-pause"
  | "straight-arms"
  | "hands"
  | "swung"
  | "held-time"
  | "lifted"
  | "pad-places"
  | "time-to-shock"
  | "hands-off"
  | "restart";

/** Things that matter for a real person and that nothing here can measure. The screen names them. */
export type NotMeasured = "depth" | "force" | "release" | "place-on-chest" | "breaths" | "place-on-back" | "place-on-belly" | "arms" | "hand-part" | "bleeding" | "real-person";

export interface Rep {
  at: number;
  quality: RepQuality;
  rate: number | null;
  swing?: number;
  /** With several people around one cushion: the side of the picture this one came from. Null: near the middle. */
  side?: Side | null;
}

export type Side = "left" | "right";

export interface PracticeResult {
  practice: PracticeId;
  way: Way;
  /** Milliseconds from the first to the last counted movement. */
  lasted: number;
  findings: Finding[];
  notMeasured: NotMeasured[];
  reps: Rep[];
  pauses: { at: number; length: number }[];
  /** Share of the time in which the code saw enough, 0 to 1. Below about 0.7 the numbers are a guess. */
  seen: number;
  /** The one thing to do differently next time. Null when there is nothing to say. */
  next: HintCode | null;
  /** What nothing here can see and only the learner knows. Null when there is nothing to ask. */
  ask: QuestionCode | null;
}

export type QuestionCode = "pulled-up" | "swung-through" | "leaned";
export type AnswerCode = "yes" | "partly" | "no";

/* --------------------------------------------------------------- the view */

export interface Point {
  x: number;
  y: number;
}

/**
 * What the code sees in this moment, for a drawing over the picture. All points run from 0 to 1
 * across the camera picture as the camera gives it. If the video is shown like a mirror, mirror
 * the drawing with it.
 */
export interface Sight {
  at: number;
  /** Width divided by height of the camera picture. */
  aspect: number;
  /** Shoulder, elbow, wrist; how sure each arm is, 0 to 1. */
  arms: { side: "left" | "right"; points: [Point, Point, Point]; sure: number }[];
  /** Twenty-one points of each hand, in the usual MediaPipe order. */
  hands: { side: "left" | "right"; points: Point[]; sure: number }[];
  /** Outline of the cushion or another thing, when the practice looks for one. */
  thing: Point[] | null;
  /** Where the learner should put something. The radius is in heights of the picture. */
  places: { id: StepCode | "cushion"; x: number; y: number; r: number; done: boolean }[];
  /** Where the head of the person would be, when the place of the chest is known. A cushion has none. */
  head?: Point & { r: number };
  /** The movement itself, -1 (up) to 1 (down), for a line or a bar that moves with the hands. */
  push: number | null;
  /** Milliseconds of work per picture and pictures per second. */
  cost: { work: number; fps: number };
}

/* -------------------------------------------------------------- the thing */

export interface PracticeOptions {
  way?: Way;
  /** The camera picture is played here. Without it the session still runs, and `stream` can be shown. */
  video?: HTMLVideoElement | null;
  /** Play numbers from a recording instead of a camera or a sensor. Nothing is asked and nothing loads. */
  replay?: Recording;
  /** 1 is the speed it was recorded at. */
  replaySpeed?: number;
  /** Keep the numbers of this run, so that `recording()` can give them back. */
  record?: boolean;
  /** End after this many repetitions instead of the usual number; null for no end. */
  target?: number | null;
  length?: number | null;
}

export interface Practice {
  readonly info: PracticeInfo;
  readonly state: PracticeState;
  readonly stream: MediaStream | null;
  /**
   * Call it from a click: a browser gives the camera and the motion sensor only then.
   * Resolves when the learner can be seen or the start has failed; it does not throw.
   */
  start(): Promise<void>;
  /** The same again, without loading anything twice. */
  again(): Promise<void>;
  /** Ends the run and gives the result. The camera goes off. */
  stop(): PracticeResult;
  /** Lets go of everything. Call it when the screen goes away. */
  close(): void;
  onState(listener: (state: PracticeState) => void): () => void;
  onEvent(listener: (event: PracticeEvent) => void): () => void;
  /** Runs once per picture. Draw here; do not set React state here. */
  onSight(listener: (sight: Sight) => void): () => void;
  recording(): Recording | null;
}

/* -------------------------------------------------------------- recording */

/** Numbers of one run. There is no picture in it and none can be made from it. */
export interface Recording {
  format: 1;
  practice: PracticeId;
  way: Way;
  /** Where it comes from: a computed movement, a film, or a person in front of a camera. */
  from: "computed" | "film" | "person";
  note?: string;
  aspect: number;
  looks?: Look[];
  moves?: Move[];
  /** Marks by hand, for tests: moments of real repetitions in milliseconds. */
  marks?: { reps?: number[]; pauses?: [number, number][] };
}

/** What the camera part found in one picture. */
export interface Look {
  /** Milliseconds since the start. */
  t: number;
  /** False: no model has looked at this picture, and only what moves in it (`flow`) is known. */
  looked?: false;
  /** Only hands were looked for in this picture, because no body can be seen: `pose` says nothing then. */
  only?: "hands";
  /** When the picture was taken that the model has looked at, if that was not this one: its answers come late. */
  at?: number;
  /** x, y, z, visibility of the points named in KEPT (body.ts), one after another. Null: nobody seen. */
  pose: number[] | null;
  /** Side, sureness and 21 times x, y, z. */
  hands: { side: "left" | "right"; sure: number; p: number[] }[];
  /** Cushion: outline as x, y, x, y… */
  thing?: { outline: number[]; sure: number } | null;
  /** How strongly the picture changes inside the thing, 0 to 1. */
  stir?: number;
  /**
   * How far each cell of the grid FLOW (body.ts) has moved down since the last picture, in hundred
   * thousandths of its height, and how much there is in the cell to see a movement by; row by row.
   */
  flow?: number[];
  /** Mean red, green and blue, 0 to 1, at the places the practice asked about, one after another. */
  patches?: number[];
  /** Mean brightness, 0 to 1. */
  light?: number;
  /** Milliseconds of work for this picture. */
  work?: number;
}

/** What the motion sensor of a phone gave at one moment: m/s² with gravity, degrees per second. */
export interface Move {
  t: number;
  a: [number, number, number];
  r?: [number, number, number];
}
