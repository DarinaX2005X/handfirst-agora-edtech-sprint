import type { ActId, EmergencyId, Verdict } from "@/lessons/rules";
import type { LessonId, Said, Text } from "@/lessons/types";

export type Level = "easy" | "medium" | "hard";
export type { ActId, EmergencyId, Text };

/** Something one can do at this moment. `at` hangs it in the world, without it it lies at the bottom of the screen. */
export type Option = {
  id: string;
  label: Text;
  at?: readonly [number, number, number];
  /** The next right thing, shown only where the level shows it. */
  next?: boolean;
  /** Belongs to a person one has turned to. */
  person?: string;
  run: () => void;
};

export type Bubble = { id: number; who: string; name: Text | null; text: Text; until: number; tone: "talk" | "shout" | "phone" | "me" | "machine" };

/** A question one has to answer by looking. */
export type Question = { title: Text; line?: Text; answers: { label: Text; run: () => void }[]; since: number; seconds: number };

export type Entry = {
  act: ActId;
  at: number;
  /** "missed": it was not done, and something came of it. */
  verdict: Verdict | "missed";
  why: Said | null;
  skill: LessonId;
  /** Who did it, when it was not the player. */
  by?: string;
};

/** What the interface draws. It is replaced as a whole when something changes. */
export type View = {
  phase: "before" | "down" | "crew" | "over";
  /** Seconds since it happened. */
  clock: number;
  /** Seconds of play: bars and bubbles count by it. */
  now: number;
  options: Option[];
  bubbles: Bubble[];
  question: Question | null;
  /** One line that says what to do next, on the easy level. */
  guide: Text | null;
  /** What the hands are doing, with a bar that fills. */
  doing: { label: Text; from: number; seconds: number } | null;
  phone: PhoneView | null;
  push: { count: number; rate: number | null; note: Text | null; tired: boolean; other: boolean } | null;
  selected: string | null;
};

export type PhoneView = {
  stage: "dial" | "ringing" | "talk" | "quiet" | "ended";
  digits: string;
  speaker: boolean;
  answers: { label: Text; run: () => void }[];
  line: Text | null;
  seconds: number;
  eta: number | null;
  /** The phone is in the hand, not on the ground. */
  held: boolean;
};
