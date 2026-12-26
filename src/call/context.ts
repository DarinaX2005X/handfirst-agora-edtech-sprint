import type { ActId, Lang, Understanding } from "./types";

/**
 * One sentence, read in the light of the call. "It's out" means nothing by itself; to somebody who has just
 * told how to hit between the shoulder blades it means everything. `understand` reads a sentence alone, and
 * this adds what only the dispatcher can know.
 */
export interface Context {
  lang: Lang;
  /** Somebody is choking, and it has not come out. */
  choking: boolean;
  /** Asked was whether the person can speak or cough. */
  askedCough: boolean;
  /** Asked was how the person breathes. */
  askedBreathing: boolean;
  /** The hands are pushing, and breaths were told. */
  breaths: boolean;
  pushing: boolean;
  awake: "yes" | "no" | "dazed" | null;
  /** Something was already known about the breathing. */
  breathing: boolean;
  water: boolean;
  /** The ill person is a child of whom a Vietnamese caller says "con" or "bé". */
  child: boolean;
}

type Both = Record<Lang, RegExp>;

const NOT: Both = {
  en: /\b(?:not|never|still (?:in|stuck|there|not)|nothing|no)\b(?! longer chok)/,
  vi: /(?:^| )(?:không|chưa|chẳng|chả|vẫn còn (?:kẹt|mắc|nghẹn))(?= |$)/,
};
/** The piece is out, or the air is back. */
const OUT: Both = {
  en: /\b(?:it|that|this|thing|food|meat|piece|bone|sweet|candy|coin|grape|nut|toy|fish|all|everything|finally)(?: is|'s| was| has| have| just| finally| all| now)* (?:out|gone)\b|\b(?:came|comes|come|popped|flew|shot|fell|spat|coughed|threw|brought) (?:it |that |something |the \w+ )?(?:right |all )?(?:out|up)\b|\bit (?:has )?worked\b|\b(?:can|could|is able to) (?:now )?(?:breathe|speak|talk|swallow)(?: now| again| fine| normally|$)|\b(?:breathing|speaking|talking|coughing it) (?:again|fine|normally|freely)|\bno longer choking|\bstopped choking|\b(?:he|she|it|they)(?:'s| is| are) (?:all right|alright|ok|okay|fine|better)(?: now| again|$)/,
  vi: /(?:^| )(?:văng|lòi|rớt|rơi|khạc|phun|nôn|ói|ho|nhả|tuột|bật|lọt|trôi)(?: \S+){0,2} ra(?: |$)|(?:^| )ra (?:rồi|được|luôn)|hết (?:nghẹn|hóc|mắc|kẹt)|(?:thở|nói|nuốt)(?: \S+){0,2} (?:được|lại)(?: |$)|(?:^| )(?:đỡ|ổn|khỏe|khoẻ|thông) rồi/,
};
/** Whoever was choking has lost consciousness, in any words for going down. */
const DOWN: Both = {
  en: /\b(?:collaps\w+|limp|floppy|unconscious|unresponsive|lifeless|faint\w*|pass(?:ed|es|ing) out|black(?:ed|ing) out|slid|slides|sliding|slump\w*|dropped|drops|crumpled|sank|sinks|out cold|knocked out)\b|\b(?:fell|falls|fallen|went|goes|gone|going)(?: \w+)? (?:down|over|to the (?:floor|ground)|on the (?:floor|ground))\b|\b(?:knees|legs) (?:\w+ )?(?:gave|give|buckl\w+)|\b(?:lying|lies|is|he's|she's) (?:\w+ )?on the (?:floor|ground)\b|\beyes (?:are |have |just )?(?:closed|rolled|shut)|\b(?:not|no longer|stopped) (?:react\w*|respond\w*|mov\w+)/,
  vi: /gục|khuỵu|khuỵ|quỵ|(?:ngã|té)(?: \S+)? (?:xuống|quỵ|lăn|ra)|xỉu|ngất|mềm (?:nhũn|oặt)|lả (?:đi|người|ra)|sụm|sụp|xụi|lịm|bất tỉnh|hết (?:phản ứng|nhúc nhích)|nằm (?:im|xuống|bẹp)/,
};
/** The loud cough is over. */
const QUIET: Both = {
  en: /\b(?:silent|weaker|weak|softer|quieter|fading)\b|\b(?:went|gone|is|'s|got|gets|getting) (?:\w+ )?quiet\b|\bno (?:more )?(?:sound|noise|cough\w*)|\b(?:stopped|no longer) cough\w*/,
  vi: /(?:^| )im(?: (?:rồi|luôn|re|bặt|lặng)|$)|yếu(?: (?:dần|đi|lắm|hơn|rồi)|$)|hết (?:ho|tiếng|hơi)|nhỏ dần|không (?:còn )?(?:ho|ra tiếng|có tiếng)/,
};
/** No word comes out: from somebody who chokes this is the throat, not a lost consciousness. */
const SPEECHLESS: Both = {
  en: /\b(?:not|no|without|unable to)(?: [\w']+){0,3}? (?:say|says|saying|speak|speaks|talk|talks|answer|answers|word|words|voice|sound|sounds|noise|reply)\b/,
  vi: /(?:không|chẳng|chả|hết)(?: \S+){0,2} (?:nói|trả lời|la|kêu|tiếng|thưa|đáp)/,
};
const SENSELESS: Both = { en: /\b(?:react\w*|respond\w*|wak\w+|mov\w+|conscious|awake|eyes)\b/, vi: /phản ứng|tỉnh|nhúc nhích|cử động|mở mắt|dậy/ };

const DOUBT: Both = {
  en: /\b(?:not|might|may|hardly|barely|unsure|doubt|no idea)\b.*\bbreath|\bi do not think so\b/,
  vi: /(?:hình như|chắc|có lẽ|không (?:chắc|biết|thấy|nghe|rõ)).*thở/,
};
/** Something about the breathing is not as it was. */
const CHANGED: Both = {
  en: /\bbreath\w*\b.*\b(?:chang\w+|weird\w*|strange\w*|odd\w*|different\w*|slow\w*|irregular\w*|funny|shallow\w*|worse|nois\w+|bad\w*|loud\w*|rattl\w+|snor\w+|fast\w*)\b|\b(?:chang\w+|weird\w*|strange\w*|odd|different|slower|irregular|funny|shallow\w*|worse)\b.*\bbreath|\b(?:blue|grey|gray|purple|bluish)\b/,
  vi: /thở.*(?:khác|lạ|kỳ|kì|chậm|yếu|nhanh|gấp|không đều|rồi)|(?:môi|mặt|người|da).*(?:tím|xanh|xám|tái|nhợt)|tím (?:tái|ngắt|rồi|lại)/,
};
const GAPS: Both = { en: /\bgaps?\b|\bpaus\w+|\bgasp\w*|\bevery (?:few|ten|\d+)|\bstops and\b|\bnow and then\b|\bonly sometimes\b/, vi: /lâu lâu|ngáp|ngắt quãng|đứt quãng|một hồi mới|cách quãng/ };
const STOPPED: Both = {
  en: /\b(?:stopped|stops|quit) breathing|\b(?:not|no longer) breathing (?:now|any ?more|at all)|\b(?:now|suddenly)\b.*\b(?:not) breath|\bbreath\w* (?:has |have |just )*(?:stopped|gone)|\bchest\b.*\b(?:not|no longer|stopped) (?:mov|ris|go)/,
  vi: /(?:ngưng|ngừng|tắt|hết|nín) thở|(?:không|chẳng) (?:còn )?thở (?:nữa|rồi)|(?:ngực|bụng).*(?:không|hết|ngưng) (?:\S+ )?(?:nhúc nhích|phập phồng|cử động|lên xuống)/,
};
const BREATHS_DONE: Both = {
  en: /\b(?:done|finished|gave|given|did|completed|blown|blew|made)\b.*\b(?:breaths?|blows? of air|rescue)\b|\b(?:breaths|five) (?:are |is |all )?(?:done|finished|given|in|over)\b/,
  vi: /thổi(?: \S+){0,4} (?:rồi|xong|đủ)|xong (?:năm|5) hơi|(?:năm|5) hơi rồi/,
};
const INTO_WATER: Both = {
  en: /\b(?:go|get|jump|dive|swim|wade|climb|walk)(?:ing)?(?: \w+)? (?:in|into|out to|to (?:him|her|them)|after|and (?:get|save|help))\b|\b(?:jump|swim|dive)\b.*\?|\bi (?:can|could|will|'ll) swim\b/,
  vi: /(?:nhảy|bơi|lội|lặn)(?: \S+){0,3} (?:xuống|ra|vô|vào|cứu|được không|nha|không)|xuống (?:nước )?cứu/,
};
const VOMIT: Both = { en: /\b(?:make|let|help|get)\b.*\b(?:throw up|vomit|be sick|puke)|\binduce vomiting|\bfinger (?:down|in) (?:his|her|the) (?:throat|mouth)/, vi: /(?:móc họng|gây (?:ói|nôn)|cho .*(?:ói|nôn)|ép .*(?:ói|nôn))/ };
const ME: Both = { en: /\b(?:it is|it's|its|i mean|that is|that's) me\b|\bi(?:'m| am) the (?:one|patient|person)\b|\bme myself\b/, vi: /^ (?:dạ )?(?:(?:là|chính) )?(?:tôi|tui|mình) (?:nè|đây|chứ ai)|(?:^| )(?:là|chính|bị là) (?:tôi|tui|mình)(?: (?:bị|nè|đây|mà|đó|luôn))*(?: |$)/ };
const CHILD_AWAKE = /(?:^| )(?:con|bé|cháu|nó|em bé)(?: (?:vẫn|còn|đang|cứ|thì))* (?:tỉnh|khóc|la|nói|mở mắt|cười)/;

/** Small letters, no signs, and "can't" as "can not", so that every rule needs to know only one way. */
export const clean = (text: string) =>
  ` ${text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\bcan'?t\b|\bcannot\b/g, "can not")
    .replace(/\bwon'?t\b/g, "will not")
    .replace(/\b(do|does|did|is|are|was|has|have|had|could|would|should)n'?t\b/g, "$1 not")
    .replace(/[^\p{L}\p{N}'?]+/gu, " ")
    .trim()} `;

export function inContext(u: Understanding, c: Context): Understanding {
  const t = clean(u.said ?? "");
  const is = (r: Both) => r[c.lang].test(t);
  const facts = { ...u.facts };
  const acts = new Set<ActId>(u.acts);
  const body = { ...u.body };
  let { self } = u;
  const fact = (quote = (u.said ?? "").trim()) => ({ quote });
  const happened = facts.happened?.value ?? [];
  const chokes = c.choking || happened.includes("choking");

  if (chokes) {
    const out = is(OUT) && !is(NOT);
    if (out && c.choking) {
      acts.add("thing-out");
      acts.delete("baby-out");
      delete facts.happened;
      body.cough = null;
      if (facts.breathing && facts.breathing.value !== "normal") facts.breathing = { value: "yes", ...fact() };
    } else if (c.choking && is(DOWN) && !out) {
      acts.add("passed-out");
      facts.awake = { value: "no", ...fact() };
      delete facts.happened;
      if (facts.place && !facts.place.value.enough) delete facts.place;
    } else {
      if (is(QUIET)) body.cough = "weak";
      if (is(SPEECHLESS) && !is(SENSELESS)) {
        body.cough = "none";
        if (facts.awake?.value === "no") delete facts.awake;
      }
    }
  }

  if (!chokes) {
    if ((c.askedBreathing || c.awake === "no") && is(DOUBT) && facts.breathing?.value !== "normal" && c.awake !== "yes") {
      facts.breathing = { value: "none", ...fact() };
      return done();
    }
    if (is(STOPPED)) {
      // This is newer than everything that was known, also than an "awake" of some minutes ago.
      facts.breathing = { value: "none", ...fact() };
      // The first word about the breath is a report, only a later one is a change.
      if (c.breathing || c.awake === "yes" || c.awake === "dazed") acts.add("stopped-breathing");
      if (c.awake === "yes" || c.awake === "dazed") facts.awake = { value: "no", ...fact() };
    } else if (c.breaths && is(BREATHS_DONE)) {
      delete facts.breathing;
      acts.delete("breathes-again");
      acts.add("breaths-done");
    } else if (c.breathing && !c.pushing && is(CHANGED) && !facts.happened) {
      if (is(GAPS)) facts.breathing = { value: "odd", ...fact() };
      else {
        if (facts.breathing && ["yes", "normal"].includes(facts.breathing.value)) delete facts.breathing;
        if (!facts.breathing) acts.add("breath-changed");
      }
    } else if (c.breathing && !c.pushing && is(GAPS) && /breath|thở|ngáp|gasp/.test(t)) facts.breathing = { value: "odd", ...fact() };
  }

  if (c.water && is(INTO_WATER)) {
    acts.add("ask-water");
    if (facts.place && !facts.place.value.enough) delete facts.place;
  }
  if (is(VOMIT)) {
    acts.add("ask-vomit");
    acts.delete("vomits");
    acts.delete("ask-drink");
  }
  if (is(ME) && (!u.who || !u.who.grown)) self = true;
  if (c.child && c.lang === "vi" && CHILD_AWAKE.test(t) && !is(NOT)) {
    facts.awake = { value: "yes", ...fact() };
    if (self) self = false;
  }
  return done();

  function done(): Understanding {
    return { ...u, facts, acts: [...acts], body, self };
  }
}
