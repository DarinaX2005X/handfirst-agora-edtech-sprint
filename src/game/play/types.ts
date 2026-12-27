import type { ActId, EmergencyId, Verdict } from "@/lessons/rules";
import type { HearingFailure } from "@/call";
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
export type Question = { title: Text; line?: Text; answers: { label: Text; run: () => void }[]; since: number; seconds: number; tall?: boolean };

/** What somebody who was there can tell the crew: what has happened, and what has been done. */
export type Report = { first: Told; done: Told };
/** What is true, and what sounds just the same and is not. */
export type Told = { right: Text; wrong: Text[] };

export type Entry = {
  act: ActId;
  at: number;
  /** "missed": it was not done, and something came of it. */
  verdict: Verdict | "missed";
  why: Said | null;
  skill: LessonId;
  /** Other words for it on the line of time. */
  label?: Text;
  /** Whom the player asked to do it. */
  who?: string;
  /** Who did it, when it was not the player. */
  by?: string;
};

/** What the interface draws. It is replaced as a whole when something changes. */
export type View = {
  phase: "before" | "down" | "crew" | "over";
  /** Seconds since it happened; null as long as the player has not noticed anything. */
  clock: number | null;
  since: Text;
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
  /** Blows on a back or pulls into a belly, counted in fives, or weight held on a wound. */
  strike: { kind: "blows" | "thrusts" | "hold"; n: number; power: number; at: readonly [number, number, number]; note: Text } | null;
  selected: string | null;
  /** The player kneels beside somebody, and what the operator says must not lie over him. */
  kneels: boolean;
};

/** How a run ended, in words and numbers. */
export type Account = {
  title: Text;
  line: Text;
  figures: { value: string; label: Text }[];
  most: { what: Text; missed: Said; skill: LessonId } | null;
  /** What the band at the bottom shows. */
  band: Text;
  /** The first line of the film. */
  opening: Text;
};

export type PhoneView = {
  stage: "dial" | "ringing" | "talk" | "quiet" | "ended";
  digits: string;
  speaker: boolean;
  /** What the dispatcher wants to know: four numbers are laid out in another way than four sentences. */
  asks: string | null;
  /** The answers to it. When something has happened that he does not know, the news stands before them. */
  answers: { label: Text; run: () => void; news?: boolean }[];
  line: Text | null;
  /** The same sentence by sentence, and which of them is being spoken. */
  says: string[];
  saying: number;
  seconds: number;
  eta: number | null;
  /** The phone is in the hand, not on the ground. */
  held: boolean;
  /** Speaking aloud: whether it is on, whether the microphone is open, and the words so far. */
  ear: { on: boolean; open: boolean; words: string; notice: string; failure: HearingFailure | null };
};
