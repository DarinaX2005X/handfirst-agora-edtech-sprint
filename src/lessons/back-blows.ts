import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** Choking, first half: recognise it, let a strong cough work, then five blows. */
export const backBlows: Lesson = {
  id: "back-blows",
  slug: "back-blows",
  title: text("Back blows for choking", "Vỗ lưng khi mắc nghẹn"),
  able: text(
    "Learn to see the difference between a harmless cough and real choking, and to give five firm blows on the back.",
    "Học cách phân biệt ho sặc bình thường với mắc nghẹn thật, và vỗ lưng năm cái dứt khoát.",
  ),
  steps: [
    // A woman of about thirty at a small table with a bowl of soup. She has jumped up, both hands at her throat, the mouth open, no sound. The helper stands half a metre before her and looks into her face.
    {
      id: "ask",
      name: text("Ask", "Hỏi"),
      title: text("Suddenly she is silent", "Chị ấy bỗng im bặt"),
      line: said(
        "A woman at the next table stops in the middle of a sentence and grabs her throat. Look her in the face and ask: are you choking?",
        "Chị ngồi bàn kế bên đang nói thì nín ngang, hai tay ôm cổ. Nhìn thẳng mặt chị ấy và hỏi: chị bị nghẹn hả?",
        "rcuk-first-aid",
        "sja-choking",
      ),
      say: text("Ask loudly: are you choking?", "Hỏi to: chị bị nghẹn hả?"),
      why: said("Somebody who chokes cannot call you. She can only nod or point at her throat.", "Người bị nghẹn không kêu bạn được. Chị ấy chỉ gật đầu hoặc chỉ vào cổ.", "sja-choking", "rcuk-first-aid"),
      picture: "choking-found",
      task: {
        kind: "act",
        act: text("Ask her", "Hỏi chị ấy"),
        times: 1,
        done: said("She nods and makes no sound. Something closes her airway.", "Chị ấy gật đầu, không ra tiếng. Có gì đó đang bít đường thở.", "rcuk-first-aid"),
      },
    },
    // Four short scenes with different people from the chest up: a man coughs loudly and red in the face; a girl coughs and says "I'm fine"; a woman coughs without any sound; a man no longer coughs, his lips are blue.
    {
      id: "cough",
      name: text("Cough", "Tiếng ho"),
      title: text("When do you help?", "Khi nào thì giúp?"),
      line: said(
        "A strong cough often brings the food up by itself. The white arcs beside the mouth are what you hear. Begin with the blows only when the cough does not work any more.",
        "Ho mạnh thì nhiều khi tự tống được miếng đồ ăn ra. Mấy vạch trắng bên miệng là tiếng bạn nghe được. Chỉ vỗ lưng khi ho không còn tác dụng.",
        "medline-choking",
        "rcuk-first-aid",
      ),
      must: said("Do not wait for silence. When the cough gets weak, help at once.", "Đừng chờ tới lúc im hẳn. Ho yếu đi là phải giúp liền.", "rcuk-first-aid", "nhi-trung-uong"),
      say: text("Strong cough: let her cough. Weak or silent: help now.", "Còn ho mạnh thì để ho. Ho yếu hoặc không ra tiếng thì giúp liền."),
      wrong: said("Do not hit somebody who still coughs loudly. Stay close and tell him to go on coughing.", "Đừng vỗ lưng người còn đang ho lớn. Đứng sát bên và kêu họ ho tiếp.", "nhi-trung-uong", "msd-choking"),
      picture: "choking-cough",
      task: {
        kind: "react",
        act: text("Help now", "Giúp liền"),
        rounds: [
          {
            show: "loud-cough",
            press: false,
            right: said("Right. He coughs loudly, so air is getting through. Encourage him.", "Đúng. Anh ấy ho lớn, vậy là còn hơi. Động viên anh ấy ho tiếp.", "rcuk-first-aid", "msd-choking"),
            wrong: said("Too early. He coughs loudly, so air is getting through. Encourage him to go on.", "Sớm quá. Anh ấy ho lớn, vậy là còn hơi. Kêu anh ấy ho tiếp.", "rcuk-first-aid", "msd-choking"),
          },
          {
            show: "silent-cough",
            press: true,
            right: said("Now. The chest works and no sound comes out.", "Đúng lúc. Chị ấy gồng người lên ho mà không ra tiếng nào.", "sja-choking", "rcuk-first-aid"),
            wrong: said("Her chest worked and no sound came out. That was the moment to act.", "Chị ấy gồng người lên ho mà không ra tiếng nào. Đó là lúc phải giúp liền.", "sja-choking", "rcuk-first-aid"),
          },
          {
            show: "speaks",
            press: false,
            right: said("Right. Somebody who can speak gets air.", "Đúng. Còn nói được là còn thở được.", "sja-choking", "msd-choking"),
            wrong: said("Too early. She spoke, so she gets air.", "Sớm quá. Chị ấy nói được, vậy là còn thở được.", "sja-choking", "msd-choking"),
          },
          {
            show: "blue-lips",
            press: true,
            right: said("Now. He no longer coughs, and his lips turn blue.", "Đúng lúc. Anh ấy hết ho nổi, môi tím dần.", "msd-choking", "nhi-trung-uong"),
            wrong: said("He had stopped coughing and his lips turned blue. There is no time to wait.", "Anh ấy hết ho nổi, môi tím dần. Không chờ được nữa.", "msd-choking", "nhi-trung-uong"),
          },
        ],
      },
    },
    // The helper stands at the woman's side and a little behind her, one arm across her chest from below. The woman bends forward from the hips until the head is lower than the chest.
    {
      id: "lean",
      name: text("Lean", "Cúi người"),
      title: text("Bend her forward", "Cho chị ấy cúi xuống"),
      line: said(
        "Stand beside her and a little behind. Hold her chest with one hand and bend her well forward, until her back is almost level.",
        "Đứng bên hông, hơi lui ra sau. Một tay đỡ trước ngực và cho chị ấy cúi hẳn người xuống, lưng gần như nằm ngang.",
        "sja-choking",
        "medline-choking",
      ),
      must: said("A baby under one year is held quite differently: face down on your forearm, the head low. It has a lesson of its own.", "Em bé dưới một tuổi thì giữ khác hẳn: nằm sấp trên cẳng tay, đầu thấp. Có bài học riêng cho em bé.", "rcuk-children", "sja-baby-choking"),
      say: text("One hand on her chest. Bend her well forward.", "Một tay đỡ ngực. Cho cúi hẳn người xuống."),
      picture: "choking-lean",
      task: {
        kind: "act",
        act: text("Bend her forward", "Cho cúi xuống"),
        times: 1,
        done: said("Good. Your other hand is free for the blows.", "Được rồi. Tay kia của bạn rảnh để vỗ.", "sja-choking"),
      },
    },
    // From behind and above: the bent back of the woman with both shoulder blades. A hand moves over it.
    {
      id: "where",
      name: text("Place", "Chỗ vỗ"),
      title: text("Where do you hit?", "Vỗ vào đâu?"),
      line: said("Put your finger or the mouse on the hand in the picture and pull it to the place between the two shoulder blades. You hit with the heel of the hand, the hard part next to the wrist.", "Đặt ngón tay hoặc chuột lên bàn tay trong hình rồi kéo tới chỗ giữa hai xương bả vai. Vỗ bằng gót bàn tay, tức là phần cứng sát cổ tay.", "rcuk-first-aid", "sja-choking", "brc-choking"),
      say: text("Heel of the hand, between the shoulder blades.", "Gót bàn tay, ngay giữa hai bả vai."),
      picture: "choking-place",
      task: {
        kind: "place",
        far: { along: text("cm too low", "cm thấp quá"), back: text("cm too high, near the neck", "cm cao quá, sát cổ"), side: text("cm away from the middle", "cm lệch khỏi giữa lưng") },
        done: said("Here. Between the shoulder blades, with the heel of the hand.", "Đúng chỗ rồi. Giữa hai bả vai, bằng gót bàn tay.", "rcuk-first-aid", "brc-choking"),
      },
    },
    // The same two from the side. The helper's arm swings back wide and strikes; the woman's body jerks a little with every blow.
    {
      id: "five",
      name: text("Five blows", "Vỗ năm cái"),
      title: text("Five real blows", "Năm cái thật mạnh"),
      line: said(
        "Swing back and hit. Each blow is one of its own, and after each you look whether it has come out. Up to five.",
        "Vung tay ra rồi vỗ mạnh. Từng cái một, xong mỗi cái thì nhìn coi vật đó văng ra chưa. Tối đa năm cái.",
        "sja-choking",
        "rcuk-first-aid",
      ),
      say: text("Five hard blows. Look after each one.", "Vỗ mạnh năm cái. Xong mỗi cái thì nhìn."),
      why: said("The blow shakes the airway and raises the pressure in it. Often this is enough to drive the thing out.", "Cú vỗ làm đường thở rung lên và tăng áp lực bên trong. Nhiều khi vậy là đủ đẩy vật đó ra.", "brc-choking"),
      wrong: said("Most people hit too lightly, because they want to be polite. Hit hard.", "Nhiều người ngại nên chỉ vỗ nhẹ. Phải vỗ thật mạnh.", "brc-choking"),
      picture: "choking-blows",
      task: {
        kind: "strike",
        act: text("Hit", "Vỗ"),
        times: 5,
        fast: text("That was too quick. Swing back first.", "Nhanh quá. Vung tay ra trước đã."),
        done: said("Five blows. She still gets no air.", "Đủ năm cái. Chị ấy vẫn chưa thở được.", "rcuk-first-aid"),
      },
    },
    // The woman stands bent, the hands on the table. A man in an apron has come and looks at the helper, ready to do something.
    {
      id: "next",
      name: text("Still stuck", "Vẫn kẹt"),
      title: text("It is still stuck", "Vẫn còn kẹt"),
      line: said("The blows did not help. A man from the kitchen has come. What happens now?", "Vỗ rồi mà chưa ra. Có anh trong bếp chạy tới. Giờ làm gì?", "rcuk-first-aid", "msd-choking"),
      must: said("If she goes limp and no longer reacts, lower her to the ground and begin compressions.", "Nếu chị ấy lả đi, không còn phản ứng, thì đỡ nằm xuống đất và ép tim liền.", "rcuk-first-aid", "brc-choking"),
      say: text("He calls the ambulance. You change to the belly.", "Anh kia gọi cấp cứu. Bạn chuyển qua ép bụng."),
      picture: "choking-next",
      task: {
        kind: "choose",
        options: [
          { text: text("He calls the ambulance", "Nhờ anh ấy gọi cấp cứu"), right: true, say: said("Yes. As soon as there are two of you, one calls. If you are alone, call after the first five blows and five thrusts.", "Đúng. Có hai người thì một người gọi liền. Có một mình thì vỗ năm, ép năm xong rồi gọi.", "msd-choking", "rcuk-first-aid") },
          { text: text("I go on with five thrusts on the belly", "Tôi chuyển qua ép bụng năm cái"), right: true, say: said("Yes. That is the next lesson. Five blows and five thrusts take turns. A baby, a pregnant woman and somebody you cannot reach around get them on the breastbone and never on the belly.", "Đúng. Đó là bài kế tiếp. Vỗ năm cái, ép năm cái, cứ luân phiên. Em bé, phụ nữ có bầu và người to quá ôm không hết thì ấn ở xương ức, không ép bụng.", "rcuk-first-aid", "sja-choking", "rcuk-questions", "medline-choking") },
          { text: text("I put a finger into her mouth", "Tôi thò ngón tay vào móc họng"), right: false, say: said("No. A blind finger can push it deeper. Take out only what you can see.", "Không. Không thấy mà móc đại thì có thể đẩy nó xuống sâu hơn. Thấy rõ mới lấy ra.", "rcuk-first-aid", "skds-longan") },
        ],
      },
    },
  ],
  inside: [
    { show: "airway-closed", text: said("A piece of food closes the airway. No air gets into the lungs or out of them.", "Miếng đồ ăn bít đường thở. Không khí không vào phổi, cũng không ra được.", "sja-choking", "brc-choking") },
    { show: "blow-shakes", text: said("A blow on the back shakes the airway and raises the pressure behind the food.", "Cú vỗ lưng làm đường thở rung và tăng áp lực phía sau miếng đồ ăn.", "brc-choking") },
    { show: "airway-open", text: said("The food jumps out and she can breathe again.", "Miếng đồ ăn bật ra và chị ấy thở lại được.", "brc-choking") },
  ],
  signs: [
    { how: "see", text: said("Somebody who was eating suddenly cannot speak and grabs the throat.", "Người đang ăn bỗng không nói được, hai tay ôm cổ.", "rcuk-first-aid", "sja-choking") },
    { how: "hear", text: said("The cough has no sound, or there is no cough any more.", "Ho không ra tiếng, hoặc hết ho luôn.", "rcuk-first-aid") },
    { how: "ask", text: said("You ask whether she is choking, and she only nods.", "Hỏi có bị nghẹn không thì chỉ gật đầu.", "rcuk-first-aid") },
    { how: "see", text: said("The lips and the face turn blue.", "Môi và mặt tím dần.", "msd-choking", "nhi-trung-uong") },
  ],
  advice: [ADVICE["drink-it-down"], ADVICE["swallow-rice"], ADVICE["finger-in-mouth"], ADVICE["stroke-the-chest"], ADVICE["pat-gently"], ADVICE["squeeze-while-coughing"]],
  call: [
    { fact: "place", say: text("The noodle shop at the corner of Lê Văn Sỹ and Trần Quang Diệu.", "Quán hủ tiếu ngay góc Lê Văn Sỹ với Trần Quang Diệu.") },
    { fact: "what", say: text("A woman is choking on food. She cannot speak and cannot cough.", "Có chị bị mắc nghẹn đồ ăn, không nói được, không ho được.") },
    { fact: "breathing", say: text("She gets no air, but she is still standing.", "Chị ấy không thở được, nhưng còn đứng.") },
    { fact: "more", say: text("We give her five blows on the back and five thrusts on the belly, in turns.", "Tụi tôi đang vỗ lưng năm cái rồi ép bụng năm cái, luân phiên.") },
  ],
  others: [
    { who: text("A child over one year", "Trẻ trên một tuổi"), text: said("The same, with less force for a small child. Kneel down so that you are at its height.", "Cũng vậy, trẻ nhỏ thì vỗ nhẹ tay hơn. Quỳ xuống cho ngang tầm bé.", "brc-choking", "medline-choking") },
    { who: text("A baby under one year", "Em bé dưới một tuổi"), text: said("Quite different: face down on your forearm, the head lower than the chest. Never press on the belly.", "Khác hẳn: để bé nằm sấp trên cẳng tay, đầu thấp hơn ngực. Không bao giờ ép bụng.", "rcuk-children", "sja-baby-choking", "brc-choking") },
    { who: text("A pregnant woman, or somebody you cannot reach around", "Phụ nữ mang thai, hoặc người to quá ôm không hết"), text: said("The blows are the same. The thrusts after them go on the breastbone and not on the belly.", "Vỗ lưng thì y như vậy. Sau đó ấn ở xương ức chứ không ép bụng.", "rcuk-questions", "medline-choking") },
    { who: text("If you are choking and nobody is there", "Nếu chính bạn bị nghẹn mà không có ai"), text: said("Call and put the phone on speaker. Press your own fist sharply inwards and upwards above the belly button.", "Bấm gọi cấp cứu, bật loa ngoài. Tự lấy nắm đấm ép mạnh vào trong và lên trên, ngay phía trên rốn.", "medline-choking", "rcuk-first-aid") },
  ],
  stop: [
    said("As soon as she coughs, speaks or breathes, stop hitting.", "Hễ chị ấy ho được, nói được hay thở được thì ngưng vỗ.", "rcuk-first-aid", "rcuk-children"),
    said("If five blows do not help, change to five thrusts on the belly. For a baby, a pregnant woman and somebody you cannot reach around they go on the breastbone.", "Vỗ năm cái không ra thì chuyển qua ép bụng năm cái. Với em bé, phụ nữ có bầu và người to quá ôm không hết thì ấn ở xương ức.", "rcuk-first-aid", "rcuk-children", "rcuk-questions"),
    said("If she goes limp and no longer reacts, lower her to the ground, make sure the ambulance is called and begin compressions.", "Nếu chị ấy lả đi, không còn phản ứng, thì đỡ nằm xuống đất, coi lại đã gọi cấp cứu chưa, rồi bắt đầu ép tim.", "rcuk-first-aid", "brc-choking"),
    said("If she goes on coughing afterwards, swallows badly or still feels something in the throat, she has to see a doctor. A piece may still be inside.", "Ra rồi mà chị ấy còn ho hoài, nuốt khó hay thấy vướng trong cổ thì phải đi bác sĩ. Có thể còn sót một miếng bên trong.", "ifrc-first-aid", "skds-choking"),
  ],
  home: {
    things: text("A firm cushion and a chair with a back", "Một cái gối cứng và cái ghế có lưng dựa"),
    prepare: text("Put the chair beside you and stand the cushion up against its back. That is the back you hit.", "Đặt cái ghế bên cạnh bạn, dựng cái gối đứng dựa vào lưng ghế. Coi đó là cái lưng để vỗ."),
    safety: text("Practise on the cushion only, never on a person who is not choking.", "Chỉ tập trên gối, tuyệt đối không tập trên người đang khỏe."),
  },
};
