import type { Check, Said, Understand, Understanding } from "../types";
import { understandEn } from "./en";
import { namedPlace, wholeAddress } from "./address";
import { isCheck } from "./text";
import { understandVi } from "./vi";

/** An answer to a question with yes or no. What else is said in the same breath is read as well. */
function check(said: Said, asked: Check): Understanding {
  const { text, lang } = said;
  const u = plain({ ...said, asked: asked === "pregnant" ? asked : null });
  const word = lang === "vi" ? confirmVi(text) : confirmEn(text);
  const lateNo = lang === "vi" ? /(?:chưa|không|chua|khong)\s*(?:ạ|đâu|được|a)?\s*$/iu.test(text) : /\b(?:not yet|don'?t think so|not)\s*$/i.test(text);
  const answer = word ?? (lateNo ? "no" : null);
  if (answer && !u.acts.includes(answer)) u.acts.unshift(answer);
  if (asked === "confirm" && answer === "no" && !u.facts.place) {
    const again = plain({ ...said, asked: "place", text: text.replace(/^\s*(no|not|không|không phải|sai|sai rồi)\s*/i, "") });
    if (again.facts.place) u.facts.place = again.facts.place;
  }
  if (asked === "pregnant" && u.body.pregnant === null) u.body.pregnant = answer === "yes" ? true : answer === "no" ? false : null;
  if (asked === "cough" && u.body.cough === null) {
    // Asked was for a loud cough: "only a little" is a no.
    if ((lang === "vi" ? WEAK_VI : WEAK_EN).test(text)) u.body.cough = "weak";
    else if (answer === "no") u.body.cough = "none";
    else if (answer === "yes" || (lang === "vi" && /^\s*(?:(?:dạ|da|ừ|vâng)[\s,]+)*(?:còn|con|được|duoc|đc|dc)(?=[\s,.!?;:]|$)/iu.test(text))) u.body.cough = "strong";
  }
  if ((asked === "power" || asked === "safe") && !u.facts.danger?.value.length) {
    // Only a clear yes is a yes. "Okay" means that somebody has heard, not that the power is off.
    const not = (lang === "vi" ? STILL_VI : STILL_EN)[asked].test(text);
    if (not && !u.acts.includes("no")) u.acts.unshift("no");
    const done = !not && (lang === "vi" ? DONE_VI : DONE_EN)[asked].test(text) && answer !== "no";
    // "It is …" begins a yes when somebody asks for the address, but not here: "it is still on".
    const clear = answer === "yes" && !/^\W*(?:(?:ok|okay|oke|dạ|da|vâng|vang|ừ|uh)\W*$|it is\b|i think|chắc)/iu.test(text);
    if (done || (!not && clear)) u.facts.danger = { value: [], quote: text };
    else if (answer === "no") delete u.facts.danger;
  }
  return u;
}

/** Somebody is still in there, or somebody wants to go back. */
const STILL_EN = {
  power: /\b(?:still|is) on\b|\bnot (?:yet|off)\b|\bcan(?:'|no)?t\b|\b(?:don'?t|do not) know\b|\bwhere\b|\blooking for\b|\btrying\b/i,
  safe: /\b(?:can(?:'|no)?t|could(?:n'?t| not)|not) (?:\S+ ){0,3}out\b|\bstill (?:\S+ ){0,2}(?:inside|in there|in the|burning|here|in)\b|\btrapped\b|\bstuck (?:in|inside)\b|\b(?:go|going|run|running) back\b|\bget (?:him|her|them) out\b/i,
};
const STILL_VI = {
  power: /chưa|chua|không biết|khong biet|còn điện|con dien|không (?:thấy|tìm|kiếm)|đang (?:tìm|kiếm)|ở đâu|o dau/iu,
  safe: /chưa\s+(?:\S+\s+){0,3}ra|chua\s+(?:\S+\s+){0,3}ra|còn\s+(?:\S+\s+){0,2}(?:kẹt|trong|ở trong)|con\s+(?:\S+\s+){0,2}(?:ket|trong)|mắc kẹt|mac ket|không\s+(?:\S+\s+){0,3}ra (?:được|nổi)|(?:quay|chạy|vô|vào)\s+(?:lại|vô lại|vào lại)/iu,
};
const WEAK_EN = /\b(?:little|weak|weakly|barely|hardly|quietly|quiet|silent|not really|not loud|not loudly|sort of|a bit)\b/i;
const WEAK_VI = /chút|chut|xíu|xiu|yếu|yeu|nhỏ|nho|nhẹ|không ra|khong ra|hết nổi|het noi|không nổi|khong noi|không được|khong duoc|ko dc|hết được/iu;

const DONE_EN = {
  power: /\b(?:(?:it'?s|is|power|everything|electricity)\s+(?:now\s+)?off|switched (?:it )?off|turned (?:it )?off|(?:pulled|unplugged)|no (?:more )?(?:power|electricity)|cut the power|done)\b/i,
  safe: /\b(?:we(?:'re| are)|i(?:'m| am)|everybody is|everyone is|all are|they(?:'re| are)) (?:all )?(?:now )?(?:out|outside|safe|away|in the street|on the (?:side|pavement|sidewalk))\b|\b(?:cars|traffic) (?:has |have |are )?(?:stopp|block|stand)|\bstopp(?:ing|ed) (?:them|it|everybody|everyone|(?:the |all the )?(?:cars|traffic))|\bblock(?:ing|ed) the (?:road|cars|traffic)|\b(?:he|she|they)(?:'s| is|'re| are)? (?:gone|left|away)\b|\bfire is out\b|\bmoved (?:him|her|away|to)\b|\bit(?:'s| is) safe\b/i,
};
const DONE_VI = {
  power: /(?:cúp|cắt|ngắt|tắt|rút|gạt|cup|cat|ngat|tat|rut)\s+(?:\S+\s+){0,3}(?:rồi|roi|r|xong)|(?:mất|het|hết|không còn)\s+điện|điện\s+(?:cúp|tắt|ngắt)\s*rồi/iu,
  safe: /(?:ra|tới|đến|vô|vào|lên)\s+(?:\S+\s+){0,3}(?:rồi|roi|r)(?=[\s,.!?;:]|$)|an toàn|an toan|(?:xe|xe cộ)\s+(?:\S+\s+){0,2}(?:dừng|ngừng|ngưng|đứng)|chặn\s+(?:\S+\s+){0,3}(?:xe|đường|lại|rồi)|(?:đi|bỏ đi|chạy)\s+(?:rồi|mất rồi)|tắt\s+(?:lửa\s+)?rồi|dập\s+(?:\S+\s+)?rồi/iu,
};

/** Letters that only Vietnamese has. */
const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;

const YES_EN = /^\W*(?:(?:oh|okay|ok|well|um|uh)\s+)*(?:yes|yeah|yep|yup|ya|aye|right|correct|exactly|sure|true|it is|that'?s (?:it|right|correct|the one)|that is (?:it|right|correct)|i think so)\b/i;
const NO_EN = /^\W*(?:(?:oh|um|uh|well)\s+)*(?:no|nope|nah|not|wrong|incorrect|that'?s (?:wrong|not)|that is (?:wrong|not))\b/i;
const YES_VI = /^\s*(?:(?:dạ|da|vâng|vang|ừ|à)[\s,]+)*(?:đúng|dung|phải|phai|chính xác|chinh xac|chuẩn|rồi|roi|ok|ừ|uh|vâng|vang|chắc vậy|có|dạ|da)(?=[\s,.!?;:]|$)/iu;
const NO_VI = /^\s*(?:(?:dạ|da|à|ủa)[\s,]+)*(?:không|khong|ko|k|hông|hổng|hong|sai|nhầm|nham|chưa|chua|đâu có)(?=[\s,.!?;:]|$)/iu;
const confirmEn = (t: string) => (NO_EN.test(t) ? "no" : YES_EN.test(t) ? "yes" : null);
const confirmVi = (t: string) => (NO_VI.test(t) ? "no" : YES_VI.test(t) ? "yes" : null);

/** Rules in the device of the learner: no server, no waiting. */
export function understand(said: Said): Understanding {
  const first = read(said);
  if (!said.others?.length || isCheck(said.asked)) return first;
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
  const cut = { ...said, text: said.text.slice(0, 1200) };
  return isCheck(cut.asked) ? check(cut, cut.asked) : plain(cut);
}

const NOTHING: Understanding = { facts: {}, unknown: [], acts: [], who: null, body: { pregnant: null, large: null, wheelchair: null, cough: null }, self: null, panic: 0 };

/**
 * The name of a street is not news. In Gò Vấp nobody has stumbled, and Cô Giang is not the one who is ill: what
 * is understood only because of the words of the address is taken back.
 */
function apart(said: Said, u: Understanding, rules: (s: Said) => Understanding): Understanding {
  const place = u.facts.place;
  if (!place?.value.enough || place.from === undefined || place.to === undefined) return u;
  // The district sounds like "stumbled", and the rules stop in the middle of its name.
  const tail = /gò$/iu.test(place.value.says) ? /^\s+vấp(?!\p{L})/iu.exec(said.text.slice(place.to))?.[0] : null;
  if (tail) {
    place.value = { ...place.value, says: place.value.says + tail };
    place.quote += tail;
    place.to += tail.length;
  }
  const rest = `${said.text.slice(0, place.from)} , ${said.text.slice(place.to)}`;
  const without: Understanding = /[\p{L}\d]/u.test(rest) ? rules({ ...said, text: rest, asked: said.asked === "place" ? null : said.asked }) : NOTHING;
  const facts: Understanding["facts"] = { place };
  for (const f of Object.keys(u.facts) as (keyof typeof facts)[]) if (f !== "place" && without.facts[f]) (facts as Record<string, unknown>)[f] = without.facts[f];
  return { ...u, facts, acts: u.acts.filter((a) => a === "yes" || a === "no" || without.acts.includes(a)), who: u.who && without.who, self: u.self === true ? without.self : u.self, body: without.body, from: u.from && without.from };
}

function plain(said: Said): Understanding {
  const { text } = said;
  const rules = said.lang === "vi" ? understandVi : understandEn;
  if (said.asked === "place" || said.asked === null || said.asked === undefined) {
    const place = wholeAddress(text, said.lang);
    if (place) return { ...NOTHING, facts: { place } };
  }
  const own = apart(said, rules({ ...said, text }), rules);
  if (said.lang === "vi" && said.asked === "place" && !own.facts.place?.value.enough && !own.facts.happened && !own.facts.awake && !own.facts.breathing) {
    const place = namedPlace(text);
    if (place) return { ...NOTHING, facts: { place } };
  }
  if (Object.keys(own.facts).length || said.lang === "vi" || !VIETNAMESE.test(text)) return own;
  // Somebody reads the site in English and shouts in the own language.
  const other = apart(said, understandVi({ ...said, text }), understandVi);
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
