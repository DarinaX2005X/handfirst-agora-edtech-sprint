import type { FindingId, PracticeId, Way } from "@/practice/types";

/**
 * People who learn together. A class has a trainer who holds the key to it. A family has none: everybody
 * in it is equal and sees that the others have practised.
 */
export type Kind = "class" | "family";

/** The most people in one of each. */
export const MOST = { class: 25, family: 6 } as const satisfies Record<Kind, number>;

/** One practice that somebody has decided to show. There is no picture in it, and none can be made from it. */
export interface Shown {
  p: PracticeId;
  /** Milliseconds since 1970. */
  at: number;
  way: Way;
  /** What was measured. In a family this stays empty. */
  v: Partial<Record<FindingId, number>>;
}

export interface Person {
  id: string;
  name: string;
  since: number;
  shown: Shown[];
}

/** One emergency that several people of a family have gone through together. */
export interface Round {
  at: number;
  /** Ids of those who took part. */
  who: string[];
  /** Seconds from the first push to the end. */
  lasted: number;
  /** Seconds of it in which nobody pushed. */
  still: number;
  /** Seconds without a push at each change, in their order. */
  changes: number[];
}

export interface About {
  kind: Kind;
  name: string;
  /** The trainer, as the learners know them. Empty in a family. */
  lead: string;
  /** The day of the class, YYYY-MM-DD. Null in a family. */
  day: string | null;
  skills: PracticeId[];
  /** A few words of the trainer to everybody. */
  note: string;
  /** The day of the next course, when there is one. */
  next: string | null;
  made: number;
  /** After this moment everything about the class is deleted. */
  ends: number;
}

/** What anybody sees who opens the link of a class. No names of learners. */
export interface Door extends About {
  /** Which class this is, so that a device knows whether it is in it already. It opens nothing. */
  place: string;
  /** How many are in it, and how many of them have shown a practice. */
  people: number;
  practised: number;
  full: boolean;
}

/** What the trainer sees. */
export interface LeadView extends About {
  /** The end of the learners' link. It cannot be guessed, so it always works. */
  invitation: string;
  /** Eight letters and digits for the board. */
  code: string;
  people: Person[];
}

/** What somebody in the class sees: the class and only their own practices. In a family, everybody. */
export interface MyView extends Door {
  /** The end of the common link, which is no secret among those who came in through it. */
  invitation: string;
  me: Person;
  /** Did this person make the family, or have they been in it the longest since that one left? */
  maker: boolean;
  /** Only in a family. */
  others: Person[];
  rounds: Round[];
}

/** Why a request came to nothing. The words for each are in `words.ts`. */
export type Refusal =
  /** No class at this address: wrong, replaced or over. All three look the same on purpose. */
  | "nothing"
  | "full"
  /** Something in the request cannot be taken. */
  | "wrong"
  | "often"
  /** Many wrote at the same moment, or the store did not answer. Trying again helps. */
  | "busy"
  /** This copy of the site has no place to keep classes. */
  | "nowhere"
  /** The trainer's page was opened with its short address, and this device does not know the key. */
  | "keyless"
  /** The device has no connection. */
  | "offline";

export interface MakeClass {
  kind: "class";
  key: string;
  name: string;
  lead: string;
  day: string;
  skills: PracticeId[];
}
export interface MakeFamily {
  kind: "family";
  key: string;
  name: string;
  /** How the others call the one who makes it. */
  me: string;
}
export type Make = MakeClass | MakeFamily;

export type LeadChange = Partial<{
  name: string;
  lead: string;
  day: string;
  skills: PracticeId[];
  note: string;
  next: string | null;
  /** Take a person out, with everything they have shown. */
  remove: string;
  /** A new link and code for learners; the old ones open nothing from then on. */
  renew: true;
}>;

export type MyChange = Partial<{
  name: string;
  show: Shown[];
  /** Take back one practice: `p` and `at` name it. */
  hide: { p: PracticeId; at: number };
  round: Round;
  /** Only in a family. */
  renew: true;
  remove: string;
}>;
