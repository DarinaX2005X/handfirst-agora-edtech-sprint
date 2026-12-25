import type { Lang } from "../types";
import { DISPATCHER } from "./dispatcher";
import { PEOPLE } from "./people";
import type { Form, Line, MoodId, SpeakerId } from "./types";

export type { Form, Line, MoodId, SpeakerId } from "./types";
export { DISPATCHER } from "./dispatcher";
export { PEOPLE } from "./people";

export const LINES = { ...DISPATCHER, ...PEOPLE } as const;
export type LineId = keyof typeof LINES;
export type DispatcherLineId = keyof typeof DISPATCHER;
export type PeopleLineId = keyof typeof PEOPLE;

const FORMS: Record<Form, Record<string, string>> = {
  m: { he: "he", him: "him", his: "his", is: "is", has: "has", does: "does", s: "s", es: "es" },
  f: { he: "she", him: "her", his: "her", is: "is", has: "has", does: "does", s: "s", es: "es" },
  n: { he: "they", him: "them", his: "their", is: "are", has: "have", does: "do", s: "", es: "" },
};

/** Fills {he}, {Is}, breathe{s}. A capital in the brackets gives a capital in the text. */
export function inForm(text: string, form: Form): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const word = FORMS[form][k.toLowerCase()];
    if (word === undefined) return all;
    return k[0] === k[0].toLowerCase() ? word : word.slice(0, 1).toUpperCase() + word.slice(1);
  });
}

export const hasForms = (line: Line) => /\{\w+\}/.test(line.en);

export function lineText(id: LineId, lang: Lang, form: Form = "n"): string {
  const line: Line = LINES[id];
  return lang === "vi" ? line.vi : inForm(line.en, form);
}

/** Under this name the recording is kept: see `src/voice`. */
export function voiceKey(id: LineId, lang: Lang, form: Form = "n"): string {
  const line: Line = LINES[id];
  return lang === "en" && hasForms(line) ? `call/${id}~${form}` : `call/${id}`;
}

export interface Spoken {
  id: LineId;
  who: SpeakerId;
  mood: MoodId;
  text: string;
  voice: string;
}

export function spoken(id: LineId, lang: Lang, form: Form = "n"): Spoken {
  const line: Line = LINES[id];
  return { id, who: line.who, mood: line.mood, text: lineText(id, lang, form), voice: voiceKey(id, lang, form) };
}
