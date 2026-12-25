import { say, text } from "@/learn/schema";
import type { Defibrillator, Duty, HandOver, StateId, StateRule, Verdict, Welcome, WithDoctor } from "./schema";

// What is the same in every emergency.

/** Not answering, told apart by the breath. Put these before the rules of the emergency itself. */
export const DOWN_RULES: readonly StateRule[] = [
  { state: "arrest", consciousness: ["unresponsive"], normalBreathing: false },
  { state: "out-breathing", consciousness: ["unresponsive"], normalBreathing: true },
];

const ANSWERLESS: readonly StateId[] = ["arrest", "out-breathing", "after-fit", "hurt-out", "sugar-out", "fainted", "fitting"];

/** True everywhere, whatever happened. */
export const COMMON_VERDICTS: readonly Verdict[] = [
  {
    do: "blind-finger-sweep",
    when: "any",
    is: "never",
    harm: "pushed-object-deeper",
    because: say(
      "Never feel around in the throat with a finger. You can push something deeper. Take out only what you see.",
      "Đừng bao giờ thò ngón tay móc mò trong họng. Bạn có thể đẩy dị vật vào sâu hơn. Nhìn thấy mới lấy.",
      "rcuk-fa", "ifrc@243",
    ),
  },
  {
    do: "put-in-mouth",
    when: "any",
    is: "never",
    harm: "teeth-or-mouth",
    because: say(
      "Nothing goes between the teeth. It breaks teeth and can block the airway.",
      "Không nhét bất cứ thứ gì vào giữa hai hàm răng. Có thể gãy răng và bít đường thở.",
      "ifrc@396", "nhs-seizure", "tamanh-seizure",
    ),
  },
  {
    do: "give-water",
    when: ANSWERLESS,
    is: "never",
    harm: "breathed-in-drink",
    because: say(
      "Somebody who does not answer cannot swallow. The water runs into the lungs.",
      "Người không tỉnh thì không nuốt được. Nước sẽ chảy vào phổi.",
      "rcuk-fa", "sja-diabetes", "vinmec-seizure",
    ),
  },
  {
    do: "give-sugar",
    when: ANSWERLESS,
    is: "never",
    harm: "breathed-in-food",
    because: say(
      "Never put sugar or food into the mouth of somebody who is not awake. It can end up in the lungs.",
      "Đừng bao giờ cho đường hay đồ ăn vào miệng người không tỉnh. Có thể bị sặc vào phổi.",
      "rcuk-fa", "ifrc@392",
    ),
  },
  {
    do: "slap-or-shake",
    when: "any",
    is: "harmful",
    because: say(
      "Slapping and hard shaking wake nobody and can hurt the neck. Tap the shoulders and ask loudly.",
      "Tát hay lắc mạnh không làm ai tỉnh lại mà còn có thể hại cổ. Hãy vỗ vai và hỏi to.",
      "ifrc@161", "sja-cpr", "ours@the guidelines say gently, the warning is ours",
    ),
  },
  {
    do: "move-person",
    when: "any",
    is: "harmful",
    unless: { danger: true },
    because: say(
      "Leave the person where they are unless the place itself is dangerous. Help starts here, not in a car.",
      "Để nguyên người bệnh tại chỗ, trừ khi chỗ đó nguy hiểm. Cứu ngay tại đây, đừng vội bế lên xe.",
      "ifrc@115", "ifrc@162", "uk-highway-code",
    ),
  },
  {
    do: "paste-on-burn",
    when: "any",
    is: "never",
    harm: "dirt-in-burn",
    because: say(
      "Nothing but cool water belongs on a fresh burn. Toothpaste, fish sauce or fat bring germs and hide the burn.",
      "Vết bỏng mới chỉ cần nước mát. Kem đánh răng, nước mắm, mỡ dễ gây nhiễm trùng và che mất vết bỏng.",
      "nhs-burns", "bachmai-burns", "skds-skills",
    ),
  },
  {
    do: "ice-on-burn",
    when: "any",
    is: "harmful",
    harm: "cold-injury",
    because: say(
      "Ice injures the burned skin even more. Use cool running water.",
      "Nước đá làm da bỏng tổn thương thêm. Hãy xối nước mát.",
      "nhs-burns", "ifrc@290",
    ),
  },
];

/** Shared by every state in which somebody does not answer. */
export const COMMON_WELCOME: readonly Welcome[] = [
  {
    do: "ask-for-doctor",
    when: "any",
    because: say(
      "Ask loudly whether a doctor or a nurse is there. Go on helping while you wait for an answer.",
      "Hỏi to xem có ai là bác sĩ hay điều dưỡng không. Trong lúc chờ trả lời, bạn vẫn làm tiếp.",
      "ifrc@117", "ours@asking for a doctor by name of the trade",
    ),
  },
  {
    do: "clear-people",
    when: "any",
    because: say(
      "Ask people to step back. The person needs room, air and some privacy.",
      "Nhờ mọi người lùi ra. Người bệnh cần chỗ trống, thoáng khí và được giữ kín đáo.",
      "ifrc@398", "ifrc@116",
    ),
  },
  {
    do: "calm-people",
    when: "any",
    because: say(
      "A calm voice helps everybody around, and it helps you as well.",
      "Giọng nói bình tĩnh làm mọi người yên tâm, và chính bạn cũng bình tĩnh hơn.",
      "ifrc@117",
    ),
  },
  {
    do: "ask-for-help",
    when: "any",
    because: say(
      "Give people something to do: one calls, one fetches, one waits for the ambulance at the street.",
      "Giao việc cho từng người: một người gọi điện, một người đi lấy đồ, một người ra đường đón xe cấp cứu.",
      "ifrc@117", "sja-cpr", "ours@the sharing of tasks",
    ),
  },
  {
    do: "comfort",
    when: "any",
    because: say("Say who you are and what you are doing.", "Nói cho người bệnh biết bạn là ai và đang làm gì.", "ifrc@117", "ifrc@115"),
  },
];

/** Calling for an ambulance, the same everywhere except for the time. */
export const callDuty = (when: Duty["when"], good: number, late: number, weight: Duty["weight"] = 3): Duty => ({
  id: "call",
  when,
  do: ["call-ambulance"],
  within: { from: "state", good, late, basis: "ours" },
  weight,
  missing: say(
    "Nobody called the ambulance. Call early and put the phone on speaker, so that your hands stay free.",
    "Chưa ai gọi cấp cứu. Hãy gọi sớm và bật loa ngoài để rảnh hai tay.",
    "rcuk-fa", "ifrc@116",
  ),
  badly: say(
    "The call came late. The ambulance only starts when somebody has called.",
    "Cuộc gọi hơi trễ. Có người gọi thì xe cấp cứu mới bắt đầu chạy.",
    "rcuk-fa", "ifrc@116",
  ),
});

export const safeDuty = (when: Duty["when"]): Duty => ({
  id: "safe",
  when,
  around: { danger: true },
  do: ["make-safe"],
  within: { from: "state", good: 10, late: 25, basis: "ours" },
  weight: 3,
  missing: say(
    "Look for danger first: traffic, fire, electricity, water. If you get hurt, there are two people to save.",
    "Trước hết nhìn xem có nguy hiểm không: xe cộ, lửa, điện, nước. Bạn mà bị nạn thì thành hai người cần cứu.",
    "rcuk-bls", "erc@53", "ifrc@117",
  ),
  badly: say(
    "You went to the person before the place was safe.",
    "Bạn đã lao tới khi hiện trường chưa an toàn.",
    "ifrc@117", "erc@53",
  ),
});

export const handOverDuty = (when: Duty["when"]): Duty => ({
  id: "hand-over",
  when,
  around: { crew: true },
  do: ["hand-over"],
  within: { from: "around", good: 20, late: 60, basis: "ours" },
  weight: 2,
  missing: say(
    "Tell the crew what happened, when it began, what you saw and what you did. Nobody else knows it.",
    "Hãy kể cho nhân viên cấp cứu: chuyện gì xảy ra, từ lúc nào, bạn thấy gì và đã làm gì. Chỉ có bạn mới biết.",
    "ifrc@398", "ours@the order of the four things",
  ),
});

export const WITH_DOCTOR: WithDoctor["how"] = say(
  "Say in two sentences what happened and what you have done. Keep your hands where they are until the doctor has taken over, then ask what you can do.",
  "Nói ngắn gọn chuyện gì xảy ra và bạn đã làm gì. Tay vẫn làm tiếp cho tới khi bác sĩ thay bạn, rồi hỏi mình giúp thêm được gì.",
  "ifrc@118", "erc@57", "ours@the wording",
);

export const HAND_OVER_ORDER: HandOver["order"] = ["who", "what-happened", "when", "found", "done", "changed", "knows"];

export const DEFIBRILLATOR: Defibrillator = {
  atHand: say(
    "Switch it on at once and do what it says. Somebody keeps pushing on the chest while the pads go on.",
    "Bật máy ngay và làm theo lời máy nói. Trong lúc dán miếng điện cực, vẫn có người ép tim.",
    "rcuk-bls", "sja-aed", "erc@25",
  ),
  farWithHelper: say(
    "Send one person to fetch it and stay with the chest compressions. The dispatcher can tell where the nearest one is.",
    "Nhờ một người chạy đi lấy, còn bạn ở lại ép tim. Tổng đài có thể chỉ chỗ có máy gần nhất.",
    "sja-aed", "rcuk-bls", "erc@25",
  ),
  farAlone: say(
    "If you are alone, do not leave to look for one. Push without stopping.",
    "Nếu chỉ có một mình, đừng bỏ đi tìm máy. Hãy ép tim liên tục.",
    "sja-aed", "sja-cpr",
  ),
  none: say(
    "In many places there is none. Good compressions keep blood moving to the brain until the crew arrives with theirs.",
    "Nhiều nơi không có máy. Ép tim tốt sẽ giữ cho máu lên não tới khi xe cấp cứu mang máy tới.",
    "ifrc@159", "erc@23",
  ),
};

export const HAND_LINE_NAMES = {
  who: text("Who it is", "Người bệnh là ai"),
  "what-happened": text("What happened", "Chuyện gì đã xảy ra"),
  when: text("When it began", "Bắt đầu từ lúc nào"),
  found: text("What you found", "Bạn thấy gì"),
  done: text("What you did", "Bạn đã làm gì"),
  changed: text("What changed since then", "Từ đó tới giờ có gì thay đổi"),
  knows: text("Illnesses, medicines, allergies you know of", "Bệnh nền, thuốc, dị ứng mà bạn biết"),
} as const;
