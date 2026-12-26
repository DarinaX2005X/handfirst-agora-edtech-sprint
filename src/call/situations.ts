import type { SourceId } from "@/data/sources";
import type { ActId, Age, Check, DangerId, FactId, FactValues, Lang, ProblemId, Text } from "./types";
import type { Form } from "./lines";

/** What is really the case. The call can so tell a clear report from a wrong one. */
export interface Truth {
  /** Null: the learner uses the own address. */
  place: Text | null;
  happened: ProblemId[];
  awake: FactValues["awake"];
  breathing: FactValues["breathing"];
  people: number;
  age: Age;
  bleeding: FactValues["bleeding"];
  danger: DangerId[];
}

export interface Choice {
  text: Text;
  /** good: gives what is needed. weak: true, but not enough. bad: does not help, or is wrong. */
  worth: "good" | "weak" | "bad";
  /** Shown afterwards: why. What it says about medicine or danger carries its sources. */
  why: Text & { sources?: readonly SourceId[] };
}

export interface SituationChange {
  id: string;
  /** After this many instructions of the dispatcher. */
  after: number;
  /** What the learner sees now. */
  see: Text;
  truth: Partial<Truth>;
  /** What the caller does by telling it. */
  tells: ActId[];
  /** What one would say. */
  say: Choice[];
  /** One good way to say it all from now on, when the state of the person is another one. */
  better?: Text;
}

export interface Situation {
  id: string;
  title: Text;
  form: Form;
  /** Who it is, from the caller's mouth: "my father". */
  who: Text;
  /** How the caller goes on in Vietnamese: "ông ấy". */
  he: string;
  /** Where the learner stands and what there is to see, hear and know. Two or three sentences. */
  see: Text;
  truth: Truth;
  /** Facts that a dispatcher needs in this case. The others are asked for only when time is left. */
  needs: FactId[];
  changes: SituationChange[];
  /** What one can say to each question here. Missing questions take the general choices. */
  say: Partial<Record<FactId | "first", Choice[]>>;
  /** One good way to say it all. {place} stands for the place. */
  better: Text;
}

const t = (en: string, vi: string): Text => ({ en, vi });
const because = (en: string, vi: string, sources: SourceId[]): Choice["why"] => ({ en, vi, ...(sources.length ? { sources } : {}) });
const good = (en: string, vi: string, whyEn: string, whyVi: string, ...sources: SourceId[]): Choice => ({ text: t(en, vi), worth: "good", why: because(whyEn, whyVi, sources) });
const weak = (en: string, vi: string, whyEn: string, whyVi: string, ...sources: SourceId[]): Choice => ({ text: t(en, vi), worth: "weak", why: because(whyEn, whyVi, sources) });
const bad = (en: string, vi: string, whyEn: string, whyVi: string, ...sources: SourceId[]): Choice => ({ text: t(en, vi), worth: "bad", why: because(whyEn, whyVi, sources) });

const adult = (years: number): Age => ({ years, group: years < 65 ? "adult" : "old" });

export const SITUATIONS = [
  {
    id: "father",
    title: t("Your father on the kitchen floor", "Ba bạn nằm dưới sàn bếp"),
    form: "m",
    who: t("my father", "ba tôi"),
    he: "ông ấy",
    see: t(
      "You are at home. Your father, 62, has collapsed in the kitchen. He does not react when you shake him. Every ten seconds he gasps once, and in between his chest stays still.",
      "Bạn đang ở nhà. Ba bạn, 62 tuổi, vừa ngã quỵ trong bếp. Lay không thấy phản ứng. Cứ khoảng mười giây ông ngáp một cái, giữa hai lần thì ngực không nhúc nhích.",
    ),
    truth: { place: t("84 Lý Chính Thắng Street, second floor", "84 đường Lý Chính Thắng, lầu hai"), happened: ["collapse"], awake: "no", breathing: "odd", people: 1, age: adult(62), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "neighbour", after: 4,
        see: t("Your neighbour runs in through the open door.", "Anh hàng xóm chạy vô, cửa đang mở sẵn."),
        truth: {},
        tells: ["helper-here"],
        say: [
          good("My neighbour is here, he can help me", "Có anh hàng xóm qua phụ tôi rồi", "The dispatcher can now give two tasks: one pushes, one runs or takes over.", "Giờ điều phối viên có thể giao hai việc: một người ép, một người chạy đi hoặc thay phiên."),
          weak("Wait a moment", "Chờ chút", "The dispatcher does not know what is going on.", "Điều phối viên không biết chuyện gì đang xảy ra."),
          bad("Then I can stop now", "Vậy tôi ngưng được rồi", "Nobody stops because help is near. You take turns.", "Có người tới phụ thì cũng không ngưng. Hai người thay phiên.", "sja-cpr", "skds-street"),
        ],
      },
    ],
    say: {
      first: [
        good("I am at {place}, my father has collapsed, he does not answer and only gasps", "Tôi ở {place}, ba tôi bị ngã quỵ, gọi không trả lời, chỉ ngáp ngáp thôi", "Place, what has happened, awake, breathing: four facts in one breath.", "Địa chỉ, chuyện gì, còn tỉnh không, còn thở không: bốn điều trong một hơi."),
        weak("My father has collapsed, please come", "Ba tôi bị ngất, xe tới giùm", "Nobody knows yet where to.", "Vẫn chưa ai biết phải tới đâu."),
        bad("Come quickly, please, come quickly", "Tới nhanh đi, nhanh lên, làm ơn", "It is what most people say first, and it tells nothing.", "Đa số người ta la câu này trước, mà không nói được gì."),
      ],
      happened: [
        good("My father has collapsed in the kitchen", "Ba tôi ngã quỵ trong bếp", "Who and what, in one sentence.", "Ai và bị sao, gọn trong một câu."),
        weak("Something is wrong with my father", "Ba tôi bị sao đó", "It could be anything from a cold to a cardiac arrest.", "Nói vậy thì cảm cúm cũng có thể, ngưng tim cũng có thể."),
        bad("I don't know, just come", "Tôi không biết, tới đi", "Say what you see. You do not need to know what it is.", "Cứ kể những gì bạn thấy. Không cần biết là bệnh gì."),
      ],
      awake: [
        good("No, he does not react when I shake him", "Không, tôi lay mà ba không phản ứng gì", "You have tried it and tell what happened.", "Bạn đã thử và nói kết quả."),
        weak("His eyes are closed", "Ba tôi nhắm mắt", "Asleep, exhausted or unconscious? It stays open.", "Ngủ, mệt hay bất tỉnh? Vẫn chưa rõ."),
        bad("I think he is asleep", "Chắc ba ngủ", "Somebody who cannot be woken up is not asleep.", "Lay không dậy thì không phải là ngủ.", "rcuk-bls"),
      ],
      breathing: [
        good("Not normally, he only gasps now and then", "Không bình thường, lâu lâu ngáp một cái thôi", "This one word, gasps, tells the dispatcher that the heart may have stopped.", "Chỉ một chữ ngáp là điều phối viên hiểu có thể tim đã ngưng.", "rcuk-bls", "erc-everyone"),
        weak("He makes strange sounds", "Ba tôi kêu nghe lạ lắm", "Tell how often, and whether the chest moves.", "Nói rõ bao lâu một lần, và ngực có nhúc nhích không."),
        bad("Yes, he is breathing", "Có, ba còn thở", "A gasp every ten seconds is not breathing. With this answer the help begins too late.", "Mười giây ngáp một cái thì không phải là thở. Trả lời vậy là cứu trễ.", "erc-everyone", "rcuk-bls"),
      ],
      age: [good("He is 62", "Ba tôi 62 tuổi", "Short and complete.", "Ngắn mà đủ."), weak("He is not young any more", "Ba tôi cũng lớn tuổi rồi", "A number helps more, even a guess.", "Nói con số thì dễ hơn, áng chừng cũng được."), bad("Does that matter now", "Giờ hỏi chi vậy", "It decides how the crew prepares.", "Nhờ vậy mà người trên xe chuẩn bị đúng.", "center-115")],
    },
    better: t("I am at {place}. My father, 62, has collapsed. He does not answer and only gasps now and then. You can reach me at this number.", "Tôi ở {place}. Ba tôi 62 tuổi bị ngã quỵ, gọi không trả lời, lâu lâu mới ngáp một cái. Gọi lại cho tôi số này."),
  },
  {
    id: "street",
    title: t("A man falls down in the street", "Một người ngã xuống giữa phố"),
    form: "m",
    who: t("a man", "một anh"),
    he: "anh ấy",
    see: t(
      "You stand in the evening on Nguyễn Trãi Street, in front of number 86, the kitchen Cơm tấm Sườn. A man of about fifty, whom you do not know, held his chest and fell down. He does not answer. You cannot see him breathe.",
      "Buổi tối, bạn đang đứng trên đường Nguyễn Trãi, trước số 86, quán Cơm tấm Sườn. Một anh khoảng năm mươi tuổi, bạn không quen, ôm ngực rồi ngã xuống. Gọi không trả lời. Bạn không thấy anh ấy thở.",
    ),
    truth: { place: t("86 Nguyễn Trãi Street, in front of the Cơm tấm Sườn kitchen", "số 86 đường Nguyễn Trãi, trước quán Cơm tấm Sườn"), happened: ["collapse"], awake: "no", breathing: "none", people: 1, age: adult(50), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "machine", after: 5,
        see: t("A young man comes running with a defibrillator in his hands.", "Một bạn trẻ chạy tới, trên tay cầm máy sốc tim."),
        truth: {},
        tells: ["aed-here"],
        say: [
          good("The defibrillator is here", "Máy sốc tim tới rồi", "Now the dispatcher tells you what comes first.", "Giờ điều phối viên sẽ nói phải làm gì trước."),
          weak("Somebody has brought something", "Có người đem cái gì tới nè", "Say what it is.", "Nói rõ là cái gì."),
          bad("I will wait for the ambulance with it", "Để đó chờ xe cấp cứu tới", "Each minute without a shock lowers the chance. Switch it on.", "Mỗi phút chưa sốc điện là bớt cơ hội sống. Bật máy lên.", "erc-everyone", "rcuk-bls"),
        ],
      },
    ],
    say: {
      first: [
        good("At {place}, a man has collapsed, he does not answer and does not breathe", "{place}, có anh bị ngã quỵ, gọi không trả lời, không thở", "The number, the street and a sign that can be seen from the car.", "Số nhà, tên đường và một bảng hiệu nhìn từ trên xe thấy được."),
        weak("A man has collapsed in the street", "Có người ngã ngoài đường", "In which street?", "Đường nào?"),
        bad("Help, somebody is dying here", "Cứu với, có người sắp chết nè", "It is true, and nobody can drive to it.", "Nói đúng, nhưng xe không biết chạy đi đâu."),
      ],
      place: [
        good("{place}", "{place}", "The number, the street and a sign that can be seen from the car.", "Số nhà, tên đường và một bảng hiệu nhìn từ trên xe thấy được."),
        weak("On Nguyễn Trãi Street", "Trên đường Nguyễn Trãi", "It is a long street. Where on it?", "Đường này dài lắm. Khúc nào?"),
        bad("Here, at the shops", "Ở đây nè, chỗ mấy cái tiệm", "The dispatcher cannot see you.", "Điều phối viên không nhìn thấy bạn."),
      ],
      happened: [
        good("A man held his chest and collapsed", "Có anh ôm ngực rồi ngã quỵ xuống", "You tell what you have seen, and it helps to guess the cause.", "Bạn kể điều mình thấy, và nhờ vậy đoán được nguyên nhân."),
        weak("A man is lying here", "Có người nằm đây", "Did he fall, was he hit, is he drunk?", "Bị ngã, bị tông hay say rượu?"),
        bad("I think he has caught a bad wind", "Chắc trúng gió", "Do not guess. Tell what you see.", "Đừng đoán. Kể những gì bạn thấy."),
      ],
      awake: [
        good("No, he does not react at all", "Không, không phản ứng gì hết", "Clear.", "Rõ ràng."),
        weak("He just lies there", "Nằm im vậy đó", "Shake his shoulders and tell what happens.", "Lay vai rồi nói thấy sao.", "sja-cpr"),
        bad("I don't want to touch him", "Tôi không dám đụng vô", "Shake his shoulders gently and ask loudly. Only so can you tell whether he answers.", "Lay nhẹ vai rồi hỏi to. Có vậy mới biết anh ấy còn trả lời không.", "sja-cpr"),
      ],
      breathing: [
        good("No, his chest does not move", "Không, ngực không nhúc nhích", "You have looked at the chest. That is the way to see it.", "Bạn đã nhìn ngực. Vậy mới biết.", "sja-cpr"),
        weak("I don't know, it is dark", "Tôi không biết, tối quá", "Honest. Put your cheek close to his mouth and look along the chest.", "Nói thật là tốt. Kê má sát miệng rồi nhìn dọc theo ngực.", "skds-street"),
        bad("He must be breathing", "Chắc là còn thở", "Look before you say it.", "Nhìn rồi hãy nói."),
      ],
      age: [good("About fifty", "Khoảng năm mươi tuổi", "A guess is enough.", "Áng chừng là đủ."), weak("I don't know him", "Tôi không quen", "Nobody asks for his birthday. Guess.", "Không ai hỏi ngày sinh. Cứ đoán."), bad("How should I know", "Sao tôi biết được", "Look at him and guess.", "Nhìn rồi đoán.")],
    },
    better: t("I am at {place}. A man of about fifty has collapsed. He does not react and does not breathe. My number is this one.", "Tôi ở {place}. Có anh khoảng năm mươi tuổi ngã quỵ, không phản ứng, không thở. Số của tôi là số này."),
  },
  {
    id: "restaurant",
    title: t("A woman chokes at the next table", "Người phụ nữ bàn bên bị mắc nghẹn"),
    form: "f",
    who: t("a woman", "một chị"),
    he: "chị ấy",
    see: t(
      "You are eating in a soup shop. The woman at the next table, about thirty, holds her throat with both hands. She makes no sound. She stands and looks at you, and her lips are turning blue.",
      "Bạn đang ăn trong quán hủ tiếu. Chị bàn bên, khoảng ba mươi tuổi, hai tay ôm cổ. Chị không phát ra tiếng nào. Chị đứng nhìn bạn, môi đang tím dần.",
    ),
    truth: { place: t("Hủ Tiếu Cô Ba, at the corner of Lê Văn Sỹ and Trần Quang Diệu", "quán Hủ Tiếu Cô Ba, góc Lê Văn Sỹ với Trần Quang Diệu"), happened: ["choking"], awake: "yes", breathing: "hard", people: 1, age: adult(30), bleeding: "none", danger: [] },
    needs: ["place", "happened", "breathing", "age", "phone"],
    changes: [
      {
        id: "limp", after: 3,
        see: t("Her knees give way. She slides to the floor and does not react any more.", "Chị khuỵu gối, trượt xuống sàn và không còn phản ứng nữa."),
        truth: { awake: "no", breathing: "none" },
        better: t("I am at {place}. A woman of about thirty was choking on food. Now she has passed out, she does not react and does not breathe. My number is this one.", "Tôi ở {place}. Có chị khoảng ba mươi tuổi bị mắc nghẹn đồ ăn. Giờ chị ngất rồi, không phản ứng, không thở. Số của tôi là số này."),
        tells: ["passed-out", "stopped-breathing"],
        say: [
          good("She has passed out, she does not breathe", "Chị ấy ngất rồi, không thở nữa", "From this moment the blows end and the pushing on the chest begins.", "Từ lúc này không vỗ lưng nữa mà phải ép tim.", "rcuk-first-aid"),
          weak("It is getting worse", "Nặng hơn rồi", "What has changed? Awake, breathing?", "Khác ở chỗ nào? Còn tỉnh không, còn thở không?"),
          bad("She is calm now", "Chị ấy nằm yên rồi", "She is not calm. She is unconscious.", "Không phải nằm yên. Là bất tỉnh."),
        ],
      },
    ],
    say: {
      first: [
        good("At {place}, a woman is choking, she cannot speak and cannot breathe", "{place}, có chị bị mắc nghẹn, không nói được, không thở được", "Place, what, breathing.", "Địa chỉ, chuyện gì, thở ra sao."),
        weak("She has something in the throat", "Chị ấy mắc cái gì trong cổ", "Say as well where you are.", "Nói thêm bạn đang ở đâu."),
        bad("What do I do, what do I do", "Làm sao đây, làm sao đây", "The dispatcher knows it, as soon as you say what is going on.", "Điều phối viên biết chỉ, nhưng bạn phải nói chuyện gì đã."),
      ],
      happened: [
        good("She is choking on food", "Chị ấy mắc nghẹn đồ ăn", "One word is enough: choking.", "Chỉ cần nói mắc nghẹn là đủ."),
        weak("She cannot speak", "Chị ấy không nói được", "It could be a stroke as well.", "Đột quỵ cũng có thể như vậy.", "sja-stroke"),
        bad("She feels sick from the soup", "Chắc ăn trúng gì", "Look at the hands at her throat.", "Nhìn hai tay đang ôm cổ kìa."),
      ],
      awake: [
        good("Yes, she is standing and looking at me", "Còn, chị ấy đứng nhìn tôi", "So the blows on the back can begin.", "Vậy là vỗ lưng được.", "rcuk-first-aid"),
        weak("Still", "Còn", "True. Say it as soon as it changes.", "Đúng. Hễ khác đi thì nói liền."),
        bad("I don't know", "Tôi không biết", "She looks at you.", "Chị ấy đang nhìn bạn mà."),
      ],
      breathing: [
        good("No, she cannot get any air, she cannot even cough", "Không thở được, ho cũng không ra tiếng", "Whoever can still cough is left to cough. She cannot.", "Còn ho được thì để ho. Chị này thì không.", "msd-choking", "rcuk-first-aid"),
        weak("Badly", "Khó lắm", "Can she cough? That decides what to do.", "Ho được không? Nhờ đó mới biết phải làm gì."),
        bad("Yes, she is awake", "Có, chị ấy còn tỉnh mà", "Somebody can be awake and get no air at all.", "Người còn tỉnh vẫn có thể không thở được chút nào.", "sja-choking"),
      ],
      age: [good("About thirty", "Khoảng ba mươi", "Good.", "Được rồi."), weak("A grown-up", "Người lớn", "Good enough for the blows, a number is better.", "Vỗ lưng thì vậy là đủ, có con số thì tốt hơn."), bad("I didn't ask her", "Tôi đâu có hỏi", "Guess.", "Cứ đoán.")],
    },
    better: t("I am at {place}. A woman of about thirty is choking on food. She is awake, but she cannot speak, cough or breathe. My number is this one.", "Tôi ở {place}. Có chị khoảng ba mươi tuổi bị mắc nghẹn đồ ăn. Còn tỉnh nhưng không nói, không ho, không thở được. Số của tôi là số này."),
  },
  {
    id: "crash",
    title: t("Two motorbikes at the crossing", "Hai xe máy tông nhau ở ngã tư"),
    form: "m",
    who: t("a young man", "một anh thanh niên"),
    he: "anh ấy",
    see: t(
      "Two motorbikes have crashed. One rider sits at the roadside and holds his arm. The other one, about twenty-five, lies in the middle of the road: he talks to you, and blood pours from his thigh through the trousers. Cars drive around you.",
      "Hai xe máy tông nhau. Một người ngồi bên lề, ôm cánh tay. Người kia khoảng hai mươi lăm tuổi nằm giữa đường: vẫn nói chuyện với bạn, máu từ đùi tuôn ra ướt cả quần. Xe cộ vẫn chạy sát bên.",
    ),
    truth: { place: t("the crossing of Điện Biên Phủ and Nguyễn Bỉnh Khiêm", "ngã tư Điện Biên Phủ với Nguyễn Bỉnh Khiêm"), happened: ["traffic", "bleeding"], awake: "yes", breathing: "yes", people: 2, age: adult(25), bleeding: "heavy", danger: ["traffic"] },
    needs: ["place", "happened", "people", "awake", "breathing", "bleeding", "danger", "phone"],
    changes: [
      {
        id: "pale", after: 3,
        see: t("You are pressing with a folded shirt. Blood comes through it. He has turned pale and answers slowly.", "Bạn đang đè bằng cái áo gấp lại. Máu thấm qua áo. Mặt anh ấy tái đi, trả lời chậm dần."),
        truth: { awake: "dazed" },
        better: t("I am at {place}. Two motorbikes have crashed, two people are hurt. One is bleeding heavily from the thigh, and the blood comes through the cloth. He is pale and confused now. My number is this one.", "Tôi ở {place}. Hai xe máy tông nhau, hai người bị thương. Một người chảy máu ở đùi nhiều lắm, máu thấm qua cả vải. Giờ mặt tái, nói lơ mơ. Số của tôi là số này."),
        tells: ["got-worse"],
        say: [
          good("The blood comes through the cloth and he is getting pale and confused", "Máu thấm qua áo rồi, anh ấy tái mặt, nói lơ mơ", "Two changes in one sentence, both matter.", "Hai thay đổi trong một câu, cái nào cũng quan trọng."),
          weak("He does not look good", "Nhìn anh ấy không ổn", "What do you see?", "Bạn thấy gì?"),
          bad("I lift the shirt to see", "Để tôi nhấc áo ra coi", "Each look takes the pressure away. Press on.", "Mỗi lần nhấc ra coi là mất lực đè. Cứ đè tiếp.", "skds-parents", "icrc-first-aid"),
        ],
      },
    ],
    say: {
      first: [
        good("Two motorbikes have crashed at {place}, two people are hurt, one is bleeding heavily from the thigh", "Hai xe máy tông nhau ở {place}, hai người bị thương, một người máu chảy ở đùi nhiều lắm", "Place, what, how many, the worst injury.", "Địa chỉ, chuyện gì, mấy người, vết thương nặng nhất."),
        weak("There was an accident at the crossing", "Có tai nạn ở ngã tư", "At which crossing, and how many people?", "Ngã tư nào, mấy người?"),
        bad("There is so much blood, oh God", "Máu nhiều quá trời ơi", "Breathe once. Then the place.", "Hít một hơi. Rồi nói địa chỉ."),
      ],
      people: [
        good("Two, one of them badly", "Hai người, một người bị nặng", "Now they send enough people.", "Vậy là họ cử đủ người.", "nguyen-tri-phuong-115"),
        weak("Several", "Mấy người lận", "Count them.", "Đếm thử đi."),
        bad("Just come", "Tới đi rồi biết", "The number decides how many crews are sent.", "Biết mấy người thì mới cử đủ xe.", "nguyen-tri-phuong-115"),
      ],
      bleeding: [
        good("Yes, a lot, it pours out of his thigh", "Có, nhiều lắm, máu ở đùi tuôn ra", "How much and where.", "Nhiều hay ít, ở đâu."),
        weak("Yes, there is blood", "Có, có máu", "A scratch or a stream?", "Trầy sơ hay chảy thành dòng?"),
        bad("I cannot look at that", "Tôi không dám nhìn", "Say it, and ask somebody else to look.", "Cứ nói vậy, rồi nhờ người khác nhìn giùm."),
      ],
      danger: [
        good("Yes, the cars are driving right past us", "Có, xe chạy sát bên tụi tôi", "Then the first task is to stop them.", "Vậy việc đầu tiên là chặn xe lại.", "sja-traffic"),
        weak("It is a road", "Thì đang ở ngoài đường", "Do the cars stop, or do they drive past you?", "Xe có dừng lại không, hay vẫn chạy ngang?"),
        bad("No", "Không", "You kneel in the middle of a crossing.", "Bạn đang quỳ giữa ngã tư mà."),
      ],
      awake: [good("Yes, he talks to me", "Còn, vẫn nói chuyện với tôi", "Whoever talks also breathes: two facts at once.", "Còn nói là còn thở: một câu hai điều.", "sja-choking"), weak("I think so", "Chắc còn", "Ask him his name.", "Hỏi tên thử đi."), bad("I am not a doctor", "Tôi đâu phải bác sĩ", "Everybody can see this.", "Cái này ai cũng thấy được.")],
      age: [good("About twenty-five", "Chừng hai mươi lăm", "Good.", "Được rồi."), weak("Young", "Còn trẻ", "A number is better.", "Có con số thì tốt hơn."), bad("No idea", "Không biết", "Guess.", "Cứ đoán.")],
    },
    better: t("I am at {place}. Two motorbikes have crashed, two people are hurt. One is awake and bleeding heavily from the thigh. Cars are still driving past us. My number is this one.", "Tôi ở {place}. Hai xe máy tông nhau, hai người bị thương. Một người còn tỉnh, máu ở đùi chảy nhiều lắm. Xe vẫn chạy sát bên. Số của tôi là số này."),
  },
  {
    id: "grandmother",
    title: t("Your grandmother speaks strangely", "Bà ngoại bỗng nói đớ"),
    form: "f",
    who: t("my grandmother", "bà ngoại tôi"),
    he: "bà",
    see: t(
      "Your grandmother, 78, sits in her armchair. Half an hour ago she was fine. Now the left corner of her mouth hangs down, her words are blurred and her left arm slips off the armrest again and again. She is awake and breathes calmly.",
      "Bà ngoại bạn, 78 tuổi, đang ngồi trên ghế. Nửa tiếng trước bà vẫn bình thường. Giờ khoé miệng trái xệ xuống, nói đớ, tay trái cứ tuột khỏi ghế. Bà còn tỉnh và thở đều.",
    ),
    truth: { place: t("alley 118, number 25, Trần Quang Khải Street", "hẻm 118, số nhà 25, đường Trần Quang Khải"), happened: ["stroke"], awake: "yes", breathing: "normal", people: 1, age: adult(78), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [],
    say: {
      first: [
        good("At {place}, my grandmother is 78, her mouth hangs on one side and she cannot lift her left arm", "{place}, bà ngoại tôi 78 tuổi, miệng méo một bên, tay trái giơ không lên", "Whoever hears this thinks of a stroke at once.", "Nghe vậy là nghĩ ngay tới đột quỵ.", "skds-stroke", "sja-stroke"),
        weak("My grandmother does not feel well", "Bà tôi không khỏe", "What do you see in her face and her arm?", "Mặt với tay bà ra sao?"),
        bad("She only needs some rest, but maybe you could come", "Chắc bà nghỉ chút là khoẻ, mà thôi cứ tới giùm", "With a stroke every minute counts.", "Đột quỵ thì phút nào cũng quý.", "skds-fingers", "skds-stroke"),
      ],
      happened: [
        good("Her mouth hangs on one side and she cannot lift her left arm", "Miệng bà méo một bên, tay trái không giơ lên được", "You need not know the word stroke. This is better.", "Không cần biết chữ đột quỵ. Nói vậy còn rõ hơn."),
        weak("She talks strangely", "Bà nói nghe lạ lắm", "Good, and now the face and the arm.", "Được, thêm mặt với tay nữa."),
        bad("She is just old", "Bà già rồi mà", "She was fine half an hour ago.", "Nửa tiếng trước bà vẫn bình thường mà."),
      ],
      awake: [good("Yes, she is awake and looks at me", "Còn, bà tỉnh và nhìn tôi", "Good.", "Tốt."), weak("Yes, but she talks blurred", "Còn, mà nói đớ", "Both are important.", "Hai điều đều quan trọng."), bad("She is tired", "Bà mệt", "Awake or not?", "Tỉnh hay không?")],
      breathing: [good("Yes, she breathes calmly and evenly", "Có, bà thở đều", "Good.", "Tốt."), weak("I think so", "Chắc có", "Look at her chest.", "Nhìn ngực bà thử."), bad("Why do you ask", "Hỏi chi vậy", "It decides how fast they have to be.", "Nhờ đó biết phải gấp cỡ nào.")],
    },
    better: t("I am at {place}. My grandmother is 78. For half an hour her mouth has been hanging on one side, she speaks unclearly and cannot lift her left arm. She is awake and breathes normally. My number is this one.", "Tôi ở {place}. Bà ngoại tôi 78 tuổi. Nửa tiếng nay miệng bà méo một bên, nói đớ, tay trái không giơ lên được. Bà còn tỉnh, thở bình thường. Số của tôi là số này."),
  },
  {
    id: "boy",
    title: t("A boy shakes in the classroom", "Cậu bé co giật trong lớp"),
    form: "m",
    who: t("a boy", "một bé trai"),
    he: "bé",
    see: t(
      "You are in a classroom. A boy, nine, has fallen off his chair. His arms and legs jerk, his eyes are turned up and he does not hear you. It began two minutes ago.",
      "Bạn đang trong lớp học. Một bé trai chín tuổi té khỏi ghế. Tay chân giật liên hồi, mắt trợn lên, gọi không nghe. Bắt đầu từ hai phút trước.",
    ),
    truth: { place: t("Hoà Bình primary school, class 4A, first floor", "trường tiểu học Hoà Bình, lớp 4A, lầu một"), happened: ["seizure"], awake: "no", breathing: "hard", people: 1, age: { years: 9, group: "child" }, bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "over", after: 2,
        see: t("The jerking stops. He lies still. His chest rises and falls evenly, but he does not wake up.", "Bé hết giật, nằm im. Ngực lên xuống đều, nhưng chưa tỉnh."),
        truth: { breathing: "normal" },
        better: t("I am at {place}. A boy, nine, had a seizure. The jerking has stopped. He breathes evenly, but he does not wake up. My number is this one.", "Tôi ở {place}. Một bé trai chín tuổi bị co giật, giờ hết giật rồi. Bé thở đều nhưng chưa tỉnh. Số của tôi là số này."),
        tells: ["fit-over"],
        say: [
          good("The shaking has stopped, he breathes evenly but does not wake up", "Hết giật rồi, bé thở đều mà chưa tỉnh", "Exactly the three things that decide what comes next.", "Đúng ba điều quyết định bước kế tiếp.", "skds-seizure"),
          weak("It is over", "Hết rồi", "And the breathing?", "Còn thở thì sao?"),
          bad("He is asleep now, thank you, bye", "Bé ngủ rồi, cám ơn, chào nha", "Unconscious is not asleep. Stay on the line.", "Bất tỉnh không phải là ngủ. Đừng cúp máy.", "skds-seizure", "skds-street"),
        ],
      },
    ],
    say: {
      first: [
        good("At {place}, a boy of nine has a seizure, he shakes all over and does not hear me", "{place}, có bé trai chín tuổi bị co giật, tay chân giật liên hồi, gọi không nghe", "Place, age, what, awake.", "Địa chỉ, tuổi, chuyện gì, còn tỉnh không."),
        weak("A child is shaking", "Có đứa nhỏ bị giật", "Where, and since when?", "Ở đâu, từ lúc nào?"),
        bad("Somebody hold his tongue", "Ai giữ lưỡi nó đi", "Nothing goes into the mouth.", "Không nhét gì vô miệng.", "skds-seizure", "sja-seizure"),
      ],
      happened: [
        good("He has a seizure, his arms and legs are jerking", "Bé bị co giật, tay chân giật liên hồi", "What you see, in one sentence.", "Điều bạn thấy, gọn một câu."),
        weak("He fell off the chair", "Bé té khỏi ghế", "And now? The jerking is what matters.", "Rồi giờ sao? Quan trọng là đang giật."),
        bad("I think he is playing", "Chắc nó giỡn", "Nobody can play that for two minutes.", "Không ai giỡn vậy hai phút."),
      ],
      age: [good("He is nine", "Chín tuổi", "Good.", "Tốt."), weak("A child", "Con nít", "Some steps are different for a child, so the number helps.", "Trẻ em có vài bước làm khác, nên cần biết mấy tuổi.", "rcuk-children"), bad("Ask his mother", "Hỏi mẹ nó đi", "She is not here.", "Mẹ bé đâu có ở đây.")],
    },
    better: t("I am at {place}. A boy, nine, has been having a seizure for two minutes. He shakes all over and does not hear me. My number is this one.", "Tôi ở {place}. Một bé trai chín tuổi bị co giật hai phút rồi, giật toàn thân, gọi không nghe. Số của tôi là số này."),
  },
  {
    id: "colleague",
    title: t("A colleague with pain in the chest", "Đồng nghiệp bị đau ngực"),
    form: "f",
    who: t("my colleague", "chị đồng nghiệp của tôi"),
    he: "chị ấy",
    see: t(
      "You are at the office. A colleague, 54, sits on the stairs, pale and covered in sweat. She says that a stone lies on her chest and that her left arm hurts. She breathes fast.",
      "Bạn đang ở văn phòng. Một chị đồng nghiệp 54 tuổi ngồi ở cầu thang, mặt tái, mồ hôi đầm đìa. Chị nói như có tảng đá đè lên ngực, tay trái đau. Chị thở nhanh.",
    ),
    truth: { place: t("the Hoa Lan building, 27 Cộng Hoà Street, third floor", "toà nhà Hoa Lan, 27 đường Cộng Hoà, lầu ba"), happened: ["chest-pain"], awake: "yes", breathing: "hard", people: 1, age: adult(54), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "stops", after: 2,
        see: t("She sinks to the side. She does not answer you any more, and her chest does not move.", "Chị ngả người sang một bên. Gọi không trả lời nữa, ngực không nhúc nhích."),
        truth: { awake: "no", breathing: "none" },
        better: t("I am at {place}. My colleague, 54, had strong pain in the chest. Now she does not answer any more and does not breathe. My number is this one.", "Tôi ở {place}. Chị đồng nghiệp 54 tuổi đau ngực dữ lắm. Giờ gọi không trả lời nữa, không thở. Số của tôi là số này."),
        tells: ["stopped-breathing", "passed-out"],
        say: [
          good("She has stopped breathing, she does not answer any more", "Chị ấy ngưng thở rồi, gọi không trả lời nữa", "Say it at once and loudly. Everything changes now.", "Nói liền và nói to. Từ giờ mọi thứ khác hẳn."),
          weak("Something is wrong", "Có gì không ổn rồi", "Say what: awake, breathing?", "Nói rõ: còn tỉnh không, còn thở không?"),
          bad("She is resting now", "Chị ấy nằm nghỉ rồi", "Try to wake her.", "Lay thử coi có dậy không."),
        ],
      },
    ],
    say: {
      first: [
        good("At {place}, my colleague is 54, she has strong pain in the chest and in the left arm", "{place}, chị đồng nghiệp 54 tuổi bị đau ngực dữ lắm, đau qua tay trái", "Place, age, what.", "Địa chỉ, tuổi, chuyện gì."),
        weak("Somebody here feels bad", "Ở đây có người mệt", "Chest pain is the word they need.", "Phải nói đau ngực thì họ mới biết gấp."),
        bad("She does not want an ambulance, but what do you think", "Chị ấy không chịu đi cấp cứu, mà tôi hỏi thử", "Pain like this is always worth a call.", "Đau kiểu này thì luôn đáng gọi.", "rcuk-first-aid", "sja-heart-attack"),
      ],
      happened: [
        good("She has strong pain in the chest, like a stone lying on it", "Chị ấy đau ngực dữ lắm, như có đá đè", "Her own words, and they are typical.", "Đúng lời chị ấy nói, và rất điển hình.", "erc-everyone", "sja-heart-attack"),
        weak("She is sweating and pale", "Chị ấy tái mặt, đổ mồ hôi", "And what does she feel?", "Còn chị ấy thấy sao?"),
        bad("Too much stress", "Chắc căng thẳng quá", "Tell what you see, not what you think.", "Kể điều bạn thấy, đừng đoán."),
      ],
      age: [good("54", "54 tuổi", "Good.", "Được rồi."), weak("In the middle of her life", "Trung niên", "A number is shorter.", "Nói con số cho nhanh."), bad("One does not ask that", "Ai lại hỏi tuổi phụ nữ", "In an emergency one does.", "Lúc cấp cứu thì phải hỏi.")],
    },
    better: t("I am at {place}. My colleague, 54, has strong pain in the chest that goes into the left arm. She is awake, pale and breathes fast. My number is this one.", "Tôi ở {place}. Chị đồng nghiệp 54 tuổi đau ngực dữ lắm, lan qua tay trái. Còn tỉnh, mặt tái, thở nhanh. Số của tôi là số này."),
  },
] as const satisfies readonly Situation[];

/** The end of every call. */
export const ARRIVAL: SituationChange = {
  id: "crew",
  after: 0,
  see: t("You hear the siren. Two people with bags come up to you.", "Bạn nghe tiếng còi hụ. Hai người mang túi cứu thương đi tới."),
  truth: {},
  tells: ["crew-here"],
  say: [
    good("The ambulance is here", "Xe cấp cứu tới rồi", "Now the dispatcher can let you go.", "Giờ điều phối viên mới để bạn cúp máy."),
    weak("Wait a moment", "Chờ chút", "Tell why.", "Nói rõ vì sao."),
    bad("Bye", "Chào nha", "The dispatcher does not know yet that somebody is with you.", "Điều phối viên chưa biết đã có người tới."),
  ],
};

export type SituationId = (typeof SITUATIONS)[number]["id"];

/** Choices that fit everywhere. {place} is filled in. */
/** In a free call nobody knows what the learner sees, so the buttons only offer what fits everywhere. */
export const FREE: Partial<Record<FactId, Choice[]>> = {
  place: [
    weak("At home", "Ở nhà", "The dispatcher does not see where your phone is.", "Điều phối viên không thấy điện thoại bạn ở đâu."),
    weak("I do not know the address", "Tôi không biết địa chỉ", "A shop sign, a crossing or the map on your phone help as well.", "Bảng hiệu, ngã tư hay bản đồ trên điện thoại cũng giúp được."),
    bad("Please hurry", "Nhanh lên giùm", "Nobody can hurry to a place without a name.", "Chưa biết chỗ thì không ai nhanh được."),
  ],
  happened: [
    good("Somebody has collapsed", "Có người ngã quỵ", "One sentence that tells what happened.", "Một câu nói rõ chuyện gì xảy ra."),
    good("Somebody is choking", "Có người bị mắc nghẹn", "One sentence that tells what happened.", "Một câu nói rõ chuyện gì xảy ra."),
    good("Somebody is bleeding badly", "Có người chảy máu nhiều lắm", "One sentence that tells what happened.", "Một câu nói rõ chuyện gì xảy ra."),
  ],
  age: [
    good("A grown-up", "Người lớn", "A guess is enough to choose the right way to help.", "Áng chừng thôi cũng đủ để chọn cách giúp đúng."),
    good("A child", "Trẻ em", "Children are helped in another way.", "Trẻ em thì giúp cách khác."),
    good("A baby", "Em bé dưới một tuổi", "Babies are helped in another way.", "Em bé thì giúp cách khác."),
  ],
};

export const GENERAL: Partial<Record<FactId | "doing" | "wait" | "confirm", Choice[]>> = {
  place: [
    good("{place}", "{place}", "Street, number, and the floor if there is one.", "Tên đường, số nhà, và lầu mấy nếu có."),
    weak("At home", "Ở nhà", "The dispatcher does not see where your phone is.", "Điều phối viên không thấy điện thoại bạn ở đâu."),
    bad("Please hurry", "Nhanh lên giùm", "Nobody can hurry to a place without a name.", "Chưa biết chỗ thì không ai nhanh được."),
  ],
  people: [
    good("Only one person", "Chỉ một người", "Clear.", "Rõ ràng."),
    weak("There are many people here", "Ở đây đông người lắm", "How many of them are hurt?", "Trong đó mấy người bị?"),
    bad("I have not counted", "Tôi đâu có đếm", "Then count now.", "Vậy đếm đi."),
  ],
  bleeding: [
    good("No blood anywhere", "Không chảy máu", "Clear.", "Rõ ràng."),
    weak("I have not looked", "Tôi chưa coi", "Look the whole body over, from the head to the feet.", "Nhìn khắp người, từ đầu tới chân.", "erc-everyone"),
    bad("I cannot see blood", "Tôi sợ máu lắm", "Ask somebody else to look.", "Nhờ người khác nhìn giùm."),
  ],
  danger: [
    good("No, it is safe here", "Không, ở đây an toàn", "You have looked around first.", "Bạn đã nhìn quanh trước."),
    weak("I don't think so", "Chắc không", "Turn round once.", "Quay lại nhìn một vòng."),
    bad("What do I care", "Kệ nó", "Two people on the ground are harder to save than one.", "Cứu hai người khó hơn cứu một.", "sja-duties", "rcuk-bls"),
  ],
  phone: [
    good("This one, the phone in my hand", "Số này, máy tôi đang cầm", "Enough, when the line shows the number.", "Vậy là đủ, máy bên kia có hiện số."),
    weak("I don't know it by heart", "Tôi không nhớ số", "Then say: the number I am calling from.", "Vậy thì nói: số tôi đang gọi."),
    bad("Why do you need that", "Hỏi chi vậy", "If the line breaks, they call you back.", "Lỡ rớt máy thì họ gọi lại.", "nhs-call"),
  ],
  doing: [
    good("I am doing it", "Tôi đang làm", "The dispatcher hears that you are at work.", "Điều phối viên biết bạn đang làm."),
    weak("I am afraid to do harm", "Tôi sợ làm đau người ta", "Say it. The dispatcher will tell you why you can go on.", "Cứ nói ra. Điều phối viên sẽ giải thích vì sao cứ làm được."),
    bad("I will wait for the ambulance", "Để tôi chờ xe tới", "These minutes count.", "Mấy phút này quan trọng lắm.", "skds-street", "msd-cpr"),
  ],
};

const AWAKE: Record<Truth["awake"], Choice> = {
  yes: good("Yes, awake and answers me", "Còn tỉnh, gọi có trả lời", "Clear.", "Rõ ràng."),
  no: good("No, no reaction at all", "Không, không phản ứng gì hết", "Clear.", "Rõ ràng."),
  dazed: good("Awake, but confused and very sleepy", "Còn tỉnh mà lơ mơ, lừ đừ", "Between yes and no there is this, and it matters.", "Giữa có và không còn có mức này, và nó quan trọng.", "who-first-aid"),
};
const BREATHING: Record<Truth["breathing"], Choice> = {
  normal: good("Yes, evenly", "Có, thở đều", "Clear.", "Rõ ràng."),
  yes: good("Yes, evenly", "Có, thở đều", "Clear.", "Rõ ràng."),
  hard: good("Yes, but fast and with great effort", "Có, mà thở gấp và khó thở lắm", "Breathing and getting enough air are two things.", "Còn thở và thở đủ hơi là hai chuyện khác nhau.", "who-first-aid"),
  odd: good("Only a gasp now and then", "Lâu lâu mới ngáp một cái", "This word tells the dispatcher that the heart may have stopped.", "Nghe chữ ngáp là điều phối viên hiểu có thể tim đã ngưng.", "rcuk-bls", "erc-everyone"),
  none: good("No, the chest does not move", "Không, ngực không nhúc nhích", "Clear.", "Rõ ràng."),
};
const WRONG = t("That is not what you see here.", "Vậy là không đúng với những gì bạn thấy.");

/** Awake and breathing: one answer that is true here, one that is not, and one that is vague. */
export function stateChoices(f: "awake" | "breathing", truth: Truth | null): Choice[] {
  if (f === "awake") {
    if (!truth) return [AWAKE.yes, AWAKE.no, AWAKE.dazed];
    return [AWAKE[truth.awake], { ...AWAKE[truth.awake] === AWAKE.no ? AWAKE.yes : AWAKE.no, worth: "bad", why: WRONG }, weak("Eyes are closed", "Mắt nhắm", "Shake the shoulders and tell what happens.", "Lay vai rồi nói thấy sao.", "sja-cpr")];
  }
  if (!truth) return [BREATHING.normal, BREATHING.odd, BREATHING.none];
  const fine = truth.breathing === "normal" || truth.breathing === "yes";
  return [BREATHING[truth.breathing], { ...(fine || truth.breathing === "hard" ? BREATHING.none : BREATHING.normal), worth: "bad", why: WRONG }, weak("I am not sure", "Tôi không chắc", "Honest. Then you look together for ten seconds.", "Nói thật là tốt. Rồi hai bên cùng coi trong mười giây.", "sja-cpr")];
}

/** Questions for a yes or a no. The choices say more than one word, because that is what helps. */
export function checkChoices(c: Check, truth: Truth | null): Choice[] {
  switch (c) {
    case "confirm": return GENERAL.confirm ?? [];
    case "pregnant": return [
      good("No, my arms reach around", "Không, tôi ôm tới", "So the pulls go above the belly button.", "Vậy thì giật ở phía trên rốn.", "rcuk-first-aid"),
      weak("I don't know", "Tôi không biết", "Then the dispatcher takes the breastbone, which is safe for everybody.", "Vậy điều phối viên chọn xương ức, an toàn cho mọi người.", "medline-choking"),
      bad("What has that to do with it", "Liên quan gì đâu", "The belly of a pregnant woman is never pressed.", "Không bao giờ ép bụng phụ nữ có bầu.", "medline-choking"),
    ];
    case "power": return [
      good("Yes, the power is off now", "Cúp cầu dao rồi", "Now you can touch him without being hurt yourself.", "Giờ đụng vô mới không bị giật theo.", "sja-electric"),
      weak("Wait, I am looking for the switch", "Chờ chút, tôi đang kiếm cầu dao", "Good that you say it. Nobody touches him until then.", "Nói ra vậy là tốt. Tới lúc đó đừng ai đụng vô.", "sja-electric"),
      bad("I just pull him away", "Để tôi kéo ra luôn", "Then the current takes you as well.", "Vậy là điện giật luôn cả bạn.", "sja-electric"),
    ];
    case "safe": return [
      good("Yes, somebody has stopped the cars, we are safe", "Có người chặn xe lại rồi, tụi tôi an toàn", "Now both hands are free for the person on the ground.", "Giờ hai tay mới rảnh để lo cho người bị nạn.", "sja-traffic"),
      weak("I think so", "Chắc vậy", "Turn round once and look.", "Quay lại nhìn một vòng đi."),
      bad("It does not matter now", "Giờ này còn lo gì nữa", "Whoever is hurt himself cannot help any more.", "Mình mà cũng bị nạn thì không cứu được ai nữa.", "sja-traffic"),
    ];
    case "cough": return truth && truth.breathing === "normal"
      ? [good("Yes, a loud cough", "Còn ho to được", "Whoever coughs loudly is left to cough.", "Còn ho to thì cứ để ho.", "rcuk-first-aid"), bad("No, not at all", "Không, không ho được", "That is not what you see here.", "Vậy là không đúng với những gì bạn thấy."), weak("A little", "Chút chút", "Loudly or not? That decides.", "To hay nhỏ? Nhờ đó mới biết phải làm gì.", "rcuk-first-aid")]
      : [good("No, not a sound", "Không, không ra tiếng nào", "Now the blows on the back begin.", "Giờ bắt đầu vỗ lưng.", "rcuk-first-aid"), weak("Only a little", "Ho được chút xíu", "A weak cough counts as none.", "Ho yếu thì coi như không ho được.", "rcuk-first-aid"), bad("Yes, everything is fine", "Được, không sao đâu", "That is not what you see here.", "Vậy là không đúng với những gì bạn thấy.")];
  }
}

Object.assign(GENERAL, {
  confirm: [
    good("Yes, that is right", "Đúng rồi", "Now the ambulance can drive.", "Giờ xe chạy được rồi."),
    good("No, it is {place}", "Không phải, là {place}", "Correct it at once. A wrong number costs minutes.", "Sửa liền. Sai số nhà là mất mấy phút."),
    weak("I think so", "Chắc vậy", "Look at the sign once more.", "Nhìn lại bảng số nhà đi."),
  ],
  wait: [
    good("Nothing has changed, I am staying", "Chưa có gì thay đổi, tôi vẫn ở đây", "The dispatcher knows where you stand.", "Điều phối viên nắm được tình hình."),
    weak("How long will it take", "Bao lâu nữa xe tới", "You may ask. The ambulance is driving already.", "Hỏi được chứ. Xe đang chạy rồi."),
    bad("Bye, I hang up now", "Thôi tôi cúp máy nha", "Stay on the line until the dispatcher lets you go.", "Đừng cúp máy khi điều phối viên chưa cho.", "nguyen-tri-phuong-115"),
  ],
} satisfies typeof GENERAL);

export function situation(id: SituationId | string): Situation {
  return SITUATIONS.find((s) => s.id === id) ?? SITUATIONS[0];
}

/** At home, when the learner has not given an own address: whoever only presses buttons needs one to say. */
export const AN_ADDRESS = t("84 Lý Chính Thắng Street, second floor", "số 84 đường Lý Chính Thắng, lầu hai");

export function fill(text: string, lang: Lang, place: Text | null, own: string | null): string {
  return text.replace("{place}", own ?? place?.[lang] ?? AN_ADDRESS[lang]);
}
