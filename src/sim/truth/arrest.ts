import { say, text } from "@/learn/schema";
import { COMMON_VERDICTS, COMMON_WELCOME, DEFIBRILLATOR, DOWN_RULES, HAND_OVER_ORDER, WITH_DOCTOR, callDuty, handOverDuty, safeDuty } from "./common";
import type { Truth } from "./schema";

export const arrest: Truth = {
  id: "arrest",
  skill: "chest-compressions",
  about: say(
    "Somebody lies still and does not breathe normally. Pushing on the chest starts within a minute and does not stop.",
    "Có người nằm im và không thở bình thường. Phải ép tim trong vòng một phút và không ngừng lại.",
    "rcuk-bls", "ifrc@159", "ours@one minute is our yardstick for as soon as possible",
  ),
  rules: [...DOWN_RULES, { state: "recovered", consciousness: ["awake", "confused", "drowsy"], normalBreathing: true }],

  duties: [
    safeDuty(["arrest"]),
    {
      id: "respond",
      when: ["arrest"],
      do: ["respond"],
      within: { from: "state", good: 10, late: 25, basis: "ours" },
      weight: 2,
      missing: say(
        "Tap both shoulders and ask loudly: Are you all right? No answer means: act.",
        "Vỗ hai vai và hỏi to: Anh ơi, anh có sao không? Không trả lời là phải làm ngay.",
        "rcuk-bls", "sja-cpr", "ifrc@161",
      ),
    },
    callDuty(["arrest"], 45, 90),
    {
      id: "airway",
      when: ["arrest"],
      do: ["open-airway"],
      weight: 2,
      missing: say(
        "Tilt the head back and lift the chin before you check the breath. The tongue can block the way.",
        "Ngửa đầu, nâng cằm trước khi kiểm tra hơi thở. Lưỡi có thể tụt xuống bít đường thở.",
        "sja-cpr", "ifrc@161", "brc-cpr",
      ),
    },
    {
      id: "breath",
      when: ["arrest"],
      do: ["check-breathing"],
      within: { from: "state", good: 30, late: 60, basis: "ours" },
      dose: { seconds: [2, 10] },
      weight: 2,
      missing: say(
        "Look, listen and feel for normal breathing, ten seconds at most. Gasping is not breathing.",
        "Nhìn, nghe và cảm nhận hơi thở, tối đa mười giây. Thở ngáp không phải là thở.",
        "ifrc@161", "sja-cpr", "rcuk-bls",
      ),
      badly: say(
        "Ten seconds are enough. If you are not sure after that, start pushing.",
        "Mười giây là đủ. Sau đó vẫn không chắc thì cứ ép tim.",
        "ifrc@161", "rcuk-bls",
      ),
    },
    {
      id: "push",
      when: ["arrest"],
      do: ["push-chest"],
      within: { from: "state", good: 60, late: 90, basis: "ours" },
      dose: { perMinute: [100, 120], depthCm: [5, 6], pauseUnder: 10 },
      weight: 3,
      missing: say(
        "Nobody pushed on the chest. No answer and no normal breathing means: push hard and fast in the middle of the chest.",
        "Không ai ép tim. Gọi không trả lời và không thở bình thường thì phải ép mạnh, ép nhanh ở giữa ngực.",
        "rcuk-bls", "ifrc@159", "ifrc@162",
      ),
      badly: say(
        "Push at least five and at most six centimetres deep, 100 to 120 times a minute, and let the chest come all the way up.",
        "Ép sâu ít nhất năm và tối đa sáu xăng-ti-mét, 100 đến 120 lần mỗi phút, và để ngực nở lên hết sau mỗi lần.",
        "rcuk-bls", "erc@24", "ifrc@160",
      ),
    },
    {
      id: "swap",
      when: ["arrest"],
      around: { alone: false },
      do: ["ask-for-help"],
      within: { from: { duty: "push" }, good: 120, late: 200, basis: "guideline" },
      weight: 1,
      missing: say(
        "Take turns every two minutes if somebody can help. Tired arms push too weakly.",
        "Có người giúp thì cứ hai phút đổi người một lần. Tay mỏi thì ép không đủ sâu.",
        "ifrc@160", "ifrc@162",
      ),
    },
    {
      id: "ask-aed",
      when: ["arrest"],
      do: ["ask-for-aed"],
      within: { from: "state", good: 90, late: 180, basis: "ours" },
      weight: 2,
      missing: say(
        "Ask for a defibrillator. Every minute without a shock costs about ten percent of the chance to survive.",
        "Hãy hỏi máy sốc tim. Cứ mỗi phút chậm sốc điện, cơ hội sống giảm khoảng mười phần trăm.",
        "erc@24", "sja-cpr",
      ),
    },
    {
      id: "aed-on",
      when: ["arrest"],
      around: { aed: ["here"] },
      do: ["aed-on"],
      within: { from: "around", good: 10, late: 25, basis: "ours" },
      weight: 3,
      missing: say(
        "The defibrillator stood there and nobody switched it on. Anyone may use it, it tells you every step.",
        "Có máy sốc tim ngay đó mà không ai bật lên. Ai cũng được dùng, máy sẽ hướng dẫn từng bước.",
        "rcuk-bls", "sja-aed",
      ),
      badly: DEFIBRILLATOR.atHand,
    },
    {
      id: "aed-pads",
      when: ["arrest"],
      around: { aed: ["on"] },
      do: ["aed-pads"],
      after: ["aed-on"],
      within: { from: { duty: "aed-on" }, good: 30, late: 60, basis: "ours" },
      weight: 3,
      missing: say(
        "The pads belong on bare, dry skin: one below the right collarbone, one on the left side below the armpit.",
        "Dán hai miếng điện cực lên da trần, khô: một miếng dưới xương đòn phải, một miếng bên sườn trái, dưới nách.",
        "erc@25", "sja-aed", "rcuk-bls",
      ),
    },
    {
      id: "aed-clear",
      when: ["arrest"],
      around: { aed: ["analysing", "shock-advised", "charging"] },
      do: ["aed-clear"],
      after: ["aed-pads"],
      within: { from: "around", good: 5, late: 12, basis: "ours" },
      weight: 3,
      missing: say(
        "Nobody may touch the person while the machine checks the heart or gives a shock. Say it aloud: Stand clear!",
        "Khi máy đang phân tích hoặc sốc điện, không ai được chạm vào người bệnh. Hãy hô to: Tránh ra!",
        "rcuk-bls", "sja-aed",
      ),
    },
    {
      id: "aed-shock",
      when: ["arrest"],
      around: { aed: ["shock-advised"] },
      do: ["aed-shock"],
      after: ["aed-clear"],
      within: { from: "around", good: 6, late: 15, basis: "ours" },
      weight: 3,
      missing: say(
        "The machine asked for a shock and nobody pressed the button. It only asks when a shock can help.",
        "Máy yêu cầu sốc điện mà không ai bấm nút. Máy chỉ yêu cầu khi sốc điện có ích.",
        "rcuk-bls", "erc@25", "sja-aed",
      ),
    },
    {
      id: "push-again",
      when: ["arrest"],
      around: { aed: ["pads", "no-shock"] },
      do: ["push-chest"],
      after: ["aed-pads"],
      within: { from: "around", good: 5, late: 10, basis: "ours" },
      weight: 3,
      missing: say(
        "Put your hands back on the chest right after the shock, or when the machine says no shock. The pads stay on.",
        "Ngay sau khi sốc, hoặc khi máy báo không cần sốc, đặt tay ép tim lại liền. Để nguyên miếng dán.",
        "rcuk-bls", "erc@26", "ifrc@160",
      ),
    },
    handOverDuty(["arrest", "recovered", "out-breathing"]),
    {
      id: "side-after",
      when: ["out-breathing"],
      do: ["roll-side"],
      within: { from: "state", good: 30, late: 60, basis: "ours" },
      weight: 2,
      missing: say(
        "When normal breathing is back but the person does not answer, roll them onto the side, leave the pads on and watch the breath.",
        "Khi đã thở lại bình thường mà chưa tỉnh, đặt người bệnh nằm nghiêng, để nguyên miếng dán và theo dõi hơi thở.",
        "sja-aed", "rcuk-fa",
      ),
    },
  ],

  verdicts: [
    ...COMMON_VERDICTS,
    {
      do: "roll-side",
      when: ["arrest"],
      is: "harmful",
      because: say(
        "Gasping looks like breathing, but it is not. On the side the brain gets no blood. Keep the person flat and push.",
        "Thở ngáp nhìn giống như thở nhưng không phải. Nằm nghiêng thì não không có máu. Hãy để nằm ngửa và ép tim.",
        "rcuk-fa", "erc@54", "ifrc@154",
      ),
    },
    {
      do: "sit-up",
      when: ["arrest"],
      is: "harmful",
      because: say("Lay the person flat on the back. You can only push on the chest that way.", "Đặt người bệnh nằm ngửa trên mặt phẳng. Có vậy mới ép tim được.", "erc@54", "ifrc@161"),
    },
    {
      do: "raise-legs",
      when: ["arrest"],
      is: "useless",
      because: say("Raising the legs does not start a heart. Push on the chest.", "Kê cao chân không làm tim đập lại. Hãy ép tim.", "ifrc@159", "ours@follows from what the guideline asks for"),
    },
    {
      do: "keep-warm",
      when: ["arrest"],
      is: "useless",
      because: say("A blanket can wait. The chest cannot.", "Đắp chăn để sau. Ép tim thì không thể chờ.", "rcuk-bls", "ours@the order"),
    },
    {
      do: "face-test",
      when: ["arrest"],
      is: "useless",
      because: say("Somebody who does not answer cannot smile for you. Check the breath.", "Người không trả lời thì không thể cười cho bạn xem. Hãy kiểm tra hơi thở.", "ifrc@161", "ours@the wording"),
    },
    {
      do: "push-chest",
      when: ["recovered"],
      is: "harmful",
      because: say(
        "Stop pushing when the person moves, speaks or breathes normally again.",
        "Khi người bệnh cử động, nói được hoặc thở lại bình thường thì ngừng ép.",
        "rcuk-fa", "ifrc@162",
      ),
    },
    {
      do: "push-chest",
      when: ["out-breathing"],
      is: "useless",
      because: say(
        "This person breathes normally. Roll them onto the side and keep watching. If you were not sure, it was still right to begin.",
        "Người này vẫn thở bình thường. Hãy đặt nằm nghiêng và theo dõi. Nếu lúc đó bạn không chắc thì bắt đầu ép vẫn là đúng.",
        "rcuk-bls", "rcuk-fa",
      ),
    },
  ],

  welcome: [
    ...COMMON_WELCOME,
    {
      do: "rescue-breath",
      when: ["arrest"],
      because: say(
        "If you have learned it and are willing: thirty pushes, then two breaths of one second each. If not, keep pushing without a break.",
        "Nếu bạn đã học và sẵn sàng: ép ba mươi lần rồi thổi ngạt hai hơi, mỗi hơi một giây. Nếu không, cứ ép liên tục.",
        "rcuk-bls", "ifrc@160", "erc@24",
      ),
    },
    {
      do: "lay-down",
      when: ["arrest"],
      because: say("Flat on the back, on firm ground.", "Nằm ngửa, trên nền cứng.", "erc@24", "ifrc@160"),
    },
    {
      do: "look-in-mouth",
      when: ["arrest"],
      because: say("If breaths do not go in, look into the mouth for something that blocks.", "Nếu thổi không vào, hãy nhìn trong miệng xem có gì chặn không.", "erc@24", "rcuk-bls"),
    },
  ],

  hard: [
    {
      from: "arrest",
      to: "out-breathing",
      happens: text("After a shock the chest begins to rise and fall by itself.", "Sau cú sốc, lồng ngực bắt đầu tự phập phồng."),
      noticed: say(
        "The person coughs, moves or breathes evenly. Stop and check the breath.",
        "Người bệnh ho, cử động hoặc thở đều. Hãy ngừng lại và kiểm tra hơi thở.",
        "ifrc@162", "sja-aed",
      ),
      trap: say(
        "People cheer and walk away. The heart can stop again, so stay and leave the pads on.",
        "Mọi người mừng rỡ rồi bỏ đi. Tim có thể ngừng lại lần nữa, nên hãy ở lại và để nguyên miếng dán.",
        "sja-aed",
      ),
      now: ["check-breathing", "roll-side"],
    },
    {
      from: "out-breathing",
      to: "arrest",
      happens: text("The breath gets slower. Then there is only a snore every now and then.", "Hơi thở chậm dần, rồi chỉ còn thỉnh thoảng ngáy lên một tiếng."),
      noticed: say(
        "Slow, noisy, single breaths are gasps. Treat them as no breathing.",
        "Những hơi thở chậm, to, rời rạc là thở ngáp. Hãy coi như không thở.",
        "rcuk-bls", "ifrc@161",
      ),
      trap: say(
        "Somebody says: He is only snoring. Gasping passes for breathing, and the person ends up on the side without help.",
        "Có người nói: Ổng ngáy thôi mà. Thở ngáp bị tưởng là còn thở, rồi người bệnh bị đặt nằm nghiêng mà không ai cứu.",
        "rcuk-fa", "ifrc@154", "rcuk-bls",
      ),
      now: ["push-chest"],
    },
  ],

  doctor: { takes: ["push-chest", "rescue-breath", "aed-on", "aed-pads", "aed-shock", "open-airway", "check-breathing"], youKeep: ["push-chest", "ask-for-aed", "clear-people", "hand-over"], how: WITH_DOCTOR },
  handOver: {
    order: HAND_OVER_ORDER,
    example: [
      { line: "who", text: text("A man of about sixty, I don't know him.", "Một chú khoảng sáu mươi tuổi, em không quen.") },
      { line: "what-happened", text: text("He grabbed his chest and fell.", "Chú ôm ngực rồi ngã xuống.") },
      { line: "when", text: text("That was six minutes ago.", "Cách đây sáu phút.") },
      { line: "found", text: text("No answer, only gasps.", "Gọi không trả lời, chỉ thở ngáp.") },
      { line: "done", text: text("We pushed on his chest from the first minute. One shock, four minutes ago.", "Tụi em ép tim từ phút đầu tiên. Sốc điện một lần, cách đây bốn phút.") },
      { line: "changed", text: text("He has not breathed by himself since then.", "Từ đó tới giờ chú chưa tự thở lại.") },
    ],
  },
  defibrillator: DEFIBRILLATOR,
  tell: ["place", "breathing", "awake", "what-happened", "age", "phone", "how-many"],

  model: {
    states: [{ t: 0, state: "arrest" }],
    deeds: [
      { t: 4, do: "respond" },
      { t: 12, do: "call-ambulance", facts: ["place", "awake", "breathing", "what-happened", "phone"] },
      { t: 18, do: "open-airway" },
      { t: 20, do: "check-breathing", seconds: 8 },
      { t: 30, do: "ask-for-aed" },
      { t: 33, do: "push-chest", times: 200, seconds: 110 },
    ],
  },
};
