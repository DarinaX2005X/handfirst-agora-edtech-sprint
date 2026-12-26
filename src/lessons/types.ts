import type { SourceId } from "@/data/sources";
import type { PracticeId } from "@/practice/types";

/**
 * The shape of every lesson. A lesson is a row of steps; each step has a picture, a few words beside it
 * and one thing the learner does with it. The screen draws any lesson that has this shape.
 */

/** Every text in both languages. Vietnamese is written, not translated word for word. */
export type Text = { en: string; vi: string };

/** A medical sentence always carries its sources. */
export type Said = Text & { sources: readonly SourceId[] };

/** Two skills are lessons although nothing can check them yet. */
export type LessonId = PracticeId | "baby-choking" | "recovery-position";

/** What people around will wrongly advise, and the short answer to them. The game uses the same. */
export interface Advice {
  id: string;
  who: "relative" | "passer-by" | "vendor";
  shout: Text;
  reply: Text;
  why: Said;
}

export interface Lesson {
  id: LessonId;
  /** The address: /lessons/<slug> */
  slug: string;
  title: Text;
  /** What one learns here, in one sentence. It stands in search engines and link previews and promises no success. */
  able?: Text;
  steps: Step[];
  /** What happens in the body, one sentence or two for each picture. */
  inside?: { show: string; text: Said }[];
  advice?: Advice[];
  /** What to say to the ambulance in this emergency, in the first person. */
  call?: { fact: "place" | "what" | "breathing" | "more" | "number"; say: Text }[];
  /** How to tell that this is happening. Shown as a card to come back to, not as a step. */
  signs: { how: "see" | "hear" | "ask"; text: Said }[];
  /** The same skill on somebody else: a child, a baby, a pregnant woman, a large person. */
  others: { who: Text; text: Said }[];
  /** When to stop or to change over. */
  stop: Said[];
  /** What the practice at home needs, and what has to be said before it begins. */
  home: { things: Text; prepare: Text; safety: Text };
}

export interface Step {
  id: string;
  /** One word for the way at the bottom of the screen. */
  name: Text;
  /** The question or the order of this step, at most five words. */
  title: Text;
  /** One to three sentences beside the picture. */
  line: Said;
  /** What must not be missed: a warning, or what to do when it does not work. Always visible under the line. */
  must?: Said;
  /**
   * The same step for somebody whose hands are busy: at most twelve words, to be heard or to be read
   * from two metres away.
   */
  say: Text;
  /** Why it is done this way. Opens on demand. */
  why?: Said;
  /** The most frequent mistake, and what it does. Opens together with the reason. */
  wrong?: Said;
  /** The picture. Names are kept in `src/lesson/pictures.ts`; a new one is asked for from @design. */
  picture: string;
  task: Task;
}

/** What the learner does in a step. `done` is the answer when it has worked. */
export type Task =
  /** Nothing to do but to look and go on. */
  | { kind: "look" }
  /** Do it once or several times by pressing: shake and ask, put the pads on, tilt the head. */
  /** With `quick` each one takes its time, as a breath does, and `quick` is said to whoever hurries. */
  | { kind: "act"; act: Text; times: number; again?: Text; quick?: Text; done: Said }
  /** Dial the number of the place where the learner lives. */
  | { kind: "dial"; done: Said }
  /** Look at several short pictures and say of each which of two things it is. */
  | { kind: "tell"; choices: [Text, Text]; rounds: { show: string; is: 0 | 1; right: Said; wrong: Said }[] }
  /** Bring the hands to the right place on the body. */
  /** `near` in centimetres, when the usual distance is too far off: towards the belly, towards the throat, to the side. */
  | { kind: "place"; far: { along: Text; back: Text; side: Text }; near?: { along: number; back: number; side: number }; done: Said }
  /** Push to the right depth and let go, a number of times. */
  | { kind: "depth"; times: number; shallow: Text; deep: Text; good: Text; done: Said }
  /** Find the speed of compressions and hold it. */
  | { kind: "pace"; seconds: number; done: Said }
  /** Press and do not let go, for a number of seconds. */
  | { kind: "hold"; act: Text; seconds: number; let: Text; done: Said }
  /** Separate blows or pulls: a swing and a pause, a number of times. */
  | { kind: "strike"; act: Text; times: number; fast: Text; done: Said }
  /** A short scene runs: press when the moment has come to act, and keep still while it has not. */
  | { kind: "react"; act: Text; rounds: { show: string; press: boolean; right: Said; wrong: Said }[] }
  /** Choose from a few answers. All that are right have to be found; each answer is explained. */
  | { kind: "choose"; options: { text: Text; right: boolean; say: Said }[] }
  /** Put the steps into the right order. They are given here in the right one. */
  | { kind: "order"; items: Text[]; slip: Text; done: Said };
