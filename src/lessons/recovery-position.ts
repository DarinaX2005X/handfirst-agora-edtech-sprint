import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** Somebody who does not answer but breathes normally. */
export const recoveryPosition: Lesson = {
  id: "recovery-position",
  slug: "onto-the-side",
  title: text("Turning somebody onto the side", "Đặt nằm nghiêng an toàn"),
  able: text(
    "Learn to turn somebody who is unconscious and breathes onto the side, also when he is heavier than you.",
    "Học cách lật một người bất tỉnh còn thở nằm nghiêng, dù người đó nặng hơn bạn.",
  ),
  steps: [
    // Three people lying on their backs, one after another: a man whose chest moves evenly; a man who gasps once; a man beside a fallen ladder whose chest moves evenly.
    {
      id: "who",
      name: text("Who", "Ai cần lật"),
      title: text("Who is turned over?", "Ai cần lật nằm nghiêng?"),
      line: said(
        "Nobody here answers, so each of them needs an ambulance. The side is only for somebody who breathes normally. Look at each one and decide.",
        "Mấy người này gọi không ai trả lời, nên người nào cũng cần xe cấp cứu. Nằm nghiêng chỉ dành cho người còn thở bình thường. Nhìn từng người rồi quyết định.",
        "rcuk-bls",
        "rcuk-first-aid",
        "sja-recovery",
      ),
      say: text("No answer: call the ambulance. Breathes normally: onto the side.", "Không trả lời thì gọi cấp cứu. Còn thở bình thường thì lật nghiêng."),
      picture: "side-who",
      task: {
        kind: "tell",
        choices: [text("Onto the side", "Lật nằm nghiêng"), text("Not this one", "Người này thì không")],
        rounds: [
          {
            show: "breathes",
            is: 0,
            right: said("Yes. The chest rises and falls evenly. On the side his airway stays open.", "Đúng. Ngực lên xuống đều. Nằm nghiêng thì đường thở được thông.", "sja-recovery", "rcuk-first-aid"),
            wrong: said("He breathes evenly. This is exactly the person who belongs on the side.", "Anh này thở đều. Đây đúng là người cần nằm nghiêng.", "sja-recovery", "rcuk-first-aid"),
          },
          {
            show: "gasps",
            is: 1,
            right: said("Yes. He only gasps: one short breath, and then nothing for a long time. He needs compressions, hard pushes on the chest, and stays on his back.", "Đúng. Anh này lâu lâu mới há miệng hớp một hơi. Phải ép tim, để nằm ngửa.", "rcuk-first-aid", "rcuk-bls"),
            wrong: said("He only gasps. That is not breathing, and he needs compressions on his back.", "Anh này lâu lâu mới hớp một hơi. Vậy đâu phải là thở, phải để nằm ngửa mà ép tim.", "rcuk-first-aid", "rcuk-bls"),
          },
          {
            show: "ladder",
            is: 1,
            right: said("Yes. He fell from a ladder, and his neck may be hurt. Leave him as he lies while he breathes freely, and hold his head still. If he vomits, turn him at once.", "Đúng. Anh này té thang, có thể bị thương ở cổ. Còn thở dễ dàng thì để yên như vậy và giữ đầu đừng cho xoay. Bị ói thì lật liền.", "rcuk-first-aid", "erc-everyone", "medline-unconscious"),
            wrong: said("He fell from a ladder, and his neck may be hurt. While he breathes freely, leave him as he lies and hold his head still. If he vomits, turn him at once.", "Anh này té thang, có thể bị thương ở cổ. Còn thở dễ dàng thì để yên như vậy và giữ đầu đừng cho xoay. Bị ói thì lật liền.", "rcuk-first-aid", "erc-everyone", "medline-unconscious"),
          },
        ],
      },
    },
    // The man on his back, the legs straight. The helper kneels at his side at the height of his waist and lays the near arm out at a right angle, the elbow bent, the palm up.
    {
      id: "arm",
      name: text("Near arm", "Tay phía bạn"),
      title: text("The near arm goes out", "Đưa tay phía bạn ngang ra"),
      line: said(
        "First make him ready to roll: his glasses come off, his legs lie stretched out. You kneel at his side. The arm on your side goes out from the shoulder, bent as if he were waving, the palm to the ceiling.",
        "Chuẩn bị cho dễ lật: gỡ mắt kính, để hai chân anh ấy duỗi ra. Bạn quỳ bên cạnh. Cánh tay phía bạn thì đưa ngang vai, gập lại như đang giơ tay chào, lòng bàn tay hướng lên trần.",
        "sja-recovery",
      ),
      say: text("The arm next to you out to the side, palm up.", "Tay anh ấy ở phía bạn: đưa ngang ra, lòng bàn tay ngửa."),
      picture: "side-arm",
      task: { kind: "act", act: text("Lay the arm out", "Đưa tay ra"), times: 1, done: said("This arm is out of the way when he rolls.", "Tay này sẽ không bị đè khi lật người.", "sja-recovery") },
    },
    // The helper has drawn the far arm across the chest and holds the back of the man's hand against his near cheek with her own hand.
    {
      id: "cheek",
      name: text("Far hand", "Tay bên kia"),
      title: text("The hand to the cheek", "Áp bàn tay lên má"),
      line: said(
        "Now bring his far arm over to your side. The back of that hand comes to rest on the cheek that faces you, and your hand stays on it.",
        "Giờ kéo tay bên kia của anh ấy qua ngực về phía bạn. Để mu bàn tay đó nằm trên má anh ấy, bên má hướng về bạn, và tay bạn giữ luôn ở đó.",
        "sja-recovery",
      ),
      say: text("The back of his hand to the near cheek. Hold it.", "Áp mu bàn tay đó vào má anh ấy, bên má gần bạn. Giữ yên."),
      picture: "side-cheek",
      task: { kind: "act", act: text("Hand to the cheek", "Áp tay lên má"), times: 1, done: said("Keep holding this hand. It will carry the head.", "Cứ giữ bàn tay này. Lát nữa nó sẽ đỡ đầu.", "sja-recovery") },
    },
    // With the free hand the helper pulls the far knee up until the foot stands flat on the ground. The other hand stays at the cheek.
    {
      id: "knee",
      name: text("Far knee", "Co đầu gối"),
      title: text("The far knee goes up", "Co đầu gối bên kia lên"),
      line: said(
        "Your other hand reaches over to the far leg and draws the knee up, until the sole of the foot is on the floor. The leg is your lever: it will do most of the turning.",
        "Tay còn lại với qua chân bên kia, co đầu gối lên cho bàn chân đạp xuống sàn. Cái chân đó là đòn bẩy, lát nữa nó giúp bạn lật.",
        "sja-recovery",
      ),
      say: text("Pull the far knee up, foot flat on the ground.", "Co đầu gối bên kia lên, bàn chân đặt bằng xuống sàn."),
      picture: "side-knee",
      task: { kind: "act", act: text("Pull the knee up", "Co đầu gối lên"), times: 1, done: said("Now you hold him at the cheek and at the knee.", "Giờ bạn đang giữ anh ấy ở má và ở đầu gối.", "sja-recovery") },
    },
    // The helper leans back and pulls at the knee. The man rolls towards her onto his side; the hand under the cheek goes with the head.
    {
      id: "roll",
      name: text("Roll", "Lật"),
      title: text("Pull at the knee", "Kéo đầu gối"),
      line: said(
        "Pull the knee towards you, and he rolls onto his side by his own weight. The hand stays under the cheek. Then bend the upper leg, so that he does not tip over.",
        "Kéo đầu gối về phía bạn, sức nặng của anh ấy sẽ tự lật người qua. Bàn tay vẫn ở dưới má. Rồi gập chân trên lại cho khỏi đổ sấp.",
        "sja-recovery",
      ),
      say: text("Pull the knee towards you until he lies on his side.", "Kéo đầu gối về phía bạn tới khi nằm nghiêng hẳn."),
      why: said("When you pull at the knee, even a small person can turn a big one.", "Lấy đầu gối làm đòn bẩy thì người nhỏ cũng lật được người to.", "sja-recovery"),
      picture: "side-roll",
      task: { kind: "act", act: text("Roll him over", "Lật qua"), times: 1, done: said("He lies on his side. One thing is still missing.", "Nằm nghiêng rồi. Còn thiếu một việc.", "sja-recovery") },
    },
    // Close to the head: the cheek on the hand, the head tipped back, the chin forward, the mouth a little open and turned to the ground.
    {
      id: "head",
      name: text("Head", "Đầu"),
      title: text("What about the head?", "Còn cái đầu thì sao?"),
      line: said(
        "He lies on his side, but he snores. What do you do with the head?",
        "Anh ấy nằm nghiêng rồi mà vẫn ngáy. Bạn chỉnh cái đầu thế nào?",
        "sja-recovery",
        "brc-breathing",
      ),
      say: text("Tilt the head back. The mouth points to the ground.", "Ngửa đầu ra sau. Miệng hướng xuống đất."),
      why: said("When somebody is unconscious, the tongue falls back. With the head tilted it falls forward, and blood and vomit run out.", "Người bất tỉnh thì lưỡi tụt ra sau. Ngửa đầu ra thì lưỡi đưa về trước, máu và đồ ói chảy ra ngoài.", "brc-breathing"),
      picture: "side-head",
      task: {
        kind: "choose",
        options: [
          { text: text("Tilt it back and lift the chin", "Ngửa ra sau và nâng cằm"), right: true, say: said("Yes. The hand under the cheek helps you to hold it. Now he has to breathe quietly and evenly. If he goes on snoring with long pauses, or gasps, that is not normal breathing: onto his back, and begin compressions.", "Đúng. Bàn tay dưới má giúp giữ đầu ở tư thế đó. Giờ anh ấy phải thở êm và đều. Nếu vẫn ngáy, thật lâu mới có một tiếng, hoặc lâu lâu mới hớp một hơi thì đó không phải là thở bình thường: lật nằm ngửa và ép tim liền.", "sja-recovery", "brc-breathing", "rcuk-bls", "skds-seizure") },
          { text: text("Bend the chin to the chest", "Gập cằm xuống ngực"), right: false, say: said("No. This closes the airway. Tilt the head back.", "Không. Vậy là bít đường thở. Phải ngửa đầu ra sau.", "brc-breathing", "sja-recovery") },
          { text: text("Turn him onto the back again", "Lật lại cho nằm ngửa"), right: false, say: said("Not while he breathes normally. On the side blood and vomit can run out.", "Còn thở bình thường thì không. Nằm nghiêng thì máu và đồ ói mới chảy ra ngoài được.", "sja-recovery", "brc-breathing") },
        ],
      },
    },
    // The man lies on his side, a jacket over him. The helper sits beside his head and looks at his chest, the phone on speaker beside her.
    {
      id: "watch",
      name: text("Watch", "Canh"),
      title: text("Do not leave him", "Đừng bỏ đi"),
      line: said(
        "The ambulance is on its way. What do you do until it is there?",
        "Xe cấp cứu đang tới. Trong lúc chờ bạn làm gì?",
        "sja-recovery",
        "rcuk-children",
      ),
      say: text("Stay with him. Keep looking at his breathing.", "Ở lại bên cạnh. Canh nhịp thở liên tục."),
      picture: "side-watch",
      task: {
        kind: "choose",
        options: [
          { text: text("Keep looking at his breathing, at least every minute", "Canh nhịp thở liên tục, ít nhất mỗi phút coi một lần"), right: true, say: said("Yes. If it stops or turns into gasps, roll him onto his back and begin compressions.", "Đúng. Nếu hết thở hoặc lâu lâu mới hớp một hơi thì lật nằm ngửa và ép tim liền.", "rcuk-children", "rcuk-bls") },
          { text: text("Give him something to drink", "Cho anh ấy uống nước"), right: false, say: said("No. Somebody who does not answer cannot swallow.", "Không. Người gọi không trả lời thì không nuốt được.", "skds-seizure", "rcuk-first-aid") },
          { text: text("Call again if anything changes", "Có gì thay đổi thì gọi lại"), right: true, say: said("Yes. The operator wants to know it.", "Đúng. Điều phối viên cần biết chuyện đó.", "nhs-call") },
          { text: text("Go home, he lies safely", "Đi về, anh ấy nằm vậy là ổn rồi"), right: false, say: said("No. His breathing can stop at any moment, and then he needs you.", "Không. Lúc nào anh ấy cũng có thể ngưng thở, và khi đó cần có bạn.", "sja-recovery", "rcuk-children") },
        ],
      },
    },
    // The five movements in small pictures from above: arm, hand, knee, roll, head.
    {
      id: "order",
      name: text("Order", "Thứ tự"),
      title: text("Put it in order", "Xếp lại cho đúng"),
      line: said("In a moment you do it with a real person who plays along. What comes after what?", "Lát nữa bạn làm thử với một người chịu đóng vai. Cái gì trước, cái gì sau?", "sja-recovery"),
      say: text("Arm out, hand to the cheek, knee up, roll, head back.", "Đưa tay ra, áp tay lên má, co đầu gối, lật, ngửa đầu."),
      picture: "side-round",
      task: {
        kind: "order",
        items: [
          text("The near arm out to the side", "Đưa tay phía bạn ngang ra"),
          text("The far hand to the near cheek", "Áp tay bên kia lên má"),
          text("The far knee up", "Co đầu gối bên kia lên"),
          text("Pull at the knee and roll him over", "Kéo đầu gối, lật người qua"),
          text("Tilt the head back", "Ngửa đầu ra sau"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("That is all. With a little practice it takes a few seconds.", "Vậy là đủ. Tập vài lần là làm trong mấy giây thôi.", "sja-recovery"),
      },
    },
  ],
  inside: [
    { show: "tongue-back", text: said("Somebody unconscious loses all tension in the muscles. On the back the tongue falls against the throat and closes the airway.", "Người bất tỉnh thì cơ nhão hết. Nằm ngửa thì lưỡi tụt ra sau, bít đường thở.", "brc-breathing") },
    { show: "side-drains", text: said("On the side, with the head tilted, the tongue falls forward, and blood or vomit runs out of the mouth.", "Nằm nghiêng, đầu ngửa ra, thì lưỡi đưa về trước, máu hay đồ ói chảy ra khỏi miệng.", "brc-breathing", "sja-recovery") },
  ],
  signs: [
    { how: "ask", text: said("The person does not answer when you shake the shoulders and ask loudly.", "Lay vai, hỏi to mà không trả lời.", "sja-cpr", "brc-breathing") },
    { how: "see", text: said("The chest rises and falls evenly.", "Ngực lên xuống đều.", "rcuk-first-aid") },
    { how: "see", text: said("A seizure, when the whole body shakes, has just ended, and the person breathes but is not awake yet.", "Vừa hết co giật, còn thở nhưng chưa tỉnh.", "skds-seizure", "icrc-first-aid") },
  ],
  advice: [ADVICE["leave-on-back"], ADVICE["give-water"], ADVICE["spoon-between-teeth"], ADVICE["only-drunk"]],
  call: [
    { fact: "place", say: text("Gia Định Park, at the gate on Hoàng Minh Giám Street.", "Công viên Gia Định, ngay cổng đường Hoàng Minh Giám.") },
    { fact: "what", say: text("A man fainted while running. He does not answer.", "Có anh đang chạy bộ thì xỉu, gọi không trả lời.") },
    { fact: "breathing", say: text("He breathes evenly. He lies on his side now.", "Anh ấy thở đều. Tôi cho nằm nghiêng rồi.") },
    { fact: "more", say: text("I stay with him and watch his breathing.", "Tôi ở lại canh nhịp thở cho anh ấy.") },
  ],
  others: [
    { who: text("A pregnant woman", "Phụ nữ mang thai"), text: said("Onto her left side. Kneel at her left and roll her towards you.", "Cho nằm nghiêng bên trái. Bạn quỳ ở bên trái chị ấy rồi lật về phía mình.", "who-first-aid", "ifrc-first-aid") },
    { who: text("A baby", "Em bé dưới một tuổi"), text: said("Hold it in your arms with the head tilted downwards.", "Bế bé trên tay, để đầu chúc xuống.", "sja-baby-recovery") },
    { who: text("Somebody who fell or was hit by a car", "Người té từ trên cao hoặc bị xe đụng"), text: said("While he breathes freely, leave him as he lies and hold the head still. If he vomits or cannot get air, turn him at once, even if you are alone: the airway comes before the neck. Keep the head, the neck and the back in one line, best with a second helper at the head.", "Còn thở dễ dàng thì để yên và giữ đầu đừng cho xoay. Bị ói hoặc nghẹt thở thì lật liền, dù chỉ có một mình: đường thở quan trọng hơn cái cổ. Giữ đầu, cổ, lưng thẳng một đường, tốt nhất có thêm một người giữ đầu.", "sja-recovery", "rcuk-first-aid", "medline-unconscious", "anzcor-spine") },
    { who: text("If the ambulance takes long", "Nếu chờ xe cấp cứu lâu"), text: said("After thirty minutes roll him onto the other side.", "Sau ba mươi phút thì lật qua bên kia.", "sja-recovery") },
  ],
  stop: [
    said("If the breathing stops or he only gasps, roll him onto his back and begin compressions.", "Nếu ngưng thở hoặc lâu lâu mới hớp một hơi thì lật nằm ngửa và bắt đầu ép tim.", "rcuk-bls", "rcuk-first-aid"),
    said("If he wakes up, let him lie and stay with him until the ambulance is there.", "Nếu anh ấy tỉnh lại, cứ để nằm yên và ở bên cạnh tới khi xe cấp cứu tới.", "skds-seizure"),
  ],
  home: {
    things: text("A friend who plays along, or a rolled blanket", "Một người bạn chịu đóng vai, hoặc cái mền cuộn lại"),
    prepare: text("Your friend lies on the back on a soft floor and relaxes the whole body.", "Người đó nằm ngửa trên sàn êm, thả lỏng cả người."),
    safety: text("Roll slowly and hold the head. Do not practise with somebody whose back or neck hurts.", "Lật từ từ và đỡ đầu. Đừng tập với người đang đau lưng, đau cổ."),
  },
};
