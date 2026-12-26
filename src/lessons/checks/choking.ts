import { said, text } from "../say";
import type { Check } from "./types";

const blows = { with: "back-blows" as const, times: 5, say: text("Give five real blows on the cushion.", "Vỗ năm cái thật mạnh vào cái gối.") };
const thrusts = { with: "abdominal-thrusts" as const, times: 5, say: text("Give five sharp pulls into the cushion.", "Ôm cái gối trước bụng, giật mạnh năm cái.") };
const doll = (en: string, vi: string) => ({ with: "doll" as const, say: text(en, vi) });

export const CHOKING: Check[] = [
  {
    id: "wedding-table",
    topic: "back-blows",
    story: text(
      "At the wedding your uncle laughs with a full mouth and swallows the wrong way. He coughs so loudly that the whole table looks at him. His face is red.",
      "Trong đám cưới, cậu của bạn cười lúc miệng còn đầy đồ ăn nên bị sặc. Cậu ho lớn tới nỗi cả bàn quay lại nhìn. Mặt cậu đỏ gay.",
    ),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Hit him on the back at once", "Vỗ lưng liền"), right: false, say: said("Not yet. Whoever coughs loudly gets air, and the cough works better than your hand.", "Khoan đã. Còn ho lớn là còn hơi, cứ để cậu tự ho.", "msd-choking", "nhi-trung-uong") },
      { text: text("Stand beside him and tell him to go on coughing", "Đứng sát bên và kêu cậu ho tiếp"), right: true, say: said("Yes. And watch whether the cough gets weaker.", "Đúng. Và canh coi ho có yếu dần không.", "rcuk-first-aid", "medline-choking") },
      { text: text("Give him a glass of beer to rinse it down", "Đưa ly bia cho trôi xuống"), right: false, say: said("Drinking can push it deeper.", "Uống vào có thể đẩy nó xuống sâu hơn.", "skds-choking") },
    ],
    then: { story: text("Suddenly he is silent. He grabs his throat and no sound comes.", "Bỗng cậu im bặt, hai tay ôm cổ, không ra tiếng nào."), do: blows },
  },
  {
    id: "candy-at-work",
    topic: "back-blows",
    story: text(
      "A colleague waves both hands in front of your desk. His mouth is open, his eyes are wide, and you hear nothing. On his table lies a bag of candy.",
      "Anh đồng nghiệp đứng trước bàn bạn quơ hai tay. Miệng há, mắt trợn, mà không nghe tiếng nào. Trên bàn anh có bịch kẹo.",
    ),
    question: text("What is your first step?", "Bước đầu tiên của bạn?"),
    answers: [
      { text: text("Ask: are you choking? Then bend him forward and hit", "Hỏi: anh bị nghẹn hả? Rồi cho cúi xuống và vỗ lưng"), right: true, say: said("Yes. He nods, and you know everything you need.", "Đúng. Anh gật đầu là đủ biết rồi.", "rcuk-first-aid", "sja-choking") },
      { text: text("Lay him on the floor", "Cho anh nằm xuống sàn"), right: false, say: said("He is awake. Blows on the back work when he stands and leans forward.", "Anh còn tỉnh. Phải để đứng cúi người thì vỗ lưng mới được.", "sja-choking") },
      { text: text("Run to the second floor for somebody who knows first aid", "Chạy xuống lầu hai kiếm người biết sơ cứu"), right: false, say: said("He has no air for that. You can do it.", "Anh không thở được, không kịp đâu. Bạn làm được mà.", "rcuk-first-aid") },
    ],
    then: { story: text("He bends forward and holds on to the desk.", "Anh cúi người, tay vịn vào bàn."), do: blows },
  },
  {
    id: "longan-seed",
    topic: "back-blows",
    story: text(
      "A girl of six has a longan, a small round fruit, stuck in her throat. She can neither cry nor speak. Her grandfather wants to hold her upside down by the feet.",
      "Bé gái sáu tuổi bị hóc trái nhãn, không khóc cũng không nói được. Ông nội đòi nắm chân bé dốc ngược lên.",
    ),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Hold her by the feet together with him", "Phụ ông nắm chân bé dốc lên"), right: false, say: said("No. Never upside down and never shake.", "Không. Đừng dốc ngược, đừng lắc.", "skds-parents") },
      { text: text("Try to get the longan with two fingers", "Lấy hai ngón tay móc trái nhãn ra"), right: false, say: said("You do not see it. Your fingers would push it deeper.", "Bạn đâu có thấy nó. Móc vào là nó xuống sâu hơn.", "skds-longan", "rcuk-children") },
      { text: text("Kneel beside her, bend her forward, blows on the back", "Quỳ kế bên, cho bé cúi tới trước rồi vỗ lưng"), right: true, say: said("Yes. Up to five, with less force than for an adult.", "Đúng. Tối đa năm cái, nhẹ tay hơn người lớn.", "rcuk-children", "brc-choking") },
    ],
    then: { story: text("Her grandfather calls the ambulance.", "Ông nội gọi cấp cứu."), do: blows },
  },
  {
    id: "five-and-nothing",
    topic: "back-blows",
    story: text(
      "You have given a man five good blows. The piece of meat is still stuck, and he still stands. A waiter asks what he can do.",
      "Bạn vỗ lưng một ông năm cái thật mạnh. Miếng thịt vẫn kẹt, ông vẫn còn đứng. Anh phục vụ hỏi phụ được gì.",
    ),
    question: text("How does it go on?", "Làm gì tiếp?"),
    answers: [
      { text: text("Ten more blows, now harder", "Vỗ thêm mười cái, mạnh hơn"), right: false, say: said("After five blows you change. Blows and thrusts take turns.", "Đủ năm cái là đổi. Vỗ lưng và ép bụng luân phiên.", "rcuk-first-aid") },
      { text: text("Wait whether it slips down by itself", "Chờ coi nó có tự trôi xuống không"), right: false, say: said("He gets no air. There is nothing to wait for.", "Ông không thở được. Không có gì để chờ hết.", "medline-choking") },
      { text: text("He calls the ambulance, I give five thrusts on the belly", "Anh ấy gọi cấp cứu, tôi ép bụng năm cái"), right: true, say: said("Yes. And then five blows again, until it is out.", "Đúng. Rồi vỗ lưng năm cái nữa, tới khi nó văng ra.", "rcuk-first-aid", "msd-choking") },
    ],
    then: { story: text("You stand behind him, your arms around his waist.", "Bạn đứng sau lưng, vòng tay qua eo ông."), do: thrusts },
  },
  {
    id: "grandmother-water",
    topic: "back-blows",
    story: text(
      "Your grandmother has a piece of sticky rice in her throat. She makes no sound, and her lips turn blue. Your aunt comes with water, your cousin strokes her chest downwards.",
      "Bà bị nghẹn miếng xôi, không ra tiếng, môi tím dần. Dì chạy lại đưa nước, đứa em họ thì vuốt ngực bà xuôi xuống.",
    ),
    question: text("Who do you listen to?", "Bạn nghe ai?"),
    answers: [
      { text: text("The aunt, water makes it slippery", "Nghe dì, uống nước cho trơn"), right: false, say: said("No. Water can push the rice deeper.", "Không. Nước có thể đẩy miếng xôi xuống sâu hơn.", "skds-choking", "skds-parents") },
      { text: text("Neither, I bend her forward and hit her back", "Không ai hết, tôi cho bà cúi xuống và vỗ lưng"), right: true, say: said("Yes. She has no voice and no cough, so it is time for you.", "Đúng. Bà không nói, không ho được, tới lượt bạn ra tay.", "rcuk-first-aid", "sja-choking") },
      { text: text("The cousin, stroking calms her", "Nghe em họ, vuốt cho bà đỡ"), right: false, say: said("No. Stroking moves nothing out, it can let the rice slip deeper.", "Không. Vuốt không làm nó ra, mà còn có thể tụt sâu hơn.", "skds-choking") },
    ],
    then: { story: text("Your aunt puts the glass down and calls the ambulance.", "Dì bỏ ly nước xuống và gọi cấp cứu."), do: blows },
  },

  /* ----------------------------------------------------------- thrusts */
  {
    id: "pregnant-colleague",
    topic: "abdominal-thrusts",
    story: text("A colleague in the eighth month is choking on a dumpling. Five blows on the back have not helped.", "Chị đồng nghiệp có bầu tám tháng bị nghẹn miếng há cảo. Vỗ lưng năm cái rồi mà chưa ra."),
    question: text("What comes now?", "Giờ làm gì?"),
    answers: [
      { text: text("Five thrusts on the belly, only gently", "Ép bụng năm cái, nhẹ thôi"), right: false, say: said("Never on this belly, not even gently.", "Tuyệt đối không ép bụng bầu, nhẹ cũng không.", "medline-choking") },
      { text: text("Five thrusts on the middle of the breastbone", "Ấn năm cái ở giữa xương ức"), right: true, say: said("Yes. Your arms go around her chest, and you pull straight back.", "Đúng. Vòng tay quanh ngực chị và giật thẳng về phía sau.", "medline-choking", "korea-bls") },
      { text: text("Only blows, nothing else is allowed", "Chỉ vỗ lưng, không được làm gì khác"), right: false, say: said("Thrusts are allowed, but in another place: on the breastbone.", "Vẫn được ấn, nhưng ở chỗ khác: trên xương ức.", "medline-choking", "korea-bls") },
    ],
    then: { story: text("You stand behind her, the fist on the breastbone.", "Bạn đứng sau lưng chị, đặt nắm đấm lên xương ức."), do: { with: "cushion", say: text("Hold the cushion in front of your chest, the fist on the middle of it, and pull five times, straight back.", "Ôm gối trước ngực, đặt nắm đấm vào giữa gối và giật năm cái, thẳng về phía sau.") } },
  },
  {
    id: "big-neighbour",
    topic: "abdominal-thrusts",
    story: text("Your neighbour weighs one hundred and forty kilos. He is choking, five blows have not helped, and your arms do not meet around his belly.", "Anh hàng xóm nặng một trăm bốn chục ký. Anh bị nghẹn, vỗ lưng năm cái chưa ra, mà tay bạn ôm bụng anh không hết."),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Put the fist on the breastbone and pull there", "Đặt nắm đấm lên xương ức và giật ở đó"), right: true, say: said("Yes. Around the chest your arms are long enough, and it works the same way.", "Đúng. Vòng quanh ngực thì vừa tay, và cũng có tác dụng như vậy.", "medline-choking", "korea-bls") },
      { text: text("Push on the belly from the front", "Đứng phía trước mà ấn vào bụng"), right: false, say: said("Stay behind him and go up to the breastbone.", "Vẫn đứng phía sau, đưa tay lên xương ức.", "medline-choking") },
      { text: text("Wait for somebody with longer arms", "Chờ người nào tay dài hơn"), right: false, say: said("There is no time. Go up to the breastbone.", "Không có thời gian. Đưa tay lên xương ức.", "medline-choking") },
    ],
    then: { story: text("He leans forward.", "Anh cúi người tới trước."), do: { with: "cushion", say: text("Hold the cushion in front of your chest, the fist on the middle of it, and pull five times, straight back.", "Ôm gối trước ngực, đặt nắm đấm vào giữa gối và giật năm cái, thẳng về phía sau.") } },
  },
  {
    id: "knees-give-way",
    topic: "abdominal-thrusts",
    story: text("In the third round of thrusts the man becomes heavy in your arms. His head falls forward, and he no longer reacts.", "Đang ép bụng tới vòng thứ ba thì ông ấy nặng trĩu trên tay bạn. Đầu gục xuống, không còn phản ứng."),
    question: text("What now?", "Giờ sao?"),
    answers: [
      { text: text("Hold him upright and pull harder", "Giữ đứng và giật mạnh hơn"), right: false, say: said("Thrusts are for somebody who is awake.", "Ép bụng chỉ dành cho người còn tỉnh.", "medline-choking") },
      { text: text("Lay him on the side and wait for the ambulance", "Cho nằm nghiêng rồi chờ xe cấp cứu"), right: false, say: said("He does not breathe. He needs compressions now.", "Ông không thở. Phải ép tim ngay.", "rcuk-first-aid") },
      { text: text("Lay him on the back and push on the chest", "Đặt nằm ngửa và ép tim"), right: true, say: said("Yes. The pushes may even bring the food up.", "Đúng. Ép tim có khi còn đẩy được miếng đồ ăn lên.", "rcuk-first-aid", "erc-everyone") },
    ],
    then: { story: text("The phone lies beside you on speaker.", "Điện thoại để kế bên, bật loa ngoài."), do: { with: "compressions", seconds: 30, say: text("Push for thirty seconds.", "Ép tim ba mươi giây.") } },
  },
  {
    id: "all-is-well-again",
    topic: "abdominal-thrusts",
    story: text("With the fourth pull the piece of squid flies out. Your friend breathes, wipes his eyes and orders another beer.", "Giật tới cái thứ tư thì miếng mực văng ra. Bạn của bạn thở được, chùi nước mắt rồi kêu thêm bia."),
    question: text("What do you say?", "Bạn nói gì?"),
    answers: [
      { text: text("Cheers, that went well", "Dô, vậy là xong chuyện"), right: false, say: said("Not quite. The thrusts can have hurt something inside.", "Chưa đâu. Ép bụng có thể làm tổn thương bên trong.", "rcuk-first-aid") },
      { text: text("We go and see a doctor today", "Bữa nay mình đi bác sĩ khám"), right: true, say: said("Yes. Everybody who got thrusts should be looked at.", "Đúng. Ai bị ép bụng cũng nên được khám.", "rcuk-first-aid") },
      { text: text("Come back to a doctor if it hurts in a month", "Tháng sau còn đau thì đi khám"), right: false, say: said("Do not wait for pain. Go today.", "Đừng chờ tới lúc đau. Đi trong hôm nay.", "rcuk-first-aid") },
    ],
    then: { story: text("The others want to see how you did it. Show it on a cushion, never on somebody who is not choking.", "Mọi người muốn coi bạn làm thế nào. Chỉ làm lại trên gối, tuyệt đối không ép lên người đang khỏe."), do: thrusts },
  },
  {
    id: "alone-at-home",
    topic: "abdominal-thrusts",
    story: text("You eat alone in your room and a piece of chicken gets stuck. You cannot cough and cannot call out. Your phone lies on the table.", "Bạn ăn một mình trong phòng trọ thì bị nghẹn miếng gà. Không ho được, không kêu được. Điện thoại để trên bàn."),
    question: text("What do you do for yourself?", "Bạn tự cứu mình thế nào?"),
    answers: [
      { text: text("Drink a big glass of water", "Uống một ly nước đầy"), right: false, say: said("No. That can push it deeper.", "Không. Uống vào có thể đẩy nó xuống sâu hơn.", "skds-choking") },
      { text: text("Lie down and stay calm", "Nằm xuống và giữ bình tĩnh"), right: false, say: said("Staying calm alone brings no air.", "Chỉ bình tĩnh thôi thì không thở lại được.", "medline-choking") },
      { text: text("Dial the ambulance on speaker and pull my fist into my belly", "Bấm gọi cấp cứu bật loa ngoài, rồi tự giật nắm đấm vào bụng"), right: true, say: said("Yes. Above the belly button, sharply in and up. Even without a voice the call is open.", "Đúng. Ngay trên rốn, giật mạnh vào trong và lên trên. Không nói được thì cứ để máy đó, đừng cúp.", "medline-choking", "rcuk-first-aid") },
    ],
    then: { story: text("Your fist lies above the belly button, the other hand holds it.", "Nắm đấm đặt trên rốn, tay kia nắm chặt bên ngoài."), do: thrusts },
  },

  /* ------------------------------------------------------------ a baby */
  {
    id: "banana-cough",
    topic: "baby-choking",
    story: text("The baby of nine months eats banana. It coughs loudly, its eyes water, and it is red in the face.", "Em bé chín tháng đang ăn chuối. Bé ho sặc sụa, chảy nước mắt, mặt đỏ bừng."),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Turn it face down at once and hit", "Lật sấp liền rồi vỗ lưng"), right: false, say: said("Not yet. A loud cough means that air gets through.", "Khoan đã. Ho to là còn thở được.", "sja-baby-choking", "nhi-trung-uong") },
      { text: text("Let it cough and stay close", "Để bé ho và ở sát bên"), right: true, say: said("Yes. And be ready if it gets silent.", "Đúng. Và sẵn sàng nếu bé im bặt.", "sja-baby-choking", "nhi-trung-uong") },
      { text: text("Offer the breast or a bottle", "Cho bé bú"), right: false, say: said("Nothing to drink while something is stuck.", "Đang hóc thì không cho uống gì.", "skds-choking") },
    ],
    then: { story: text("The cough stops. The mouth is open, and no sound comes.", "Bé hết ho. Miệng há ra mà không có tiếng nào."), do: doll("Doll face down on your forearm, head low. Five blows.", "Đặt búp bê nằm sấp trên cẳng tay, đầu thấp. Vỗ năm cái.") },
  },
  {
    id: "five-blows-silent",
    topic: "baby-choking",
    story: text("Five blows on the back, and the baby is still silent. Its lips are blue.", "Vỗ lưng năm cái rồi mà bé vẫn im. Môi tím."),
    question: text("What comes next?", "Tiếp theo là gì?"),
    answers: [
      { text: text("Press on the belly", "Ép bụng"), right: false, say: said("Never on a baby.", "Em bé thì tuyệt đối không.", "skds-parents", "brc-choking") },
      { text: text("Turn it onto its back and push five times on the chest", "Lật ngửa và ấn ngực năm cái"), right: true, say: said("Yes. Two thumbs on the breastbone, sharply.", "Đúng. Hai ngón cái trên xương ức, ấn dứt khoát.", "rcuk-children", "sja-baby-choking") },
      { text: text("Hold it by the feet", "Nắm chân bé dốc ngược"), right: false, say: said("No. Never upside down, never shake.", "Không. Đừng dốc ngược, đừng lắc.", "skds-parents") },
    ],
    then: { story: text("You turn the baby with the head in your hand.", "Bạn đỡ đầu và lật bé lại."), do: doll("Turn the doll over and push five times with two thumbs.", "Lật búp bê lại và ấn năm cái bằng hai ngón cái.") },
  },
  {
    id: "baby-limp",
    topic: "baby-choking",
    story: text("In the second round the baby becomes limp in your hands. It no longer reacts.", "Tới vòng thứ hai thì bé mềm nhũn trên tay bạn, không còn phản ứng."),
    question: text("What changes?", "Giờ đổi sang gì?"),
    answers: [
      { text: text("Nothing, I go on with blows and pushes", "Không đổi, vỗ và ấn tiếp"), right: false, say: said("Those are for a baby that is awake.", "Hai cách đó dành cho bé còn tỉnh.", "rcuk-children") },
      { text: text("Five breaths, then compressions with two thumbs", "Thổi năm hơi, rồi ép tim bằng hai ngón cái"), right: true, say: said("Yes. And the ambulance is called at the latest now.", "Đúng. Và trễ nhất là lúc này phải gọi cấp cứu.", "rcuk-children") },
      { text: text("Carry it to the hospital on the motorbike", "Bế bé lên xe máy chạy vô bệnh viện"), right: false, say: said("On the way nobody gives breaths and nobody pushes.", "Trên đường đi không ai thổi ngạt, không ai ép tim được.", "rcuk-children") },
    ],
    then: { story: text("The five breaths are done.", "Đã thổi năm hơi."), do: { with: "baby-compressions", seconds: 30, say: text("Push for thirty seconds with two thumbs.", "Ép bằng hai ngón cái ba mươi giây.") } },
  },
  {
    id: "laughing-again",
    topic: "baby-choking",
    story: text("After five pushes on the chest a peanut lies on the blanket. The baby cries, and a few minutes later it laughs.", "Ấn ngực năm cái thì hạt đậu phộng rớt ra mền. Bé khóc, mấy phút sau đã cười."),
    question: text("What now?", "Giờ làm gì?"),
    answers: [
      { text: text("To the hospital, although it laughs", "Đưa đi bệnh viện, dù bé đang cười"), right: true, say: said("Yes. Every baby that got pushes on the chest has to be checked there.", "Đúng. Bé nào bị ấn ngực cũng phải được khám.", "sja-baby-choking") },
      { text: text("Put it to bed, it needs rest", "Cho bé đi ngủ, bé mệt rồi"), right: false, say: said("First a doctor has to look at it.", "Phải cho bác sĩ khám trước đã.", "sja-baby-choking") },
      { text: text("Look for a second peanut with the finger", "Lấy ngón tay kiếm coi còn hạt nào không"), right: false, say: said("Never search blindly in the mouth.", "Không thấy gì thì đừng bao giờ thò tay móc trong miệng bé.", "rcuk-children", "skds-longan") },
    ],
    then: { story: text("In the taxi your sister asks how you did it.", "Trên taxi, em gái hỏi bạn làm cách nào."), do: doll("Show it on a doll: five blows, turn, five pushes.", "Làm lại trên búp bê: vỗ năm cái, lật, ấn năm cái.") },
  },
  {
    id: "alone-and-silent",
    topic: "baby-choking",
    story: text("You are alone. The baby on your arm has a grape in its throat and makes no sound. The phone lies in the next room.", "Bạn ở nhà một mình. Bé trên tay bị hóc trái nho, không ra tiếng. Điện thoại ở phòng bên."),
    question: text("What comes first?", "Việc gì trước?"),
    answers: [
      { text: text("The phone", "Lấy điện thoại"), right: false, say: said("First the round of blows and pushes. Then go to the phone with the baby.", "Vỗ lưng và ấn ngực một vòng trước đã. Rồi bế bé đi lấy điện thoại.", "sja-baby-choking") },
      { text: text("Shouting until the neighbours come", "La lên cho hàng xóm qua"), right: false, say: said("Shout while you hit.", "Vừa vỗ vừa la.", "rcuk-children") },
      { text: text("Five blows and five pushes, then the phone with the baby on my arm", "Vỗ năm, ấn năm, rồi bế bé đi lấy điện thoại"), right: true, say: said("Yes. Help first, then the call, and the baby stays with you.", "Đúng. Cứu trước rồi gọi, và bé luôn ở bên bạn.", "sja-baby-choking") },
    ],
    then: { story: text("You sit down on the bed, the baby face down on your forearm.", "Bạn ngồi xuống giường, bé nằm sấp trên cẳng tay."), do: doll("One whole round on the doll: five blows, turn, five pushes, turn.", "Làm trọn một vòng trên búp bê: vỗ năm, lật, ấn năm, lật.") },
  },
];
