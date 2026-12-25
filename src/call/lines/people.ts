import type { SourceId } from "@/data/sources";
import type { Line, MoodId, SpeakerId } from "./types";

const say = (who: SpeakerId, mood: MoodId, en: string, vi: string, ...sources: SourceId[]): Line => ({ who, mood, en, vi, ...(sources.length ? { sources } : {}) });

/**
 * The people of the street, the ill person, a doctor and the crew. What they shout by themselves is
 * written in `src/lessons/rules/shouts.ts`; here are their answers to what the player says to them
 * (see `street.ts`), and what the ill person and the helpers say.
 */
export const PEOPLE = {
  /* ------------------------------------------- "What has happened?" */
  "saw.collapse": say("woman", "worried", "I don't know, {he} just stood there and then fell down!", "Tui không biết nữa, đang đứng tự nhiên té xuống cái rầm!"),
  "saw.collapse.2": say("man", "worried", "{He} held {his} chest, and then {his} legs gave way.", "Thấy ôm ngực, rồi khuỵu xuống luôn."),
  "saw.collapse.3": say("old-woman", "afraid", "I turned round and {he} was already lying there. Oh my God!", "Tui quay lại là thấy nằm đó rồi. Trời ơi trời!"),
  "saw.choking": say("woman", "afraid", "{He} was eating and laughing, and suddenly {he} could not speak any more!", "Đang ăn đang cười, tự nhiên hết nói được luôn!"),
  "saw.bleeding": say("young-man", "afraid", "The glass broke and it went right into the arm. There is so much blood!", "Kính bể cắt ngay cánh tay. Máu ra nhiều quá!"),
  "saw.nothing": say("man", "unsure", "I have only just come. I did not see it.", "Tui mới tới à. Tui không thấy gì hết."),
  "saw.when": say("woman", "worried", "Two minutes ago, maybe three.", "Chắc hai ba phút rồi đó."),

  /* ------------------------------------------- "Is there a doctor here?" */
  "doctor.no": say("man", "worried", "No, nobody here is a doctor.", "Không, ở đây đâu có ai là bác sĩ."),
  "doctor.no.2": say("woman", "unsure", "I only work at the shop. I don't know how to do this.", "Tui chỉ bán hàng thôi. Tui đâu có biết làm."),
  "doctor.ask": say("young-man", "urgent", "I'll go and ask at the pharmacy!", "Để em chạy qua nhà thuốc hỏi!"),
  "doctor.here": say("doctor", "firm", "I am a doctor. What has happened?", "Tôi là bác sĩ. Có chuyện gì vậy?"),
  "nurse.here": say("nurse", "firm", "I am a nurse. I can help.", "Tôi là điều dưỡng. Để tôi phụ."),
  "course.here": say("young-man", "unsure", "I once took a first aid course. Tell me what to do.", "Em có học sơ cấp cứu một lần. Anh chị chỉ em làm với."),

  /* ------------------------------------------- "Call the ambulance!" */
  "call.yes": say("woman", "urgent", "Yes, I'm calling now!", "Dạ, tui gọi liền!"),
  "call.what": say("woman", "worried", "They are asking for the address! What do I tell them?", "Người ta hỏi địa chỉ kìa! Nói sao đây?"),
  "call.done": say("woman", "relieved", "They are coming! I have them on the line.", "Xe đang tới! Tui còn giữ máy nè."),
  "call.who": say("man", "unsure", "Do you mean me?", "Bạn nói tui hả?"),
  "call.nobody": say("man", "worried", "Has anybody called yet? I thought you had.", "Có ai gọi chưa? Tui tưởng có người gọi rồi."),

  /* ------------------------------------------- "Bring a defibrillator!" */
  "aed.go": say("young-man", "urgent", "I'm running!", "Em chạy đi liền!"),
  "aed.where": say("young-man", "urgent", "Where do I find one?", "Lấy ở đâu vậy?"),
  "aed.what": say("man", "unsure", "What is that? What does it look like?", "Máy đó là máy gì? Nhìn ra sao?"),
  "aed.back": say("young-man", "relieved", "I have it! Here!", "Có rồi! Đây nè!"),
  "aed.none": say("young-man", "worried", "They have none. I asked in three shops.", "Không có. Em hỏi ba tiệm rồi."),

  /* ------------------------------------------- "Make room, please" */
  "room.yes": say("man", "firm", "Step back, everybody! Let them work!", "Lùi ra bà con ơi! Cho người ta làm!"),
  "room.yes.2": say("woman", "worried", "Come on, move back, they need room.", "Thôi lùi ra đi, cho người ta có chỗ làm.", "skds-seizure"),
  "room.no": say("old-woman", "worried", "I only want to see how {he} {is}.", "Tui coi coi có sao không thôi mà."),
  "room.bikes": say("man", "firm", "I'll move the bikes away.", "Để tui dắt mấy chiếc xe ra."),

  /* ------------------------------------------- "Can you take over?" */
  "swap.yes": say("man", "firm", "Yes. On three.", "Được. Đếm tới ba nha."),
  "swap.how": say("young-man", "unsure", "I have never done this. Show me where.", "Em chưa làm bao giờ. Chỉ em chỗ nào đi."),
  "swap.no": say("man", "afraid", "I can't do that. What if I break something?", "Tui không dám đâu. Lỡ gãy xương thì sao?"),
  "swap.tired": say("young-man", "weak", "I can't go on, somebody take over!", "Em đuối quá rồi, ai thay với!"),
  "press.yes": say("woman", "worried", "Like this? Is this right?", "Vầy hả? Đè vậy đúng chưa?"),

  /* ------------------------------------------- "Wait for them at the corner" */
  "corner.yes": say("woman", "urgent", "I'll go to the corner and wave!", "Để tui ra đầu đường ngoắc xe!"),
  "corner.here": say("woman", "relieved", "They are here! This way, this way!", "Xe tới rồi! Lối này, lối này!"),

  /* ------------------------------------------- others */
  "yes.short": say("man", "firm", "All right.", "Được rồi."),
  "yes.tell": say("young-man", "urgent", "Tell me what I can do!", "Em làm gì được, nói em đi!"),
  "not-heard": say("man", "unsure", "What did you say?", "Bạn nói gì?"),
  "to-everybody": say("woman", "unsure", "Who do you mean? Me?", "Nói ai vậy? Tui hả?"),
  "stop.yes": say("old-woman", "worried", "All right, all right, I won't touch {him}.", "Rồi rồi, tui không đụng nữa."),
  "know.name": say("relative", "afraid", "Please help {him}! {He} never had anything like this!", "Làm ơn cứu với! Trước giờ có bị gì đâu!"),
  "know.illness": say("relative", "worried", "{He} take{s} pills for {his} blood pressure. Nothing else.", "Có uống thuốc huyết áp. Ngoài ra không có gì."),
  "know.nobody": say("man", "unsure", "I don't know who {he} {is}.", "Tui không biết là ai nữa."),
  "calm.thanks": say("relative", "afraid", "Is {he} going to die? Tell me the truth!", "Có sao không? Nói thật cho tui biết đi!"),

  /* ------------------------------------------- the ill person */
  "ill.chest": say("ill-man", "weak", "My chest. It is so heavy.", "Ngực tôi. Nặng quá."),
  "ill.air": say("ill-man", "weak", "I can't get air.", "Tôi thở không nổi."),
  "ill.yes": say("ill-man", "weak", "Yes. I hear you.", "Có. Tôi nghe."),
  "ill.where": say("ill-man", "unsure", "What happened? Where am I?", "Chuyện gì vậy? Tôi đang ở đâu?"),
  "ill.cold": say("ill-man", "weak", "I am so cold.", "Tôi lạnh quá."),
  "ill.hurts": say("ill-man", "weak", "It hurts. Don't let go.", "Đau quá. Đừng buông ra."),
  "ill.f.chest": say("ill-woman", "weak", "My chest. It is so heavy.", "Ngực tôi. Nặng quá."),
  "ill.f.air": say("ill-woman", "weak", "I can't get air.", "Tôi thở không nổi."),
  "ill.f.yes": say("ill-woman", "weak", "Yes. I hear you.", "Có. Tôi nghe."),
  "ill.f.where": say("ill-woman", "unsure", "What happened? Where am I?", "Chuyện gì vậy? Tôi đang ở đâu?"),
  "ill.f.hurts": say("ill-woman", "weak", "It hurts. Don't let go.", "Đau quá. Đừng buông ra."),
  "ill.f.thanks": say("ill-woman", "relieved", "It came out. Thank you.", "Ra rồi. Cám ơn bạn."),

  /* ------------------------------------------- a doctor takes over, and the crew */
  "doctor.go-on": say("doctor", "firm", "Good that you have begun. Go on pushing, I look after the breathing.", "Bạn bắt đầu ép vậy là tốt. Cứ ép tiếp, tôi lo phần thở.", "rcuk-bls"),
  "doctor.since": say("doctor", "firm", "How long ago did it begin?", "Bị bao lâu rồi?"),
  "doctor.done": say("doctor", "firm", "What have you done up to now?", "Nãy giờ bạn đã làm gì rồi?"),
  "doctor.swap": say("doctor", "firm", "We change now. One, two, three.", "Mình đổi. Một, hai, ba.", "sja-cpr"),
  "crew.hello": say("crew", "calm", "Hello, we take over now. What has happened?", "Chào bạn, giờ để tụi tôi. Chuyện gì xảy ra?"),
  "crew.when": say("crew", "calm", "When did it begin?", "Bắt đầu lúc nào?"),
  "crew.done": say("crew", "calm", "What have you done?", "Bạn đã làm gì rồi?"),
  "crew.shocks": say("crew", "calm", "Did the machine give a shock? How many times?", "Máy có sốc điện không? Mấy lần?"),
  "crew.know": say("crew", "calm", "Do you know of any illness or medicine?", "Có biết người bệnh có bệnh gì, uống thuốc gì không?"),
  "crew.keep-on": say("crew", "firm", "Go on pushing until I say stop.", "Bạn cứ ép tiếp, khi nào tôi nói ngưng hãy ngưng.", "skds-street"),
  "crew.stop": say("crew", "firm", "Stop. Thank you, we have {him}.", "Ngưng. Cám ơn bạn, để tụi tôi."),
  "crew.thanks": say("crew", "warm", "Thank you for telling us. That helps.", "Cám ơn bạn đã kể lại. Vậy tụi tôi đỡ mất thời gian."),
} as const satisfies Record<string, Line>;
