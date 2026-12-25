// Emergency numbers, what the voice on the phone asks, and what a caller says in which order.
// A number stands here only with the page it was read on.

import type { FactId, Text } from "@/shared/types";
import { say, text, type Said } from "./schema";

export interface EmergencyNumber {
  readonly name: Text;
  /** The number to dial for an ambulance, exactly as it is typed. */
  readonly ambulance: string;
  /** Other numbers that reach the ambulance as well. */
  readonly also?: readonly { readonly number: string; readonly note: Said }[];
  /** The questions a dispatcher usually asks, in their order, where it could be proved. */
  readonly asks?: readonly FactId[];
  readonly asksBy?: Said;
  /** Whether the voice on the phone helps you with first aid. */
  readonly guides?: Said;
  readonly language?: Said;
  readonly note?: Said;
  readonly by: Said["by"];
}

/** Two small letters after ISO 3166. "eu" stands for every country in EU_CODES. */
export type CountryId =
  | "vn" | "eu" | "gb" | "us" | "au" | "in" | "jp" | "kz"
  | "cn" | "kr" | "sg" | "th" | "kh" | "la" | "my" | "id" | "ph" | "tw" | "hk"
  | "nz" | "ca" | "fr" | "ru" | "ua" | "uz" | "br" | "za";

export const NUMBERS: Readonly<Record<CountryId, EmergencyNumber>> = {
  vn: {
    name: text("Vietnam", "Việt Nam"),
    ambulance: "115",
    also: [
      {
        number: "113",
        note: say(
          "Since 1 November 2026 medical calls to 113 are also passed to health staff. 115 still answers.",
          "Từ ngày 1/11/2026, gọi 113 cũng được chuyển tới nhân viên y tế. Số 115 vẫn hoạt động.",
          "vn-circular-42", "vn-circular-42-text@Điều 2", "vn-115-dec-2026",
        ),
      },
    ],
    asks: ["place", "phone", "how-many", "age", "what-happened", "awake", "breathing"],
    asksBy: say(
      "The 115 centre of Ho Chi Minh City asks for the exact place, a number to call back and the condition of the person.",
      "Trung tâm Cấp cứu 115 TP.HCM hỏi địa chỉ chính xác, số điện thoại liên hệ lại và tình trạng người bệnh.",
      "tuoitre-115",
    ),
    guides: say(
      "In Ho Chi Minh City the dispatcher guides you by phone. In 2026 they talked callers through chest compressions 1,793 times.",
      "Ở TP.HCM, tổng đài viên hướng dẫn sơ cứu qua điện thoại. Năm 2026, họ đã hướng dẫn ép tim cho 1.793 trường hợp.",
      "vn-115-dec-2026", "nhandan-115",
    ),
    language: say(
      "The operators speak Vietnamese only. If you do not, hand the phone to somebody who does.",
      "Tổng đài chỉ nói tiếng Việt. Nếu bạn không nói được tiếng Việt, hãy nhờ người khác nói giúp.",
      "gov-uk-vietnam", "ours@the second sentence",
    ),
    by: ["gov-uk-vietnam", "vn-115-dec-2026"],
  },
  eu: {
    name: text("European Union", "Liên minh châu Âu"),
    ambulance: "112",
    asks: ["what-happened", "how-many", "place"],
    asksBy: say(
      "Say your name, what happened, who is involved and where you are.",
      "Nói tên bạn, chuyện gì xảy ra, ai gặp nạn và bạn đang ở đâu.",
      "eena-112",
    ),
    guides: say(
      "The European guidelines ask dispatchers to talk every caller through chest compressions.",
      "Hướng dẫn của châu Âu yêu cầu tổng đài hướng dẫn mọi người gọi cách ép tim.",
      "erc@23",
    ),
    language: say(
      "Operators in many countries also understand English or French.",
      "Ở nhiều nước, tổng đài viên cũng nói được tiếng Anh hoặc tiếng Pháp.",
      "eu-112",
    ),
    note: say(
      "It is free from any phone. Some countries keep their own numbers beside it.",
      "Gọi miễn phí từ mọi điện thoại. Một số nước vẫn có thêm số riêng.",
      "eu-112", "eena-112",
    ),
    by: ["eu-112", "eena-112"],
  },
  gb: {
    name: text("United Kingdom", "Vương quốc Anh"),
    ambulance: "999",
    also: [{ number: "112", note: say("112 reaches the same place.", "Gọi 112 cũng tới cùng một nơi.", "eena-112", "sja-cpr") }],
    asks: ["place", "what-happened", "phone"],
    asksBy: say(
      "They want to know where it is, what has happened and a number to call you back.",
      "Họ hỏi địa điểm, chuyện gì xảy ra và số điện thoại để gọi lại.",
      "nhs-999",
    ),
    guides: say("They may tell you how to give first aid while you wait.", "Họ có thể hướng dẫn bạn sơ cứu trong lúc chờ.", "nhs-999", "rcuk-bls"),
    by: ["nhs-999", "rcuk-fa"],
  },
  us: {
    name: text("United States", "Hoa Kỳ"),
    ambulance: "911",
    asks: ["place", "phone", "what-happened", "awake", "breathing"],
    asksBy: say(
      "Address, your phone number, then: Tell me exactly what happened. Is she awake? Is she breathing?",
      "Địa chỉ, số điện thoại của bạn, rồi: Hãy kể chính xác chuyện gì đã xảy ra. Người đó còn tỉnh không? Còn thở không?",
      "us-san-jose", "us-911",
    ),
    guides: say(
      "Many centres give step by step instructions for choking, first aid and chest compressions.",
      "Nhiều tổng đài hướng dẫn từng bước cách xử trí hóc nghẹn, sơ cứu và ép tim.",
      "us-911",
    ),
    by: ["us-911", "gov-uk-usa"],
  },
  au: {
    name: text("Australia", "Úc"),
    ambulance: "000",
    asks: ["place", "phone", "what-happened", "age", "awake", "breathing"],
    asksBy: say(
      "First: Police, fire or ambulance? Then the address, your number, what is happening, the age, awake, breathing normally.",
      "Đầu tiên: Cảnh sát, cứu hỏa hay cấp cứu? Sau đó là địa chỉ, số điện thoại, chuyện gì xảy ra, tuổi, còn tỉnh không, có thở bình thường không.",
      "au-healthdirect", "au-act",
    ),
    by: ["au-healthdirect", "gov-uk-australia"],
  },
  in: {
    name: text("India", "Ấn Độ"),
    ambulance: "112",
    by: ["gov-uk-india"],
  },
  jp: {
    name: text("Japan", "Nhật Bản"),
    ambulance: "119",
    asks: ["place", "what-happened", "age", "phone"],
    asksBy: say(
      "Say first that it is a medical emergency. Then the address, the symptoms, the age, your name and number.",
      "Trước hết nói đây là ca cấp cứu y tế. Rồi địa chỉ, triệu chứng, tuổi, tên và số điện thoại của bạn.",
      "jp-tokyo",
    ),
    language: say(
      "In Tokyo an interpreter for English, Chinese, Korean, Portuguese or Spanish can join the call.",
      "Ở Tokyo, phiên dịch tiếng Anh, Trung, Hàn, Bồ Đào Nha hoặc Tây Ban Nha có thể vào cùng cuộc gọi.",
      "jp-tokyo",
    ),
    by: ["jp-tokyo", "gov-uk-japan"],
  },
  kz: {
    name: text("Kazakhstan", "Kazakhstan"),
    ambulance: "103",
    also: [{ number: "112", note: say("112 is the number for all kinds of emergencies.", "112 là số cho mọi tình huống khẩn cấp.", "kz-newtimes") }],
    asks: ["age", "what-happened", "place", "phone"],
    asksBy: say(
      "Name, age and sex of the person, what is wrong, how it happened, the address with the way to the door, your number.",
      "Tên, tuổi, giới tính người bệnh, tình trạng, chuyện xảy ra thế nào, địa chỉ kèm đường vào, số điện thoại của bạn.",
      "kz-gov", "kz-almaty",
    ),
    guides: say(
      "The dispatcher can explain what to do until the crew arrives.",
      "Tổng đài có thể giải thích cần làm gì trước khi nhân viên y tế tới.",
      "kz-newtimes",
    ),
    by: ["kz-gov", "gov-uk-kazakhstan"],
  },
  cn: { name: text("China", "Trung Quốc"), ambulance: "120", by: ["gov-uk-china"] },
  kr: { name: text("South Korea", "Hàn Quốc"), ambulance: "119", by: ["gov-uk-south-korea"] },
  sg: { name: text("Singapore", "Singapore"), ambulance: "995", by: ["gov-uk-singapore"] },
  th: { name: text("Thailand", "Thái Lan"), ambulance: "1669", by: ["gov-uk-thailand"] },
  kh: { name: text("Cambodia", "Campuchia"), ambulance: "119", by: ["gov-uk-cambodia"] },
  la: { name: text("Laos", "Lào"), ambulance: "1195", by: ["gov-uk-laos"] },
  my: {
    name: text("Malaysia", "Malaysia"),
    ambulance: "999",
    also: [{ number: "112", note: say("From a mobile phone 112 works as well.", "Gọi bằng di động thì 112 cũng được.", "gov-uk-malaysia") }],
    by: ["gov-uk-malaysia"],
  },
  id: { name: text("Indonesia", "Indonesia"), ambulance: "119", by: ["id-ministry"] },
  ph: { name: text("Philippines", "Philippines"), ambulance: "911", by: ["gov-uk-philippines"] },
  tw: { name: text("Taiwan", "Đài Loan"), ambulance: "119", by: ["gov-uk-taiwan"] },
  hk: { name: text("Hong Kong", "Hồng Kông"), ambulance: "999", by: ["gov-uk-hong-kong"] },
  nz: { name: text("New Zealand", "New Zealand"), ambulance: "111", by: ["gov-uk-new-zealand"] },
  ca: { name: text("Canada", "Canada"), ambulance: "911", by: ["gov-uk-canada"] },
  fr: {
    name: text("France", "Pháp"),
    ambulance: "112",
    also: [{ number: "15", note: say("15 goes straight to the medical service.", "Số 15 gọi thẳng tới dịch vụ y tế.", "gov-uk-france", "eena-112") }],
    by: ["gov-uk-france", "eu-112"],
  },
  ru: { name: text("Russia", "Nga"), ambulance: "112", by: ["gov-uk-russia"] },
  ua: { name: text("Ukraine", "Ukraina"), ambulance: "103", by: ["gov-uk-ukraine"] },
  uz: { name: text("Uzbekistan", "Uzbekistan"), ambulance: "103", by: ["gov-uk-uzbekistan"] },
  br: { name: text("Brazil", "Brazil"), ambulance: "192", by: ["gov-uk-brazil"] },
  za: { name: text("South Africa", "Nam Phi"), ambulance: "10177", by: ["gov-uk-south-africa"] },
};

/** All members of the European Union, and the other countries that EENA lists for 112. */
export const EU_CODES = ["at", "be", "bg", "hr", "cy", "cz", "dk", "ee", "fi", "de", "gr", "hu", "ie", "it", "lv", "lt", "lu", "mt", "nl", "pl", "pt", "ro", "sk", "si", "es", "se"] as const;
export const OTHER_112_CODES = ["al", "ge", "md", "is", "mk", "me", "li", "no", "rs", "ch", "tr"] as const;

/** The entry for a two letter country code, or nothing. Never guess a number. */
export function numberFor(code: string): EmergencyNumber | undefined {
  const c = code.toLowerCase();
  if (c in NUMBERS && c !== "eu") return NUMBERS[c as CountryId];
  return ([...EU_CODES, ...OTHER_112_CODES] as readonly string[]).includes(c) ? NUMBERS.eu : undefined;
}

/**
 * Vietnam, checked on 26 December 2026.
 * In force: Circular 42/2026/TT-BYT of 31 October 2026, since 1 November 2026. Its article 2 says that
 * medical calls to 113 go to a health worker on duty in the police command centre of the province. It does
 * not mention 115 and does not switch it off. Provinces have until 1 January 2027 to list ambulances and until
 * 1 July 2027 to finish staff and equipment.
 * Decision 1166/QĐ-TTg of 29 June 2026 plans one number, 113, in a first phase that runs until 2027. No page
 * we could read names a last day for 115. Khánh Hòa writes that 113, 114 and 115 are all answered until the merger is finished;
 * Ho Chi Minh City writes that calls to 114 and 115 are passed on to 113 automatically meanwhile.
 * On 25 December 2026 the 115 centre of Ho Chi Minh City reported 556,000 calls in 2026, 99.5 percent answered.
 * So: print and dial 115. 113 is also right.
 */
export const VIETNAM_NUMBER = {
  dial: "115",
  line: say(
    "Dial 115. Since November 2026 you can also dial 113, and later it will be the only number.",
    "Gọi 115. Từ tháng 11/2026 bạn cũng có thể gọi 113, sau này sẽ chỉ còn số đó.",
    "vn-circular-42", "vn-merge-khanhhoa", "vn-merge-hcmc", "vn-115-dec-2026",
  ),
  until: say(
    "No last day for 115 has been published. Both numbers are answered while the new centres are built.",
    "Chưa có ngày ngừng số 115. Trong lúc xây dựng tổng đài mới, cả hai số đều có người trả lời.",
    "vn-merge-khanhhoa", "vn-merge-hcmc", "vn-115-dec-2026",
  ),
} as const;

export interface CallStep {
  readonly fact: FactId;
  readonly name: Text;
  readonly tell: Said;
  readonly why: Said;
}

/** What a caller says, in this order. If the line breaks after the first two, an ambulance can still come. */
export const CALL_ORDER: readonly CallStep[] = [
  {
    fact: "place",
    name: text("Where you are", "Bạn đang ở đâu"),
    tell: say(
      "Street and number, the crossing, a landmark. On a road: which road, which kilometre, which direction.",
      "Số nhà, tên đường, ngã tư, chỗ dễ nhận ra. Trên quốc lộ: đường nào, cây số mấy, chiều nào.",
      "nhs-999", "au-healthdirect", "uk-highway-code", "tuoitre-115",
    ),
    why: say(
      "Say it first. If the call breaks off, they still know where to go.",
      "Nói trước tiên. Lỡ mất sóng, họ vẫn biết phải đi đâu.",
      "us-911", "ours@the reason for the first place",
    ),
  },
  {
    fact: "what-happened",
    name: text("What happened", "Chuyện gì đã xảy ra"),
    tell: say("One sentence. A man has collapsed. A woman is choking.", "Một câu thôi. Có người ngã gục. Có người bị hóc nghẹn.", "nhs-999", "us-san-jose", "ifrc@258"),
    why: say("It decides who is sent and how fast.", "Nhờ đó họ biết cử ai đi và đi gấp tới mức nào.", "us-911", "vnexpress-115"),
  },
  {
    fact: "awake",
    name: text("Does the person answer?", "Người đó có trả lời không?"),
    tell: say("He answers. Or: He does not answer when I shout and tap his shoulders.", "Chú còn trả lời. Hoặc: Em gọi to, vỗ vai mà chú không trả lời.", "us-san-jose", "au-act", "ifrc@154"),
    why: say("No answer is an alarm by itself.", "Không trả lời đã là báo động rồi.", "rcuk-bls"),
  },
  {
    fact: "breathing",
    name: text("Is the breathing normal?", "Có thở bình thường không?"),
    tell: say(
      "Say what you see: the chest does not move, or: he gasps every few seconds.",
      "Nói đúng cái bạn thấy: ngực không phập phồng, hoặc: lâu lâu mới ngáp một cái.",
      "us-san-jose", "au-act", "rcuk-bls",
    ),
    why: say(
      "From this the dispatcher knows whether you have to start chest compressions.",
      "Nghe vậy tổng đài biết bạn có phải ép tim ngay hay không.",
      "rcuk-bls", "erc@23",
    ),
  },
  {
    fact: "bleeding",
    name: text("Is there a lot of blood?", "Có chảy nhiều máu không?"),
    tell: say("Where the wound is and whether the blood pours or spurts.", "Vết thương ở đâu, máu chảy ào hay phun thành tia.", "sja-bleeding", "uk-highway-code"),
    why: say("Severe bleeding changes what they send.", "Chảy máu nặng thì họ điều xe khác.", "ifrc@258", "sja-bleeding"),
  },
  {
    fact: "how-many",
    name: text("How many people", "Có mấy người bị nạn"),
    tell: say("Look around before you say a number. Somebody may lie farther away.", "Nhìn quanh rồi hãy nói số người. Có thể còn người nằm xa hơn.", "sja-road", "ifrc@117", "tuoitre-115"),
    why: say("Two people need two crews.", "Hai người bị nạn thì cần hai kíp cấp cứu.", "sja-road", "ours@the wording"),
  },
  {
    fact: "age",
    name: text("How old, about", "Khoảng bao nhiêu tuổi"),
    tell: say("A guess is enough: a child, about thirty, an old man.", "Đoán chừng là được: một bé, khoảng ba mươi, một cụ ông.", "au-act", "tuoitre-115", "kz-gov"),
    why: say("Children are helped in a different way.", "Trẻ em được cấp cứu theo cách khác.", "rcuk-child"),
  },
  {
    fact: "danger",
    name: text("Is there still danger?", "Còn nguy hiểm không?"),
    tell: say("Traffic, fire, electricity, water, violence.", "Xe cộ, lửa, điện, nước, đánh nhau.", "ifrc@117", "sja-road"),
    why: say("Then the fire service or the police come as well.", "Khi đó sẽ có thêm cứu hỏa hoặc công an.", "sja-road"),
  },
  {
    fact: "phone",
    name: text("Your number", "Số điện thoại của bạn"),
    tell: say("Say it slowly and keep the line free afterwards.", "Đọc chậm từng số, và sau đó đừng để máy bận.", "nhs-999", "eena-112", "tuoitre-115"),
    why: say("They call back if they cannot find you.", "Họ sẽ gọi lại nếu không tìm thấy bạn.", "nhs-999", "tuoitre-115"),
  },
];

export const CALL_RULES: readonly Said[] = [
  say(
    "Call as early as you can. Put the phone on speaker and lay it beside you.",
    "Gọi sớm nhất có thể. Bật loa ngoài và đặt điện thoại bên cạnh.",
    "rcuk-fa", "ifrc@116",
  ),
  say(
    "The questions do not hold up the ambulance. One person asks while another already sends it.",
    "Hỏi nhiều không làm xe đi chậm. Một người hỏi bạn thì người khác đã điều xe rồi.",
    "tuoitre-115", "us-san-jose",
  ),
  say(
    "Do not hang up first. The voice on the phone may need to ask again, and it can guide your hands until help is there.",
    "Đừng cúp máy trước. Tổng đài có thể cần hỏi thêm, và sẽ hướng dẫn bạn làm cho tới khi có người tới.",
    "us-911", "au-act", "eena-112", "nhandan-115",
  ),
  say(
    "Call again if something changes: the person stops answering, stops breathing, or you have to move.",
    "Gọi lại khi có thay đổi: người bệnh không còn trả lời, ngừng thở, hoặc bạn phải chuyển chỗ.",
    "nhs-999", "eena-112", "kz-newtimes",
  ),
  say(
    "Send somebody to the street to wave at the ambulance.",
    "Nhờ một người ra đầu đường đón xe cấp cứu.",
    "arc-textbook", "ours@common sense, to be checked",
  ),
  say(
    "Did you dial by mistake? Stay on the line and say so.",
    "Lỡ bấm nhầm? Đừng cúp máy, hãy nói là bạn bấm nhầm.",
    "us-911",
  ),
];
