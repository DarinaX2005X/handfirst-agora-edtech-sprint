import { say, text } from "@/learn/schema";
import { COMMON_VERDICTS, COMMON_WELCOME, DEFIBRILLATOR, DOWN_RULES, HAND_OVER_ORDER, WITH_DOCTOR, callDuty, handOverDuty, safeDuty } from "./common";
import type { Truth } from "./schema";

export const choking: Truth = {
  id: "choking",
  skill: "choking-adult",
  about: say(
    "A bite blocks the airway. Five blows on the back and five belly thrusts in turn, until it comes out or the person goes limp.",
    "Miếng thức ăn bít đường thở. Vỗ lưng năm cái, ép bụng năm cái, luân phiên tới khi dị vật ra hoặc người đó lả đi.",
    "rcuk-fa", "ifrc@240", "erc@57", "aha-news",
  ),
  rules: [
    ...DOWN_RULES,
    { state: "blocked", consciousness: ["awake", "confused", "drowsy"], anySign: ["cannot-speak", "silent-cough", "no-breathing"] },
    { state: "coughing", consciousness: ["awake", "confused", "drowsy"], anySign: ["noisy-breathing", "holds-throat"] },
    { state: "recovered", consciousness: ["awake", "confused", "drowsy"], normalBreathing: true },
  ],

  duties: [
    safeDuty(["coughing", "blocked"]),
    {
      id: "ask",
      when: ["coughing", "blocked"],
      do: ["ask-patient"],
      within: { from: "state", good: 8, late: 20, basis: "ours" },
      weight: 1,
      missing: say(
        "Ask first: Are you choking? A nod without a voice tells you everything.",
        "Hãy hỏi trước: Bạn bị nghẹn hả? Gật đầu mà không ra tiếng là bạn biết phải làm gì rồi.",
        "rcuk-fa", "sja-choking", "ifrc@239",
      ),
    },
    {
      id: "let-cough",
      when: ["coughing"],
      do: ["comfort", "ask-patient"],
      within: { from: "state", good: 12, late: 30, basis: "ours" },
      weight: 2,
      missing: say(
        "While the cough is strong, tell the person to keep coughing and stay close.",
        "Khi còn ho mạnh, hãy bảo người đó cứ ho tiếp và ở sát bên.",
        "ifrc@240", "rcuk-fa",
      ),
    },
    {
      id: "blows",
      when: ["blocked"],
      do: ["back-blow"],
      within: { from: "state", good: 10, late: 25, basis: "ours" },
      dose: { times: [1, 5], checkEach: true },
      weight: 3,
      missing: say(
        "Lean the person forward and hit hard between the shoulder blades, up to five times.",
        "Cho người đó cúi về trước và vỗ thật mạnh giữa hai bả vai, tối đa năm cái.",
        "rcuk-fa", "ifrc@240", "sja-choking",
      ),
      badly: say(
        "Hit hard, up to five times, and look after each blow. Then change to thrusts.",
        "Vỗ thật mạnh, tối đa năm cái, sau mỗi cái nhìn xem đã ra chưa. Rồi chuyển sang ép bụng.",
        "ifrc@242", "sja-choking", "rcuk-fa",
      ),
    },
    {
      id: "thrusts",
      when: ["blocked"],
      do: ["belly-thrust", "chest-thrust"],
      after: ["blows"],
      within: { from: { duty: "blows" }, good: 25, late: 45, basis: "ours" },
      dose: { times: [1, 5], checkEach: true },
      weight: 3,
      missing: say(
        "If five blows do not help, give up to five thrusts: fist above the navel, pull in and up.",
        "Vỗ năm cái không ra thì ép bụng tối đa năm cái: nắm tay trên rốn, giật vào trong và lên trên.",
        "rcuk-fa", "ifrc@240", "sja-choking",
      ),
      badly: say(
        "Blows come first, then thrusts, then blows again.",
        "Vỗ lưng trước, rồi ép bụng, rồi lại vỗ lưng.",
        "rcuk-fa", "erc@57", "ifrc@243",
      ),
    },
    {
      ...callDuty(["blocked"], 60, 100),
      missing: say(
        "Nobody called. As soon as the cough stops working, send somebody to call. If you are alone, call on speaker after the first round.",
        "Chưa ai gọi cấp cứu. Ho hết tác dụng là nhờ người gọi ngay. Có một mình thì gọi, bật loa ngoài sau lượt đầu.",
        "rcuk-fa", "ifrc@240", "arc-choking",
      ),
    },
    {
      id: "lay",
      when: ["arrest"],
      do: ["lay-down"],
      within: { from: "state", good: 10, late: 25, basis: "ours" },
      weight: 2,
      missing: say(
        "When the person goes limp, lower them to the ground. Do not hold them upright.",
        "Khi người đó lả đi, hãy đỡ nằm xuống đất. Đừng cố giữ đứng.",
        "brc-choking", "arc-choking",
      ),
    },
    {
      id: "push",
      when: ["arrest"],
      do: ["push-chest"],
      within: { from: "state", good: 20, late: 45, basis: "ours" },
      dose: { perMinute: [100, 120], depthCm: [5, 6], pauseUnder: 10 },
      weight: 3,
      missing: say(
        "The person went limp and nobody pushed on the chest. Compressions move blood, and they can force the piece out.",
        "Người đó đã lả đi mà không ai ép tim. Ép tim đưa máu lên não và có thể tống dị vật ra.",
        "rcuk-fa", "erc@58", "ifrc@243",
      ),
      badly: say(
        "Push at least five and at most six centimetres deep, 100 to 120 times a minute, with no long break.",
        "Ép sâu ít nhất năm, tối đa sáu xăng-ti-mét, 100 đến 120 lần mỗi phút, không ngừng lâu.",
        "rcuk-bls", "ifrc@160",
      ),
    },
    {
      id: "call-again",
      when: ["arrest"],
      do: ["call-ambulance"],
      within: { from: "state", good: 30, late: 60, basis: "ours" },
      weight: 2,
      missing: say(
        "Tell the dispatcher that the person does not answer any more. That changes what they send and what they tell you.",
        "Hãy báo tổng đài là người đó không còn trả lời. Tổng đài sẽ điều xe và hướng dẫn khác đi.",
        "rcuk-fa", "rcuk-bls", "ours@the reason",
      ),
    },
    {
      id: "doctor-visit",
      when: ["recovered"],
      do: ["comfort", "hand-over", "calm-people"],
      weight: 1,
      missing: say(
        "Stay with the person. Everybody who had belly thrusts has to be seen by a doctor.",
        "Ở lại bên người đó. Ai đã bị ép bụng đều phải đi khám.",
        "rcuk-fa", "ifrc@241",
      ),
    },
    handOverDuty(["recovered", "arrest", "blocked"]),
  ],

  verdicts: [
    ...COMMON_VERDICTS,
    {
      do: "back-blow",
      when: ["coughing"],
      is: "harmful",
      because: say(
        "The cough was strong. It clears the airway better than blows, so leave the person to it.",
        "Người đó còn ho mạnh. Tự ho tốt hơn là bị vỗ, cứ để họ ho.",
        "ifrc@240",
      ),
    },
    {
      do: "belly-thrust",
      when: ["coughing", "recovered"],
      is: "harmful",
      because: say(
        "Thrusts can injure organs. They are only for somebody who cannot breathe.",
        "Ép bụng có thể làm tổn thương nội tạng. Chỉ làm khi người đó không thở được.",
        "ifrc@240", "ifrc@243", "bachmai-heimlich",
      ),
    },
    {
      do: "back-blow",
      when: ["recovered"],
      is: "useless",
      because: say("The air is flowing again. Stop hitting.", "Đã thở được rồi. Ngừng vỗ.", "arc-choking", "ifrc@240"),
    },
    {
      do: "back-blow",
      when: ["arrest"],
      is: "useless",
      because: say("Somebody who has gone limp needs chest compressions, no more blows.", "Người đã lả đi thì cần ép tim, đừng vỗ lưng nữa.", "rcuk-fa", "erc@58"),
    },
    {
      do: "belly-thrust",
      when: ["arrest"],
      is: "useless",
      because: say("Lay the person down and push on the chest now.", "Đặt người đó nằm xuống và ép tim ngay.", "rcuk-fa", "erc@58"),
    },
    {
      do: "give-water",
      when: ["coughing", "blocked"],
      is: "harmful",
      harm: "breathed-in-drink",
      because: say(
        "Water does not wash the piece away. The airway is blocked and the person cannot swallow.",
        "Nước không đẩy được dị vật. Đường thở đang bít, người đó không nuốt được.",
        "ifrc@242", "skds-skills",
      ),
    },
    {
      do: "lay-down",
      when: ["coughing", "blocked"],
      is: "harmful",
      because: say(
        "While the person is awake, let them stand or sit and lean forward, so that the piece can fall out.",
        "Khi còn tỉnh, hãy để người đó đứng hoặc ngồi và cúi về trước cho dị vật dễ rớt ra.",
        "ifrc@242", "sja-choking",
      ),
    },
    {
      do: "roll-side",
      when: ["arrest"],
      is: "harmful",
      because: say("No normal breathing means compressions, flat on the back.", "Không thở bình thường thì phải nằm ngửa và ép tim.", "rcuk-fa", "ifrc@154"),
    },
    {
      do: "ask-for-aed",
      when: ["coughing", "blocked"],
      is: "useless",
      because: say(
        "A defibrillator does not help while the heart is beating. Send somebody for it when the person goes limp.",
        "Tim còn đập thì máy sốc tim không giúp được. Khi người đó lả đi hãy nhờ lấy máy.",
        "rcuk-bls", "ours@the order of things",
      ),
    },
  ],

  welcome: [
    ...COMMON_WELCOME,
    {
      do: "look-in-mouth",
      when: ["blocked", "recovered", "arrest"],
      because: say("Look into the mouth and take out only what you can see.", "Nhìn trong miệng và chỉ lấy ra thứ nhìn thấy được.", "sja-choking", "ifrc@240"),
    },
    {
      do: "ask-for-aed",
      when: ["arrest"],
      because: say("Now a defibrillator can matter. Send somebody.", "Lúc này máy sốc tim có thể cần tới. Hãy nhờ người đi lấy.", "rcuk-bls", "sja-cpr"),
    },
    {
      do: "rescue-breath",
      when: ["arrest"],
      because: say(
        "The body has run out of oxygen, so breaths are worth a lot here if you can give them: thirty pushes, two breaths.",
        "Cơ thể đang cạn oxy, nên thổi ngạt rất có ích nếu bạn làm được: ép ba mươi lần, thổi hai hơi.",
        "ifrc@162", "rcuk-bls",
      ),
    },
    {
      do: "sit-up",
      when: ["recovered"],
      because: say("Let the person sit in the way that is most comfortable.", "Để người đó ngồi theo tư thế thoải mái nhất.", "ifrc@115"),
    },
  ],

  hard: [
    {
      from: "coughing",
      to: "blocked",
      happens: text("The cough gets thin, then there is no sound at all.", "Tiếng ho nhỏ dần, rồi im hẳn."),
      noticed: say("Silence is the alarm. The person cannot answer any more.", "Im lặng mới là báo động. Người đó không trả lời được nữa.", "ifrc@239", "rcuk-fa"),
      trap: say("People believe that quiet means better.", "Mọi người tưởng im là đã đỡ.", "ifrc@239", "ours@the misreading"),
      now: ["back-blow", "call-ambulance"],
    },
    {
      from: "blocked",
      to: "arrest",
      happens: text("The knees give way and the whole weight hangs in your arms.", "Hai chân khuỵu xuống, cả người đổ vào tay bạn."),
      noticed: say("No answer, no breath. The heart will not last long like this.", "Gọi không trả lời, không thở. Tim sẽ không cầm cự được lâu.", "rcuk-fa", "erc@58"),
      trap: say("Helpers go on with belly thrusts on a person who hangs in their arms.", "Người cứu vẫn cố ép bụng trong khi người kia đã lả trên tay.", "rcuk-fa", "ours@what we expect to see"),
      now: ["lay-down", "push-chest", "call-ambulance"],
    },
  ],

  doctor: { takes: ["back-blow", "belly-thrust", "chest-thrust", "push-chest", "rescue-breath", "look-in-mouth"], youKeep: ["call-ambulance", "push-chest", "ask-for-aed", "clear-people", "hand-over"], how: WITH_DOCTOR },
  handOver: {
    order: HAND_OVER_ORDER,
    example: [
      { line: "who", text: text("A woman of about forty.", "Một chị khoảng bốn mươi tuổi.") },
      { line: "what-happened", text: text("She choked on a piece of meat.", "Chị bị hóc miếng thịt.") },
      { line: "when", text: text("Three minutes ago.", "Cách đây ba phút.") },
      { line: "found", text: text("She could not speak or cough.", "Chị không nói, không ho được.") },
      { line: "done", text: text("Two rounds of five blows and five thrusts.", "Tụi em làm hai lượt, mỗi lượt vỗ lưng năm cái, ép bụng năm cái.") },
      { line: "changed", text: text("It came out. She breathes and speaks, but her belly hurts.", "Dị vật đã ra. Chị thở và nói được, nhưng còn đau bụng.") },
    ],
  },
  defibrillator: DEFIBRILLATOR,
  tell: ["place", "what-happened", "breathing", "awake", "age", "phone", "how-many"],

  model: {
    states: [{ t: 0, state: "coughing" }, { t: 14, state: "blocked" }, { t: 58, state: "recovered" }],
    deeds: [
      { t: 3, do: "ask-patient" },
      { t: 5, do: "comfort" },
      { t: 16, do: "ask-for-help" },
      { t: 19, do: "back-blow", times: 5, seconds: 8 },
      { t: 30, do: "belly-thrust", times: 5, seconds: 9 },
      { t: 41, do: "call-ambulance", facts: ["place", "what-happened", "breathing", "awake"] },
      { t: 46, do: "back-blow", times: 4, seconds: 7 },
      { t: 60, do: "comfort" },
    ],
  },
};
