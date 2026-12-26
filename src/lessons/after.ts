import type { SourceId } from "@/data/sources";
import type { AnswerCode, Finding, FindingId, NotMeasured, PracticeId, PracticeResult, QuestionCode, Reading, ReadingId, Way } from "@/practice/types";
import { agree } from "@/words/count";
import { said, text } from "./say";
import type { Said, Text } from "./types";

/**
 * What a practice tells the learner afterwards. One sentence for each thing that was looked at: it says
 * what was measured and, when something is not right yet, what to change. Nothing here claims more than
 * the camera or the phone has seen. `{n}` is the measured number, `{goal}` the number to reach.
 */

type Line = Text & { sources?: readonly SourceId[] };
/** `one` is for the number one, `none` for no number at all or for zero. */
type Lines = { good: Line; low?: Line; high?: Line; one?: Line; none?: Line; unsure: Line };

export interface Told {
  id: FindingId;
  /** good: praise. change: do this differently. unknown: it could not be seen. */
  mood: "good" | "change" | "unknown";
  text: Line;
}

const PUSHES: PracticeId[] = ["compressions", "child-compressions", "baby-compressions", "defibrillator-round"];

const COUNT: Record<"push" | "blow", Lines> = {
  push: {
    good: text("{n} pushes were counted. The real number can be a little higher.", "Đếm được {n} lần ép. Con số thật có thể cao hơn một chút."),
    unsure: text("Not one push was counted. Your face, your shoulders and your hands should all be in the picture, and then press straight down.", "Chưa đếm được lần ép nào. Phải thấy cả mặt, vai và bàn tay trong khung hình, rồi ép thẳng xuống."),
  },
  blow: {
    good: text("{n} blows, each one by itself.", "Đủ {n} cái vỗ, cái nào ra cái đó."),
    low: text("{n} of {goal} blows were counted. Take the hand all the way back before the next one.", "Đếm được {n} trên {goal} cái vỗ. Vung tay ra hết rồi mới vỗ cái kế."),
    one: text("Only one of {goal} blows was counted. Take the hand all the way back before the next one.", "Chỉ đếm được một trên {goal} cái vỗ. Vung tay ra hết rồi mới vỗ cái kế."),
    unsure: text("No blow was counted. Sit so that the whole arm can be seen, and hit the cushion.", "Chưa đếm được cái vỗ nào. Ngồi sao cho thấy cả cánh tay rồi vỗ vào cái gối."),
  },
};

const BABY_COUNT: Line = text("Not one push was counted. Bring the camera close, so that it sees your hands and the towel, and push with both thumbs.", "Chưa đếm được lần ép nào. Đưa camera lại gần cho thấy hai bàn tay và cái khăn, rồi ép bằng hai ngón cái.");
const PHONE_COUNT: Line = text("The phone felt no push. Lay it flat under the middle of the cushion and press right above it.", "Điện thoại chưa cảm nhận được lần ép nào. Đặt máy nằm phẳng dưới cái gối, ngay chính giữa, rồi ép ngay phía trên.");

const LINES: Record<Exclude<FindingId, "count" | "hands" | "sharp">, Lines> = {
  rate: {
    good: said("{n} pushes a minute. That is inside the range of 100 to 120.", "{n} lần mỗi phút. Vậy là nằm trong khoảng 100 tới 120.", "rcuk-bls"),
    low: said("{n} pushes a minute is too slow. Go faster, almost two a second.", "{n} lần mỗi phút là chậm quá. Ép nhanh hơn, gần hai lần mỗi giây.", "rcuk-bls"),
    high: said("{n} pushes a minute is too fast. Slow down, so that the chest has time to come up.", "{n} lần mỗi phút là nhanh quá. Chậm lại để ngực kịp nở lên.", "rcuk-bls"),
    unsure: text("The speed could not be measured. Push at least ten times in a row.", "Chưa đo được tốc độ. Hãy ép liên tục ít nhất mười lần."),
  },
  "in-rhythm": {
    good: text("You kept the right speed for {n} percent of the time.", "Bạn giữ đúng tốc độ được {n} phần trăm thời gian."),
    low: text("Only {n} percent of the pushes had the right speed. Count aloud to thirty and begin again, that keeps you steady.", "Chỉ có {n} phần trăm số lần ép đúng tốc độ. Đếm to tới ba mươi rồi đếm lại, vậy sẽ đều hơn."),
    unsure: text("It could not be seen how steady you were.", "Chưa thấy rõ bạn ép có đều hay không."),
  },
  "longest-pause": {
    good: said("Your longest pause was {n} seconds. The shorter, the better.", "Lần ngưng lâu nhất của bạn là {n} giây. Càng ngắn càng tốt.", "rcuk-bls"),
    none: text("You did not stop once.", "Bạn không ngưng lần nào."),
    high: said("Your hands rested for {n} seconds, and nothing here asks for a pause. Without breaths and without a machine the pushing never stops.", "Tay bạn nghỉ tới {n} giây, mà bài này không có lúc nào phải ngưng. Không thổi ngạt, không có máy sốc tim thì cứ ép liên tục.", "rcuk-bls", "rcuk-children"),
    unsure: text("The pauses could not be measured.", "Chưa đo được các lần ngưng."),
  },
  "straight-arms": {
    good: text("For most of the pushes your elbows were straight, so your weight could do the work.", "Hầu hết các lần ép khuỷu tay bạn đều thẳng, nên bạn ép được bằng sức nặng của người."),
    low: said("Your elbows were bent. Straighten them and bring your shoulders right above your hands.", "Khuỷu tay bạn bị cong. Duỗi thẳng khuỷu tay và đưa vai lên ngay phía trên bàn tay.", "rcuk-bls"),
    unsure: text("It could not be seen whether your arms were straight. That works only from the front, so look straight at the camera.", "Chưa thấy rõ tay bạn có thẳng hay không. Chỉ nhìn từ phía trước mới thấy được, nên hãy nhìn thẳng vào camera."),
  },
  swung: {
    good: text("{n} blows came with a real swing.", "{n} cái vỗ có vung tay đàng hoàng."),
    low: said("Only {n} blows had a real swing. A pat does nothing, so take the whole arm back and hit firmly.", "Chỉ có {n} cái là vung tay thật. Vỗ nhẹ không ăn thua, hãy vung cả cánh tay ra sau rồi vỗ mạnh.", "brc-choking"),
    one: said("Only one blow had a real swing. A pat does nothing, so take the whole arm back and hit firmly.", "Chỉ có một cái là vung tay thật. Vỗ nhẹ không ăn thua, hãy vung cả cánh tay ra sau rồi vỗ mạnh.", "brc-choking"),
    none: said("All of these were pats. Take the whole arm back and hit firmly.", "Mấy cái này đều là vỗ nhẹ. Hãy vung cả cánh tay ra sau rồi vỗ mạnh.", "brc-choking"),
    unsure: text("The swing could not be seen.", "Chưa thấy rõ bạn vung tay thế nào."),
  },

  "held-time": {
    good: said("Your hands stayed on the place for {n} seconds. With a real person you go on pressing until the crew takes over.", "Tay bạn ở đúng chỗ được {n} giây. Với người thật thì phải đè tới khi xe cấp cứu tới thay.", "brc-bleeding"),
    low: said("Your hands stayed there for {n} of {goal} seconds. Lean over your hands, then your weight presses and your arms tire later.", "Tay bạn ở đó được {n} trên {goal} giây. Chồm người lên trên tay, sức nặng sẽ đè giúp và tay lâu mỏi hơn.", "acs-bleeding"),
    unsure: text("Your hands could not be seen on the towel. Lay both of them on it, inside the mark.", "Chưa thấy tay bạn trên khăn. Đặt cả hai tay lên đó, ngay chỗ đánh dấu."),
  },
  lifted: {
    good: text("Your hands did not leave the place once.", "Tay bạn không rời chỗ đó lần nào."),
    high: said("Your hands left the place {n} times. A real wound may begin to bleed again each time.", "Tay bạn rời chỗ đó {n} lần. Vết thương thật thì mỗi lần như vậy máu có thể chảy lại.", "skds-parents", "icrc-first-aid"),
    one: said("Your hands left the place once. A real wound may begin to bleed again in such a moment.", "Tay bạn rời chỗ đó một lần. Vết thương thật thì ngay lúc đó máu có thể chảy lại.", "skds-parents", "icrc-first-aid"),
    unsure: text("It could not be seen whether your hands left the place.", "Chưa thấy rõ tay bạn có rời chỗ đó hay không."),
  },

  "pad-places": {
    good: said("Both pads are where they belong: below the right collarbone and on the left side below the armpit.", "Hai miếng dán nằm đúng chỗ: dưới xương đòn phải và bên sườn trái, dưới nách.", "rcuk-bls"),
    low: said("{n} of 2 pads were put down. One goes below the right collarbone, the other on the left side below the armpit.", "Mới dán {n} trên 2 miếng. Một miếng dưới xương đòn phải, miếng kia bên sườn trái, dưới nách.", "rcuk-bls"),
    one: said("Only one of the two pads was put down. One goes below the right collarbone, the other on the left side below the armpit.", "Mới dán một trong hai miếng. Một miếng dưới xương đòn phải, miếng kia bên sườn trái, dưới nách.", "rcuk-bls"),
    unsure: said("You put both pads down, but the camera did not see exactly where. Check it yourself: below the right collarbone, and on the left side below the armpit.", "Bạn đã dán đủ hai miếng, nhưng camera chưa thấy rõ dán ở đâu. Tự kiểm lại: dưới xương đòn phải, và bên sườn trái, dưới nách.", "rcuk-bls"),
  },
  "time-to-shock": {
    good: said("{n} seconds lay between your last push and the shock. If you are two, one goes on pushing while the other puts the pads on.", "Từ lần ép cuối tới lúc sốc là {n} giây. Nếu có hai người thì một người dán, người kia vẫn ép.", "rcuk-bls"),
    high: said("For {n} seconds before the shock nobody pushed. Lay both sheets ready, and put the second one down right after the first. If you are two, one goes on pushing in the meantime.", "Trước lúc sốc có {n} giây không ai ép tim. Để sẵn hai tờ giấy, dán xong tờ này là dán liền tờ kia. Có hai người thì trong lúc đó người kia vẫn ép.", "rcuk-bls"),
    unsure: text("There was no shock in this round.", "Vòng này chưa có cú sốc nào."),
  },
  "hands-off": {
    good: text("Your hands were away when the shock came.", "Lúc sốc điện tay bạn đã rời ra."),
    high: said("Your hands were still on the cushion when the shock was due. Lift them as soon as the machine looks at the heart, and keep them away until after the shock.", "Tới lúc sốc mà tay bạn vẫn còn trên gối. Máy bắt đầu phân tích nhịp tim là nhấc tay ra, tới khi sốc xong.", "rcuk-bls"),
    unsure: text("There was no shock in this round.", "Vòng này chưa có cú sốc nào."),
  },
  restart: {
    good: said("{n} seconds after the shock you were pushing again. The faster, the better.", "Sốc xong {n} giây là bạn ép lại. Càng nhanh càng tốt.", "rcuk-bls"),
    none: said("After the shock you did not push again. The hands go back at once, without waiting for a sign.", "Sốc xong bạn không ép lại. Phải đặt tay ép liền, không chờ coi có tỉnh hay không.", "rcuk-bls"),
    high: said("It took {n} seconds until you pushed again. After the shock the hands go back at once.", "Phải {n} giây sau bạn mới ép lại. Sốc xong là đặt tay ép liền.", "rcuk-bls"),
    unsure: text("There was no shock in this round.", "Vòng này chưa có cú sốc nào."),
  },
};

const HANDS = {
  one: said("You pushed with one hand. For a small child that is right, as long as the chest goes down by a third.", "Bạn ép bằng một tay. Với trẻ nhỏ vậy là đúng, miễn là ngực lún được một phần ba.", "rcuk-children"),
  two: said("You pushed with both hands. That is right for any child over one year.", "Bạn ép bằng hai tay. Với trẻ trên một tuổi vậy là đúng.", "rcuk-children"),
  hidden: text("It could not be seen whether one hand or two were at work.", "Chưa thấy rõ bạn ép bằng một tay hay hai tay."),
  held: text("Both hands were on the towel.", "Cả hai tay đều đặt trên khăn."),
  alone: said("One hand was on the towel and the other somewhere else. Press with both.", "Một tay đặt trên khăn, tay kia ở chỗ khác. Hãy đè bằng cả hai tay.", "acs-bleeding"),
  noHands: text("It could not be seen whether both hands were on the towel.", "Chưa thấy rõ cả hai tay bạn có đặt trên khăn hay không."),
};

const fill = (line: Line, finding: Pick<Finding, "value" | "goal" | "unit">): Line => {
  const value = finding.value;
  // A pause of under half a minute is told with one decimal, everything else as a whole number.
  const n = value === null ? "" : finding.unit === "share" ? `${Math.round(value * 100)}` : finding.unit === "seconds" && value < 30 ? `${Math.round(value * 10) / 10}` : `${Math.round(value)}`;
  const goal = `${finding.goal?.min ?? finding.goal?.max ?? ""}`;
  const put = (s: string, point: string) => s.replace("{n}", n.replace(".", point)).replace("{goal}", goal);
  return { ...line, en: agree(put(line.en, ".")), vi: put(line.vi, ",") };
};

/** One finding of a practice as a sentence. */
export function tell(finding: Finding, practice: PracticeId, way: Way = "camera"): Told {
  const { id, verdict, value } = finding;
  const mood = verdict === "good" ? "good" : verdict === "not-yet" ? "change" : "unknown";
  if (id === "hands") {
    if (practice === "wound-pressure") return { id, mood: value === 2 ? "good" : value === 1 ? "change" : "unknown", text: value === 2 ? HANDS.held : value === 1 ? HANDS.alone : HANDS.noHands };
    return { id, mood, text: value === null ? HANDS.hidden : value >= 2 ? HANDS.two : HANDS.one };
  }
  const lines: Lines = id === "count" ? COUNT[PUSHES.includes(practice) ? "push" : "blow"] : LINES[id as keyof typeof LINES];
  if (verdict === "unsure") {
    if (id === "count" && way === "phone") return { id, mood, text: PHONE_COUNT };
    if (id === "count" && practice === "baby-compressions") return { id, mood, text: BABY_COUNT };
    return { id, mood, text: fill(lines.unsure, finding) };
  }
  if (verdict === "good") return { id, mood, text: value === 0 && lines.none && id === "longest-pause" ? lines.none : fill(lines.good, finding) };
  if (value === null || value === 0) return { id, mood, text: lines.none ?? (value === 0 ? fill(lines.low ?? lines.high ?? lines.unsure, finding) : lines.unsure) };
  if (value === 1 && lines.one) return { id, mood, text: fill(lines.one, finding) };
  const above = finding.goal?.max !== undefined && value > finding.goal.max;
  return { id, mood, text: fill((above ? lines.high : lines.low) ?? lines.low ?? lines.high ?? lines.unsure, finding) };
}

/** What counts most in each practice: the first of these that is not right yet is the one thing to change. */
const FIRST: Record<PracticeId, FindingId[]> = {
  compressions: ["longest-pause", "rate", "in-rhythm", "straight-arms", "count"],
  "child-compressions": ["longest-pause", "rate", "in-rhythm", "straight-arms", "count"],
  "baby-compressions": ["longest-pause", "rate", "in-rhythm", "count"],
  "defibrillator-round": ["hands-off", "restart", "time-to-shock", "pad-places", "rate", "straight-arms", "count"],
  "wound-pressure": ["lifted", "held-time", "hands"],
  "back-blows": ["count", "swung"],
  // This one only leads: nothing is measured, and the learner answers a question.
  "abdominal-thrusts": [],
};

/** A rest up to so many seconds happens once. A wrong speed goes through every push, so it is told before it. Our own choice. */
const SHORT_REST = 5;

function order(result: PracticeResult): FindingId[] {
  const ids = FIRST[result.practice];
  const rest = result.findings.find((f) => f.id === "longest-pause")?.value ?? 0;
  if (ids[0] !== "longest-pause" || rest > SHORT_REST) return ids;
  return ["rate", ...ids.filter((id) => id !== "rate")];
}

/** When nothing has to be changed. Praise only for what was seen, and at once what nobody can see here. */
const WELL: Record<PracticeId, Text> = {
  compressions: text("The right speed, and no long pause. Nobody can see here how deep you pushed: on an adult it has to be 5 to 6 centimetres.", "Đúng tốc độ, không ngưng lâu lần nào. Ở đây không ai thấy được bạn ép sâu bao nhiêu: với người lớn phải lún 5 tới 6 cm."),
  "child-compressions": text("The right speed, and no long pause. Nobody can see here how deep you pushed: on a child it has to be a third of the chest, about 5 centimetres.", "Đúng tốc độ, không ngưng lâu lần nào. Ở đây không ai thấy được bạn ép sâu bao nhiêu: với trẻ em phải lún một phần ba bề dày ngực, khoảng 5 cm."),
  "baby-compressions": text("The right speed, and no long pause. Nobody can see here how deep you pushed: on a baby it has to be a third of the chest, about 4 centimetres.", "Đúng tốc độ, không ngưng lâu lần nào. Ở đây không ai thấy được bạn ép sâu bao nhiêu: với em bé phải lún một phần ba bề dày ngực, khoảng 4 cm."),
  "defibrillator-round": text("Pads down, hands away, shock, and back to the chest without losing time.", "Dán đủ, tránh ra, sốc, rồi ép lại liền, không để mất thời gian."),
  "wound-pressure": text("Both hands stayed on the place for the whole time.", "Cả hai tay ở đúng chỗ suốt thời gian đó."),
  "back-blows": text("Five separate blows with a real swing.", "Đủ năm cái, cái nào cũng vung tay thật."),
  "abdominal-thrusts": text("You have been through all five pulls.", "Bạn đã làm đủ năm lần giật."),
};

/** After a practice that only gave the signal. */
const LED = text("The site has only given you the signal. It has not watched, so nobody but you can say how it went.", "Trang web chỉ báo cho bạn lúc nào làm, chứ không nhìn. Vì vậy chỉ mình bạn biết đã làm được hay chưa.");

const LEAN = said("Kneel close and lean over your straight arms. Then your weight presses, and the bleeding has a chance to stop.", "Quỳ sát vào, duỗi thẳng tay rồi chồm người lên trên. Như vậy sức nặng của người đè giúp, máu mới cầm được.", "acs-bleeding");
const PULL = said("Do not squeeze slowly. Pull inwards and upwards in one fast movement, then let go, and once more.", "Đừng siết từ từ. Hãy giật một cái thật nhanh vào trong và lên trên, thả ra, rồi làm lại.", "rcuk-children", "sja-choking");
const SWING = said("Take the whole arm back and hit the middle with the heel of your hand. A pat does nothing.", "Vung cả cánh tay ra sau rồi dùng gót bàn tay vỗ vào giữa. Vỗ nhẹ không ăn thua.", "brc-choking");
/** What the learner hears after answering what nothing here could see. */
const ANSWERS: Record<QuestionCode, Record<AnswerCode, Line>> = {
  "pulled-up": {
    yes: said("Then that was right. Short and sharp is what drives the thing out.", "Vậy là đúng. Giật ngắn và dứt khoát thì vật đó mới văng ra được.", "rcuk-children", "sja-choking"),
    partly: PULL,
    no: PULL,
  },
  "swung-through": {
    yes: said("Then that was right. The force of the blow comes from the swing.", "Vậy là đúng. Lực của cái vỗ nằm ở chỗ vung tay.", "brc-choking"),
    partly: SWING,
    no: SWING,
  },
  leaned: {
    yes: said("Then that was right. Hard and steady pressure is what stops the blood.", "Vậy là đúng. Đè mạnh và liên tục thì máu mới cầm.", "acs-bleeding"),
    partly: LEAN,
    no: LEAN,
  },
};
export const answered = (question: QuestionCode, answer: AnswerCode): { mood: "good" | "change"; text: Line } => ({ mood: answer === "yes" ? "good" : "change", text: ANSWERS[question][answer] });

const NOTHING_SEEN = text("Not enough could be seen this time to say how it went. Check the light and the place of the camera, and try again.", "Lần này chưa thấy đủ rõ để nói bạn làm tốt hay chưa. Coi lại ánh sáng và chỗ đặt camera rồi thử lại.");
const NOTHING_FELT = text("Not enough could be felt this time to say how it went. Lay the phone flat under the middle of the cushion and try again.", "Lần này chưa cảm nhận đủ rõ để nói bạn làm tốt hay chưa. Đặt điện thoại nằm phẳng dưới cái gối, ngay chính giữa, rồi thử lại.");

export interface After {
  /** The one sentence that stands first: the one thing to change, or praise. */
  first: Told | { id: null; mood: "good" | "unknown"; text: Line };
  /** Everything that was looked at, in the order of the practice. */
  all: Told[];
  /** Said when the picture was lost for a good part of the time. */
  guess: Text | null;
  /** What the practice cannot know, and what to remember about it. */
  notMeasured: { id: NotMeasured; text: Line }[];
}

/** The share in the right rhythm says more when it is known in which direction the others went. */
const UNEVEN = {
  slow: text("Only {n} percent of the pushes had the right speed, and most of the others were too slow. Count aloud, and speed up when you get tired.", "Chỉ có {n} phần trăm số lần ép đúng tốc độ, còn lại phần lớn là chậm quá. Đếm to, và lúc thấy mệt thì ráng nhanh lên."),
  fast: text("Only {n} percent of the pushes had the right speed, and most of the others were too fast. Count aloud and stay with the count.", "Chỉ có {n} phần trăm số lần ép đúng tốc độ, còn lại phần lớn là nhanh quá. Đếm to và ép theo nhịp đếm."),
};

/** Fewer pushes than this say nothing about the speed. */
const FEW = 10;
/** One round of pushes. Whoever ends before it has not done the whole. */
const ROUND = 30;
/** When somebody has ended early: that is neither praised nor corrected, it is only said. */
const ENDED = {
  few: text("You ended after {n} pushes. That is too early to say how it went.", "Bạn ngưng sau {n} lần ép. Vậy là sớm quá, chưa nói được bạn làm tốt hay chưa."),
  middle: text("You ended after {n} pushes, before the first round of thirty was full. What was right until then stands below.", "Bạn ngưng sau {n} lần ép, chưa đủ vòng ba mươi lần đầu tiên. Những gì đúng cho tới lúc đó nằm ở dưới."),
  round: said("This round ended before the shock. A whole one goes on: both pads, hands away, shock, and push again at once.", "Vòng này ngưng trước khi sốc. Trọn một vòng là: dán đủ hai miếng, tránh ra, sốc, rồi ép lại liền.", "rcuk-bls"),
};
/** All blows are there, and not every one had a swing. */
const NOT_ALL: Lines = {
  good: said("{n} blows had a real swing, the others were only pats. Take the whole arm back each time.", "{n} cái có vung tay thật, mấy cái còn lại chỉ là vỗ nhẹ. Cái nào cũng phải vung cả cánh tay ra sau.", "brc-choking"),
  one: said("{n} blows had a real swing, and one was only a pat. Take the whole arm back each time.", "{n} cái có vung tay thật, còn một cái chỉ là vỗ nhẹ. Cái nào cũng phải vung cả cánh tay ra sau.", "brc-choking"),
  unsure: text("The swing could not be seen.", "Chưa thấy rõ bạn vung tay thế nào."),
};
/** With a gap in between the seconds are a sum, and nobody may read them as one long hold. */
const IN_ALL = text("In all your hands were on the place for {n} seconds.", "Cộng lại thì tay bạn ở đúng chỗ được {n} giây.");

/**
 * The sentences about one run. The same thing is never praised and corrected at once, and what was never
 * reached is neither: it is left out, or it is said once that the run ended before it.
 */
function sentences(result: PracticeResult): Told[] {
  const { practice } = result;
  const of = (id: FindingId) => result.findings.find((f) => f.id === id);
  const value = (id: FindingId) => of(id)?.value ?? 0;
  const bad = (id: FindingId) => of(id)?.verdict === "not-yet";
  const off = { slow: result.reps.filter((r) => r.quality === "too-slow").length, fast: result.reps.filter((r) => r.quality === "too-fast").length };
  const pushes = PUSHES.includes(practice);
  const few = pushes && of("count") !== undefined && value("count") < FEW;
  const noShock = practice === "defibrillator-round" && of("time-to-shock")?.value == null;

  const one = (f: Finding): Told | null => {
    const same = tell(f, practice, result.way);
    switch (f.id) {
      case "count":
        return pushes && value("count") > 0 && value("count") < FEW ? { id: f.id, mood: "unknown", text: fill(ENDED.few, f) } : same;
      case "rate":
        return few || (f.verdict === "good" && bad("in-rhythm")) ? null : same;
      case "in-rhythm":
        // A wrong speed is named once, with its number.
        if (few || bad("rate")) return null;
        return bad(f.id) && off.slow !== off.fast ? { id: f.id, mood: "change", text: fill(off.slow > off.fast ? UNEVEN.slow : UNEVEN.fast, f) } : same;
      case "longest-pause":
      case "straight-arms":
        return few ? null : same;
      case "hands":
        return few || (practice === "wound-pressure" && f.value === null && of("held-time")?.verdict === "unsure") ? null : same;
      case "swung": {
        const blows = value("count");
        // Nothing was counted, or every one that was counted had its swing: then the number is what is missing.
        if (!blows || (bad(f.id) && f.value === blows)) return null;
        const pats = blows - (f.value ?? 0);
        return f.verdict === "good" && pats > 0 ? { id: f.id, mood: "change", text: fill(pats === 1 ? NOT_ALL.one! : NOT_ALL.good, f) } : same;
      }
      case "held-time":
        return f.verdict === "good" && bad("lifted") ? { ...same, text: fill(IN_ALL, f) } : same;
      case "lifted":
        return f.verdict === "unsure" || (f.verdict === "good" && bad("held-time")) ? null : same;
      case "pad-places":
        return noShock && !f.value ? null : same;
      case "time-to-shock":
        return noShock ? { id: f.id, mood: "unknown", text: ENDED.round } : same;
      case "hands-off":
      case "restart":
        return noShock ? null : same;
      default:
        return same;
    }
  };
  return result.findings.flatMap((f) => one(f) ?? []);
}

export function after(result: PracticeResult): After {
  const all = sentences(result);
  const looked = order(result).flatMap((id) => all.find((t) => t.id === id) ?? []);
  const change = looked.find((t) => t.mood === "change");
  const count = result.findings.find((f) => f.id === "count");
  const pushes = PUSHES.includes(result.practice) && count?.value ? count.value : null;
  const round = all.find((t) => t.id === "time-to-shock" && t.mood === "unknown");
  const ended =
    round ??
    (pushes !== null && pushes < ROUND ? { id: "count" as const, mood: "unknown" as const, text: pushes < FEW ? fill(ENDED.few, count!) : fill(ENDED.middle, count!) } : undefined);
  // Praise for the whole only when everything was seen and good. Otherwise praise what was seen.
  const praise = looked.length > 0 && looked.every((t) => t.mood === "good") ? { id: null, mood: "good" as const, text: WELL[result.practice] } : looked.find((t) => t.mood === "good");
  const known = praise !== undefined;
  const seen = Math.round(result.seen * 100);
  return {
    first: change ?? (pushes === null && !known ? undefined : ended) ?? praise ?? { id: null, mood: "unknown", text: result.way === "led" ? LED : result.way === "phone" ? NOTHING_FELT : NOTHING_SEEN },
    all,
    guess:
      (known || change) && result.seen < 0.7
        ? text(`You were in the picture for only ${seen} percent of the time, so take these numbers as a guess.`, `Bạn chỉ nằm trong khung hình ${seen} phần trăm thời gian, nên mấy con số này chỉ là ước chừng.`)
        : null,
    notMeasured: result.notMeasured.map((id) => ({ id, text: notMeasured(id, result.practice) })),
  };
}

/** What cannot be measured, with what to remember for a real person. */
export function notMeasured(id: NotMeasured, practice: PracticeId): Said | Text {
  if (id === "depth")
    return practice === "baby-compressions"
      ? said("How deep you pushed is not known. On a baby it is a third of the chest, about four centimetres.", "Bạn ép sâu bao nhiêu thì không biết được. Với em bé là một phần ba bề dày ngực, khoảng 4 cm.", "rcuk-children", "sja-baby-cpr")
      : practice === "child-compressions"
        ? said("How deep you pushed is not known. On a child it is a third of the chest, about five centimetres.", "Bạn ép sâu bao nhiêu thì không biết được. Với trẻ em là một phần ba bề dày ngực, khoảng 5 cm.", "rcuk-children", "sja-child-cpr")
        : said("How deep you pushed is not known. On an adult it has to be five to six centimetres.", "Bạn ép sâu bao nhiêu thì không biết được. Với người lớn phải sâu 5 tới 6 cm.", "rcuk-bls");
  if (id === "breaths" && practice === "child-compressions") return BREATHS.child;
  if (id === "breaths" && practice === "baby-compressions") return BREATHS.baby;
  if (id === "hand-part" && practice === "baby-compressions") return THUMBS;
  return BLIND[id];
}

/** Children get breaths before the first push, so the sentence for adults would be wrong here. */
const BREATHS = {
  child: said("Breaths are not part of this practice. A real child gets five breaths before the first push, and then two after every thirty pushes.", "Bài tập này không có thổi ngạt. Với trẻ thật thì thổi năm hơi trước lần ép đầu tiên, rồi cứ ba mươi lần ép thì thổi hai hơi.", "rcuk-children", "sja-child-cpr"),
  baby: said("Breaths are not part of this practice. A real baby gets five small breaths before the first push, and then two after every thirty pushes.", "Bài tập này không có thổi ngạt. Với em bé thật thì thổi nhẹ năm hơi trước lần ép đầu tiên, rồi cứ ba mươi lần ép thì thổi hai hơi.", "rcuk-children", "sja-baby-cpr"),
};

const THUMBS = said("Whether you pushed with your thumbs is not known. It should be both thumbs, side by side.", "Bạn có ép bằng ngón cái hay không thì không biết được. Đúng ra phải là hai ngón cái, đặt sát nhau.", "rcuk-children");

const BLIND: Record<Exclude<NotMeasured, "depth">, Said | Text> = {
  force: text("How hard you pressed is not known. A cushion gives way more easily than a person.", "Bạn dùng lực mạnh bao nhiêu thì không biết được. Gối lún dễ hơn người thật."),
  release: said("Whether you let go completely is not known. After each push the chest has to come all the way up.", "Bạn có thả lên hết hay không thì không biết được. Sau mỗi lần ép, ngực phải nở lên hết.", "rcuk-bls"),
  "place-on-chest": said("The place is not checked on a cushion. On a person it is the lower half of the breastbone.", "Trên gối thì không kiểm được chỗ đặt tay. Trên người thật là nửa dưới xương ức.", "rcuk-bls"),
  breaths: said("Breaths are not part of this practice. If you have learned them: two after every thirty pushes.", "Bài tập này không có thổi ngạt. Nếu bạn đã học: cứ ba mươi lần ép thì thổi hai hơi.", "rcuk-bls"),
  "place-on-back": said("The place is not checked on a cushion. On a person it is between the shoulder blades.", "Trên gối thì không kiểm được chỗ vỗ. Trên người thật là giữa hai bả vai.", "rcuk-first-aid", "sja-choking"),
  "place-on-belly": said("The place is not checked on a cushion. On a person it is between the belly button and the breastbone. On a pregnant woman, or somebody you cannot reach around, it is the middle of the breastbone.", "Trên gối thì không kiểm được chỗ ép. Trên người thật là giữa rốn và xương ức. Với phụ nữ mang thai, hoặc người to quá ôm không hết, thì ở giữa xương ức.", "sja-choking", "medline-choking", "korea-bls"),
  arms: said("The phone cannot see your arms. Keep them straight, with the shoulders above the hands.", "Điện thoại không thấy được tay bạn. Giữ hai tay thẳng, vai ngay phía trên bàn tay.", "rcuk-bls"),
  "hand-part": said("Which part of the hand hit first is not known. It should be the heel.", "Phần nào của bàn tay chạm trước thì không biết được. Đúng ra phải là gót bàn tay.", "sja-choking"),
  bleeding: said("Whether a real wound would have stopped bleeding is not known. If it goes on in spite of your pressure on an arm or a leg, a tourniquet comes next.", "Vết thương thật có cầm máu hay không thì không biết được. Nếu tay hoặc chân vẫn tuôn máu dù bạn đã đè, bước kế tiếp là ga rô.", "rcuk-first-aid"),
  "real-person": text("A real person feels different from a cushion. In a course you can try it on a doll with a trainer.", "Người thật khác với cái gối. Ở lớp học, bạn được tập trên hình nộm có người hướng dẫn."),
};

/** The live numbers while the hands are at work, for a line on the screen or for a voice. */
const NOW: Record<ReadingId, { below: Text; inside: Text; above: Text; unknown: Text }> = {
  count: { below: text("Go on.", "Làm tiếp đi."), inside: text("Go on.", "Làm tiếp đi."), above: text("That is enough.", "Đủ rồi."), unknown: text("Not counted yet.", "Chưa đếm được.") },
  rate: { below: text("Too slow. Faster.", "Chậm quá. Nhanh lên."), inside: text("That is the right speed.", "Đúng tốc độ rồi."), above: text("Too fast. A little slower.", "Nhanh quá. Chậm lại chút."), unknown: text("Keep pushing.", "Cứ ép tiếp.") },
  pause: { below: text("Go on.", "Ép tiếp đi."), inside: text("Your hands have stopped. Go on.", "Tay bạn đang ngưng. Ép tiếp đi."), above: text("That is too long. Push again now.", "Ngưng lâu quá rồi. Ép lại liền."), unknown: text("No pause.", "Không ngưng.") },
  arms: { below: text("Straighten your elbows.", "Giữ thẳng khuỷu tay."), inside: text("Your arms are straight.", "Hai tay thẳng rồi."), above: text("Your arms are straight.", "Hai tay thẳng rồi."), unknown: text("Look straight at the camera.", "Nhìn thẳng vào camera.") },
  swing: { below: text("That was a pat. Swing back further.", "Vỗ nhẹ quá. Vung tay ra xa hơn."), inside: text("That was a real blow.", "Cú này được."), above: text("That was a real blow.", "Cú này được."), unknown: text("Hit when you are ready.", "Sẵn sàng thì vỗ.") },
  held: { below: text("Hold it.", "Giữ nguyên."), inside: text("Long enough for today.", "Hôm nay vậy là đủ."), above: text("Long enough for today.", "Hôm nay vậy là đủ."), unknown: text("Put both hands on the towel.", "Đặt hai tay lên khăn.") },
  left: { below: text("Hold it.", "Giữ nguyên."), inside: text("Hold it.", "Giữ nguyên."), above: text("Hold it.", "Giữ nguyên."), unknown: text("Not begun yet.", "Chưa bắt đầu.") },
  turn: { below: text("Now.", "Làm đi."), inside: text("Now.", "Làm đi."), above: text("Now.", "Làm đi."), unknown: text("Get ready.", "Chuẩn bị.") },
};

export const live = (reading: Reading): Text => NOW[reading.id][reading.stands];

/** For the tests: every sentence of this file. */
export const EVERY = { UNEVEN, COUNT, BABY_COUNT, PHONE_COUNT, LINES, HANDS, WELL, ENDED, NOT_ALL, IN_ALL, THUMBS, LED, ANSWERS, NOTHING_SEEN, NOTHING_FELT, BLIND, BREATHS, NOW };
