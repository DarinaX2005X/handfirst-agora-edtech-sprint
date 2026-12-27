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
  /** The plan is a severe allergy. */
  allergy: boolean;
  /** Somebody shakes all over, and nobody has said that it has ended. */
  fitting: boolean;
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
  /** The ill person is a baby or a child, or nobody knows. */
  small: boolean;
  /** A child is being born, or was born in this call. */
  birth: boolean;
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
  vi: /thở.* (?:khác|lạ|kỳ|kì|chậm|yếu|nhanh|gấp|không đều)(?= )|(?:môi|mặt|người|da).*(?:tím|xanh|xám|tái|nhợt)|tím (?:tái|ngắt|rồi|lại)/,
};
/** "His breathing is different now" says that something is new, and not that he breathes. */
const DIFFERENT: Both = { en: /\bbreath\w*(?: (?:has|is|just|sounds?|looks?|seems?|got|now))* (?:chang\w+|different\w*)\b/, vi: /thở(?: (?:đã|đang|nó|nghe|bị|thấy))* khác/ };
const GAPS: Both = { en: /\bgaps?\b|\bpaus\w+|\bgasp\w*|\bevery (?:few|ten|\d+)|\bstops and\b|\bnow and then\b|\bonly sometimes\b/, vi: /lâu lâu|ngáp|hớp|ngắt quãng|đứt quãng|một hồi mới|cách quãng/ };
const STOPPED: Both = {
  en: /\b(?:stopped|stops|quit) breathing|\b(?:not|no longer) breathing (?:now|any ?more|at all)|\b(?:now|suddenly)\b.*\b(?:not) breath|\bbreath\w* (?:has |have |just )*(?:stopped|gone)|\bchest\b.*\b(?:not|no longer|stopped) (?:mov|ris|go)/,
  vi: /(?:ngưng|ngừng|tắt|hết|nín) thở|(?:không|chẳng) (?:còn )?thở (?:nữa|rồi)|(?:ngực|bụng).*(?:không|hết|ngưng) (?:\S+ )?(?:nhúc nhích|phập phồng|cử động|lên xuống)/,
};
/** Somebody whose chest is being pushed coughs or moves: then it is time to look, and not to go on. */
const LIFE: Both = {
  en: /\b(?:he|she|it|they|baby|dad|mum|mom|father|mother|husband|wife|son|daughter|man|woman|girl|boy)\b(?: [\w']+){0,2} (?:cough\w*|mov(?:ed|es|ing)|moan\w*|groan\w*|swallow\w*|blink\w*|twitch\w*|grabbed|squeezed|made a (?:sound|noise))\b|^ (?:cough\w*|moaning|moving)\b/,
  vi: /(?:^| )(?:ho|rên|cử động|nhúc nhích|động đậy|cựa quậy|nuốt|chớp mắt|nắm tay)(?: (?:rồi|được|lại|kìa|nè|một|mấy|ra|sặc|sụa|lên))*(?: |$)/,
};
const FOAM: Both = { en: /\b(?:foam\w*|froth\w*|bubbles?|bubbling)\b/, vi: /bọt/ };
/** What runs out of the mouth of somebody who was in the water. */
const RUNS_OUT: Both = {
  en: /\b(?:water|food|something|stuff)\b(?: [\w']+){0,3} (?:up|out)\b|\b(?:mouth|throat) (?:is |'s )?full\b/,
  vi: /(?:nước|đồ ăn|cơm)(?: \S+){0,3} (?:trào|chảy|ộc|ọc|ra)|(?:trào|ộc|ọc)(?: \S+){0,2} (?:nước|ra)|miệng (?:đầy|toàn)/,
};
/** Getting the water out first: what many people do with a drowned child, and what only costs time. */
const DRAINS: Both = {
  en: /\b(?:press|push|squeez|pump|jump)\w*\b(?: [\w']+){0,3} (?:belly|stomach|tummy|abdomen)\b|\b(?:get|let|shake|drain|squeeze|press|push)\w*\b(?: [\w']+){0,2} water\b(?: [\w']+){0,3} out\b|\bupside down\b|\b(?:by|from) (?:his|her|the|its) (?:feet|legs|ankles)\b|\bover (?:my|his|the) shoulder/,
  vi: /xốc (?:nước|ngược|cho)|dốc (?:ngược|nước|đầu)|vác (?:\S+ )?(?:lên vai|chạy|ngược)|(?:ép|ấn|đè|nhấn) (?:\S+ ){0,2}bụng|cho (?:\S+ )?nước (?:nó |chảy |trào )?ra|treo ngược/,
};
/** "It's over", "hết rồi": during a seizure that is the news everybody waits for. */
const OVER: Both = {
  en: /\b(?:it|he|she|they|that|the (?:shaking|jerking|fit|seizure))(?: has|'s| is| have)? (?:just )?(?:over|stopped|finished|ended|done|calm\w*|still now|lying still)\b|\b(?:no longer|not|stopped) (?:shaking|jerking|fitting|twitching)|^ (?:over|stopped|finished|all over)/,
  vi: /(?:hết|ngưng|ngừng|dừng|xong)(?: \S+){0,2} (?:rồi|giật)|(?:không|hết) (?:còn )?giật/,
};
const SAME: Both = { en: /\bnothing (?:has |is |s )?(?:chang\w+|happen\w+|better|different|help\w*)|\bno change|\bstill (?:bad|the same)\b|\bnot (?:any |getting )?better/, vi: /(?:không|chưa|chẳng|hổng) (?:thấy )?(?:đỡ|khá|thay đổi|khác|ăn thua|hết)|vẫn (?:vậy|y như|như cũ|thế)/ };
const NALOXONE = /naloxone?|narcan|nyxoid/;
const SECOND_PEN: Both = { en: /\b(?:another|second|2nd|more|again)\b.*\b(?:pen|shot|dose|one|epipen)\b|\b(?:pen|shot|epipen)\b.*\b(?:again|twice)\b/, vi: /(?:bút|mũi|cây)(?: \S+){0,3} (?:thứ hai|nữa|khác)|(?:chích|tiêm)(?: \S+){0,2} (?:nữa|lần hai|thêm)/ };
const PEN_GIVEN: Both = { en: /\b(?:gave|given|used|injected|jabbed|did|done|pressed|stuck)\b.*\b(?:pen|epipen|epi|it|shot|adrenaline|epinephrine)\b/, vi: /(?:chích|tiêm|bấm|dùng|xài)(?: \S+){0,4} (?:rồi|xong)/ };
const SNORES: Both = { en: /\bsnor\w+|\bgurgl\w+|\brattl\w+/, vi: /ngáy|khò khè|khọt khẹt/ };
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
/** A child that cries has air. The caller or the mother may cry as well, that says nothing about the child. */
const CRIES: Both = {
  en: /\b(?:he|she|it|baby|child|son|daughter|boy|girl|kid|newborn)\b(?: [\w']+){0,3} (?:cry|cries|crying|cried|screaming|screams)\b|^ (?:crying|cries|a cry|there is a cry)/,
  vi: /(?:^| )(?:bé|con|cháu|nó|em bé|đứa nhỏ|thằng bé)(?: \S+){0,3} (?:khóc|la|oe)(?= |$)|^ (?:khóc|oe)/,
};
const OTHERS_CRY: Both = { en: /\b(?:i|mother|wife|mom|mum|we|everybody|people)\b(?: [\w']+){0,3} (?:cry|crying|cries|screaming)\b/, vi: /(?:^| )(?:tôi|vợ|mẹ|chị|mọi người|bà)(?: \S+){0,2} khóc/ };
const CORD: Both = { en: /\b(?:cord|placenta|afterbirth)\b/, vi: /dây rốn|(?:^| )rốn(?= |$)|nhau thai|cái nhau/ };
/** "Should I cut the cord?" is no news about the caller. */
const ASKS_FOR_ORDERS = /\b(?:should|shall|can|may|must|could|do) i\b/;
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
    } else if (c.pushing && is(LIFE) && !is(NOT) && !facts.breathing) {
      acts.add("sign-of-life");
    } else if (c.breathing && !c.pushing && c.awake !== "yes" && is(SNORES) && !is(GAPS)) {
      // It may be deep sleep or the last breaths. One look decides, not the word.
      delete facts.breathing;
      acts.add("breath-changed");
    } else if (!c.breathing && facts.breathing?.value === "yes" && is(DIFFERENT)) {
      delete facts.breathing;
    } else if (c.breathing && !c.pushing && is(CHANGED) && !facts.happened) {
      if (is(GAPS)) facts.breathing = { value: "odd", ...fact() };
      else {
        if (facts.breathing && ["yes", "normal"].includes(facts.breathing.value)) delete facts.breathing;
        if (!facts.breathing) acts.add("breath-changed");
      }
    } else if (c.breathing && !c.pushing && is(GAPS) && /breath|thở|ngáp|hớp|gasp/.test(t)) facts.breathing = { value: "odd", ...fact() };
  }

  // "Nothing has changed" is no answer to "is he awake?".
  if (is(SAME)) {
    acts.add("no-change");
    if (facts.awake?.value === "no" && !is(SENSELESS)) delete facts.awake;
    if (facts.breathing?.value === "none" && !/breath|thở/.test(t)) delete facts.breathing;
  }
  if (NALOXONE.test(t)) acts.add("naloxone");
  if (c.allergy) {
    if (is(SECOND_PEN)) acts.add("ask-second-pen");
    else if (is(PEN_GIVEN) && !is(NOT)) acts.add("pen-given");
  }
  if (c.fitting && is(OVER) && !/\bbreath|thở/.test(t)) {
    acts.add("fit-over");
    delete facts.happened;
    if (facts.awake && !/\b(?:awake|wak\w+|answer\w*|respond\w*)\b|tỉnh|trả lời|dậy/.test(t)) delete facts.awake;
  }
  if (c.water && is(INTO_WATER)) {
    acts.add("ask-water");
    if (facts.place && !facts.place.value.enough) delete facts.place;
  }
  if (c.water && !chokes && !c.birth && is(DRAINS)) {
    acts.add("ask-drain");
    acts.delete("vomits");
    acts.delete("ask-move");
  } else if (c.pushing && !is(NOT)) {
    // Froth comes again and again, and nobody stops for it. If it may be both, the mouth is cleared.
    if (is(RUNS_OUT) && !(is(FOAM) && !/nước|water|food|cơm/.test(t))) acts.add("vomits");
    else if (is(FOAM) && !acts.has("vomits")) acts.add("foam");
    if (acts.has("vomits") || acts.has("foam")) {
      acts.delete("sign-of-life");
      // Water that runs out of a mouth is no danger for the caller.
      if (facts.danger?.value.includes("water")) delete facts.danger;
    }
  }
  if (is(VOMIT)) {
    acts.add("ask-vomit");
    acts.delete("vomits");
    acts.delete("ask-drink");
  }
  if (c.birth && is(CORD)) acts.add("ask-cord");
  if (self && c.lang === "en" && ASKS_FOR_ORDERS.test(t) && !/\b(?:my|me|myself|i am|i'm|i have|i feel)\b/.test(t)) self = null;
  if (c.small && (c.pushing || c.awake === "no") && is(CRIES) && !is(NOT) && !is(OTHERS_CRY)) {
    facts.awake = { value: "yes", ...fact() };
    if (facts.breathing?.value === "yes" || facts.breathing?.value === "normal") delete facts.breathing;
    acts.add("woke-up");
    acts.delete("breathes-again");
  }
  // Whoever cries is awake and has air.
  if (c.awake === null && !facts.awake && is(CRIES) && !is(NOT) && !is(OTHERS_CRY)) facts.awake = { value: "yes", ...fact() };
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
