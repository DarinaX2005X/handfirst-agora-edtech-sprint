import type { ActId, EmergencyId, Text } from "@/shared/types";
import { say, text, type Said, type SkillId } from "../schema";
import { ADVICE_IDS, type AdviceId } from "./ids";

// What frightened people around really say, and what is true. Every entry rests on a page
// that names this very thing as wrong. In the simulator the bystanders speak these lines.

export type Heard = "everywhere" | "vietnam" | "asia" | "europe" | "south-asia";

export interface WrongAdvice {
  readonly skill: SkillId;
  readonly emergency?: EmergencyId;
  /** The way different people say it. Never more than one breath long. */
  readonly says: readonly [Text, ...Text[]];
  readonly heard: readonly [Heard, ...Heard[]];
  /** The act it pushes the player towards, if there is one. */
  readonly wants?: ActId;
  /** What is true, from a source that calls the advice wrong. */
  readonly truth: Said;
  /** A kind answer that keeps the hands working. */
  readonly reply: Text;
}

export const WRONG_ADVICE: Readonly<Record<AdviceId, WrongAdvice>> = {
  "water-washes-it-down": {
    skill: "choking-adult",
    emergency: "choking",
    says: [
      text("Give her some water, it will wash it down!", "Cho uống miếng nước cho nó trôi xuống!"),
      text("Here, drink, drink!", "Nè, uống đi, uống đi!"),
    ],
    heard: ["everywhere"],
    wants: "give-water",
    truth: say(
      "A drink does not clear the airway. The way to the lungs is blocked, and water only fills up what is left.",
      "Uống nước không làm thông đường thở. Đường vào phổi đang bị bít, nước chỉ làm nghẹt thêm.",
      "ifrc@242", "skds-skills", "ours@the picture of filling up",
    ),
    reply: text("No water, please. She cannot swallow now.", "Đừng cho uống nước, giờ chị không nuốt được đâu."),
  },
  "finger-in-the-throat": {
    skill: "choking-adult",
    emergency: "choking",
    says: [
      text("Put your finger in and pull it out!", "Thò tay vô móc ra đi!"),
      text("Make her throw up!", "Móc họng cho ói ra!"),
    ],
    heard: ["everywhere", "vietnam"],
    wants: "blind-finger-sweep",
    truth: say(
      "A finger that cannot see the piece pushes it deeper and hurts the throat. Take out only what you can see.",
      "Móc mò có thể đẩy dị vật vào sâu hơn và làm trầy họng. Nhìn thấy rõ mới lấy ra.",
      "rcuk-fa", "ifrc@239", "ifrc@243", "giadinh-choking", "bachmai-heimlich-child",
    ),
    reply: text("I can't see it. I hit her back instead.", "Em không nhìn thấy, để em vỗ lưng."),
  },
  "swallow-a-ball-of-rice": {
    skill: "choking-adult",
    emergency: "choking",
    says: [
      text("Swallow a big ball of rice, that pushes it down!", "Nuốt nguyên cục cơm cho nó trôi!"),
      text("Eat a banana, it takes the bone with it!", "Ăn trái chuối vô là nó kéo xương xuống liền!"),
    ],
    heard: ["vietnam", "asia"],
    truth: say(
      "Swallowing food on top can push a bone or a bite deeper, injure the throat and block the airway completely.",
      "Cố nuốt thêm cơm, chuối có thể đẩy dị vật vào sâu hơn, làm tổn thương họng và bít luôn đường thở.",
      "giadinh-choking", "skds-skills",
    ),
    reply: text("Nothing more to eat. That makes it worse.", "Đừng ăn thêm gì hết, nguy hiểm lắm."),
  },
  "stroke-the-chest-down": {
    skill: "choking-adult",
    emergency: "choking",
    says: [
      text("Stroke her chest, downwards, gently!", "Vuốt ngực xuống cho nó xuôi!"),
    ],
    heard: ["vietnam"],
    truth: say(
      "Stroking downwards does not free the airway and can let the piece slip deeper.",
      "Vuốt xuôi không làm thông đường thở mà còn có thể làm dị vật tụt vào sâu hơn.",
      "giadinh-choking",
    ),
    reply: text("It has to come up. I need to hit her back.", "Phải cho nó trào lên, để em vỗ lưng."),
  },
  "hang-the-child-by-the-feet": {
    skill: "choking-child",
    emergency: "choking",
    says: [
      text("Hold him by the feet and shake!", "Nắm hai chân dốc ngược lên lắc đi!"),
    ],
    heard: ["everywhere", "vietnam"],
    truth: say(
      "Holding a child by the feet does not bring the piece out, and the child can fall.",
      "Dốc ngược trẻ không làm dị vật ra được, mà còn dễ làm rớt trẻ.",
      "arc-choking", "ifrc@242", "skds-skills",
    ),
    reply: text("Not by the feet. Over my lap, face down.", "Đừng dốc ngược. Để bé nằm sấp trên đùi em."),
  },
};

export { ADVICE_IDS, type AdviceId };
