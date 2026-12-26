import { said, text } from "../say";
import type { Check } from "./types";

const child = (seconds: number, en: string, vi: string) => ({ with: "child-compressions" as const, seconds, say: text(en, vi) });
const baby = (seconds: number, en: string, vi: string) => ({ with: "baby-compressions" as const, seconds, say: text(en, vi) });

export const CHILDREN: Check[] = [
  {
    id: "fish-pond",
    topic: "child-compressions",
    story: text(
      "You have pulled a boy of three out of the fish pond. He is limp and does not breathe. An uncle wants to hang him over his shoulder and run around, so that the water comes out.",
      "Bạn vừa kéo bé trai ba tuổi từ dưới ao cá lên. Người bé mềm nhũn, không thở. Ông chú đòi vác bé lên vai chạy vòng vòng cho nước ra.",
    ),
    question: text("What comes first?", "Việc gì trước?"),
    answers: [
      { text: text("Five breaths, then pushing", "Thổi năm hơi, rồi ép tim"), right: true, say: said("Yes. What he lacks is oxygen.", "Đúng. Bé đang thiếu oxy.", "rcuk-children", "erc-everyone") },
      { text: text("Over the shoulder, the water has to come out", "Xốc lên vai cho ra nước"), right: false, say: said("No. Getting water out only costs time and does not help.", "Không. Xốc nước chỉ mất thời gian chứ không giúp được gì.", "korea-children", "vnexpress-drowning") },
      { text: text("Rub him first to make him warm", "Chà xát cho ấm người trước"), right: false, say: said("Dry and warm him later. Now he needs air.", "Lau khô, ủ ấm để sau. Giờ bé cần không khí.", "rcuk-children") },
    ],
    then: { story: text("Your uncle is calling the ambulance on speaker. Five breaths are in, the chest rose each time.", "Ông chú đang gọi cấp cứu, bật loa ngoài. Đã thổi đủ năm hơi, hơi nào ngực cũng nhô lên."), do: child(30, "Now push for thirty seconds.", "Giờ ép tim ba mươi giây.") },
  },
  {
    id: "afraid-to-hurt",
    topic: "child-compressions",
    story: text(
      "The girl is six and thin. You push, and her aunt cries that you will break her bones. Her chest goes down barely a centimetre.",
      "Bé gái sáu tuổi, ốm nhom. Bạn đang ép thì dì bé khóc, nói ép vậy gãy xương nó bây giờ. Ngực bé lún chưa tới 1 cm.",
    ),
    question: text("How do you go on?", "Bạn làm tiếp thế nào?"),
    answers: [
      { text: text("More gently, she is right", "Nhẹ tay lại, dì nói đúng"), right: false, say: said("The chest has to go down by a third. Many children get no help because people are afraid to harm them.", "Ngực phải lún một phần ba. Nhiều trẻ không được cứu chỉ vì người lớn sợ làm bé đau.", "rcuk-questions", "rcuk-children") },
      { text: text("Deeper, a third of her chest", "Sâu hơn, một phần ba bề dày ngực"), right: true, say: said("Yes. About five centimetres, and all the way up again.", "Đúng. Khoảng 5 cm, rồi để ngực nở lên hết.", "rcuk-children", "sja-child-cpr") },
      { text: text("With all my strength", "Dùng hết sức"), right: false, say: said("Not deeper than six centimetres, at any age.", "Tuổi nào cũng không sâu quá 6 cm.", "rcuk-children") },
    ],
    then: { story: text("A neighbour leads the aunt aside.", "Cô hàng xóm dìu dì bé ra ngoài."), do: child(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },
  {
    id: "rice-field",
    topic: "child-compressions",
    story: text(
      "You are alone at the edge of a rice field with a boy of eight who does not react and does not breathe. Your phone is at the house, five minutes away.",
      "Bạn đứng một mình ở bờ ruộng với bé trai tám tuổi. Bé không phản ứng, không thở. Điện thoại để ở nhà, đi năm phút mới tới.",
    ),
    question: text("What do you do first?", "Bạn làm gì trước?"),
    answers: [
      { text: text("Run for the phone at once", "Chạy về lấy điện thoại liền"), right: false, say: said("First he needs air and one minute of pushing. Then run.", "Bé cần không khí và một phút ép tim trước đã. Rồi hãy chạy.", "sja-child-cpr", "rcuk-children") },
      { text: text("Stay and push until somebody comes by", "Ở lại ép tới khi có người đi ngang"), right: false, say: said("If nobody can hear you, no ambulance will come. After one minute go for help.", "Không ai nghe thì đâu có xe cấp cứu nào tới. Sau một phút phải đi gọi người.", "sja-child-cpr", "rcuk-children") },
      { text: text("Five breaths and one minute of pushing, then the phone", "Thổi năm hơi, ép một phút, rồi đi gọi"), right: true, say: said("Yes. This order is only for a child, and only without a phone.", "Đúng. Thứ tự này chỉ dành cho trẻ em, và chỉ khi không có điện thoại.", "sja-child-cpr", "rcuk-children") },
    ],
    then: { story: text("The five breaths are done.", "Năm hơi đã xong."), do: child(60, "Now one minute of pushing.", "Giờ ép tim một phút.") },
  },
  {
    id: "swing",
    topic: "child-compressions",
    story: text(
      "A girl of four lies in the grass at the playground. She does not answer. In ten seconds you see one gasp. Your phone is in your pocket, nobody else is there.",
      "Bé gái bốn tuổi nằm trên cỏ trong sân chơi, gọi không trả lời. Trong mười giây bạn thấy bé há miệng hớp một hơi. Điện thoại trong túi bạn, xung quanh không có ai.",
    ),
    question: text("And now?", "Giờ sao?"),
    answers: [
      { text: text("She breathes, so onto the side", "Bé còn thở, cho nằm nghiêng"), right: false, say: said("One gasp in ten seconds is not breathing.", "Mười giây mới hớp một hơi thì không phải là thở.", "erc-everyone", "rcuk-children") },
      { text: text("Call on speaker, then five breaths", "Gọi cấp cứu bật loa ngoài, rồi thổi năm hơi"), right: true, say: said("Yes. With a phone the call comes first, and the operator helps you.", "Đúng. Có điện thoại thì gọi trước, điều phối viên sẽ giúp bạn.", "rcuk-children") },
      { text: text("Carry her to the clinic around the corner", "Bế bé chạy qua phòng khám gần đó"), right: false, say: said("While you run, nobody gives her air and nobody pushes.", "Bạn chạy thì không ai thổi ngạt, không ai ép tim cho bé.", "rcuk-children") },
    ],
    then: { story: text("The operator counts with you.", "Điều phối viên đếm nhịp cùng bạn."), do: child(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },
  {
    id: "one-hand-tired",
    topic: "child-compressions",
    story: text(
      "You push with one hand on the chest of a boy of seven. After a minute your arm shakes, and the chest goes down less and less.",
      "Bạn đang ép bằng một tay cho bé trai bảy tuổi. Được một phút thì tay run, ngực bé lún ngày càng ít.",
    ),
    question: text("What do you change?", "Bạn đổi gì?"),
    answers: [
      { text: text("Take the second hand as well", "Đặt thêm tay thứ hai"), right: true, say: said("Yes. One hand or two are both right for a child. What counts is the depth.", "Đúng. Với trẻ thì một tay hay hai tay đều được. Quan trọng là đủ sâu.", "rcuk-children", "erc-everyone") },
      { text: text("Nothing, two hands are not allowed on children", "Không đổi gì, trẻ em không được dùng hai tay"), right: false, say: said("They are allowed, from one year on.", "Được chứ, từ một tuổi trở lên.", "rcuk-children") },
      { text: text("Push more slowly to save strength", "Ép chậm lại cho đỡ mệt"), right: false, say: said("The speed stays between 100 and 120 a minute.", "Tốc độ vẫn phải từ 100 tới 120 lần mỗi phút.", "rcuk-children") },
    ],
    then: { story: text("Now with both hands.", "Giờ dùng hai tay."), do: child(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },

  /* ------------------------------------------------------------ a baby */
  {
    id: "morning-cot",
    topic: "baby-compressions",
    story: text("In the morning the baby of five months lies in its bed, pale and limp. You want very much to shake it awake.", "Buổi sáng, em bé năm tháng tuổi nằm trong nôi, da tái, người mềm nhũn. Bạn chỉ muốn lắc cho bé tỉnh."),
    question: text("How do you find out whether it reacts?", "Làm sao biết bé có phản ứng không?"),
    answers: [
      { text: text("Shake it by the shoulders", "Nắm vai bé lắc"), right: false, say: said("Never shake a baby.", "Đừng bao giờ lắc em bé.", "skds-parents") },
      { text: text("Tap the sole of the foot and call it", "Búng nhẹ lòng bàn chân và gọi bé"), right: true, say: said("Yes. If it does not move, call the ambulance at once.", "Đúng. Bé không nhúc nhích thì gọi cấp cứu liền.", "sja-baby-check", "rcuk-children") },
      { text: text("Hold a mirror before its mouth", "Đưa gương trước miệng bé"), right: false, say: said("Look at the chest and put your ear to the mouth, ten seconds at most.", "Nhìn ngực và kề tai sát miệng bé, tối đa mười giây.", "sja-baby-check") },
    ],
    then: { story: text("No movement. The phone is on speaker, five small breaths are done.", "Không nhúc nhích. Đã bật loa ngoài và thổi năm hơi nhẹ."), do: baby(30, "Push for thirty seconds with two thumbs.", "Ép bằng hai ngón cái ba mươi giây.") },
  },
  {
    id: "chest-stays-flat",
    topic: "baby-compressions",
    story: text("You blow gently into mouth and nose of the baby. The little chest does not rise.", "Bạn thổi nhẹ vào miệng và mũi bé. Ngực bé không nhô lên."),
    question: text("What do you change?", "Bạn chỉnh lại gì?"),
    answers: [
      { text: text("Blow much harder", "Thổi mạnh hơn nhiều"), right: false, say: said("Only as much as makes the chest rise. First comes the head.", "Chỉ thổi vừa đủ thấy ngực nhô lên. Chỉnh đầu trước đã.", "rcuk-children") },
      { text: text("Search the throat with a finger", "Lấy ngón tay móc trong họng"), right: false, say: said("Never blindly. Take out only what you can see.", "Không thấy thì đừng móc. Thấy rõ mới lấy ra.", "rcuk-children") },
      { text: text("Lay the face flat to the ceiling again and close the lips better", "Chỉnh lại cho mặt bé ngửa thẳng lên trần và áp miệng cho kín"), right: true, say: said("Yes. First the position of the head, then your lips, then a look into the mouth.", "Đúng. Chỉnh tư thế đầu trước, rồi áp miệng cho kín, rồi coi trong miệng.", "sja-baby-cpr", "rcuk-children") },
    ],
    then: { story: text("Now the chest rises. Five breaths are done.", "Giờ ngực đã nhô lên. Đủ năm hơi."), do: baby(30, "Push for thirty seconds with two thumbs.", "Ép bằng hai ngón cái ba mươi giây.") },
  },
  {
    id: "two-fingers",
    topic: "baby-compressions",
    story: text("Your mother took a course ten years ago. She says: with two fingers, that is how we learned it.", "Mẹ bạn từng học một lớp sơ cứu mười năm trước. Bà nói: hai ngón tay thôi, hồi đó người ta dạy vậy mà."),
    question: text("With what do you push?", "Bạn ép bằng gì?"),
    answers: [
      { text: text("With two fingers", "Hai ngón tay"), right: false, say: said("That was taught for a long time. Two thumbs reach the depth better.", "Hồi trước dạy vậy thật. Nhưng hai ngón cái dễ ép đủ sâu hơn.", "korea-children", "rcuk-children") },
      { text: text("With two thumbs, the hands around the chest", "Hai ngón cái, hai bàn tay ôm quanh ngực"), right: true, say: said("Yes. This is what the guidelines of 2025 recommend.", "Đúng. Hướng dẫn năm 2025 khuyên làm như vậy.", "rcuk-children", "erc-everyone") },
      { text: text("With both hands as on an adult", "Hai bàn tay như ép người lớn"), right: false, say: said("No. If your thumbs cannot do it, take the heel of one hand.", "Không. Nếu ngón cái không làm nổi thì dùng gót một bàn tay.", "rcuk-children", "hsf-2025") },
    ],
    then: { story: text("Your mother holds the phone for you.", "Mẹ cầm điện thoại giùm bạn."), do: baby(30, "Push for thirty seconds with two thumbs.", "Ép bằng hai ngón cái ba mươi giây.") },
  },
  {
    id: "alone-with-baby",
    topic: "baby-compressions",
    story: text("You are alone with the baby on the third floor. It does not react and does not breathe. Your phone is charging downstairs in the kitchen.", "Bạn ở nhà một mình với em bé, trên lầu ba. Bé không phản ứng, không thở. Điện thoại đang sạc dưới bếp."),
    question: text("What do you do first?", "Bạn làm gì trước?"),
    answers: [
      { text: text("Lay the baby down safely and run for the phone", "Đặt bé nằm yên rồi chạy đi lấy điện thoại"), right: false, say: said("First it needs air and one minute of pushing. And do not leave it alone, take it with you.", "Bé cần không khí và một phút ép tim trước đã. Và đừng để bé một mình, bế theo luôn.", "sja-baby-cpr", "rcuk-children") },
      { text: text("Five breaths and one minute of pushing, then with the baby to the phone", "Thổi năm hơi, ép một phút, rồi bế bé đi lấy điện thoại"), right: true, say: said("Yes. This order is only for somebody alone, and only without a phone within reach.", "Đúng. Thứ tự này chỉ dành cho lúc có một mình và không có điện thoại trong tầm tay.", "sja-baby-cpr", "rcuk-children") },
      { text: text("Shout from the window until somebody comes", "Mở cửa sổ la tới khi có người qua"), right: false, say: said("Shout too, but do not wait for it. The baby needs air now.", "Cứ la, nhưng đừng đứng chờ. Bé cần không khí ngay.", "rcuk-children") },
    ],
    then: { story: text("The baby lies on the floor. Five breaths are done.", "Bé nằm trên sàn. Đã thổi năm hơi."), do: baby(60, "Push for one minute with two thumbs.", "Ép bằng hai ngón cái một phút.") },
  },
  {
    id: "first-cry",
    topic: "baby-compressions",
    story: text("After a minute of pushing the baby moves its arms and gives a weak cry.", "Ép được một phút thì em bé cử động tay và khóc một tiếng yếu ớt."),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Stop, hold it with the head a little low and watch", "Ngưng, bế bé đầu hơi thấp và canh nhịp thở"), right: true, say: said("Yes. And stay with it until the crew is there.", "Đúng. Và ở bên bé tới khi xe cấp cứu tới.", "sja-baby-cpr", "sja-baby-recovery") },
      { text: text("Go on pushing, just to be sure", "Ép tiếp cho chắc"), right: false, say: said("It moves and cries. You may stop.", "Bé đã cử động và khóc. Được ngưng rồi.", "sja-baby-cpr") },
      { text: text("Lay it back into its bed to sleep", "Đặt lại vào nôi cho bé ngủ"), right: false, say: said("Do not let it out of your sight. Watch every breath until help is there.", "Đừng rời mắt khỏi bé. Canh từng nhịp thở tới khi có người tới giúp.", "sja-baby-recovery") },
    ],
    then: { story: text("Two minutes later it goes limp again and does not breathe. You give five breaths.", "Hai phút sau bé lại lả đi và không thở. Bạn thổi năm hơi."), do: baby(30, "Now push for thirty seconds.", "Giờ ép ba mươi giây.") },
  },
];
