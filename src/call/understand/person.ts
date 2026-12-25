import type { Body } from "../types";
import type { Line } from "./text";
import { words } from "./text";
import { after, before, v } from "./vi.words";

/**
 * What about the ill person changes what the hands may do: a pregnant belly and a baby must never be
 * pressed, and around somebody very large the arms do not reach. `null` always means: nobody has said it.
 */

/* -------------------------------------------------------------- pregnant */

const PREGNANT_EN = words(
  "in (?:her|the|my) (?:\\d+|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|last|final) ?(?:th|st|nd|rd)? month|pregnant|pregnancy|pregnent|pregnate|preggers|preggo|expecting(?! (?:somebody|someone|you|the|him|her))|with child|mother to be|baby bump|(?:\\d+|few) (?:months?|weeks?) (?:along|gone)|(?:having|expects|expecting) a baby(?! (?:who|that|and|with|boy|girl))|baby (?:is )?(?:in|inside) (?:her|the|my) (?:belly|tummy|stomach|womb)|(?:in|going into|gone into) labou?r|(?:her|my) waters? (?:broke|have broken|has broken|broken)|baby is due|due (?:next|this|in|any) (?:week|month|day|\\d+)|(?:last|third|second|first) trimester|contractions",
);
const NOT_EN = words("(?:not|never|no) (?:{adv} )*(?:pregnant|pregnancy|expecting|with child)", { adv: "really|yet|at all|actually|even|longer" });
const I_AM = words("i am (?:also |myself |\\d+ |months? |weeks? |too )*(?:pregnant|expecting)");
const SHE_IS = words("(?:she|wife|woman|lady|sister|daughter|friend) (?:is )?(?:[^ |]+ ){0,3}(?:pregnant|expecting)|i am choking|(?:pregnant|expecting) (?:woman|lady)");
const PREGNANT_VI =
  "(?:có|mang|đang có|đang mang|bà|người|chị|em|vợ|cô|gái) (?:bầu|thai|chửa|bầu bì)|có mang|đang có em bé|(?:bầu|thai|đang|được) (?:{adv} )*tháng thứ (?:\\d+|[^ |]+)|bụng (?:bầu|chửa)|bụng mang dạ chửa|bầu bì|thai phụ|sản phụ|bà đẻ|thai kỳ|(?:bầu|thai|chửa) (?:{adv} |hơn |gần |tầm |khoảng )*(?:\\d+|mấy) (?:tháng|tuần)|(?:sắp|gần|chuẩn bị) (?:sinh|đẻ)|(?:vỡ|bể) (?:nước )?ối|chuyển dạ|em bé trong bụng";
const NOT_VI = "{not} (?:{adv} |phải |có |đang |mang )*(?:bầu|thai|chửa)";
/** "Bầu trời", "bầu cử", "trái bầu": the word alone is not enough. */
const OTHER_VI = "bầu (?:trời|cử|khí|không khí|cua|sữa|đất|rượu|nước)|(?:trái|quả|canh|giàn) bầu";

export function pregnantEn(line: Line, asked: boolean): boolean | null {
  if (line.has(NOT_EN)) return false;
  // "I am pregnant myself, I cannot kneel": the caller, not the one who is choking.
  if (line.has(PREGNANT_EN)) return line.has(I_AM) && !line.has(SHE_IS) ? null : true;
  if (!asked) return null;
  if (line.has(words("^ (?:oh |um )?(?:no|nope|not|she is not)|i do not think so"))) return false;
  if (line.has(words("^ (?:oh |um |i think )*(?:yes|she is|very|heavily|\\d+ months?)"))) return true;
  return null;
}

export function pregnantVi(line: Line, asked: boolean): boolean | null {
  if (line.has(v(NOT_VI))) return line.has(v("{not} (?:{adv} )*(?:biết|rõ|chắc)")) ? null : false;
  if (line.has(v(PREGNANT_VI)) && !line.has(v(OTHER_VI))) return true;
  if (!asked) return null;
  if (line.has(v("^ (?:(?:dạ|ừ|vâng|à) )*(?:không|chưa|đâu có)(?! (?:biết|rõ|chắc))"))) return false;
  if (line.has(v("^ (?:(?:dạ|ừ|vâng|à) )*(?:có|đúng|đúng rồi|phải|rồi|\\d+ tháng)(?! (?:gì|lẽ))"))) return true;
  return null;
}

/* ------------------------------------------------- large, in a wheelchair */

const LARGE_EN = words(
  "(?:obese|overweight|(?:very|really|so|too|extremely|quite|pretty) (?:fat|big|large)|(?:is|a|he|she) (?:fat|huge|enormous))(?! (?:car|truck|fire|crash|accident|hole|wave|explosion|lot|amount|pain|bang|noise|cut|wound|heart|attack|dog|tree|piece))|(?:can not|could not|do not) (?:get|reach|put|wrap) (?:my )?(?:arms|hands)? ?(?:all the way |right |fully |completely )?(?:around|round)(?! here)|too (?:big|large|wide|fat) (?:to (?:reach|get|hold)|for my arms)|(?:arms|hands) (?:do|are|can) not (?:reach|long enough|meet)|(?:he|she) (?:is |weighs )(?:about |over |maybe |like )?(?:1[2-9]\\d|2\\d\\d) (?:kilos?|kg|kilograms?)",
);
const SMALL_THING = words("(?:very|really|so|too) (?:big|large) (?:for me )?(?:to (?:lift|move|turn|carry))|it is (?:very|really|so|too) (?:big|large)");
const LARGE_VI =
  "(?:mập|béo|béo phì|mập ú|to béo|to con|bự con|đô con|quá khổ)(?! phì ra)|ôm (?:{adv} )*không (?:hết|xuể|tới|đến|nổi|vừa|được)|vòng tay (?:{adv} |qua )*không (?:hết|tới|đến|đủ|được)|nặng (?:{adv} |hơn |gần |khoảng )*(?:1[0-9]\\d|2\\d\\d) (?:ký|kg|kí|cân)|nặng (?:{adv} |hơn |gần )*(?:cả )?(?:trăm|tạ) ?(?:ký|kg|kí|cân)?";

export function largeEn(line: Line): boolean | null {
  if (line.has(words("not (?:very |so |that |really |too )*(?:fat|big|large|overweight|obese|huge)"))) return false;
  return line.has(LARGE_EN) && !line.has(SMALL_THING) ? true : null;
}
export function largeVi(line: Line): boolean | null {
  return line.has(v("{not} (?:{adv} |có )*(?:mập|béo|to con)")) ? false : line.has(v(LARGE_VI)) ? true : null;
}

export function chairEn(line: Line): boolean | null {
  if (!line.has(words("wheelchair|wheel chair"))) return null;
  return !line.has(words("(?:not|no|fell|fallen|falls|slipped|slid|tipped|out) (?:out |of |off |from |in |a |the |his |her |down )*(?:wheelchair|wheel chair)"));
}
export function chairVi(line: Line): boolean | null {
  if (!line.has(v("xe lăn|ghế lăn"))) return null;
  return !line.has(v("(?:{not}|ngã|té|rơi|rớt|văng) (?:{adv} |khỏi |ra |từ |ngồi |trên )*(?:xe lăn|ghế lăn)"));
}

/* ----------------------------------------------------- grown up or little */

/** Whoever is called so has grown up. "Son", "daughter" and "con tôi" may be forty years old or four weeks. */
const GROWN_EN = /^(father|mother|wife|husband|man|woman|lady|guy|grandfather|grandmother|uncle|aunt|colleague|coworker|driver|rider|customer|guest|boss|tenant|partner|boyfriend|girlfriend|worker|teacher|fellow|flatmate|mate|buddy|tourist)$/;
const SMALL_EN = /^(baby|toddler|child|kid|boy|girl)$/;

export function grownEn(word: string | undefined): boolean | null {
  return !word ? null : GROWN_EN.test(word) ? true : SMALL_EN.test(word) ? false : null;
}

export function grownVi(line: Line, i: number): boolean | null {
  if (after(line, i, "em bé|bé|đứa|nhóc|con nít|trẻ|cháu bé|thằng bé|thằng nhỏ|con bé")) return false;
  // "Con tôi", "cháu tôi", "em tôi" say nothing about the age.
  if (after(line, i, "con|cháu|em|thằng|nhỏ|nó|bạn")) return null;
  if (after(line, i, "ông|bà|ba|mẹ|bố|cha|chồng|vợ|anh|chị|chú|bác|dì|cậu|mợ|cụ|cô|sếp|thầy|thím|dượng|người (?:đàn ông|đàn bà|phụ nữ|thợ|lớn|già)|khách")) return before(line, i, "bé|con của") ? null : true;
  return null;
}

/* ---------------------------------------------------------- the cough */

/** The last one that is said counts: "she was coughing, now she makes no sound". */
function lastOf(line: Line, list: [RegExp, NonNullable<Body["cough"]>][]): Body["cough"] {
  let best: { j: number; i: number; value: NonNullable<Body["cough"]> } | null = null;
  for (const [re, value] of list) {
    for (const f of line.all(re)) {
      // The longer one of two that end together: "can not cough" against "cough".
      if (!best || f.j > best.j || (f.j === best.j && f.i < best.i)) best = { i: f.i, j: f.j, value };
    }
  }
  return best?.value ?? null;
}

export function coughEn(line: Line): Body["cough"] {
  return lastOf(line, [
    [words("(?:is |are |s |still |can |keeps |keep |started |does |{a} )*(?:cough|coughing|coughs|coughed)(?: (?:loudly|loud|hard|strongly|a lot|like crazy|normally))?(?! (?:up )?(?:blood|syrup))", { a: "just|now|really" }), "strong"],
    [words("(?:can|still) (?:still )?(?:talk|speak|breathe and talk)"), "strong"],
    [words("(?:weak|weaker|quiet|silent|small|tiny|barely|hardly|only a little|can barely|can hardly) ~1 (?:cough|coughing|coughs)|(?:cough|coughing|coughs) (?:is |gets |getting |has |becomes |but |{a} )*(?:weak|weaker|weakly|quiet|quieter|silent|silently|less|without (?:a |any )?sound)", { a: "very|so|now|more and more|really" }), "weak"],
    [words("(?:can not|could not|not|no|never|stopped|without|unable to|no longer) (?:{a} |any )*(?:cough|coughing|talk|speak|make a sound|making a sound|making any sound|making any noise|make any sound|make any noise|sound|noise|voice)(?: any ?more)?|(?:cough|coughing) (?:has |have )?(?:stopped|gone)", { a: "even|longer|really|properly|at all|or" }), "none"],
  ]);
}

export function coughVi(line: Line): Body["cough"] {
  return lastOf(line, [
    [v("(?:còn |vẫn |đang |cứ |vẫn còn |ráng )*ho(?: (?:to|mạnh|sặc sụa|được|dữ|liên tục|hoài|lớn|quá trời))*(?! (?:ra máu|gà|khan))|(?:còn |vẫn )*nói (?:chuyện )?được|còn nói"), "strong"],
    [v("ho (?:{adv} )*(?:yếu|nhỏ|nhẹ|khẽ|không ra tiếng|không ra hơi|không thành tiếng)(?: {adv})*|(?:chỉ|chỉ còn) ho (?:nhẹ|nhỏ)"), "weak"],
    [v("(?:không|chưa|chẳng|chả|hết|ngưng|ngừng) (?:{adv} |thể )*(?:ho|nói|la|kêu|phát ra tiếng|ra tiếng)(?: (?:được|nổi|ra tiếng|nữa|gì))*|(?:ho|nói|kêu|la) (?:{adv} |cũng )*không (?:được|nổi|ra(?! hơi))(?: tiếng)?|không (?:{adv} )*(?:có tiếng|ra tiếng|thành tiếng)"), "none"],
  ]);
}
