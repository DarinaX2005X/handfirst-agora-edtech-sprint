import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** Choking, second half: when five blows have not helped. */
export const abdominalThrusts: Lesson = {
  id: "abdominal-thrusts",
  slug: "abdominal-thrusts",
  title: text("Thrusts for choking", "Ép bụng khi mắc nghẹn"),
  able: text(
    "You can give five sharp pulls from behind in the right place, and you know who must never get them.",
    "Bạn biết đứng sau lưng ép năm cái dứt khoát, đúng chỗ, và biết ai thì không bao giờ được ép bụng.",
  ),
  steps: [
    // Four people, one after another, standing and holding their throats, seen from the front to the knees: a man of forty; a woman in the last months of pregnancy; a boy of about seven; a baby on an arm.
    {
      id: "who",
      name: text("Who", "Ai được ép"),
      title: text("Belly or not?", "Ép bụng được không?"),
      line: said(
        "Five blows on the back have not helped. Now come thrusts on the belly, and some people must not get them. Decide for each.",
        "Vỗ lưng năm cái rồi mà chưa ra. Giờ tới ép bụng, nhưng có người không được ép. Bạn quyết định từng người.",
        "rcuk-first-aid",
        "medline-choking",
      ),
      say: text("Never the belly of a baby or a pregnant woman.", "Không ép bụng em bé và phụ nữ có bầu."),
      picture: "thrust-who",
      task: {
        kind: "tell",
        choices: [text("Thrusts on the belly", "Ép bụng"), text("Not on the belly", "Không ép bụng")],
        rounds: [
          {
            show: "man",
            is: 0,
            right: said("Yes. For him the belly is right.", "Đúng. Với anh ấy thì ép bụng được.", "rcuk-first-aid"),
            wrong: said("For a man like him the belly is right.", "Với một người đàn ông như vậy thì ép bụng được.", "rcuk-first-aid"),
          },
          {
            show: "pregnant",
            is: 1,
            right: said("Yes. She gets the thrusts on the middle of the breastbone, the bone in the middle of the chest.", "Đúng. Với chị ấy thì ấn ở giữa xương ức, tức là ngay giữa ngực.", "medline-choking", "korea-bls"),
            wrong: said("She is pregnant. The thrusts go on the middle of the breastbone, the bone in the middle of the chest.", "Chị ấy có bầu. Phải ấn ở giữa xương ức, tức là ngay giữa ngực.", "medline-choking", "korea-bls"),
          },
          {
            show: "boy",
            is: 0,
            right: said("Yes. From one year on, with less force.", "Đúng. Từ một tuổi trở lên thì được, nhưng nhẹ tay hơn.", "rcuk-children", "msd-choking"),
            wrong: said("From one year on the belly is right, with less force than for an adult.", "Từ một tuổi trở lên thì ép bụng được, nhẹ tay hơn người lớn.", "rcuk-children", "msd-choking"),
          },
          {
            show: "baby",
            is: 1,
            right: said("Yes. A baby gets five pushes on the chest with two thumbs.", "Đúng. Em bé thì ấn ngực năm cái bằng hai ngón cái.", "rcuk-children", "skds-parents"),
            wrong: said("Never on a baby. It gets five pushes on the chest with two thumbs.", "Em bé thì không bao giờ. Ấn ngực năm cái bằng hai ngón cái.", "rcuk-children", "skds-parents"),
          },
        ],
      },
    },
    // The man stands, bent a little forward. The helper stands close behind him, one foot between his feet, both arms around his waist.
    {
      id: "behind",
      name: text("Behind him", "Đứng sau"),
      title: text("Get behind him", "Ra đứng sau lưng"),
      line: said(
        "Tell him what you are going to do. Stand close behind him, put both arms around his waist and let him lean forward.",
        "Nói cho anh ấy biết bạn sắp làm gì. Đứng sát sau lưng, vòng hai tay qua eo và để anh ấy hơi cúi tới trước.",
        "sja-choking",
        "rcuk-children",
      ),
      say: text("Close behind him, both arms around the waist.", "Đứng sát sau lưng, vòng hai tay qua eo."),
      picture: "thrust-behind",
      task: {
        kind: "act",
        act: text("Arms around his waist", "Vòng tay qua eo"),
        times: 1,
        done: said("You stand firmly. Now the fist.", "Đứng vững rồi. Giờ nắm bàn tay lại.", "sja-choking"),
      },
    },
    // From the front: the man's belly and lower ribs. The helper's fist moves over it, the thumb side towards the belly; the belly button and the end of the breastbone can be seen under the thin shirt.
    {
      id: "fist",
      name: text("Fist", "Nắm đấm"),
      title: text("Where does it go?", "Đặt nắm đấm ở đâu?"),
      line: said(
        "Put your finger or the mouse on the fist in the picture and pull it to the middle between the belly button and the lower end of the breastbone. The thumb side lies against the belly. The other hand holds the fist.",
        "Đặt ngón tay hoặc chuột lên nắm đấm trong hình rồi kéo tới chỗ giữa rốn và đầu dưới xương ức. Phía ngón cái áp vào bụng. Tay kia nắm chặt bên ngoài.",
        "rcuk-children",
        "sja-choking",
        "medline-choking",
      ),
      say: text("Fist above the belly button. Hold it with the other hand.", "Nắm đấm đặt trên rốn. Tay kia nắm chặt bên ngoài."),
      picture: "thrust-fist",
      task: {
        kind: "place",
        far: { along: text("cm too low", "cm thấp quá"), back: text("cm too high, on the bone", "cm cao quá, đụng xương ức"), side: text("cm away from the middle", "cm lệch khỏi giữa bụng") },
        done: said("Here, in the soft part below the breastbone.", "Đúng chỗ rồi, ngay phần mềm phía dưới xương ức.", "rcuk-children", "sja-choking"),
      },
    },
    // From the side: the helper's hands jerk inwards and upwards, the man's body lifts a little with every pull.
    {
      id: "pull",
      name: text("Five pulls", "Năm cái"),
      title: text("In and up, sharply", "Giật vào và lên"),
      line: said(
        "Pull inwards and upwards in one sharp movement and let go. Then the next. Up to five, and look each time whether it has come out.",
        "Giật mạnh một cái vào trong và hướng lên trên rồi thả ra. Rồi tới cái kế. Tối đa năm cái, mỗi lần đều nhìn coi ra chưa.",
        "rcuk-first-aid",
        "sja-choking",
      ),
      say: text("Pull sharply, in and up. Five times.", "Giật mạnh, vào trong và lên trên. Năm cái."),
      why: said("The pull squeezes the air out of the lungs. This air drives the food out from below.", "Cú giật ép không khí từ trong phổi ra. Luồng hơi đó đẩy miếng đồ ăn từ dưới lên.", "brc-choking", "msd-choking"),
      wrong: said("Squeezing slowly like a hug does nothing. Each pull is short and hard.", "Siết từ từ như ôm thì không ăn thua. Mỗi cái phải ngắn và mạnh.", "rcuk-children", "medline-choking"),
      picture: "thrust-pull",
      task: {
        kind: "strike",
        act: text("Pull", "Giật"),
        times: 5,
        fast: text("That was too quick. Let go first.", "Nhanh quá. Thả ra trước đã."),
        done: said("Five pulls. If it is still stuck, the blows on the back come again.", "Đủ năm cái. Còn kẹt thì quay lại vỗ lưng.", "rcuk-first-aid"),
      },
    },
    // Two small pictures side by side that take turns: five blows, five pulls. A third person holds a phone to the ear.
    {
      id: "turns",
      name: text("In turns", "Luân phiên"),
      title: text("What comes after what?", "Cái gì trước, cái gì sau?"),
      line: said("Blows and thrusts take turns until he can breathe. You are alone with him. Put it in order.", "Vỗ lưng và ép bụng luân phiên tới khi anh ấy thở được. Ở đó chỉ có bạn với anh ấy. Xếp lại cho đúng.", "rcuk-first-aid"),
      say: text("Five blows, five pulls, call, and again.", "Vỗ năm, ép năm, gọi cấp cứu, rồi làm lại."),
      picture: "thrust-turns",
      task: {
        kind: "order",
        items: [
          text("Tell him to cough", "Kêu anh ấy ho"),
          text("Five blows on the back", "Vỗ lưng năm cái"),
          text("Five pulls on the belly", "Ép bụng năm cái"),
          text("Call the ambulance on speaker", "Gọi cấp cứu, bật loa ngoài"),
          text("Five blows on the back again", "Vỗ lưng năm cái nữa"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("Yes. If somebody is with you, he calls right at the beginning.", "Đúng rồi. Có người bên cạnh thì nhờ gọi ngay từ đầu.", "rcuk-first-aid", "msd-choking"),
      },
    },
    // The man sits on a chair, breathing hard, a hand on his belly. A piece of meat lies on the ground. The helper squats before him.
    {
      id: "after",
      name: text("Afterwards", "Sau đó"),
      title: text("It is out", "Ra rồi"),
      line: said("After the third pull the piece of meat lies on the ground, and he breathes. He wants to go on eating. Is it over?", "Giật tới cái thứ ba thì miếng thịt văng ra đất, anh ấy thở được rồi. Anh đòi ăn tiếp. Vậy là xong chưa?", "rcuk-first-aid"),
      say: text("After thrusts he has to see a doctor.", "Bị ép bụng rồi thì phải đi bác sĩ khám."),
      picture: "thrust-after",
      task: {
        kind: "choose",
        options: [
          { text: text("He should see a doctor today", "Bữa nay phải đi bác sĩ khám"), right: true, say: said("Yes. The pulls can have hurt something inside that he does not feel yet.", "Đúng. Ép bụng có thể làm tổn thương bên trong mà giờ chưa thấy đau.", "rcuk-first-aid") },
          { text: text("Everything is fine, he can eat", "Ổn rồi, ăn tiếp được"), right: false, say: said("Not quite. After thrusts on the belly a doctor should have a look.", "Chưa đâu. Bị ép bụng rồi thì nên cho bác sĩ khám.", "rcuk-first-aid") },
        ],
      },
    },
    // The man has become heavy in the helper's arms, the head falls to the side. The helper lets him slide down along the leg to the ground.
    {
      id: "limp",
      name: text("He goes limp", "Lả người"),
      title: text("He cannot stand any more", "Anh ấy đứng hết nổi"),
      line: said("It does not always come out. This time his knees give way, and he no longer reacts. What do you do?", "Không phải lần nào cũng văng ra được. Lần này anh ấy khuỵu xuống, gọi không còn phản ứng. Bạn làm gì?", "rcuk-first-aid", "brc-choking"),
      say: text("Lay him down. Push on the chest at once.", "Đỡ nằm xuống. Ép tim liền."),
      why: said("The pushes on the chest also press air out of the lungs and may still bring the food up.", "Ép tim cũng đẩy hơi từ phổi ra, và vẫn có thể đẩy được miếng đồ ăn lên.", "erc-everyone", "korea-bls"),
      picture: "thrust-limp",
      task: {
        kind: "choose",
        options: [
          { text: text("Lower him to the ground and begin compressions", "Đỡ nằm xuống đất và bắt đầu ép tim"), right: true, say: said("Yes. From now on you do the same as for cardiac arrest, until the ambulance takes over. If you see the food in the mouth, take it out, but do not search for it.", "Đúng. Từ giờ làm y như với người ngưng tim, tới khi xe cấp cứu tới thay. Thấy miếng đồ ăn trong miệng thì lấy ra, không thấy thì đừng thò tay móc.", "rcuk-first-aid", "erc-everyone", "msd-choking") },
          { text: text("Hold him up and go on pulling", "Ráng giữ đứng và ép bụng tiếp"), right: false, say: said("No. Thrusts are for somebody who is awake.", "Không. Ép bụng chỉ dành cho người còn tỉnh.", "medline-choking", "rcuk-first-aid") },
          { text: text("Make sure the ambulance has been called", "Coi lại đã gọi cấp cứu chưa"), right: true, say: said("Yes, at the latest now. Speaker on, phone beside you.", "Đúng, trễ nhất là lúc này. Bật loa ngoài, để máy kế bên.", "rcuk-first-aid") },
        ],
      },
    },
  ],
  inside: [
    { show: "airway-closed", text: said("The food closes the airway, but there is still air below it in the lungs.", "Miếng đồ ăn bít đường thở, nhưng trong phổi bên dưới vẫn còn hơi.", "brc-choking") },
    { show: "thrust-pushes-air", text: said("The pull presses the belly inwards and upwards and squeezes this air out of the lungs.", "Cú giật ép bụng vào trong và lên trên, dồn hơi trong phổi ra ngoài.", "brc-choking", "msd-choking") },
    { show: "airway-open", text: said("The air pushes the food up and out.", "Luồng hơi đẩy miếng đồ ăn bật ra.", "brc-choking", "msd-choking") },
  ],
  signs: [
    { how: "see", text: said("Five blows on the back have not helped, and the person is still awake.", "Đã vỗ lưng năm cái mà chưa ra, và người đó còn tỉnh.", "rcuk-first-aid") },
    { how: "hear", text: said("No voice, no cough, no breath.", "Không nói, không ho, không thở được.", "sja-choking") },
  ],
  advice: [ADVICE["squeeze-pregnant-belly"], ADVICE["squeeze-baby-belly"], ADVICE["finger-in-mouth"], ADVICE["drink-it-down"], ADVICE["no-hospital"]],
  call: [
    { fact: "place", say: text("27 Phan Xích Long Street, the grill place with the red roof.", "Số 27 đường Phan Xích Long, quán nướng mái đỏ.") },
    { fact: "what", say: text("My friend is choking on a piece of meat. He cannot speak.", "Bạn tôi bị nghẹn miếng thịt, không nói được.") },
    { fact: "breathing", say: text("He gets no air. His lips are turning blue.", "Bạn tôi không thở được. Môi tím dần rồi.") },
    { fact: "more", say: text("I have given five blows and five thrusts. It is still stuck.", "Tôi vỗ lưng năm cái, ép bụng năm cái rồi. Vẫn còn kẹt.") },
  ],
  others: [
    { who: text("A pregnant woman", "Phụ nữ mang thai"), text: said("Put your arms around her chest, the fist on the middle of the breastbone, and pull straight back. Five times.", "Vòng tay quanh ngực, đặt nắm đấm ở giữa xương ức rồi giật thẳng về phía sau. Năm cái.", "medline-choking", "korea-bls") },
    { who: text("Somebody you cannot reach around", "Người to quá, ôm không hết"), text: said("The same as for a pregnant woman: on the middle of the breastbone.", "Làm như với phụ nữ mang thai: ở giữa xương ức.", "medline-choking", "korea-bls") },
    { who: text("A child over one year", "Trẻ trên một tuổi"), text: said("Kneel behind the child and use less force.", "Quỳ sau lưng bé và nhẹ tay hơn.", "msd-choking", "rcuk-children") },
    { who: text("A baby", "Em bé dưới một tuổi"), text: said("Never on the belly. Five pushes on the chest with two thumbs.", "Không bao giờ ép bụng. Ấn ngực năm cái bằng hai ngón cái.", "rcuk-children", "skds-parents") },
    { who: text("If it is you and nobody is there", "Nếu chính bạn bị nghẹn mà không có ai"), text: said("You can do it to yourself: fist above the belly button, the other hand on it, and pull sharply in and up.", "Bạn tự làm được: đặt nắm đấm trên rốn, tay kia nắm chặt bên ngoài, giật mạnh vào trong và lên trên.", "medline-choking") },
  ],
  stop: [
    said("As soon as he coughs, speaks or breathes, stop.", "Hễ anh ấy ho được, nói được hay thở được thì ngưng.", "rcuk-children", "rcuk-first-aid"),
    said("If he goes limp and no longer reacts, lower him to the ground and begin compressions.", "Nếu anh ấy lả đi, không còn phản ứng, thì đỡ nằm xuống đất và bắt đầu ép tim.", "rcuk-first-aid"),
  ],
  home: {
    things: text("A firm cushion", "Một cái gối cứng"),
    prepare: text("Hold the cushion in front of your belly, the fist in the middle, the other hand around it.", "Ôm cái gối trước bụng, đặt nắm đấm vào giữa gối, tay kia nắm chặt bên ngoài."),
    safety: said("Never practise on a person, because thrusts can cause injuries. Take a thick cushion, so that the force does not reach your own belly. Do not do this practice if you are pregnant or had an operation on your belly not long ago.", "Tuyệt đối không tập trên người, vì ép bụng có thể gây chấn thương. Chọn cái gối dày để lực giật không dội vào bụng bạn. Đang có bầu hoặc mới mổ bụng thì bỏ qua bài tập này.", "rcuk-first-aid", "rcuk-questions"),
  },
};
