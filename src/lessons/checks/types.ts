import type { PracticeId } from "@/practice/types";
import type { LessonId, Said, Text } from "../types";

/** The call to the ambulance has checks of its own. */
export type Topic = LessonId | "call";

/**
 * A short check for coming back: a moment from ordinary life, one decision, and then the hands.
 * It takes about a minute.
 */
export interface Check {
  id: string;
  topic: Topic;
  /** What one sees and hears. Nothing in it gives the answer away. */
  story: Text;
  question: Text;
  /** Exactly one is right. The order is shuffled every time. */
  answers: { text: Text; right: boolean; say: Said }[];
  /** What happens next and what the hands have to do now. */
  then: { story: Text; do: Do };
}

/**
 * The doing. With a practice the camera counts. Otherwise the learner does it on a doll, with a person, aloud,
 * or on a cushion in a way for which there is no practice: then no button may lead to another movement.
 */
export type Do =
  | { with: PracticeId; seconds?: number; times?: number; say: Text }
  | { with: "doll" | "person" | "voice" | "cushion"; say: Text };
