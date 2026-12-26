import { said, text } from "../say";
import type { Said, Text } from "../types";
import type { ActId, EmergencyId, StateId } from "./types";

/* ------------------------------------------------- when choking or bleeding becomes an arrest */

export interface Turn {
  from: EmergencyId;
  /** What one sees at this moment. */
  seen: Said;
  /** No longer right from now on. */
  ends: readonly ActId[];
  /** Now, in this order. */
  begins: readonly ActId[];
  /** Goes on, if somebody else can do it. */
  goesOn: readonly ActId[];
  /** What to know besides. */
  note: Said;
}

export const TURNS: readonly Turn[] = [
  {
    from: "choking",
    seen: said("His knees give way, he lets go of his throat and no longer reacts.", "Người bệnh khuỵu xuống, buông tay khỏi cổ và không còn phản ứng.", "rcuk-first-aid", "brc-choking"),
    ends: ["back-blows", "abdominal-thrusts", "chest-thrusts", "encourage-cough", "ask-choking"],
    begins: ["lay-down", "call-ambulance", "compress"],
    goesOn: ["look-in-mouth", "send-for-aed"],
    note: said(
      "The pushes can also drive the food up. If you give breaths, look into the mouth before each pair and take out only what you see.",
      "Ép tim cũng có thể đẩy miếng đồ ăn lên. Nếu bạn thổi ngạt, trước mỗi lần thổi hãy nhìn vào miệng và chỉ lấy ra thứ bạn thấy.",
      "erc-everyone",
      "korea-children",
      "msd-choking",
    ),
  },
  {
    from: "choking",
    seen: said("A child or a baby goes limp and no longer reacts.", "Trẻ hoặc em bé lả đi, không còn phản ứng.", "rcuk-children"),
    ends: ["back-blows", "abdominal-thrusts", "chest-thrusts", "encourage-cough", "ask-choking"],
    begins: ["lay-down", "call-ambulance", "rescue-breaths", "compress"],
    goesOn: ["look-in-mouth", "send-for-aed"],
    note: said("With a child five breaths come before the pushes.", "Với trẻ em thì thổi năm hơi trước rồi mới ép tim.", "rcuk-children"),
  },
  {
    from: "bleeding",
    seen: said("He was pale and confused, and now he does not answer and does not breathe normally.", "Nãy giờ mặt tái, lơ mơ, giờ kêu không trả lời và thở không bình thường.", "sja-bleeding", "rcuk-bls"),
    ends: ["raise-legs", "keep-warm", "reassure"],
    begins: ["lay-down", "call-ambulance", "compress", "send-for-aed"],
    goesOn: ["press-wound", "tourniquet"],
    note: said("Tell the ambulance that he no longer answers. One pushes on the chest, another keeps the wound closed. If you are alone, a tourniquet frees your hands when the wound is on an arm or a leg.", "Báo cho tổng đài là người bệnh không còn trả lời. Một người ép tim, người kia đè vết thương. Nếu chỉ có một mình mà vết thương ở tay hoặc chân thì ga rô giúp bạn rảnh tay.", "sja-bleeding", "who-first-aid", "nhs-call"),
  },
];

/* ------------------------------------------------------------- somebody with training comes along */

export interface Professional {
  id: "doctor" | "nurse" | "first-aider";
  /** How the person introduces himself or herself. */
  says: Text;
  /** What is handed over, from this moment on. */
  takesOver: readonly { act: ActId | "lead"; say: Said }[];
}

/** The question into the crowd. */
export const ASK_FOR_DOCTOR: Text = text("Is there a doctor or a nurse here?", "Ở đây có ai là bác sĩ hay điều dưỡng không ạ?");

export const PROFESSIONALS: readonly Professional[] = [
  {
    id: "doctor",
    says: text("I am a doctor. What has happened?", "Tôi là bác sĩ. Có chuyện gì vậy?"),
    takesOver: [
      { act: "lead", say: said("The doctor decides what comes next. You tell in one sentence what you know and have done.", "Bác sĩ quyết định bước kế tiếp. Bạn nói một câu những gì bạn biết và đã làm.", "rcuk-first-aid", "who-first-aid") },
      { act: "check-pulse", say: said("Feeling for a pulse is for people who have trained it, and it takes ten seconds at most.", "Bắt mạch là việc của người đã được học, và không quá mười giây.", "msd-cpr-doctors", "skds-cardiac-arrest") },
      { act: "rescue-breaths", say: said("Two breaths after every 30 pushes, for those who have learned it.", "Cứ 30 lần ép thì thổi hai hơi, dành cho người đã học.", "rcuk-bls") },
    ],
  },
  {
    id: "nurse",
    says: text("I am a nurse. I can help.", "Tôi là điều dưỡng. Để tôi phụ."),
    takesOver: [
      { act: "lead", say: said("The nurse leads and takes turns with you on the chest.", "Chị điều dưỡng chỉ huy và thay phiên ép tim với bạn.", "rcuk-first-aid", "sja-cpr") },
      { act: "rescue-breaths", say: said("Two breaths after every 30 pushes, for those who have learned it.", "Cứ 30 lần ép thì thổi hai hơi, dành cho người đã học.", "rcuk-bls") },
      { act: "place-pads", say: said("One puts the pads on while the other goes on pushing.", "Một người dán miếng dán, người kia vẫn ép.", "rcuk-bls") },
    ],
  },
  {
    id: "first-aider",
    says: text("I have done a first aid course.", "Tôi có học sơ cấp cứu."),
    takesOver: [
      { act: "swap", say: said("Now you are two for the chest. Change every one to two minutes.", "Giờ có hai người ép tim. Cứ một tới hai phút thì đổi.", "sja-cpr") },
      { act: "place-pads", say: said("One puts the pads on while the other goes on pushing.", "Một người dán miếng dán, người kia vẫn ép.", "rcuk-bls") },
    ],
  },
];

/** What the player goes on doing beside a doctor or a nurse. A helper is never sent away. */
export const PLAYER_GOES_ON: readonly { act: ActId; say: Said }[] = [
  { act: "compress", say: said("You go on pushing until somebody else's hands are in place.", "Bạn cứ ép tới khi tay người khác đặt vào thay.", "skds-street", "rcuk-bls") },
  { act: "swap", say: said("You take turns on the chest every one to two minutes.", "Thay phiên ép tim, cứ một tới hai phút một lần.", "sja-cpr") },
  { act: "call-ambulance", say: said("You keep the line to the operator open and repeat aloud what he says.", "Bạn giữ máy với điều phối viên và nhắc lại thật to lời họ dặn.", "skds-street") },
  { act: "press-wound", say: said("You go on pressing while the other looks for further injuries.", "Bạn vẫn đè vết thương trong lúc người kia coi còn bị thương chỗ nào không.", "brc-bleeding") },
  { act: "send-someone-to-meet-ambulance", say: said("You send somebody to the entrance of the alley.", "Bạn cho người ra đầu hẻm đón xe.", "nguyen-tri-phuong-115") },
];

/** Moments in which the player has to speak up, also against somebody who knows more. */
export const SPEAK_UP: readonly { id: string; when: Said; say: Text; states: readonly StateId[] }[] = [
  {
    id: "pause-too-long",
    when: said("Nobody has pushed for ten seconds, because somebody listens, feels for a pulse or explains.", "Mười giây rồi không ai ép tim, vì có người đang nghe tim, bắt mạch hay giải thích.", "msd-cpr-doctors", "rcuk-bls"),
    say: text("Ten seconds are over. I go on pushing.", "Hết mười giây rồi. Em ép tiếp nha."),
    states: ["unresponsive-gasping", "unresponsive-not-breathing"],
  },
  {
    id: "carry-away",
    when: said("Somebody wants to lift him into a car while he does not breathe.", "Có người muốn khiêng lên xe hơi trong lúc người bệnh không thở.", "rcuk-bls"),
    say: text("Please leave him here. In the car nobody can push.", "Để ảnh nằm đây đi. Lên xe là không ai ép tim được."),
    states: ["unresponsive-gasping", "unresponsive-not-breathing"],
  },
  {
    id: "gasp-taken-for-breath",
    when: said("Somebody says stop, because he has gasped.", "Có người kêu ngưng vì thấy người bệnh hớp một hơi.", "erc-everyone", "rcuk-bls"),
    say: text("That was a gasp. I stop when he breathes evenly.", "Ảnh chỉ hớp một hơi thôi. Khi nào ảnh thở đều em mới ngưng."),
    states: ["unresponsive-gasping"],
  },
  {
    id: "hands-in-the-way",
    when: said("The machine is about to shock, and somebody still touches him.", "Máy sắp sốc điện mà vẫn còn người chạm vào.", "rcuk-bls"),
    say: text("Hands off, everybody.", "Bỏ tay ra hết, mọi người ơi."),
    states: ["unresponsive-gasping", "unresponsive-not-breathing"],
  },
];

/* ------------------------------------------------------------------------ tasks for bystanders */

export interface Errand {
  act: ActId;
  /** `{person}` is what one sees of him or her: "you in the yellow shirt". */
  say: Text;
  why: Said;
  /** The more important ones come first. */
  emergencies: readonly EmergencyId[];
}

export const ERRANDS: readonly Errand[] = [
  { act: "send-someone-to-call", emergencies: ["cardiac-arrest", "choking", "bleeding"], say: text("{person}, call the ambulance and come back to me with the phone.", "{person}, gọi cấp cứu giùm em rồi cầm máy lại đây."), why: said("A task with a name on it gets done. A shout to everybody does not.", "Giao việc đích danh thì có người làm. La chung chung thì không ai nhúc nhích.", "skds-street") },
  { act: "send-for-aed", emergencies: ["cardiac-arrest"], say: text("{person}, ask at the desk for a defibrillator and run.", "{person}, chạy lại quầy hỏi máy sốc tim đem ra đây giùm em."), why: said("You stay with him, and somebody else runs. The operator may know where the nearest machine is.", "Bạn ở lại, người khác chạy đi lấy. Điều phối viên có thể biết máy gần nhất ở đâu.", "sja-defibrillator", "rcuk-bls") },
  { act: "swap", emergencies: ["cardiac-arrest"], say: text("{person}, kneel down opposite me. You take over when I count to three.", "{person}, quỳ xuống bên kia đi. Em đếm tới ba thì anh vào thay."), why: said("Whoever waits ready takes over without a gap.", "Người thay đã sẵn sàng thì lúc đổi không bị hở.", "sja-cpr") },
  { act: "send-someone-to-meet-ambulance", emergencies: ["cardiac-arrest", "choking", "bleeding"], say: text("{person}, wait at the entrance of the alley and wave to the ambulance.", "{person}, ra đầu hẻm đứng đón xe cấp cứu giùm em."), why: said("The crew finds the house faster when somebody shows the way.", "Có người dẫn thì nhân viên cấp cứu tìm nhà nhanh hơn.", "nguyen-tri-phuong-115") },
  { act: "clear-space", emergencies: ["cardiac-arrest", "choking", "bleeding"], say: text("{person}, please keep the people back and move the motorbikes away.", "{person}, kêu mọi người lùi ra và dắt xe qua chỗ khác giùm em."), why: said("You need room on both sides of him.", "Hai bên người bệnh phải có chỗ trống.", "skds-seizure") },
  { act: "press-wound", emergencies: ["bleeding"], say: text("{person}, put your hands on top of mine and press. I pull mine out now.", "{person}, đè tay lên tay em đi. Giờ em rút tay ra."), why: said("So the pressure never stops.", "Vậy thì lực đè không bị gián đoạn.", "brc-bleeding") },
  { act: "reassure", emergencies: ["cardiac-arrest", "choking", "bleeding"], say: text("{person}, stay with his wife and ask her about illnesses and medicines.", "{person}, ngồi với vợ ảnh, hỏi coi ảnh có bệnh gì, uống thuốc gì."), why: said("It calms her, and the crew will ask exactly this.", "Chị ấy sẽ đỡ hoảng, mà nhân viên cấp cứu cũng sẽ hỏi đúng mấy điều đó.", "sja-questions", "nhs-call") },
];

/** How one points at a stranger. The game fills in what this figure really wears. */
export const PEOPLE_WORDS: readonly { id: string; text: Text }[] = [
  { id: "yellow-shirt", text: text("You in the yellow shirt", "Anh áo vàng") },
  { id: "red-helmet", text: text("You with the red helmet", "Chị đội nón bảo hiểm đỏ") },
  { id: "delivery-rider", text: text("You with the delivery bag", "Anh giao hàng") },
  { id: "vendor", text: text("You at the soup stall", "Cô bán hủ tiếu") },
  { id: "guard", text: text("You in the guard's uniform", "Chú bảo vệ") },
  { id: "student", text: text("You with the backpack", "Bạn đeo ba lô") },
];

/* ---------------------------------------------------------------------------- handover to the crew */

export interface HandoverFact {
  id: "who" | "what" | "when" | "found" | "done" | "changed" | "history";
  ask: Text;
  why: Said;
  example: Record<EmergencyId, Text>;
}

/** In this order. The hands go on while the player speaks. */
export const HANDOVER: readonly HandoverFact[] = [
  {
    id: "what",
    ask: text("What has happened?", "Chuyện gì xảy ra?"),
    why: said("The most important thing first, in one sentence.", "Điều quan trọng nhất nói trước, gọn trong một câu.", "who-first-aid"),
    example: {
      "cardiac-arrest": text("Man, about sixty, collapsed and did not breathe normally.", "Bác trai khoảng sáu mươi tuổi, ngã quỵ, thở không bình thường."),
      choking: text("Woman, about thirty, choked on food and then lost consciousness.", "Chị khoảng ba mươi tuổi, mắc nghẹn đồ ăn rồi bất tỉnh."),
      bleeding: text("Man, about forty, cut on the forearm by glass, heavy bleeding.", "Anh khoảng bốn mươi tuổi, bị kính cắt cẳng tay, chảy máu nhiều."),
    },
  },
  {
    id: "when",
    ask: text("When did it begin?", "Bắt đầu lúc nào?"),
    why: said("The crew plans by the time that has passed.", "Nhân viên cấp cứu dựa vào khoảng thời gian đã trôi qua để xử trí.", "who-first-aid", "skds-stroke"),
    example: {
      "cardiac-arrest": text("Nine minutes ago. I saw him fall.", "Cách đây chín phút. Tôi thấy bác ấy ngã."),
      choking: text("Seven minutes ago. She has been unconscious for four.", "Cách đây bảy phút. Bất tỉnh được bốn phút."),
      bleeding: text("Ten minutes ago. The tourniquet has been on since 18:42.", "Cách đây mười phút. Ga rô cột lúc 18 giờ 42."),
    },
  },
  {
    id: "found",
    ask: text("What did you see?", "Bạn thấy gì?"),
    why: said("Tell what you saw and leave the guessing out.", "Nói những gì bạn thấy, đừng đoán.", "who-first-aid"),
    example: {
      "cardiac-arrest": text("He did not answer and only gasped.", "Gọi không trả lời, lâu lâu mới hớp một hơi."),
      choking: text("She could not speak or cough, and her lips were blue.", "Chị ấy không nói, không ho được, môi tím."),
      bleeding: text("The blood spurted. He got pale and dizzy.", "Máu phun thành tia. Anh ấy tái mặt, chóng mặt."),
    },
  },
  {
    id: "done",
    ask: text("What have you done?", "Bạn đã làm gì rồi?"),
    why: said("The crew goes on from there.", "Nhân viên cấp cứu sẽ làm tiếp từ đó.", "who-first-aid"),
    example: {
      "cardiac-arrest": text("We began pushing after one minute, in turns. The machine has shocked twice.", "Sau một phút là tụi em ép tim, thay phiên nhau. Máy đã sốc hai lần."),
      choking: text("Blows and thrusts, three rounds. Then compressions.", "Vỗ lưng với ép bụng ba vòng. Sau đó ép tim."),
      bleeding: text("Pressure with both hands, then the tourniquet. Nobody has loosened it.", "Đè bằng hai tay, sau đó cột ga rô. Chưa ai nới ra."),
    },
  },
  {
    id: "history",
    ask: text("What do you know about this person?", "Bạn biết gì về người bệnh?"),
    why: said("Allergies, medicines, illnesses and the last meal. Ask the family while you wait.", "Dị ứng, thuốc đang uống, bệnh cũ và bữa ăn cuối. Hỏi người nhà trong lúc chờ.", "sja-questions", "nhs-call"),
    example: {
      "cardiac-arrest": text("His wife says he takes pills for his blood pressure.", "Vợ bác ấy nói bác đang uống thuốc huyết áp."),
      choking: text("Her friend says she has no illnesses.", "Bạn chị ấy nói chị ấy không có bệnh gì."),
      bleeding: text("He takes no medicines and has no allergies.", "Anh ấy không uống thuốc gì, không bị dị ứng."),
    },
  },
];
