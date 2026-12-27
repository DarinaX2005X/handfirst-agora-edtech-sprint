/**
 * The words a call is made of. Everything here is plain data: a call can be played, saved and
 * looked at without a browser, a microphone or a voice.
 */

export type Lang = "en" | "vi";
export type Text = Record<Lang, string>;

/* ------------------------------------------------------------------ facts */

/** What a dispatcher needs to know. The first ones decide about life. */
export type FactId =
  | "place"
  | "happened"
  | "awake"
  | "breathing"
  | "people"
  | "age"
  | "bleeding"
  | "danger"
  | "phone";

export type ProblemId =
  | "collapse"
  | "choking"
  | "bleeding"
  | "stroke"
  | "seizure"
  | "burn"
  | "chest-pain"
  | "breathing-trouble"
  | "allergy"
  | "drowning"
  | "electricity"
  | "traffic"
  | "fall"
  | "injury"
  | "poison"
  | "low-sugar"
  | "heat"
  | "birth"
  | "unwell";

export type DangerId = "traffic" | "fire" | "electricity" | "water" | "gas" | "violence" | "falling";

export interface Place {
  /** The place in the caller's own words. */
  says: string;
  /** Whether a crew could find it. */
  enough: boolean;
  /** What is missing when it is not enough. */
  lacks: "number" | "name" | "all" | null;
}

export interface Age {
  years: number | null;
  /** Known when no number was said, or when it follows from the number. */
  group: "baby" | "child" | "teen" | "adult" | "old";
}

export interface FactValues {
  place: Place;
  happened: ProblemId[];
  /** `dazed`: confused, half awake, very sleepy. */
  awake: "yes" | "no" | "dazed";
  /**
   * `yes`: breathes, and nobody said how. `hard`: fights for air. `odd`: gasps now and then, snores or
   * gurgles, barely breathes. For somebody who does not wake up, `odd` and `hard` mean a cardiac arrest.
   */
  breathing: "normal" | "yes" | "hard" | "odd" | "none";
  people: number | "many";
  age: Age;
  bleeding: "none" | "some" | "heavy";
  /** An empty list: the caller has said that there is no danger. */
  danger: DangerId[];
  /** Digits only, or "this": the phone in the hand. */
  phone: string;
}

/* ---------------------------------------------------------- understanding */

/** What a caller does with a sentence, apart from giving facts. */
export type ActId =
  | "yes"
  | "no"
  | "dont-know"
  | "help"
  | "repeat"
  | "how-long"
  | "hold-on"
  | "ok"
  | "doing"
  | "cannot"
  | "tired"
  | "afraid"
  | "alone"
  | "helper-here"
  | "doctor-here"
  | "aed-here"
  | "no-aed"
  /** The machine has spoken: press the button, or go on pushing. */
  | "aed-shock"
  | "aed-no-shock"
  /** "Do not touch the patient", "analysing". */
  | "aed-clear"
  /** "Nothing is happening": somebody works and sees no success. */
  | "no-change"
  | "phone-dying"
  /* questions of the caller that a dispatcher hears every day */
  | "ask-drink"
  | "ask-move"
  | "ask-drive"
  /** What only the dispatcher can hear, see context.ts: "his breathing changed", "the breaths are done". */
  | "breath-changed"
  | "breaths-done"
  /** "She coughed", "he moved his hand", while somebody pushes on the chest. */
  | "sign-of-life"
  /** Froth in front of the mouth, which is not vomit. */
  | "foam"
  /** "I can swim, should I go in?", "should I make him throw up?" */
  | "ask-water"
  /** "We have naloxone", "I gave him the pen", "should I give a second one?" */
  | "naloxone"
  | "pen-given"
  | "ask-second-pen"
  | "ask-cord"
  /** "Somebody runs to look for a defibrillator." */
  | "aed-coming"
  /** "I press on his belly to get the water out", "xốc nước". */
  | "ask-drain"
  | "ask-vomit"
  /** "I do not want to live." */
  | "despair"
  /** "I am so cold", from somebody who lies outside. */
  | "cold"
  /** A birth: the baby is there. */
  | "baby-out"
  | "crew-here"
  | "bye"
  /* changes during the call */
  | "stopped-breathing"
  | "breathes-again"
  | "woke-up"
  | "passed-out"
  | "vomits"
  | "got-worse"
  | "got-better"
  | "thing-out"
  | "fit-over";

export interface Heard<F extends FactId = FactId> {
  value: FactValues[F];
  /** The words of the caller it was taken from. */
  quote: string;
  /** Where these words stand in the sentence. Only the place tells it. */
  from?: number;
  to?: number;
}

export type Facts = { [F in FactId]?: Heard<F> };

export type Question = FactId | Check;
export type Check = "confirm" | "pregnant" | "power" | "safe" | "cough";

export interface Said {
  text: string;
  /** Other readings of the same sound. One is taken only when it answers the question and `text` does not. */
  others?: string[];
  lang: Lang;
  /**
   * What the dispatcher has just asked. "Yes", "62" or "the big market" mean nothing without it.
   * The others are answered with yes or no: is the address right, is she pregnant, is the power off,
   * are you all safe, can he still cough.
   */
  asked?: Question | null;
  /** Whether the caller is known to be the ill person. Null: not known yet. */
  self?: boolean | null;
}

export interface Understanding {
  facts: Facts;
  /** What the caller says not to know. */
  unknown: FactId[];
  acts: ActId[];
  /** Who is ill, in the caller's words: "my father", "mẹ tôi". */
  who: Who | null;
  /** What about this person forbids the usual instructions. */
  body: Body;
  /** The caller speaks about himself. Null: cannot be told. */
  self: boolean | null;
  /** The whole sentence, as it was heard. */
  said?: string;
  /** 0 to 1: how much of the sentence is only fear. */
  panic: number;
  /** A danger that is only named as the reason of the harm: "he coughs from the smoke". */
  from?: DangerId[];
  /** A phone number was begun and is too short to be one. */
  cutNumber?: boolean;
  /** One half of the address: a button says it, or "number 86" when the street is known. */
  part?: { kind: "street" | "number" | "near"; says: string };
  /** Both halves, when the scene knows the names that were said. */
  parts?: { kind: "street" | "number" | "near"; says: string }[];
  /** "No, the street is another one": which half has to be told again. */
  amiss?: "street" | "number" | "all";
  /** It tells what has just changed, in the middle of a question about something else. */
  news?: boolean;
  /** The meaning was given with the words and not guessed from them. */
  sure?: boolean;
}

export interface Who {
  /** "my father", "a customer", "ba tôi". */
  says: string;
  sex: "male" | "female" | null;
  /** Certainly grown up, certainly a child. Null: "my son" may be four weeks or forty years old. */
  grown: boolean | null;
}

/** True or false when the caller has said it, null when nobody has. */
export interface Body {
  /** Never press this belly. */
  pregnant: boolean | null;
  /** The arms do not reach around. */
  large: boolean | null;
  wheelchair: boolean | null;
  /** Of somebody who is choking. Whoever coughs loudly is left alone, whoever cannot needs blows. */
  cough: "strong" | "weak" | "none" | null;
}

/**
 * The one place where a sentence gets its meaning. The rules in `understand/` answer at once and need
 * nothing. A language model with the same output may take their place later: see `understand/index.ts`.
 */
export type Understand = (said: Said) => Understanding | Promise<Understanding>;
