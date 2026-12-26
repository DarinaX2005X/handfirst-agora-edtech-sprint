import { said, text } from "../say";
import type { Check } from "./types";

const press = (seconds: number, en: string, vi: string) => ({ with: "wound-pressure" as const, seconds, say: text(en, vi) });
const push = { with: "compressions" as const, seconds: 30, say: text("Push for thirty seconds.", "Ép tim ba mươi giây.") };
const side = (en: string, vi: string) => ({ with: "person" as const, say: text(en, vi) });

export const WOUNDS: Check[] = [
  {
    id: "kitchen-knife",
    topic: "wound-pressure",
    story: text(
      "The knife has slipped. Your mother holds a napkin on her hand and lifts it every few seconds to look. Each time it runs again.",
      "Mẹ bạn trượt dao, cắt trúng bàn tay. Mẹ lấy khăn giấy đè lên, cứ mấy giây lại nhấc ra coi. Lần nào nhấc ra máu cũng chảy tiếp.",
    ),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Hold it under cold water", "Đưa tay mẹ dưới vòi nước lạnh"), right: false, say: said("While it bleeds this much, water makes it bleed more.", "Đang chảy nhiều mà xối nước thì máu càng chảy.", "brc-bleeding") },
      { text: text("Press a folded towel on it and do not lift it", "Lấy khăn gấp dày đè lên và không nhấc ra"), right: true, say: said("Yes. Only steady pressure lets the blood clot.", "Đúng. Phải đè liên tục máu mới đông lại.", "brc-bleeding", "skds-parents") },
      { text: text("Look carefully first how deep it is", "Coi kỹ vết thương sâu cỡ nào đã"), right: false, say: said("The doctor looks at that later. Now it has to be pressed.", "Chuyện đó để bác sĩ coi sau. Giờ phải đè đã.", "skds-parents", "brc-bleeding") },
    ],
    then: { story: text("Your mother sits down and gives you her hand.", "Mẹ ngồi xuống và đưa tay cho bạn."), do: press(30, "Press for thirty seconds with both hands and do not let go once.", "Đè bằng hai tay ba mươi giây, không buông lần nào.") },
  },
  {
    id: "motorbike-fall",
    topic: "wound-pressure",
    story: text(
      "A motorbike has slipped on the wet road. In the rider's thigh there is a broken piece of the brake lever, and around it dark blood runs into his trousers.",
      "Chiếc xe máy trượt trên đường ướt. Một khúc tay thắng gãy cắm vào đùi người chạy xe, máu sẫm chảy ướt quần.",
    ),
    question: text("What about the piece of metal?", "Khúc kim loại thì sao?"),
    answers: [
      { text: text("Pull it out quickly before it hurts more", "Rút ra thật nhanh cho đỡ đau"), right: false, say: said("No. It holds the blood back. Pulled out, the wound may bleed much more.", "Không. Nó đang chặn máu. Rút ra có thể chảy nhiều hơn hẳn.", "brc-bleeding", "skds-bleeding") },
      { text: text("Leave it and press on both sides of it", "Để yên và đè hai bên"), right: true, say: said("Yes. Push the edges of the wound towards it.", "Đúng. Đè cho mép vết thương ép sát vào nó.", "sja-bleeding", "skds-bleeding") },
      { text: text("Touch nothing until the ambulance is there", "Không đụng gì hết, chờ xe cấp cứu"), right: false, say: said("Leave the metal alone, but press beside it now.", "Đừng đụng khúc kim loại, nhưng phải đè hai bên ngay.", "sja-bleeding", "rcuk-first-aid") },
    ],
    then: { story: text("Somebody hands you two clean shirts.", "Có người đưa bạn hai cái áo sạch."), do: press(30, "Press for thirty seconds with both hands.", "Đè bằng hai tay ba mươi giây.") },
  },
  {
    id: "workshop-grinder",
    topic: "wound-pressure",
    story: text(
      "In the workshop a machine has cut deep into a man's upper arm. You press with your whole weight, a second towel is on top, and still the blood pours between your fingers.",
      "Trong xưởng, máy mài chém trúng cánh tay. Bạn đè bằng cả sức nặng của người, đã đắp thêm khăn thứ hai mà máu vẫn tuôn qua kẽ tay.",
    ),
    question: text("What helps now?", "Giờ làm cách nào?"),
    answers: [
      { text: text("A band between the wound and the body, turned until the bleeding stops", "Cột dải vải giữa vết thương và thân người, xoắn tới khi ngưng chảy"), right: true, say: said("Yes. Five to seven centimetres from the wound, not on the joint, and write down the time.", "Đúng. Cách vết thương 5 tới 7 cm, không cột ngay khớp, và ghi lại giờ.", "rcuk-first-aid", "sja-life-bleeding") },
      { text: text("A third and a fourth towel", "Đắp thêm khăn thứ ba, thứ tư"), right: false, say: said("Your pressure does not hold this one. On an arm a tourniquet comes now.", "Đè không cầm nổi vết này. Ở cánh tay thì tới lúc dùng ga rô.", "rcuk-first-aid", "who-first-aid") },
      { text: text("Tobacco on the wound", "Đắp thuốc lá lên vết thương"), right: false, say: said("No. That brings dirt into the wound and stops nothing.", "Không. Vậy chỉ làm nhiễm trùng vết thương.", "skds-wounds") },
    ],
    then: { story: text("Until the band is ready, your hands are the only thing that holds the blood.", "Trong lúc người kia chuẩn bị dải vải, chỉ có tay bạn chặn máu."), do: press(30, "Press for thirty seconds as hard as you can.", "Đè hết sức trong ba mươi giây.") },
  },
  {
    id: "belt-on-the-leg",
    topic: "wound-pressure",
    story: text(
      "A tight belt holds the bleeding on a man's leg. After ten minutes his brother wants to open it for a moment, so that the leg does not die. The ambulance is still on its way.",
      "Dây nịt siết chặt đang cầm máu ở chân một anh. Được mười phút, người em đòi nới ra một chút cho chân khỏi chết. Xe cấp cứu vẫn đang trên đường.",
    ),
    question: text("What do you tell him?", "Bạn nói gì với người em?"),
    answers: [
      { text: text("Open it for one minute, then close it again", "Nới một phút rồi siết lại"), right: false, say: said("No. The bleeding starts again at once.", "Không. Nới ra là máu chảy lại liền.", "sja-life-bleeding") },
      { text: text("Pull it off, it has bled long enough", "Tháo ra luôn, cầm máu vậy đủ rồi"), right: false, say: said("No. Only a health professional takes it off.", "Không. Chỉ nhân viên y tế mới được tháo.", "rcuk-first-aid", "who-first-aid") },
      { text: text("It stays closed, and we write down the time", "Để nguyên, và ghi lại giờ cột"), right: true, say: said("Yes. The crew has to know where it is and since when.", "Đúng. Nhân viên cấp cứu cần biết cột ở đâu và từ lúc nào.", "rcuk-first-aid", "who-first-aid") },
    ],
    then: { story: text("On his forearm there is a second wound that bleeds.", "Trên cẳng tay anh ấy còn một vết thương đang chảy máu."), do: press(30, "Press on it for thirty seconds with both hands.", "Đè lên đó bằng hai tay ba mươi giây.") },
  },
  {
    id: "gone-quiet",
    topic: "wound-pressure",
    story: text(
      "You have pressed on a deep wound for minutes, and it hardly bleeds any more. The man was pale and restless. Now he is quiet. He does not answer and only gasps.",
      "Bạn đè vết thương sâu được mấy phút, máu gần như ngưng chảy. Nãy giờ anh ấy tái mét, bồn chồn. Giờ im lặng. Gọi không trả lời, lâu lâu mới hớp một hơi.",
    ),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Go on pressing, the wound is more important", "Cứ đè tiếp, vết thương quan trọng hơn"), right: false, say: said("Without a heartbeat no blood reaches the brain. Let somebody else press on the wound, and push on the chest.", "Tim không đập thì máu không lên não. Nhờ người khác đè vết thương, còn bạn ép tim.", "sja-bleeding", "rcuk-questions") },
      { text: text("Lay him flat, begin compressions, let somebody else press", "Đặt nằm ngửa, ép tim, nhờ người khác đè"), right: true, say: said("Yes. One on the chest, one on the wound.", "Đúng. Một người ép tim, một người đè vết thương.", "sja-bleeding", "rcuk-bls") },
      { text: text("Turn him onto the side, so that he can rest", "Cho nằm nghiêng để nghỉ"), right: false, say: said("Gasping is not breathing. He has to lie on his back.", "Lâu lâu mới hớp một hơi thì không phải là thở. Phải để nằm ngửa.", "rcuk-first-aid") },
    ],
    then: { story: text("A colleague takes over the wound.", "Một đồng nghiệp đè vết thương thay bạn."), do: push },
  },

  /* ---------------------------------------------------- onto the side */
  {
    id: "after-the-party",
    topic: "recovery-position",
    story: text(
      "After the party your friend lies on his back on the sofa and smells of beer. You call him and shake him, and he does not react. His chest rises and falls evenly.",
      "Tàn tiệc, bạn của bạn nằm ngửa trên ghế sô pha, nồng mùi bia. Bạn kêu, bạn lay mà không phản ứng. Ngực vẫn lên xuống đều.",
    ),
    question: text("What does he need?", "Bạn ấy cần gì?"),
    answers: [
      { text: text("Sleep, and a bucket beside him", "Ngủ một giấc, để cái thau kế bên"), right: false, say: said("If he vomits on his back, it can block his airway. He would not wake up.", "Nằm ngửa mà ói là bít đường thở. Bạn ấy sẽ không tự tỉnh dậy đâu.", "brc-breathing", "sja-recovery") },
      { text: text("Strong coffee", "Một ly cà phê đậm"), right: false, say: said("Somebody who does not react cannot swallow.", "Người không phản ứng thì không nuốt được.", "skds-seizure", "rcuk-first-aid") },
      { text: text("Onto the side, and an ambulance", "Cho nằm nghiêng và gọi cấp cứu"), right: true, say: said("Yes. On the side his airway stays open.", "Đúng. Nằm nghiêng thì đường thở được thông.", "sja-recovery", "rcuk-first-aid") },
    ],
    then: { story: text("The operator asks you to turn him now.", "Điều phối viên kêu bạn lật ngay."), do: side("Turn somebody at home onto the side. Arm, cheek, knee, roll, head back.", "Lật một người trong nhà nằm nghiêng. Tay, má, đầu gối, lật, ngửa đầu.") },
  },
  {
    id: "seizure-over",
    topic: "recovery-position",
    story: text(
      "At the bus stop a young woman fell, and her whole body shook. The seizure is over now. She breathes evenly, but she does not wake up yet. Somebody holds a bottle of water to her lips.",
      "Ở trạm xe buýt, một chị vừa lên cơn co giật. Giờ hết giật rồi. Chị thở đều nhưng chưa tỉnh. Có người kê chai nước vào miệng chị.",
    ),
    question: text("What is right?", "Làm gì mới đúng?"),
    answers: [
      { text: text("A sip of water, that wakes her", "Cho uống một ngụm cho tỉnh"), right: false, say: said("Nothing into the mouth before she is fully awake.", "Chưa tỉnh hẳn thì không cho gì vào miệng.", "skds-seizure", "rcuk-first-aid") },
      { text: text("Onto the side, and stay with her", "Cho nằm nghiêng và ở bên cạnh"), right: true, say: said("Yes. Somebody calls the ambulance, and you watch her breathing until she is awake again.", "Đúng. Nhờ một người gọi cấp cứu, còn bạn canh nhịp thở tới khi chị tỉnh lại.", "skds-seizure", "rcuk-bls") },
      { text: text("Hold her arms, in case it comes back", "Giữ chặt tay chị, lỡ giật lại"), right: false, say: said("Never hold somebody down in a seizure. Move hard things away.", "Đừng đè giữ người đang co giật. Dẹp đồ cứng ra xa thôi.", "skds-seizure", "icrc-first-aid") },
    ],
    then: { story: text("People make room for you.", "Mọi người dạt ra cho bạn."), do: side("Turn somebody at home onto the side in less than twenty seconds.", "Lật một người trong nhà nằm nghiêng trong chưa tới hai mươi giây.") },
  },
  {
    id: "off-the-ladder",
    topic: "recovery-position",
    story: text(
      "A painter has fallen three metres from the ladder onto the tiles. He does not answer. He breathes evenly, and nothing is in his mouth.",
      "Anh thợ sơn té thang từ độ cao ba mét xuống nền gạch. Gọi không trả lời. Anh thở đều, trong miệng không có gì.",
    ),
    question: text("Do you turn him?", "Có lật anh ấy không?"),
    answers: [
      { text: text("Not now. I hold his head still and watch the breathing", "Chưa. Tôi giữ đầu đừng cho xoay và canh nhịp thở"), right: true, say: said("Yes, with the ambulance on speaker. His neck may be hurt. You turn him only if he vomits or the airway closes.", "Đúng, và gọi cấp cứu, bật loa ngoài. Cổ anh có thể bị thương. Chỉ lật khi anh ói hoặc đường thở bị nghẹt.", "rcuk-first-aid", "sja-recovery") },
      { text: text("Yes, quickly onto the side as always", "Có, lật nghiêng thật nhanh như mọi khi"), right: false, say: said("After such a fall leave him as he lies while his airway is free.", "Té như vậy thì cứ để yên, miễn là đường thở còn thông.", "rcuk-first-aid", "erc-everyone") },
      { text: text("I help him to sit up against the wall", "Đỡ anh ngồi dựa vào tường"), right: false, say: said("No. Every movement of the neck can do harm.", "Không. Cổ mà cử động là có thể nặng thêm.", "rcuk-first-aid", "skds-seizure") },
    ],
    then: { story: text("Four minutes later he vomits.", "Bốn phút sau anh ói."), do: side("Now he has to be turned. Practise it with somebody, the head and the back in one line.", "Giờ thì phải lật. Tập với một người, giữ đầu và lưng thẳng một đường.") },
  },
  {
    id: "seventh-month",
    topic: "recovery-position",
    story: text(
      "In the queue at the bank a pregnant woman sinks to the floor. She does not answer and breathes evenly.",
      "Đang xếp hàng ở ngân hàng, một chị có bầu ngã xuống sàn. Gọi không trả lời, thở vẫn đều.",
    ),
    question: text("How do you lay her?", "Cho chị nằm thế nào?"),
    answers: [
      { text: text("On her back, legs on a chair", "Nằm ngửa, gác chân lên ghế"), right: false, say: said("She does not answer, so she belongs on the side, and the airway stays open.", "Chị gọi không trả lời nên phải nằm nghiêng cho thông đường thở.", "rcuk-first-aid", "sja-recovery") },
      { text: text("On the right side", "Nghiêng bên phải"), right: false, say: said("For a pregnant woman take the left.", "Có bầu thì chọn bên trái.", "who-first-aid") },
      { text: text("On the left side", "Nghiêng bên trái"), right: true, say: said("Yes. A pregnant woman lies on her left side.", "Đúng. Phụ nữ có bầu thì cho nằm nghiêng bên trái.", "who-first-aid") },
    ],
    then: { story: text("A clerk calls the ambulance, and the guard brings a jacket to cover her.", "Một nhân viên gọi cấp cứu, chú bảo vệ đem áo khoác lại đắp."), do: side("Turn somebody at home onto the left side.", "Lật một người trong nhà nằm nghiêng bên trái.") },
  },
  {
    id: "breath-changes",
    topic: "recovery-position",
    story: text(
      "He lies on his side as you have learned it, and you look at his chest every minute. In the sixth minute it no longer moves. After a while comes one gasp.",
      "Anh ấy nằm nghiêng đúng như bạn đã học, mỗi phút bạn coi ngực một lần. Tới phút thứ sáu thì ngực hết nhúc nhích. Một hồi lâu mới há miệng hớp một hơi.",
    ),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Roll him onto the back and push", "Lật nằm ngửa và ép tim"), right: true, say: said("Yes, at once. This is why you stayed.", "Đúng, làm liền. Bạn ở lại là vì lúc này đây.", "rcuk-bls", "rcuk-children") },
      { text: text("Tilt his head a little more and wait", "Ngửa đầu thêm chút rồi chờ"), right: false, say: said("One gasp in a long while is not breathing. Do not wait.", "Lâu lâu mới hớp một hơi thì không phải là thở. Đừng chờ.", "erc-everyone", "rcuk-bls") },
      { text: text("Turn him onto the other side", "Lật qua bên kia"), right: false, say: said("On neither side can anybody push. He has to lie on his back.", "Nằm nghiêng bên nào cũng không ép tim được. Phải để nằm ngửa.", "rcuk-first-aid") },
    ],
    then: { story: text("He lies on his back, the phone is on speaker.", "Anh ấy nằm ngửa, điện thoại bật loa ngoài."), do: push },
  },
];
