import type { SourceId } from "@/data/sources";

/**
 * Who speaks. A voice belongs to each of them: see tools/voice/voices.json. The people of the street are
 * named by what one hears, so that the game can give them to its own figures.
 */
export type SpeakerId =
  | "dispatcher"
  | "teacher"
  | "doctor"
  | "nurse"
  | "crew"
  /** Somebody who belongs to the ill person. */
  | "relative"
  | "man"
  | "woman"
  | "young-man"
  | "old-woman"
  | "ill-man"
  | "ill-woman";

/** The state of mind in which a line is spoken. The voice tool turns it into speed, pitch and loudness. */
export type MoodId = "calm" | "firm" | "warm" | "urgent" | "worried" | "afraid" | "unsure" | "weak" | "relieved";

/**
 * One line, spoken as one recording. In English the ill person may be a man, a woman or somebody of whom
 * nothing is known yet: {he}, {him}, {his}, {is}, {has}, {does} and {s} stand for the three forms, and such
 * a line is recorded three times. Vietnamese needs no forms.
 */
export interface Line {
  who: SpeakerId;
  mood: MoodId;
  en: string;
  vi: string;
  /** A medical sentence carries its sources. */
  sources?: readonly SourceId[];
}

export type Form = "m" | "f" | "n";
