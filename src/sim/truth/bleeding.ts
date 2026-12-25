import { say, text } from "@/learn/schema";
import { COMMON_VERDICTS, COMMON_WELCOME, DEFIBRILLATOR, DOWN_RULES, HAND_OVER_ORDER, WITH_DOCTOR, callDuty, handOverDuty, safeDuty } from "./common";
import type { Truth } from "./schema";

export const bleeding: Truth = {
  id: "bleeding",
  skill: "severe-bleeding",
  about: say(
    "Blood pours out of a wound. Hard pressure right on it starts at once and does not stop until the crew takes over.",
    "Máu chảy xối xả từ vết thương. Ấn thật mạnh ngay lên đó và không buông tay tới khi nhân viên cấp cứu tới.",
    "rcuk-fa", "ifrc@256", "brc-bleeding",
  ),
  rules: [
    ...DOWN_RULES,
    { state: "bleeding-shock", consciousness: ["confused", "drowsy"], anySign: ["pale-skin", "grey-skin", "cold-sweat", "fast-breathing"] },
    { state: "bleeding", consciousness: ["awake", "confused"], anySign: ["blood-pooling", "blood-spurting", "soaked-cloth"] },
    { state: "bleeding-held", consciousness: ["awake", "confused"], noSign: ["blood-pooling", "blood-spurting", "soaked-cloth"] },
  ],

  duties: [
    safeDuty(["bleeding", "bleeding-shock"]),
    {
      id: "press",
      when: ["bleeding", "bleeding-shock"],
      do: ["press-wound"],
      within: { from: "state", good: 15, late: 35, basis: "ours" },
      dose: { seconds: [60, 3600], pauseUnder: 5 },
      weight: 3,
      missing: say(
        "Nobody pressed on the wound. Clean cloth or your bare hand, as hard as you can, right where the blood comes from.",
        "Không ai ấn vết thương. Dùng vải sạch hoặc tay không, ấn mạnh hết sức, đúng chỗ máu chảy ra.",
        "rcuk-fa", "ifrc@257", "ifrc@259",
      ),
      badly: say(
        "Do not let go to look. Every time the pressure stops, the bleeding begins again.",
        "Đừng buông tay ra xem. Mỗi lần ngừng ấn là máu lại chảy.",
        "ifrc@256", "brc-bleeding",
      ),
    },
    callDuty(["bleeding", "bleeding-shock"], 45, 90),
    {
      id: "lay",
      when: ["bleeding", "bleeding-shock"],
      do: ["lay-down"],
      within: { from: "state", good: 60, late: 120, basis: "ours" },
      weight: 2,
      missing: say(
        "Help the person to lie down before they fall. Less blood reaches the brain now.",
        "Đỡ người bị thương nằm xuống trước khi họ ngã. Lúc này máu lên não ít đi.",
        "ifrc@257", "sja-bleeding", "sja-shock",
      ),
    },
    {
      id: "warm",
      when: ["bleeding", "bleeding-shock", "bleeding-held"],
      do: ["keep-warm"],
      weight: 1,
      missing: say(
        "Cover the person. Blood loss makes the body cold.",
        "Đắp ấm cho người bị thương. Mất máu làm cơ thể lạnh đi.",
        "ifrc@257", "ifrc@389", "sja-bleeding",
      ),
    },
    {
      id: "dress",
      when: ["bleeding-held"],
      do: ["dress-wound"],
      after: ["press"],
      weight: 1,
      missing: say(
        "When the bleeding has slowed, tie the cloth firmly over the wound so that the pressure stays.",
        "Khi máu đã bớt chảy, băng chặt miếng vải lên vết thương để giữ lực ấn.",
        "rcuk-fa", "sja-bleeding", "ifrc@257",
      ),
    },
    {
      id: "watch",
      when: ["bleeding", "bleeding-shock", "bleeding-held"],
      do: ["ask-patient", "comfort"],
      every: 60,
      weight: 1,
      missing: say(
        "Keep talking to the person. Confused answers mean that too much blood is gone.",
        "Hãy nói chuyện liên tục với người bị thương. Trả lời lơ mơ nghĩa là đã mất nhiều máu.",
        "ifrc@389", "sja-shock",
      ),
    },
    {
      id: "push",
      when: ["arrest"],
      do: ["push-chest"],
      within: { from: "state", good: 30, late: 60, basis: "ours" },
      dose: { perMinute: [100, 120], depthCm: [5, 6], pauseUnder: 10 },
      weight: 3,
      missing: say(
        "No answer and no normal breathing: push on the chest, while somebody else keeps pressing on the wound.",
        "Gọi không trả lời, không thở bình thường: hãy ép tim, người khác tiếp tục ấn vết thương.",
        "ifrc@258", "sja-bleeding", "erc@54",
      ),
    },
    handOverDuty(["bleeding", "bleeding-shock", "bleeding-held", "arrest"]),
  ],

  verdicts: [
    ...COMMON_VERDICTS,
    {
      do: "pull-out-object",
      when: "any",
      is: "never",
      harm: "object-pulled-out",
      because: say(
        "Leave it in. It works like a plug, and pulling it out can make the bleeding much worse. Press on both sides of it.",
        "Để nguyên tại chỗ. Vật đó đang bịt vết thương, rút ra máu có thể chảy dữ hơn. Ấn chặt hai bên.",
        "ifrc@257", "ifrc@259", "sja-bleeding", "brc-bleeding",
      ),
    },
    {
      do: "give-water",
      when: ["bleeding", "bleeding-shock", "bleeding-held"],
      is: "harmful",
      because: say(
        "Nothing to drink. The person may need an operation soon and can choke when they get drowsy.",
        "Đừng cho uống gì. Người bị thương có thể phải mổ, và dễ bị sặc khi lơ mơ.",
        "uk-highway-code", "ours@the reasons",
      ),
    },
    {
      do: "sit-up",
      when: ["bleeding-shock"],
      is: "harmful",
      harm: "stood-up-in-shock",
      because: say(
        "Keep the person flat. Sitting or standing up now can make them faint.",
        "Để người bị thương nằm. Ngồi hay đứng dậy lúc này rất dễ ngất.",
        "sja-shock", "ifrc@389", "ours@the reason",
      ),
    },
    {
      do: "ask-for-aed",
      when: ["bleeding", "bleeding-shock", "bleeding-held"],
      is: "useless",
      because: say(
        "The heart still beats. What helps now is pressure on the wound.",
        "Tim vẫn còn đập. Lúc này cái cần là ấn chặt vết thương.",
        "ifrc@257", "ours@the order of things",
      ),
    },
    {
      do: "cool-body",
      when: ["bleeding", "bleeding-shock", "bleeding-held"],
      is: "harmful",
      harm: "chilled-whole-body",
      because: say("Keep the person warm, and use no ice on the bleeding.", "Hãy giữ ấm, và đừng chườm đá để cầm máu.", "ifrc@256", "ifrc@257"),
    },
  ],

  welcome: [
    ...COMMON_WELCOME,
    {
      do: "press-wound",
      when: ["arrest"],
      because: say(
        "Stop the blood first, then push on the chest. Let somebody else press, or tie the cloth down as tightly as you can and begin.",
        "Cầm máu trước rồi ép tim ngay. Nhờ người khác ấn vết thương, hoặc buộc miếng vải thật chặt rồi bắt đầu ép tim.",
        "sja-survey", "ifrc@258", "erc@54", "ours@tying the cloth down when alone",
      ),
    },
    {
      do: "raise-legs",
      when: ["bleeding", "bleeding-shock", "bleeding-held"],
      because: say(
        "You may raise the legs if they are not injured and it feels better. Pressure on the wound matters more.",
        "Bạn có thể kê cao chân nếu chân không bị thương và người đó thấy dễ chịu hơn. Ấn vết thương vẫn quan trọng hơn.",
        "ifrc@389", "sja-shock",
      ),
    },
    {
      do: "press-wound",
      when: ["bleeding-held"],
      because: say("Go on pressing until the crew takes over.", "Cứ ấn tiếp tới khi nhân viên cấp cứu thay bạn.", "brc-bleeding", "ifrc@257"),
    },
    {
      do: "ask-what-happened",
      when: "any",
      because: say("Ask what caused the wound. The dispatcher will want to know.", "Hỏi xem bị thương vì cái gì. Tổng đài sẽ hỏi điều đó.", "ifrc@258"),
    },
  ],

  hard: [
    {
      from: "bleeding",
      to: "bleeding-shock",
      happens: text("The face turns pale and damp, the answers get slow.", "Mặt tái đi, ướt mồ hôi, trả lời chậm dần."),
      noticed: say(
        "Pale, cold, damp skin, fast breath and confusion say that the body is running out of blood.",
        "Da tái, lạnh, ẩm, thở nhanh, lơ mơ là dấu hiệu cơ thể đang thiếu máu.",
        "ifrc@389", "sja-shock",
      ),
      trap: say(
        "The cloth looks clean on top, so the helper relaxes the hands.",
        "Thấy mặt vải bên trên còn sạch, người cứu lơi tay ra.",
        "ifrc@256", "ours@what we expect to see",
      ),
      now: ["press-wound", "lay-down", "keep-warm"],
    },
    {
      from: "bleeding-shock",
      to: "arrest",
      happens: text("The person stops answering. The chest does not rise any more.", "Gọi không trả lời nữa. Ngực không còn phập phồng."),
      noticed: say("No answer: check the breath. No normal breathing: push on the chest.", "Không trả lời thì kiểm tra hơi thở. Không thở bình thường thì ép tim.", "ifrc@258", "sja-bleeding"),
      trap: say("Everybody goes on staring at the wound.", "Ai cũng chỉ chăm chăm nhìn vết thương.", "ours@what we expect to see", "ifrc@118"),
      now: ["check-breathing", "push-chest"],
    },
  ],

  doctor: { takes: ["press-wound", "dress-wound", "check-breathing", "push-chest"], youKeep: ["press-wound", "keep-warm", "comfort", "call-ambulance", "hand-over"], how: WITH_DOCTOR },
  handOver: {
    order: HAND_OVER_ORDER,
    example: [
      { line: "who", text: text("A young man, he says his name is Tuấn.", "Một bạn trai trẻ, bạn nói tên là Tuấn.") },
      { line: "what-happened", text: text("He fell off his motorbike, and glass cut his leg.", "Bạn té xe máy, bị kính cắt vào chân.") },
      { line: "when", text: text("Ten minutes ago.", "Cách đây mười phút.") },
      { line: "found", text: text("Blood was spurting from the thigh.", "Máu phun ra từ đùi.") },
      { line: "done", text: text("I have been pressing since the first minute and have not let go.", "Em ấn từ phút đầu tới giờ, chưa buông tay lần nào.") },
      { line: "changed", text: text("He is getting cold and answers more slowly.", "Bạn ấy lạnh dần và trả lời chậm hơn.") },
      { line: "knows", text: text("He takes no medicine and has no allergy.", "Bạn ấy không uống thuốc gì, không bị dị ứng.") },
    ],
  },
  defibrillator: DEFIBRILLATOR,
  tell: ["place", "bleeding", "what-happened", "awake", "breathing", "how-many", "danger", "age", "phone"],

  model: {
    states: [{ t: 0, state: "bleeding" }, { t: 150, state: "bleeding-held" }],
    deeds: [
      { t: 6, do: "press-wound", seconds: 200 },
      { t: 20, do: "call-ambulance", facts: ["place", "bleeding", "what-happened", "awake"] },
      { t: 40, do: "lay-down" },
      { t: 55, do: "ask-patient" },
      { t: 80, do: "keep-warm" },
      { t: 110, do: "comfort" },
      { t: 165, do: "comfort" },
      { t: 210, do: "dress-wound" },
    ],
  },
};
