import type { Said, Understand, Understanding } from "../types";
import { understandEn } from "./en";
import { understandVi } from "./vi";

/** Letters that only Vietnamese has. */
const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;

const YES_EN = /^\W*(?:(?:oh|okay|ok|well|um|uh)\s+)*(?:yes|yeah|yep|yup|ya|aye|right|correct|exactly|sure|true|it is|that'?s (?:it|right|correct|the one)|that is (?:it|right|correct)|i think so)\b/i;
const NO_EN = /^\W*(?:(?:oh|um|uh|well)\s+)*(?:no|nope|nah|not|wrong|incorrect|that'?s (?:wrong|not)|that is (?:wrong|not))\b/i;
const YES_VI = /^\s*(?:(?:dạ|da|vâng|vang|ừ|à)\s+)*(?:đúng|dung|phải|phai|chính xác|chinh xac|chuẩn|rồi|roi|ok|ừ|uh|vâng|vang|chắc vậy|có|dạ|da)(?=\s|$)/iu;
const NO_VI = /^\s*(?:(?:dạ|da|à|ủa)\s+)*(?:không|khong|ko|k|hông|hổng|hong|sai|nhầm|nham|chưa|chua|đâu có)(?=\s|$)/iu;
const confirmEn = (t: string) => (NO_EN.test(t) ? "no" : YES_EN.test(t) ? "yes" : null);
const confirmVi = (t: string) => (NO_VI.test(t) ? "no" : YES_VI.test(t) ? "yes" : null);

/** Rules in the device of the learner: no server, no waiting. */
export function understand(said: Said): Understanding {
  const first = read(said);
  if (!said.others?.length || said.asked === "confirm" || said.asked === "pregnant") return first;
  const asked = said.asked ?? null;
  // "He is not briefing", "he is not breathing": the reading that answers what was asked wins.
  if (asked ? first.facts[asked] || first.unknown.includes(asked) : Object.keys(first.facts).length) return first;
  for (const text of said.others) {
    const u = read({ ...said, text });
    if (asked ? u.facts[asked] : Object.keys(u.facts).length) return u;
  }
  return first;
}

function read(said: Said): Understanding {
  const text = said.text.slice(0, 1200);
  if (said.asked === "confirm") {
    const u = read({ ...said, asked: null });
    const word = said.lang === "vi" ? confirmVi(text) : confirmEn(text);
    if (word && !u.acts.includes(word)) u.acts.unshift(word);
    // "Yes, and he is not breathing": the yes belongs to the address and the rest is a fact.
    if (word === "no" && u.facts.place === undefined) {
      const again = read({ ...said, asked: "place", text: text.replace(/^\s*(no|not|không|không phải|sai|sai rồi)\s*/i, "") });
      if (again.facts.place) u.facts.place = again.facts.place;
    }
    return u;
  }
  const own = said.lang === "vi" ? understandVi({ ...said, text }) : understandEn({ ...said, text });
  if (Object.keys(own.facts).length || said.lang === "vi" || !VIETNAMESE.test(text)) return own;
  // Somebody reads the site in English and shouts in the own language.
  const other = understandVi({ ...said, text });
  return Object.keys(other.facts).length ? other : own;
}

/**
 * A language model may take the place of the rules here. It gets the same `Said` and has to give the same
 * `Understanding`; the call waits for it for `patience` milliseconds and then takes what the rules have
 * understood. It is switched off: nothing that a learner says leaves the device from this folder.
 */
export const model: { understand: Understand | null; patience: number } = { understand: null, patience: 2500 };

export async function understandWith(said: Said): Promise<Understanding> {
  const own = understand(said);
  if (!model.understand) return own;
  try {
    const slow = new Promise<null>((done) => setTimeout(() => done(null), model.patience));
    const theirs = await Promise.race([Promise.resolve(model.understand(said)), slow]);
    return theirs ? checked(theirs, own) : own;
  } catch {
    return own;
  }
}

/** What a model says is input like any other: only known values get through. */
function checked(theirs: Understanding, own: Understanding): Understanding {
  const facts: Understanding["facts"] = {};
  const f = theirs.facts ?? {};
  const allow = <K extends keyof typeof f>(k: K, ok: (v: NonNullable<(typeof f)[K]>["value"]) => boolean) => {
    const h = f[k];
    if (h && typeof h.quote === "string" && h.value !== undefined && ok(h.value as never)) facts[k] = h;
  };
  allow("place", (v) => typeof v.says === "string" && v.says.length > 0 && v.says.length < 300 && typeof v.enough === "boolean");
  allow("happened", (v) => Array.isArray(v) && v.length > 0);
  allow("awake", (v) => ["yes", "no", "dazed"].includes(v));
  allow("breathing", (v) => ["normal", "yes", "hard", "odd", "none"].includes(v));
  allow("people", (v) => v === "many" || (typeof v === "number" && v > 0 && v < 1000));
  allow("age", (v) => !!v && typeof v === "object" && ["baby", "child", "teen", "adult", "old"].includes(v.group));
  allow("bleeding", (v) => ["none", "some", "heavy"].includes(v));
  allow("danger", (v) => Array.isArray(v));
  allow("phone", (v) => v === "this" || /^\d{7,15}$/.test(v));
  return { ...own, ...theirs, facts, acts: Array.isArray(theirs.acts) ? theirs.acts : own.acts, unknown: Array.isArray(theirs.unknown) ? theirs.unknown : own.unknown };
}
