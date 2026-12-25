import type { PeopleLineId } from "./lines";
import type { Facts, Lang } from "./types";
import { understand } from "./understand";
import { lineEn } from "./understand/en";
import { words } from "./understand/text";
import { lineVi, v } from "./understand/vi.words";

/**
 * What the player says to the people around, to the ill person, to a doctor and to the crew. The same
 * sentences as in a real street: "You in the red shirt, call an ambulance!" is something else than
 * "Somebody call an ambulance!".
 */

export type StreetAct =
  | "ask-doctor"
  | "ask-seen"
  | "ask-illness"
  | "send-call"
  | "send-aed"
  | "send-corner"
  | "make-room"
  | "take-over"
  | "press"
  | "hold-phone"
  | "stand-clear"
  | "stop"
  /** To the ill person. */
  | "wake"
  | "soothe"
  | "thanks";

export interface StreetHeard {
  acts: StreetAct[];
  /** "one": somebody was pointed out. "all": a shout to everybody, on which nobody moves. */
  to: "one" | "all" | "unsaid";
  /** What the pointed out person wears or is, in the player's words: "red shirt", "áo vàng". */
  whom: string | null;
  /** Facts about the ill person, for a doctor or the crew. */
  facts: Facts;
}

const EN: [StreetAct, string][] = [
  ["ask-doctor", "(?:any|is there|are there|anybody|anyone|somebody|who|are you|a|there) (?:a |an |any |here |of you |who |is |in the crowd |around )*(?:doctor|doctors|nurse|nurses|paramedic|medic|medical|first aider)|(?:does |do )?(?:anybody|anyone|somebody|who|you) (?:here |of you )?(?:know|knows|can do|learned|have|has|done)(?: how to do)? (?:a )?(?:first aid|cpr)"],
  ["ask-seen", "what (?:has |have |did )?happen(?:ed|s)?|(?:who|did anybody|did anyone|did somebody|did you|has anybody|have you) (?:see|saw|seen)|tell me what|when did (?:it|he|she|this)|how long ago"],
  ["ask-illness", "(?:does|did|has|is) (?:he|she) (?:have |take |taking |on |allergic |got |ill |sick |any )+(?:illness|illnesses|medicine|medicines|medication|pills|heart|disease|to|allergies|allergy|condition)?|(?:do you|does anybody|does anyone|who) knows? (?:him|her|this man|this woman|them)|what is (?:his|her) name|(?:are you|is anybody) (?:his|her) (?:wife|husband|family|friend|relative)"],
  ["send-call", "(?:call|phone|ring|dial|get) (?:for )?(?:an |the |a )?(?:ambulance|emergency|115|112|911|999|113)|call (?:somebody|for help)"],
  ["send-aed", "defibrillator"],
  ["send-corner", "(?:go|run|wait|stand) ~5 (?:corner|entrance|street|road|gate|door|downstairs|outside) ~8 (?:ambulance|wave|crew|them|show)|(?:wave|show|guide|bring|lead) (?:to |in |for )?(?:the )?(?:ambulance|crew|way|paramedics)|wait for the ambulance"],
  ["make-room", "(?:step|stand|stay|move|get|keep|go) (?:a bit |a little |all |everybody |please )*(?:back|away)|(?:make|give|need|more) (?:me |him |her |us |some |more |a bit of |a little )*(?:room|space|air)|move the (?:bikes|motorbikes|chairs|table|tables)|let (?:me|us) through"],
  ["take-over", "(?:take|takes) (?:over|turns|my place)|(?:swap|switch|change|replace) (?:with )?(?:me|places|over)|(?:your|you) turn|can you (?:push|do it|continue|press the chest|go on)|(?:kneel|get) (?:down )?(?:opposite|here|beside|next to)|push (?:here|for me|when i stop)"],
  ["press", "(?:press|push|hold) (?:hard |firmly |down |here |your hands? |both hands |this |the |a |cloth |towel |on )*(?:wound|cloth|towel|leg|arm|bleeding|here|this)"],
  ["hold-phone", "(?:hold|keep) (?:the |my |this )?phone|(?:put|turn) (?:it |the phone |my phone )?(?:on |the )?speaker|speaker on|talk to them"],
  ["stand-clear", "(?:stand|everybody|everyone|all|stay|keep|we are|is) (?:is |are )?clear|(?:nobody|no one|do not) (?:touch|touches|touching)(?: him| her)?|hands (?:off|away)|clear"],
  ["stop", "(?:do not|never|stop|no) (?:please )?(?:give|giving|touch|touching|move|moving|lift|lifting|put|putting|pull|pulling|slap|slapping|throw|pour|shake|shaking|water|make|let|sit|rub|filming|film|recording)"],
  ["wake", "(?:can|do) you hear me|are you (?:okay|alright|all right|awake)|open your eyes|(?:hey|hello) (?:sir|madam|mister|miss|can you|are you)|wake up|squeeze my hand|say something|what is your name|look at me"],
  ["soothe", "(?:i am|we are) (?:here |with you|staying|not leaving)|stay with (?:me|us)|help is (?:coming|on the way)|(?:you are|it is|it will be|everything will be|you will be) (?:going to be |not alone|okay|fine|alright|all right|safe)|do not (?:worry|be afraid|get up)|the ambulance is (?:coming|on its way)|breathe (?:slowly|with me)"],
  ["thanks", "thank you|thanks|good job|well done"],
];

const VI: [StreetAct, string][] = [
  ["ask-doctor", "(?:ai|có ai|có|anh|chị|bạn|cô|chú) (?:{adv} |ở đây |trong đây )*(?:bác sĩ|y tá|điều dưỡng|y sĩ|nhân viên y tế|học y|biết sơ cứu|biết sơ cấp cứu|biết ép tim|học sơ cứu)|(?:bác sĩ|y tá|điều dưỡng) (?:nào |ở đây |{adv} )*(?:không|đâu)"],
  ["ask-seen", "chuyện gì|bị gì|bị sao|sao vậy|xảy ra|(?:ai|có ai|anh|chị|cô|chú|bạn) (?:{adv} )*(?:thấy|chứng kiến)|(?:bị|ngã|nằm) (?:{adv} )*(?:bao lâu|lâu chưa|từ lúc nào|hồi nào)|kể (?:tôi|em|con)"],
  ["ask-illness", "(?:có bệnh|bệnh gì|uống thuốc|thuốc gì|dị ứng|tiền sử|bệnh nền) ~2 (?:không|gì)|(?:bệnh|thuốc) gì|(?:ai|có ai|anh|chị|cô) (?:{adv} )*(?:quen|là người nhà|người nhà)|người nhà (?:đâu|của)"],
  ["send-call", "(?:gọi|kêu|bấm|alo) (?:{adv} |giùm |giúp |dùm |hộ |em |tôi |con |cái |xe |số |liền |nhanh )*(?:cấp cứu|cứu thương|115|113|xe)"],
  ["send-aed", "máy (?:sốc tim|sốc|sốt tim|khử rung|phá rung|tim)|aed"],
  ["send-corner", "(?:ra|chạy|đứng|chờ|đón|chạy ra) (?:{adv} |ở |ngoài |giùm |em |tôi )*(?:đầu hẻm|đầu ngõ|đầu đường|ngã tư|ngoài đường|cổng|ngoài kia)|(?:đón|ngoắc|vẫy|dẫn) (?:{adv} |giùm )*(?:xe|cấp cứu|cứu thương)"],
  ["make-room", "(?:lùi|tránh|dạt|giãn|né|dang|xích) (?:{adv} |hết |mọi người |bà con )*(?:ra|lại|qua)|(?:chừa|cho|nhường) (?:{adv} |xin )*(?:chỗ|đường|khoảng trống|thoáng)|đừng (?:bu|xúm|vây|chen)|dắt (?:{adv} |mấy )*xe|dẹp (?:{adv} )*(?:bàn|ghế|xe|đồ)|cho (?:thoáng|rộng)"],
  ["take-over", "(?:thay|đổi|thế|phụ) (?:{adv} |giùm |cho |tay |phiên |người |ép )*(?:em|tôi|con|chỗ|tay|phiên|người|ép tim)|quỳ (?:{adv} |xuống )*(?:đây|bên kia|đối diện|xuống)|(?:ép|ấn) (?:{adv} |tiếp |tim )*(?:giùm|giúp|hộ|phụ|thay)"],
  ["press", "(?:đè|ép|giữ|ấn|bịt) (?:{adv} |mạnh |chặt |tay |cái |khăn |lên |vào |chỗ |giùm |ngay )*(?:vết thương|chỗ này|đây|khăn|chân|chỗ chảy máu|máu)"],
  ["hold-phone", "(?:cầm|giữ) (?:{adv} |giùm |cái )*(?:điện thoại|máy)|(?:bật|mở) (?:{adv} |giùm )*loa"],
  ["stand-clear", "(?:không ai|đừng ai|đừng|mọi người) (?:{adv} |được )*(?:chạm|đụng|sờ)|(?:bỏ|rút|buông) tay|tránh xa"],
  ["stop", "(?:đừng|không được|khoan|thôi đừng|ngưng) (?:{adv} |có )*(?:cho|đổ|di chuyển|khiêng|bế|đỡ|nhét|cạo|chích|thoa|lay|kéo|rút|uống|tát|dựng|quay phim|quay|chụp|vỗ|giật)"],
  ["wake", "nghe (?:{adv} |thấy |gọi |nói )*không|(?:anh|chị|chú|cô|ông|bà|bác|bạn) ơi (?:anh|chị|chú|cô|ông|bà|bác|bạn|có nghe|tỉnh|dậy)|mở mắt (?:{adv} )*(?:ra|đi)|tỉnh (?:dậy|lại) đi|dậy đi|nắm tay (?:em|tôi)|có sao không"],
  ["soothe", "(?:em|tôi|con|cháu|mình) (?:{adv} )*(?:ở đây|bên cạnh|ở bên|ở cạnh)|(?:xe|cấp cứu) (?:{adv} |cấp cứu )*(?:đến|tới) (?:rồi|liền)|xe (?:{adv} |cấp cứu )*(?:sắp|đang) (?:đến|tới)|đừng (?:sợ|lo|cử động|ngồi dậy|nhúc nhích)|không sao đâu|(?:ráng|cố) (?:lên|chút|gắng)|thở (?:đều|chậm|từ từ)|bình tĩnh"],
  ["thanks", "cảm ơn|cám ơn|làm tốt lắm|giỏi lắm"],
];

const ONE_EN = words("you (?:in|with|at|over|by|there|sir|madam|two|on) (?:[^ |]+ ){0,3}[^ |]+|sir|madam|young man|young lady|mister|miss|uncle|auntie|aunty|you (?:please|can|come|go|run|call|take|there)");
const ALL_EN = words("somebody|someone|anybody|anyone|everybody|everyone|people|guys|all of you|who can|can some");
const WEAR_EN = words("(?<x>(?:red|yellow|blue|green|white|black|pink|orange|grey|gray|brown|purple|striped|big|long|dark|light)(?: t)?(?: (?:shirt|jacket|helmet|hat|cap|bag|dress|coat|trousers|backpack|glasses|hair|mask|raincoat))|(?:shirt|jacket|helmet|hat|cap|bag|dress|coat|backpack|glasses|beard|uniform|apron|mask|scooter|motorbike|soup stall|counter|guard))");
const ONE_VI = "(?:anh|chị|chú|cô|bác|bạn|em|cậu|dì|ông|bà|cháu) (?<x>(?:mặc |đeo |đội |cầm |mang |bán |đứng |ngồi |đi |chạy )*(?:áo|nón|mũ|kính|quần|váy|tóc|ba lô|khẩu trang|bảo vệ|giao hàng|xe ôm|hủ tiếu|túi)(?: (?:xanh|đỏ|vàng|trắng|đen|cam|hồng|xám|nâu|tím|dài|ngắn|bảo hiểm|sọc|thun|khoác|lá))*)|(?:anh|chị|chú|cô|bác|bạn|dì) (?:chủ quán|kia|này|gì ơi)";
const ALL_VI = "ai đó|có ai|ai (?:gọi|chạy|đi|lấy|giúp|phụ)|mọi người|bà con|mấy anh|mấy chị|mấy bác|các anh|các bạn|cô bác";

const cache = new Map<string, RegExp>();
function cached(s: string): RegExp {
  let r = cache.get(s);
  if (!r) cache.set(s, (r = words(s)));
  return r;
}

export function hearStreet(said: { text: string; lang: Lang }): StreetHeard {
  const { lang } = said;
  const text = said.text.slice(0, 600);
  const line = lang === "vi" ? lineVi(text, null) : lineEn(text, null);
  const has = (enWords: string, viWords: string) => line.has(lang === "vi" ? v(viWords) : cached(enWords));
  const acts = new Set((lang === "vi" ? VI : EN).filter(([, s]) => has(s, s)).map(([a]) => a));
  // "Nobody touch him, the shock comes" is for the machine, "don't give him water" is a no.
  if (acts.has("stand-clear") && acts.has("stop") && !has("give|lift|move|put|pull|slap|pour|water|rub", "cho|đổ|khiêng|bế|nhét|cạo|chích|thoa|uống")) acts.delete("stop");
  if (acts.has("wake")) acts.delete("ask-seen");
  if (acts.has("send-corner")) acts.delete("soothe");

  const one = line.all(lang === "vi" ? v(ONE_VI) : ONE_EN)[0];
  const wears = lang === "vi" ? (one?.m.groups?.x ? one : undefined) : one && line.all(WEAR_EN)[0];
  const all = has("somebody|someone|anybody|anyone|everybody|everyone|people|guys|all of you|who can|can some", ALL_VI) || (lang === "en" && line.has(ALL_EN));
  let whom: string | null = null;
  const at = wears?.m.indices?.groups?.x;
  if (at) whom = line.quote(...line.span(at[0], at[1]));
  const toIll = acts.has("wake") || acts.has("soothe");
  return { acts: [...acts], to: toIll ? "unsaid" : whom || (one && !all) ? "one" : all ? "all" : "unsaid", whom, facts: understand({ text, lang, asked: null, self: false }).facts };
}

/* ------------------------------------------------------------ the answers */

/**
 * What people may answer. The game chooses by its own rules: who stands there, how afraid they are,
 * whether there is a doctor or a machine at all. "all" is the answer to a shout at everybody, "how" the
 * question back. Several lines mean: any of them.
 */
export const ANSWERS: Record<StreetAct, Partial<Record<"yes" | "no" | "all" | "how", PeopleLineId[]>>> = {
  "ask-doctor": { yes: ["doctor.here", "nurse.here", "course.here"], no: ["doctor.no", "doctor.no.2"], how: ["doctor.ask"] },
  "ask-seen": { yes: ["saw.collapse", "saw.collapse.2", "saw.collapse.3", "saw.when"], no: ["saw.nothing"] },
  "ask-illness": { yes: ["know.illness", "know.name"], no: ["know.nobody"] },
  "send-call": { yes: ["call.yes"], all: ["call.nobody", "call.who"], how: ["call.what"] },
  "send-aed": { yes: ["aed.go"], all: ["to-everybody", "aed.what"], how: ["aed.where"], no: ["aed.none"] },
  "send-corner": { yes: ["corner.yes"], all: ["to-everybody"] },
  "make-room": { yes: ["room.yes", "room.yes.2", "room.bikes"], no: ["room.no"] },
  "take-over": { yes: ["swap.yes"], how: ["swap.how"], no: ["swap.no"], all: ["to-everybody"] },
  press: { yes: ["press.yes"], all: ["to-everybody"] },
  "hold-phone": { yes: ["yes.short"] },
  "stand-clear": { yes: ["yes.short"] },
  stop: { yes: ["stop.yes"] },
  wake: { yes: ["ill.yes", "ill.where"] },
  soothe: { yes: ["ill.yes", "calm.thanks"] },
  thanks: {},
};

/* ------------------------------------------------------- handing over */

/** The parts of a report, as in `HANDOVER` of the lessons. */
export type ReportPart = "what" | "when" | "found" | "done" | "history";

const REPORT: Record<Lang, Record<Exclude<ReportPart, "what" | "found">, string>> = {
  en: {
    when: "(?:\\d+|a few|a couple of|some|half an|an|one) (?:minutes?|mins?|hours?)(?: ago)?|(?:since|at) (?:about |around )?\\d+|just now|a moment ago|half an hour",
    done: "(?:i|we|they|he|she|somebody|machine|defibrillator) (?:have |has |had |did |were |was |been |are |{adv} )*(?:pushed|pushing|pressed|pressing|compressions|cpr|shocked|shock|shocks|gave|blows|thrusts|turned|tied|held|cooled|breaths)|compressions|(?:one|two|three|\\d+) shocks?|tourniquet",
    history: "(?:takes?|taking|on) (?:some |any |his |her |blood pressure |heart )*(?:pills|medicine|medication|tablets|insulin)|(?:has|have|had) (?:a |an |no |any |known |the )*(?:illness|illnesses|disease|diabetes|asthma|allergy|allergies|heart (?:problem|problems|attack|disease)|high blood pressure|epilepsy|stent)|allergic|diabetic|(?:do not|nobody) knows? (?:him|her)|no (?:illness|illnesses|medicine|allergies)|never ill",
  },
  vi: {
    when: "(?:\\d+|mấy|vài|nửa) (?:phút|giờ|tiếng)|(?:từ|lúc|hồi) (?:{adv} |khoảng )*(?:\\d+|nãy|sáng|trưa|chiều)|mới đây|nãy giờ",
    done: "(?:tôi|em|con|cháu|mọi người|máy|mình) (?:{adv} |thay phiên |nhau |bắt đầu )*(?:ép|ấn|sốc|vỗ|đè|cột|băng|lật|cho nằm|xả|thổi)|ép tim|ép bụng|vỗ lưng|sốc (?:{adv} |điện )*\\d+ lần|ga rô",
    history: "(?:uống|đang uống|có uống) (?:{adv} )*thuốc|(?:có|bị|không có|không bị) (?:{adv} |tiền sử )*(?:bệnh|tiểu đường|suyễn|dị ứng|huyết áp|tim|cao huyết áp|động kinh)|không (?:{adv} )*(?:quen|biết) {kin}|đặt stent|dị ứng|chưa bị gì|khoẻ mạnh|khỏe mạnh",
  },
};

/** Which parts of a report were said, over one or several sentences. */
export function hearReport(texts: string[], lang: Lang): { said: ReportPart[]; missing: ReportPart[]; facts: Facts } {
  const text = texts.join(" . ");
  const facts = understand({ text, lang, asked: null, self: false }).facts;
  const line = lang === "vi" ? lineVi(text, null) : lineEn(text, null);
  const has = (s: string) => line.has(lang === "vi" ? v(s) : words(s, { adv: "just|already|now|also|then" }));
  const said: ReportPart[] = [];
  if (facts.happened) said.push("what");
  if (has(REPORT[lang].when)) said.push("when");
  if (facts.awake || facts.breathing || facts.bleeding) said.push("found");
  if (has(REPORT[lang].done)) said.push("done");
  if (has(REPORT[lang].history)) said.push("history");
  const order: ReportPart[] = ["what", "when", "found", "done", "history"];
  return { said, missing: order.filter((p) => !said.includes(p)), facts };
}
