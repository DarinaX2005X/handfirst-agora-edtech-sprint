import { situation, type Choice, type Situation, type SituationChange, type Text, type Truth } from "@/call";
import type { Place } from "../places/place";
import type { EmergencyId } from "./types";

const t = (en: string, vi: string): Text => ({ en, vi });
const say = (worth: Choice["worth"]) => (en: string, vi: string, whyEn: string, whyVi: string, ...sources: NonNullable<Choice["why"]["sources"]>): Choice => ({
  text: t(en, vi),
  worth,
  why: { en: whyEn, vi: whyVi, ...(sources.length ? { sources } : {}) },
});
const good = say("good"), weak = say("weak"), bad = say("bad");

/** Whether an address leads the crew to this corner: the number, or what stands in front of it. */
export const leadsTo = (place: Place, words: string) => place.address.leads.test(words.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());

/** In the game things change when they happen, not after so many sentences. This one never comes. */
const NEVER: SituationChange = { id: "never", after: Infinity, see: t("", ""), truth: {}, tells: [], say: [] };

const street = situation("street")!, table = situation("restaurant")!, crash = situation("crash")!;

const placeOf = (at: Place): Choice[] => [
  good("{place}", "{place}", "The number, the street and a sign that can be seen from the car.", "Số nhà, tên đường và một bảng hiệu nhìn từ trên xe thấy được."),
  weak(at.address.near.en, at.address.near.vi, "It is a long street. Where on it?", "Đường này dài lắm. Khúc nào?"),
  bad("I do not know, in the city centre", "Em không biết, ở trung tâm", "Look for a blue plate at a corner or over a door.", "Bạn nhìn bảng tên đường màu xanh ở góc đường, hoặc số nhà trên cửa."),
];

const adult = (years: number): Truth["age"] => ({ years, group: "adult" });

/** The three emergencies as somebody on the phone knows them, at the corner where the run is. */
export function callsAt(at: Place): Record<EmergencyId, Situation> {
  const place = placeOf(at), PLACE = at.address.says;
  return {
  "cardiac-arrest": {
    ...street,
    id: "game-arrest",
    better: t("I am at {place}. A man of about sixty has collapsed. He does not answer and only gasps now and then.", "Tôi ở {place}. Có chú khoảng sáu mươi tuổi ngã quỵ, gọi không trả lời, lâu lâu mới ngáp một cái."),
    who: t("a man", "một chú"),
    he: "chú ấy",
    truth: { place: PLACE, happened: ["collapse"], awake: "no", breathing: "odd", people: 1, age: adult(60), bleeding: "none", danger: [] },
    changes: [NEVER],
    say: {
      place,
      first: [
        good("At {place}, a man has collapsed and does not answer", "{place}, có chú bị ngã quỵ, gọi không trả lời", "Place and what has happened, in one breath.", "Địa chỉ và chuyện gì, trong một hơi."),
        weak("A man has collapsed in the street", "Có người ngã ngoài đường", "In which street?", "Đường nào?"),
        bad("Please come quickly, he is dying", "Tới lẹ lên, chú ấy sắp chết rồi", "Nobody can drive to it.", "Xe không biết chạy đi đâu."),
      ],
      happened: [
        good("A man has collapsed in front of me", "Có chú ngã quỵ ngay trước mặt em", "You tell what you have seen.", "Bạn kể điều mình thấy."),
        weak("Somebody is not feeling well", "Có người không khỏe", "Did he fall? Does he answer?", "Bị ngã hả? Có trả lời không?"),
        bad("I think it is the heat", "Chắc tại trời nóng", "Do not guess. Tell what you see.", "Đừng đoán. Kể những gì bạn thấy."),
      ],
      age: [good("About sixty", "Khoảng sáu mươi tuổi", "A guess is enough.", "Áng chừng là đủ."), weak("Not young any more", "Cũng lớn tuổi rồi", "A number helps more.", "Nói con số thì dễ hơn."), bad("How should I know", "Sao em biết được", "Look at him and guess.", "Nhìn rồi đoán.")],
    },
  },
  choking: {
    ...table,
    id: "game-choking",
    better: t("I am at {place}. A man of about thirty is choking on food. He is awake, but he cannot speak, cough or breathe.", "Tôi ở {place}. Có anh khoảng ba mươi tuổi mắc nghẹn đồ ăn. Còn tỉnh nhưng không nói, không ho, không thở được."),
    form: "m",
    who: t("a man", "một anh"),
    he: "anh ấy",
    truth: { place: PLACE, happened: ["choking"], awake: "yes", breathing: "hard", people: 1, age: adult(30), bleeding: "none", danger: [] },
    changes: [NEVER],
    say: {
      place,
      first: [
        good("At {place}, a man is choking, he cannot speak and cannot breathe", "{place}, có anh bị mắc nghẹn, không nói được, không thở được", "Place, what, breathing.", "Địa chỉ, chuyện gì, thở ra sao."),
        weak("Somebody is choking, come quickly", "Có người mắc nghẹn, tới lẹ lên", "Nobody knows yet where to.", "Vẫn chưa ai biết phải tới đâu."),
        bad("Something is wrong with him", "Ảnh bị sao đó", "What do you see, and where are you?", "Bạn thấy gì, và đang ở đâu?"),
      ],
      happened: [
        good("He is choking on his food", "Anh ấy mắc nghẹn đồ ăn", "One word is enough: choking.", "Chỉ cần nói mắc nghẹn là đủ."),
        weak("He suddenly got up and went quiet", "Tự nhiên ảnh đứng dậy rồi im re", "Was he eating?", "Lúc đó có đang ăn không?"),
        bad("I think it is his asthma", "Chắc bị suyễn", "Do not guess. Tell what you see.", "Đừng đoán. Kể những gì bạn thấy."),
      ],
      breathing: [
        good("No, he cannot get any air, he cannot even cough", "Không thở được, ho cũng không ra tiếng", "Whoever can still cough is left to cough. He cannot.", "Còn ho được thì để ho. Anh này thì không.", "msd-choking", "rcuk-first-aid"),
        weak("Badly", "Khó thở lắm", "Can he speak, can he cough?", "Có nói được, có ho được không?"),
        bad("Yes, he is still awake", "Có, ảnh còn tỉnh mà", "Somebody can be awake and get no air at all.", "Người còn tỉnh vẫn có thể không thở được chút nào.", "sja-choking"),
      ],
      age: [good("About thirty", "Khoảng ba mươi tuổi", "A guess is enough.", "Áng chừng là đủ."), weak("He is grown up", "Người lớn", "A number helps more.", "Nói con số thì dễ hơn."), bad("How should I know", "Sao em biết được", "Look at him and guess.", "Nhìn rồi đoán.")],
    },
  },
  bleeding: {
    ...crash,
    id: "game-crash",
    better: t("I am at {place}. A motorbike has crashed, two people are hurt. One is awake and bleeds heavily from the forearm. Motorbikes are still driving past us.", "Tôi ở {place}. Xe máy bị tai nạn, hai người bị thương. Một người còn tỉnh, cẳng tay chảy máu nhiều. Xe vẫn chạy sát bên."),
    who: t("a rider", "một anh chạy xe"),
    he: "anh ấy",
    truth: { place: PLACE, happened: ["traffic", "bleeding"], awake: "yes", breathing: "yes", people: 2, age: adult(30), bleeding: "heavy", danger: ["traffic"] },
    changes: [NEVER],
    say: {
      ...crash.say,
      place,
      first: [
        good("A motorbike has crashed at {place}, two people are hurt, one is bleeding heavily from the arm", "Xe máy bị tai nạn ở {place}, hai người bị thương, một người chảy máu tay nhiều lắm", "Place, what, how many, the worst injury.", "Địa chỉ, chuyện gì, mấy người, vết thương nặng nhất."),
        weak(`There was an accident. ${at.address.near.en}`, `Có tai nạn. ${at.address.near.vi}`, "Where on this long street, and how many people?", "Đường dài lắm, khúc nào, mấy người?"),
        bad("A woman is screaming, please come", "Có cô la dữ lắm, tới giùm", "Who is quiet? Tell about him first.", "Còn ai nằm im? Kể người đó trước."),
      ],
      bleeding: [
        good("Yes, a lot, it runs out of his forearm", "Có, nhiều lắm, máu ở cẳng tay tuôn ra", "How much and where.", "Nhiều hay ít, ở đâu."),
        weak("Yes, there is blood", "Có, có máu", "A scratch or a stream?", "Trầy sơ hay chảy thành dòng?"),
        bad("I cannot look at that", "Em không dám nhìn", "Say it, and ask somebody else to look.", "Cứ nói vậy, rồi nhờ người khác nhìn giùm."),
      ],
      age: [good("About thirty", "Chừng ba mươi", "A guess is enough.", "Áng chừng là đủ."), weak("Young", "Còn trẻ", "A number is better.", "Có con số thì tốt hơn."), bad("No idea", "Không biết", "Guess.", "Cứ đoán.")],
    },
  },
  };
}

const change = (id: string, see: Text, truth: Partial<Truth>, tells: SituationChange["tells"], ...choices: Choice[]): SituationChange => ({ id, after: 0, see, truth, tells, say: choices });

/** What happens while somebody is on the line, and what one could say about it. */
export const CHANGES = {
  faints: change(
    "faints",
    t("His knees give way. He does not react any more.", "Anh ấy khuỵu gối và không còn phản ứng nữa."),
    { awake: "no", breathing: "none" },
    ["passed-out", "stopped-breathing"],
    good("He has passed out, he does not breathe", "Ảnh ngất rồi, không thở nữa", "From this moment the blows end and the pushing on the chest begins.", "Từ lúc này không vỗ lưng nữa mà phải ép tim.", "rcuk-first-aid"),
    weak("It is getting worse", "Nặng hơn rồi", "What has changed? Awake, breathing?", "Khác ở chỗ nào? Còn tỉnh không, còn thở không?"),
    bad("He is calm now", "Ảnh nằm yên rồi", "He is not calm. He is unconscious.", "Không phải nằm yên. Là bất tỉnh."),
  ),
  out: change(
    "out",
    t("It has come out. He breathes.", "Đồ ăn văng ra rồi. Anh ấy thở."),
    { awake: "yes", breathing: "normal" },
    ["thing-out", "breathes-again"],
    good("It is out, he can breathe again", "Văng ra rồi, ảnh thở lại được", "Now the dispatcher knows that the blows can end.", "Giờ điều phối viên biết là ngưng vỗ được."),
    weak("I think it is better", "Chắc đỡ rồi", "What do you see? Does he breathe, does he speak?", "Bạn thấy gì? Thở được chưa, nói được chưa?"),
  ),
  pale: change(
    "pale",
    t("Blood comes through the cloth. He has turned pale and answers slowly.", "Máu thấm qua khăn. Mặt anh ấy tái đi, trả lời chậm dần."),
    { awake: "dazed" },
    ["got-worse"],
    good("The blood comes through the cloth and he is getting pale and confused", "Máu thấm qua khăn rồi, ảnh tái mặt, nói lơ mơ", "Two changes in one sentence, both matter.", "Hai thay đổi trong một câu, cái nào cũng quan trọng."),
    weak("He does not look good", "Nhìn ảnh không ổn", "What do you see?", "Bạn thấy gì?"),
    bad("I lift the cloth to see", "Để em nhấc khăn ra coi", "Each look takes the pressure away. Press on.", "Mỗi lần nhấc ra coi là mất lực đè. Cứ đè tiếp.", "skds-parents", "icrc-first-aid"),
  ),
  machine: change(
    "machine",
    t("Somebody has brought a defibrillator.", "Có người đem máy sốc tim tới."),
    {},
    ["aed-here"],
    good("The defibrillator is here", "Máy sốc tim tới rồi", "Now the dispatcher tells you what comes first.", "Giờ điều phối viên sẽ nói phải làm gì trước."),
    weak("Somebody has brought something", "Có người đem cái gì tới nè", "Say what it is.", "Nói rõ là cái gì."),
    bad("I will wait for the ambulance with it", "Để đó chờ xe cấp cứu tới", "Each minute without a shock lowers the chance. Switch it on.", "Mỗi phút chưa sốc điện là bớt cơ hội sống. Bật máy lên.", "erc-everyone", "rcuk-bls"),
  ),
  breathes: change(
    "breathes",
    t("He moves, and his chest rises by itself.", "Có nhúc nhích, ngực tự nhấp nhô."),
    { breathing: "normal" },
    ["breathes-again"],
    good("He breathes again", "Thở lại rồi", "Now the dispatcher can tell you what comes next.", "Giờ điều phối viên sẽ nói phải làm gì tiếp."),
    weak("Something has changed", "Có gì khác rồi", "What do you see?", "Bạn thấy gì?"),
  ),
} satisfies Record<string, SituationChange>;
