import type { SourceId } from "@/data/sources";
import type { ActId, Age, Check, DangerId, FactId, FactValues, Lang, ProblemId, Text } from "./types";
import { whole, type Address } from "./address";
import type { Answer, Asks, Means, Topic } from "./answers";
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
  /** What it means. Without it the words are understood like spoken ones. */
  means?: Means;
}

/** What is asked at this moment, for whoever makes the answers himself. */
export interface Moment {
  asking: FactId | null;
  check: Check | null;
  /** How often the caller has spoken. */
  turn: number;
  /** What stands on the notes now, also when it is not enough yet: `lacks` tells which half is missing. */
  place: FactValues["place"] | null;
  /** The id of the change that nobody has told yet. */
  change: string | null;
  helping: boolean;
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
  /** Where it is, in two halves. */
  address?: Address;
  /** Somebody whom the caller does not know: the age is a guess. */
  stranger?: boolean;
  /** The answers to a question, the true one first and at least three others of the same kind. What is missing is made from `truth`. */
  asks?: Asks;
  /** What cannot be seen at first, and what one sees after looking, trying or asking. */
  hidden?: Partial<Record<Topic, Text>>;
  /** Whoever knows better what stands around the caller makes the answers himself. Null: the usual ones. */
  choices?: (now: Moment) => Choice[] | null;
  /** Fixed answers to a question, before `asks`. */
  say?: Partial<Record<FactId | "first", Choice[]>>;
  /** One good way to say it all. {place} stands for the place. */
  better: Text;
}

const t = (en: string, vi: string): Text => ({ en, vi });
const adult = (years: number): Age => ({ years, group: years < 65 ? "adult" : "old" });
const street = (en: string, vi: string): Answer => ({ text: t(en, vi), means: { street: t(en, vi.slice(0, 1).toLowerCase() + vi.slice(1)) } });
const number = (n: string): Answer => ({ text: t(`Number ${n}`, `Số ${n}`), means: { number: n } });
const near = (en: string, vi: string, sayEn = en, sayVi = vi): Answer => ({ text: t(en, vi), means: { near: t(sayEn, sayVi) } });

/** What has just happened, told in four ways. Only the first is what one sees. */
type Told = [en: string, vi: string, means: Means];
const tell = (right: Told, ...wrong: Told[]): Choice[] =>
  [right, ...wrong].map(([en, vi, means], i) => ({ text: t(en, vi), worth: i ? "bad" : "good", why: i ? t(`What there was to see: ${right[0]}.`, `Điều nhìn thấy được là: ${right[1]}.`) : t("", ""), means }));
const CAME = {
  neighbour: ["A neighbour is here and can help", "Có anh hàng xóm qua phụ rồi", { acts: ["helper-here"] }],
  machine: ["Somebody has brought a defibrillator", "Có người đem máy sốc tim tới rồi", { acts: ["aed-here"] }],
  doctor: ["A doctor is here and takes over", "Có bác sĩ tới làm thay rồi", { acts: ["doctor-here"] }],
  nobody: ["Nobody has come, I am still alone", "Chưa ai tới, vẫn có mình tôi", { acts: ["alone"] }],
  crew: ["The crew is here, two people with bags", "Xe cấp cứu tới rồi, hai người mang túi", { acts: ["crew-here"] }],
} satisfies Record<string, Told>;

const at = {
  father: { street: t("Lý Chính Thắng Street", "đường Lý Chính Thắng"), number: t("84", "84") },
  street: { street: t("Nguyễn Trãi Street", "đường Nguyễn Trãi"), number: t("88", "88"), near: undefined },
  restaurant: { street: t("Lê Văn Sỹ Street", "đường Lê Văn Sỹ"), near: t("Hủ Tiếu Cô Ba", "quán Hủ Tiếu Cô Ba") },
  crash: { street: t("Điện Biên Phủ Street", "đường Điện Biên Phủ"), near: t("the crossing with Nguyễn Bỉnh Khiêm", "ngã tư với Nguyễn Bỉnh Khiêm") },
  grandmother: { street: t("Trần Quang Khải Street", "đường Trần Quang Khải"), number: t("alley 118, number 25", "hẻm 118, số nhà 25") },
  boy: { street: t("Hoà Bình primary school", "trường tiểu học Hoà Bình"), near: t("class 4A", "lớp 4A") },
  colleague: { street: t("Cộng Hoà Street", "đường Cộng Hoà"), number: t("27", "27"), near: undefined },
} satisfies Record<string, Address>;

export const SITUATIONS = [
  {
    id: "father",
    title: t("Your father on the kitchen floor", "Ba bạn nằm dưới sàn bếp"),
    form: "m",
    who: t("my father", "ba tôi"),
    he: "ông ấy",
    see: t(
      "You are at home, 84 Lý Chính Thắng Street. Your father, 62, has collapsed in the kitchen. He does not react when you shake him. Every ten seconds he gasps once, and in between his chest stays still.",
      "Bạn đang ở nhà, số 84 đường Lý Chính Thắng. Ba bạn, 62 tuổi, vừa ngã quỵ trong bếp. Lay không thấy phản ứng. Cứ khoảng mười giây ông ngáp một cái, giữa hai lần thì ngực không nhúc nhích.",
    ),
    address: at.father,
    truth: { place: whole(at.father), happened: ["collapse"], awake: "no", breathing: "odd", people: 1, age: adult(62), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "neighbour", after: 4,
        see: t("Your neighbour runs in through the open door.", "Anh hàng xóm chạy vô, cửa đang mở sẵn."),
        truth: {},
        tells: ["helper-here"],
        say: tell(CAME.neighbour, CAME.machine, CAME.doctor, CAME.nobody),
      },
    ],
    asks: {
      street: [street("Lý Chính Thắng Street", "Đường Lý Chính Thắng"), street("Lý Tự Trọng Street", "Đường Lý Tự Trọng"), street("Lý Thái Tổ Street", "Đường Lý Thái Tổ"), street("Trần Quốc Thảo Street", "Đường Trần Quốc Thảo")],
      number: ["84", "48", "82", "94"].map(number),
    },
    better: t("I am at {place}. My father, 62, has collapsed. He does not answer and only gasps now and then. You can reach me at this number.", "Tôi ở {place}. Ba tôi 62 tuổi bị ngã quỵ, gọi không trả lời, lâu lâu mới ngáp một cái. Gọi lại cho tôi số này."),
  },
  {
    id: "street",
    title: t("A man falls down in the street", "Một người ngã xuống giữa phố"),
    form: "m",
    who: t("a man", "một anh"),
    he: "anh ấy",
    stranger: true,
    see: t(
      "You stand in the evening on Nguyễn Trãi Street, in front of number 88, the kitchen Cơm tấm Sườn. A man of about fifty, whom you do not know, held his chest and fell down. He lies there in the dark, two steps away from you.",
      "Buổi tối, bạn đang đứng trên đường Nguyễn Trãi, trước số 88, quán Cơm tấm Sườn. Một anh khoảng năm mươi tuổi, bạn không quen, ôm ngực rồi ngã xuống. Anh nằm trong chỗ tối, cách bạn hai bước.",
    ),
    address: at.street,
    truth: { place: whole(at.street), happened: ["collapse"], awake: "no", breathing: "none", people: 1, age: adult(50), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    hidden: {
      awake: t("You kneel down, shake his shoulders and shout. He does not react to anything.", "Bạn quỳ xuống, lay vai và gọi to. Anh không phản ứng gì hết."),
      breathing: t("You bend down to his face and watch his chest for ten seconds. It does not move.", "Bạn cúi sát mặt anh và nhìn ngực mười giây. Ngực không nhúc nhích."),
    },
    changes: [
      {
        id: "machine", after: 5,
        see: t("A young man comes running with a defibrillator in his hands.", "Một bạn trẻ chạy tới, trên tay cầm máy sốc tim."),
        truth: {},
        tells: ["aed-here"],
        say: tell(CAME.machine, CAME.neighbour, CAME.doctor, CAME.nobody),
      },
    ],
    asks: {
      street: [street("Nguyễn Trãi Street", "Đường Nguyễn Trãi"), street("Nguyễn Tri Phương Street", "Đường Nguyễn Tri Phương"), street("Nguyễn Thái Học Street", "Đường Nguyễn Thái Học"), street("Trần Hưng Đạo Street", "Đường Trần Hưng Đạo")],
      number: ["88", "68", "86", "98"].map(number),
    },
    better: t("I am at {place}. A man of about fifty has collapsed. He does not react and does not breathe. My number is this one.", "Tôi ở {place}. Có anh khoảng năm mươi tuổi ngã quỵ, không phản ứng, không thở. Số của tôi là số này."),
  },
  {
    id: "restaurant",
    title: t("A woman chokes at the next table", "Người phụ nữ bàn bên bị mắc nghẹn"),
    form: "f",
    who: t("a woman", "một chị"),
    he: "chị ấy",
    stranger: true,
    see: t(
      "You are eating at Hủ Tiếu Cô Ba, a soup shop on Lê Văn Sỹ Street. The woman at the next table, about thirty and slim, holds her throat with both hands. She makes no sound. She stands and looks at you, and her lips are turning blue.",
      "Bạn đang ăn ở Hủ Tiếu Cô Ba, đường Lê Văn Sỹ. Chị bàn bên, khoảng ba mươi tuổi, người mảnh khảnh, hai tay ôm cổ. Chị không phát ra tiếng nào. Chị đứng nhìn bạn, môi đang tím dần.",
    ),
    address: at.restaurant,
    truth: { place: whole(at.restaurant), happened: ["choking"], awake: "yes", breathing: "hard", people: 1, age: adult(30), bleeding: "none", danger: [] },
    needs: ["place", "happened", "breathing", "age", "phone"],
    changes: [
      {
        id: "limp", after: 3,
        see: t("Her knees give way. She slides to the floor and does not react any more.", "Chị khuỵu gối, trượt xuống sàn và không còn phản ứng nữa."),
        truth: { awake: "no", breathing: "none" },
        better: t("I am at {place}. A woman of about thirty was choking on food. Now she has passed out, she does not react and does not breathe. My number is this one.", "Tôi ở {place}. Có chị khoảng ba mươi tuổi bị mắc nghẹn đồ ăn. Giờ chị ngất rồi, không phản ứng, không thở. Số của tôi là số này."),
        tells: ["passed-out", "stopped-breathing"],
        say: tell(
          ["She has passed out and does not breathe", "Chị ấy ngất rồi, không thở nữa", { facts: { awake: "no", breathing: "none" }, acts: ["passed-out", "stopped-breathing"] }],
          ["The food is out and she breathes again", "Đồ ăn văng ra, chị thở lại rồi", { facts: { breathing: "yes" }, acts: ["thing-out"] }],
          ["She coughs loudly and gets some air", "Chị ho to, thở được chút rồi", { acts: ["got-better"], body: { cough: "strong" } }],
          ["She still stands and gets no air", "Chị vẫn đứng, chưa thở được", { acts: ["no-change"] }],
        ),
      },
    ],
    asks: {
      street: [street("Lê Văn Sỹ Street", "Đường Lê Văn Sỹ"), street("Lê Văn Lương Street", "Đường Lê Văn Lương"), street("Trần Quang Diệu Street", "Đường Trần Quang Diệu"), street("Huỳnh Văn Bánh Street", "Đường Huỳnh Văn Bánh")],
      near: [near("Hủ Tiếu Cô Ba", "Quán Hủ Tiếu Cô Ba", "Hủ Tiếu Cô Ba", "quán Hủ Tiếu Cô Ba"), near("Hủ Tiếu Cô Năm", "Quán Hủ Tiếu Cô Năm", "Hủ Tiếu Cô Năm", "quán Hủ Tiếu Cô Năm"), near("Bún Bò Cô Ba", "Quán Bún Bò Cô Ba", "Bún Bò Cô Ba", "quán Bún Bò Cô Ba"), near("Bánh Canh Cô Tư", "Quán Bánh Canh Cô Tư", "Bánh Canh Cô Tư", "quán Bánh Canh Cô Tư")],
    },
    better: t("I am at {place}. A woman of about thirty is choking on food. She is awake, but she cannot speak, cough or breathe. My number is this one.", "Tôi ở {place}. Có chị khoảng ba mươi tuổi bị mắc nghẹn đồ ăn. Còn tỉnh nhưng không nói, không ho, không thở được. Số của tôi là số này."),
  },
  {
    id: "crash",
    title: t("Two motorbikes at the crossing", "Hai xe máy tông nhau ở ngã tư"),
    form: "m",
    who: t("a young man", "một anh thanh niên"),
    he: "anh ấy",
    stranger: true,
    see: t(
      "Two motorbikes have crashed on Điện Biên Phủ Street, where Nguyễn Bỉnh Khiêm crosses it. One rider sits at the roadside and holds his arm. The other one, about twenty-five, lies in the middle of the road: he talks to you, and blood pours from his thigh through the trousers. Cars drive around you.",
      "Hai xe máy tông nhau trên đường Điện Biên Phủ, ngay ngã tư với Nguyễn Bỉnh Khiêm. Một người ngồi bên lề, ôm cánh tay. Người kia khoảng hai mươi lăm tuổi nằm giữa đường: vẫn nói chuyện với bạn, máu từ đùi tuôn ra ướt cả quần. Xe cộ vẫn chạy sát bên.",
    ),
    address: at.crash,
    truth: { place: whole(at.crash), happened: ["traffic", "bleeding"], awake: "yes", breathing: "yes", people: 2, age: adult(25), bleeding: "heavy", danger: ["traffic"] },
    needs: ["place", "happened", "people", "awake", "breathing", "bleeding", "danger", "phone"],
    hidden: {
      breathing: t("You watch him while he talks. He speaks whole sentences, and his chest rises and falls evenly.", "Bạn nhìn anh lúc anh nói. Anh nói được trọn câu, ngực lên xuống đều."),
      safe: t("You wave with both arms. A driver parks his truck across the lane, and all cars stop behind it.", "Bạn vẫy cả hai tay. Một bác tài đậu xe tải chắn ngang đường, xe cộ dừng lại hết phía sau."),
    },
    changes: [
      {
        id: "pale", after: 3,
        see: t("You are pressing with a folded shirt. Blood comes through it. He has turned pale and answers slowly.", "Bạn đang đè bằng cái áo gấp lại. Máu thấm qua áo. Mặt anh ấy tái đi, trả lời chậm dần."),
        truth: { awake: "dazed" },
        better: t("I am at {place}. Two motorbikes have crashed, two people are hurt. One is bleeding heavily from the thigh, and the blood comes through the cloth. He is pale and confused now. My number is this one.", "Tôi ở {place}. Hai xe máy tông nhau, hai người bị thương. Một người chảy máu ở đùi nhiều lắm, máu thấm qua cả vải. Giờ mặt tái, nói lơ mơ. Số của tôi là số này."),
        tells: ["got-worse"],
        say: tell(
          ["The cloth is soaked, and he gets slow and pale", "Áo ướt đẫm máu, anh ấy tái và lừ đừ", { facts: { awake: "dazed" }, acts: ["got-worse"] }],
          ["The cloth stays dry, and he talks to me", "Áo vẫn khô, anh ấy vẫn nói chuyện", { acts: ["ok"] }],
          ["The bleeding has stopped, and he sits up", "Hết chảy máu, anh ấy ngồi dậy rồi", { facts: { bleeding: "none" }, acts: ["got-better"] }],
          ["The cloth is soaked, but he talks as before", "Áo ướt đẫm máu, mà anh vẫn nói như thường", { acts: ["no-change"] }],
        ),
      },
    ],
    asks: {
      street: [street("Điện Biên Phủ Street", "Đường Điện Biên Phủ"), street("Võ Thị Sáu Street", "Đường Võ Thị Sáu"), street("Nguyễn Đình Chiểu Street", "Đường Nguyễn Đình Chiểu"), street("Đinh Tiên Hoàng Street", "Đường Đinh Tiên Hoàng")],
      near: [
        near("The crossing with Nguyễn Bỉnh Khiêm", "Ngã tư với Nguyễn Bỉnh Khiêm", "the crossing with Nguyễn Bỉnh Khiêm", "ngã tư với Nguyễn Bỉnh Khiêm"),
        near("The crossing with Mạc Đĩnh Chi", "Ngã tư với Mạc Đĩnh Chi", "the crossing with Mạc Đĩnh Chi", "ngã tư với Mạc Đĩnh Chi"),
        near("The crossing with Phùng Khắc Khoan", "Ngã tư với Phùng Khắc Khoan", "the crossing with Phùng Khắc Khoan", "ngã tư với Phùng Khắc Khoan"),
        near("The crossing with Nguyễn Văn Thủ", "Ngã tư với Nguyễn Văn Thủ", "the crossing with Nguyễn Văn Thủ", "ngã tư với Nguyễn Văn Thủ"),
      ],
      bleeding: [
        { text: t("A lot, it pours out of his thigh", "Nhiều lắm, máu ở đùi tuôn ra"), means: { facts: { bleeding: "heavy" } } },
        { text: t("A little, it drips from his hand", "Chút xíu, ở bàn tay nhỏ giọt"), means: { facts: { bleeding: "some" } } },
        { text: t("A little, a graze on his knee", "Chút xíu, trầy ở đầu gối"), means: { facts: { bleeding: "some" } } },
        { text: t("None, his trousers are dry", "Không có, quần vẫn khô"), means: { facts: { bleeding: "none" } } },
      ],
    },
    better: t("I am at {place}. Two motorbikes have crashed, two people are hurt. One is awake and bleeding heavily from the thigh. Cars are still driving past us. My number is this one.", "Tôi ở {place}. Hai xe máy tông nhau, hai người bị thương. Một người còn tỉnh, máu ở đùi chảy nhiều lắm. Xe cộ vẫn chạy sát bên tụi tôi. Số của tôi là số này."),
  },
  {
    id: "grandmother",
    title: t("Your grandmother speaks strangely", "Bà ngoại bỗng nói đớ"),
    form: "f",
    who: t("my grandmother", "bà ngoại tôi"),
    he: "bà",
    see: t(
      "You visit your grandmother, 78, on Trần Quang Khải Street, alley 118, number 25. Half an hour ago she was fine. Now she sits in her armchair, the left corner of her mouth hangs down, her words are blurred and her left arm slips off the armrest again and again. She is awake and breathes calmly.",
      "Bạn qua thăm bà ngoại, 78 tuổi, ở đường Trần Quang Khải, hẻm 118, số nhà 25. Nửa tiếng trước bà vẫn bình thường. Giờ bà ngồi trên ghế, khoé miệng trái xệ xuống, nói đớ, tay trái cứ tuột khỏi ghế. Bà còn tỉnh và thở đều.",
    ),
    address: at.grandmother,
    truth: { place: whole(at.grandmother), happened: ["stroke"], awake: "yes", breathing: "normal", people: 1, age: adult(78), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [],
    asks: {
      street: [street("Trần Quang Khải Street", "Đường Trần Quang Khải"), street("Trần Quang Diệu Street", "Đường Trần Quang Diệu"), street("Trần Khánh Dư Street", "Đường Trần Khánh Dư"), street("Trần Khắc Chân Street", "Đường Trần Khắc Chân")],
      number: ([[118, 25], [118, 52], [181, 25], [18, 25]] as const).map(([alley, n]) => ({ text: t(`Alley ${alley}, number ${n}`, `Hẻm ${alley}, số nhà ${n}`), means: { number: t(`alley ${alley}, number ${n}`, `hẻm ${alley}, số nhà ${n}`) } })),
      awake: [
        { text: t("She is awake and looks at me", "Bà còn tỉnh, đang nhìn tôi"), means: { facts: { awake: "yes" } } },
        { text: t("She only moans when I touch her", "Lay thì bà chỉ rên thôi"), means: { facts: { awake: "dazed" } } },
        { text: t("She sleeps and cannot be woken", "Bà ngủ, kêu không dậy"), means: { facts: { awake: "no" } } },
        { text: t("She does not react to anything", "Lay hay gọi bà đều nằm im"), means: { facts: { awake: "no" } } },
      ],
    },
    better: t("I am at {place}. My grandmother is 78. For half an hour her mouth has been hanging on one side, she speaks unclearly and cannot lift her left arm. She is awake and breathes normally. My number is this one.", "Tôi ở {place}. Bà ngoại tôi 78 tuổi. Nửa tiếng nay miệng bà méo một bên, nói đớ, tay trái không giơ lên được. Bà còn tỉnh, thở đều. Số của tôi là số này."),
  },
  {
    id: "boy",
    title: t("A boy shakes in the classroom", "Cậu bé co giật trong lớp"),
    form: "m",
    who: t("a boy", "một bé trai"),
    he: "bé",
    see: t(
      "You are in class 4A of the Hoà Bình primary school. A boy, nine, has fallen off his chair. His arms and legs jerk, his eyes are turned up and he does not hear you. It began two minutes ago.",
      "Bạn đang ở lớp 4A, trường tiểu học Hoà Bình. Một bé trai chín tuổi té khỏi ghế. Tay chân giật liên hồi, mắt trợn lên, gọi không nghe. Bắt đầu từ hai phút trước.",
    ),
    address: at.boy,
    truth: { place: whole(at.boy), happened: ["seizure"], awake: "no", breathing: "hard", people: 1, age: { years: 9, group: "child" }, bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "over", after: 2,
        see: t("The jerking stops. He lies still. His chest rises and falls evenly, but he does not wake up.", "Bé hết giật, nằm im. Ngực lên xuống đều, nhưng chưa tỉnh."),
        truth: { breathing: "normal" },
        better: t("I am at {place}. A boy, nine, had a seizure. The jerking has stopped. He breathes evenly, but he does not wake up. My number is this one.", "Tôi ở {place}. Một bé trai chín tuổi bị co giật, giờ hết giật rồi. Bé thở đều nhưng chưa tỉnh. Số của tôi là số này."),
        tells: ["fit-over"],
        say: tell(
          ["The shaking is over, he breathes evenly and sleeps on", "Hết giật rồi, bé thở đều mà chưa tỉnh", { facts: { awake: "no", breathing: "normal" }, acts: ["fit-over"] }],
          ["The shaking is over, he is awake and talks to me", "Hết giật rồi, bé tỉnh, nói chuyện được", { facts: { awake: "yes", breathing: "normal" }, acts: ["fit-over", "woke-up"] }],
          ["The shaking is over, his chest does not move", "Hết giật rồi, ngực bé không nhúc nhích", { facts: { awake: "no", breathing: "none" }, acts: ["fit-over", "stopped-breathing"] }],
          ["He is still shaking all over, as before", "Bé vẫn còn giật toàn thân như hồi nãy", { facts: { happened: ["seizure"] }, acts: ["no-change"] }],
        ),
      },
    ],
    asks: {
      street: [
        street("Hoà Bình primary school", "Trường tiểu học Hoà Bình"), street("Hoà Hưng primary school", "Trường tiểu học Hoà Hưng"),
        street("Bình Hoà primary school", "Trường tiểu học Bình Hoà"), street("An Hoà primary school", "Trường tiểu học An Hoà"),
      ],
      near: ["4A", "4B", "3A", "5A"].map((c) => near(`Class ${c}`, `Lớp ${c}`, `class ${c}`, `lớp ${c}`)),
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
      "You are at the office, 27 Cộng Hoà Street. A colleague, 54, sits on the stairs, pale and covered in sweat. She says that a stone lies on her chest and that her left arm hurts. She breathes fast.",
      "Bạn đang ở văn phòng, số 27 đường Cộng Hoà. Một chị đồng nghiệp 54 tuổi ngồi ở cầu thang, mặt tái, mồ hôi đầm đìa. Chị nói như có tảng đá đè lên ngực, tay trái đau. Chị thở nhanh.",
    ),
    address: at.colleague,
    truth: { place: whole(at.colleague), happened: ["chest-pain"], awake: "yes", breathing: "hard", people: 1, age: adult(54), bleeding: "none", danger: [] },
    needs: ["place", "happened", "awake", "breathing", "age", "phone"],
    changes: [
      {
        id: "stops", after: 2,
        see: t("She sinks to the side. She does not answer you any more, and her chest does not move.", "Chị ngả người sang một bên. Gọi không trả lời nữa, ngực không nhúc nhích."),
        truth: { awake: "no", breathing: "none" },
        better: t("I am at {place}. My colleague, 54, had strong pain in the chest. Now she does not answer any more and does not breathe. My number is this one.", "Tôi ở {place}. Chị đồng nghiệp 54 tuổi đau ngực dữ lắm. Giờ gọi không trả lời nữa, không thở. Số của tôi là số này."),
        tells: ["stopped-breathing", "passed-out"],
        say: tell(
          ["She does not answer and does not breathe", "Gọi không trả lời, ngực không nhúc nhích", { facts: { awake: "no", breathing: "none" }, acts: ["passed-out", "stopped-breathing"] }],
          ["She has fallen asleep and breathes evenly", "Chị ngủ rồi, thở đều", { facts: { awake: "no", breathing: "normal" }, acts: ["passed-out"] }],
          ["She is awake, and the pain is getting better", "Chị còn tỉnh, bớt đau rồi", { acts: ["got-better"] }],
          ["She is awake, and the pain is getting worse", "Chị còn tỉnh, đau dữ hơn", { acts: ["got-worse"] }],
        ),
      },
    ],
    asks: {
      street: [street("Cộng Hoà Street", "Đường Cộng Hoà"), street("Hoàng Hoa Thám Street", "Đường Hoàng Hoa Thám"), street("Trường Chinh Street", "Đường Trường Chinh"), street("Cách Mạng Tháng Tám Street", "Đường Cách Mạng Tháng Tám")],
      number: ["27", "72", "29", "37"].map(number),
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
  say: tell(CAME.crew, CAME.neighbour, CAME.machine, CAME.nobody),
};

export type SituationId = (typeof SITUATIONS)[number]["id"];

export function situation(id: SituationId | string): Situation {
  return SITUATIONS.find((s) => s.id === id) ?? SITUATIONS[0];
}

/** At home, when the learner has not given an own address: whoever only presses buttons needs one to say. */
export const AN_ADDRESS = whole(at.father);

export function fill(text: string, lang: Lang, place: Text | null, own: string | null): string {
  return text.replace("{place}", own ?? place?.[lang] ?? AN_ADDRESS[lang]);
}
