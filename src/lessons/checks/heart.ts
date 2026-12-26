import { said, text } from "../say";
import type { Check } from "./types";

const push = (seconds: number, en: string, vi: string) => ({ with: "compressions" as const, seconds, say: text(en, vi) });

export const HEART: Check[] = [
  {
    id: "football-pitch",
    topic: "compressions",
    story: text(
      "Evening football. A player of twenty-five drops to the grass. His eyes are open and he breathes hard and fast, but he does not react when you shout his name.",
      "Buổi tối đá banh. Một anh hai mươi lăm tuổi đổ gục xuống cỏ. Mắt mở, thở hồng hộc, nhưng bạn kêu tên thật to mà anh ấy không phản ứng.",
    ),
    question: text("What is this?", "Chuyện gì đây?"),
    answers: [
      { text: text("He is very tired and needs shade and water", "Anh ấy kiệt sức, cần bóng mát và nước"), right: false, say: said("Somebody who is only tired answers you.", "Người chỉ mệt thì gọi vẫn trả lời.", "rcuk-bls") },
      { text: text("It may be cardiac arrest: call and push", "Có thể là ngưng tim: gọi cấp cứu và ép tim"), right: true, say: said("Yes. When the heart of an athlete has just stopped, the breathing can still look almost normal, or hard and fast.", "Đúng. Người chơi thể thao mà tim vừa ngưng thì lúc đầu có khi nhìn vẫn như thở gần bình thường, hoặc thở dốc.", "rcuk-bls", "erc-everyone") },
      { text: text("Wait a minute until his breath calms down", "Chờ một phút cho anh ấy bớt thở dốc"), right: false, say: said("Do not wait. He does not react, and that is what counts.", "Đừng chờ. Anh ấy không phản ứng, đó mới là điều quan trọng.", "rcuk-bls") },
    ],
    then: { story: text("Your friend is on the phone with the ambulance.", "Bạn của bạn đang gọi cấp cứu."), do: push(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },
  {
    id: "last-bus",
    topic: "compressions",
    story: text(
      "On the last bus an old man has slipped down in his seat. Every ten seconds he makes a loud snoring sound. You shake his shoulder, and his head only rolls to the side.",
      "Trên chuyến xe buýt cuối, một ông cụ tụt người xuống ghế. Cứ mười giây ông lại ngáy một tiếng thật to. Bạn lay vai thì đầu ông chỉ ngoẹo qua một bên.",
    ),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Let him sleep and tell the driver at the last stop", "Để ông ngủ, tới trạm cuối thì báo bác tài"), right: false, say: said("Single snores with long gaps are not sleep. They are common when a heart has just stopped.", "Ngáy từng tiếng, cách nhau thật lâu thì không phải ngủ. Tim vừa ngưng hay như vậy.", "erc-everyone") },
      { text: text("Look for a pulse at his wrist", "Bắt mạch cổ tay"), right: false, say: said("That only takes time. He does not react and does not breathe normally.", "Vậy chỉ mất thời gian. Ông không phản ứng và thở không bình thường.", "skds-cardiac-arrest") },
      { text: text("Lay him on the floor, call, push", "Đặt ông nằm xuống sàn, gọi cấp cứu, ép tim"), right: true, say: said("Yes. Flat on his back in the aisle, the phone on speaker.", "Đúng. Để ông nằm ngửa giữa lối đi, bật loa ngoài.", "rcuk-bls", "erc-everyone") },
    ],
    then: { story: text("The bus has stopped, and people make room.", "Xe buýt đã dừng, mọi người dạt ra."), do: push(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },
  {
    id: "soft-bed",
    topic: "compressions",
    story: text(
      "Three in the morning. A strange bubbling sound wakes you. Your father lies in bed, does not answer and does not breathe normally. The ambulance has been called. The mattress is soft, and he is heavy.",
      "Ba giờ sáng. Bạn giật mình vì tiếng ọc ọc lạ. Ba bạn nằm trên giường, gọi không trả lời, thở không bình thường. Đã gọi cấp cứu. Nệm thì êm, mà ba lại nặng.",
    ),
    question: text("Where do you push?", "Bạn ép tim ở đâu?"),
    answers: [
      { text: text("Right here in the bed, only deeper", "Ngay trên giường, nhưng ép sâu hơn"), right: true, say: said("Yes. No time is lost, and the extra depth makes up for the soft mattress.", "Đúng. Không mất thời gian, và ép sâu thêm để bù cho nệm lún.", "rcuk-bls") },
      { text: text("On the floor, as soon as a neighbour helps me to lift", "Dưới sàn, chờ hàng xóm qua khiêng phụ"), right: false, say: said("Waiting for the neighbour costs minutes. Begin where he lies.", "Chờ hàng xóm là mất mấy phút. Ba nằm đâu thì ép ở đó.", "rcuk-bls") },
      { text: text("Nowhere, on a mattress it is useless", "Khỏi ép, trên nệm thì vô ích"), right: false, say: said("It works less well than on a hard ground, and still much better than nothing.", "Không bằng trên nền cứng, nhưng vẫn tốt hơn nhiều so với không làm gì.", "erc-everyone", "rcuk-bls") },
    ],
    then: { story: text("You kneel beside him on the mattress.", "Bạn quỳ lên nệm, sát bên ba."), do: push(30, "Push for thirty seconds, deep.", "Ép tim ba mươi giây, ép cho sâu.") },
  },
  {
    id: "market-jerking",
    topic: "compressions",
    story: text(
      "At the market a woman falls between the baskets. Her arms and legs shake hard for about twenty seconds. Then she lies still. Somebody hands you a spoon.",
      "Ngoài chợ, một chị té giữa mấy cái rổ. Tay chân giật chừng hai mươi giây rồi nằm im. Có người đưa cho bạn cái muỗng.",
    ),
    question: text("What is the first thing now?", "Giờ việc đầu tiên là gì?"),
    answers: [
      { text: text("Put the spoon between her teeth", "Nhét muỗng vào giữa hai hàm răng"), right: false, say: said("Nothing goes into the mouth, neither during a seizure nor afterwards.", "Không nhét gì vào miệng hết, lúc đang giật hay hết giật cũng vậy.", "skds-seizure", "icrc-first-aid") },
      { text: text("Look whether she breathes normally", "Coi chị ấy có thở bình thường không"), right: true, say: said("Yes. Shaking for a short time can also be the beginning of a cardiac arrest.", "Đúng. Giật một lúc ngắn cũng có thể là lúc tim vừa ngưng.", "rcuk-bls", "skds-seizure") },
      { text: text("Turn her onto the side and leave her in peace", "Cho nằm nghiêng rồi để yên cho nghỉ"), right: false, say: said("Only if she breathes normally. You have not looked yet.", "Chỉ khi chị ấy thở bình thường. Bạn chưa coi mà.", "rcuk-first-aid", "skds-seizure") },
    ],
    then: { story: text("You look for ten seconds. Her chest does not move.", "Bạn nhìn mười giây. Ngực chị ấy không nhúc nhích."), do: push(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },
  {
    id: "burning-arms",
    topic: "compressions",
    story: text(
      "You have been pushing for two minutes, and your arms burn. A student stands beside you and does not know what to do with his hands.",
      "Bạn ép được hai phút, tay mỏi rã rời. Một cậu sinh viên đứng kế bên, không biết phải làm gì.",
    ),
    question: text("What do you say to him?", "Bạn nói gì với cậu ấy?"),
    answers: [
      { text: text("Nothing, I can still go on for a while", "Không nói gì, mình còn ráng được"), right: false, say: said("Pushes get weaker before you notice it.", "Tay yếu đi trước khi bạn kịp nhận ra.", "msd-cpr") },
      { text: text("I rest for half a minute, watch him", "Em canh giùm nha, mình nghỉ nửa phút đã"), right: false, say: said("In half a minute without pushes no blood reaches the brain.", "Nửa phút không ép là nửa phút máu không lên não.", "rcuk-questions") },
      { text: text("Kneel opposite me, I count to three and you take over", "Em quỳ xuống bên kia, mình đếm tới ba thì em vào thay"), right: true, say: said("Yes. Change every one to two minutes, almost without a gap.", "Đúng. Cứ một tới hai phút thì đổi người, gần như không để hở.", "sja-cpr", "msd-cpr") },
    ],
    then: { story: text("Two minutes later it is your turn again.", "Hai phút sau lại tới lượt bạn."), do: push(60, "Push for a whole minute.", "Ép tim trọn một phút.") },
  },
  {
    id: "crew-at-the-door",
    topic: "compressions",
    story: text(
      "You are pushing on your neighbour's chest when two people in uniform come through the door with a big bag.",
      "Bạn đang ép tim cho bác hàng xóm thì hai người mặc đồng phục xách túi lớn bước vào cửa.",
    ),
    question: text("What do you do with your hands?", "Tay bạn làm gì?"),
    answers: [
      { text: text("Take them away at once and make room", "Bỏ ra liền, tránh qua một bên"), right: false, say: said("They still have to unpack. Until then nobody would push.", "Họ còn phải mở đồ ra. Trong lúc đó sẽ không có ai ép.", "skds-street") },
      { text: text("Go on until their hands take my place", "Ép tiếp tới khi tay họ đặt vào thay"), right: true, say: said("Yes. And while you push, you say what happened and since when.", "Đúng. Vừa ép vừa nói chuyện gì xảy ra và từ lúc nào.", "skds-street", "who-first-aid") },
      { text: text("Stop and tell them everything first", "Ngưng lại, kể hết đầu đuôi trước"), right: false, say: said("Tell them, but go on pushing meanwhile.", "Cứ kể, nhưng tay vẫn phải ép.", "skds-street", "rcuk-bls") },
    ],
    then: { story: text("They open the bag and nod to you to go on.", "Họ mở túi và gật đầu ra hiệu cho bạn làm tiếp."), do: push(30, "Push for thirty seconds more.", "Ép thêm ba mươi giây nữa.") },
  },

  /* ------------------------------------------------ the defibrillator */
  {
    id: "rain-at-the-stop",
    topic: "defibrillator-round",
    story: text(
      "It is raining hard. A man lies on the wet pavement in front of the metro entrance, and somebody has brought the defibrillator. His shirt is soaked.",
      "Mưa như trút. Một người đàn ông nằm trên vỉa hè ướt trước cửa ga metro, có người vừa đem máy sốc tim tới. Áo ông ướt sũng.",
    ),
    question: text("Can you use the machine?", "Dùng máy được không?"),
    answers: [
      { text: text("No, water and electricity kill us all", "Không, nước với điện là chết cả đám"), right: false, say: said("With the pads stuck well and nobody touching him a shock on wet ground is safe.", "Miếng dán dính chắc và không ai chạm vào thì sốc điện trên nền ướt vẫn an toàn.", "rcuk-questions") },
      { text: text("Yes, open the shirt and wipe the chest dry", "Được, mở áo ra và lau khô ngực"), right: true, say: said("Yes. On dry skin the pads stick, and that is what counts.", "Đúng. Da khô thì miếng dán mới dính, đó là điều quan trọng.", "rcuk-questions", "sja-defibrillator") },
      { text: text("Yes, stick the pads on the wet shirt", "Được, dán luôn lên áo ướt"), right: false, say: said("Through cloth the machine cannot do its work.", "Dán qua vải thì máy không làm việc được.", "sja-breasts", "rcuk-bls") },
    ],
    then: { story: text("The chest is dry, the machine speaks.", "Ngực đã khô, máy bắt đầu nói."), do: { with: "defibrillator-round", say: text("Do the whole round on the cushion.", "Làm trọn một vòng trên gối.") } },
  },
  {
    id: "fitness-studio",
    topic: "defibrillator-round",
    story: text(
      "In the gym a woman has collapsed beside the running machine. The trainer pushes, you hold the pads. She wears a tight sports bra.",
      "Trong phòng gym, một chị ngã quỵ kế máy chạy bộ. Huấn luyện viên đang ép tim, bạn cầm hai miếng dán. Chị mặc áo ngực thể thao bó sát.",
    ),
    question: text("What about the bra?", "Cái áo ngực thì sao?"),
    answers: [
      { text: text("Leave it and stick the pads on the cloth", "Để nguyên, dán lên lớp vải"), right: false, say: said("The pads need bare skin.", "Miếng dán phải dính vào da trần.", "rcuk-bls") },
      { text: text("Wait for the paramedics, out of respect", "Chờ nhân viên y tế tới, cho khỏi ngại"), right: false, say: said("Every minute without a shock lowers her chance. Ask people to turn away or hold up a towel.", "Mỗi phút chưa sốc là cơ hội sống giảm đi. Nhờ mọi người quay mặt hoặc giơ khăn che.", "erc-everyone", "rcuk-bls") },
      { text: text("Cut it or move it, so that both places are bare", "Cắt hoặc đẩy qua, miễn hai chỗ dán để trần"), right: true, say: said("Yes. The right place and bare skin come first.", "Đúng. Đúng chỗ và trên da trần là quan trọng nhất.", "rcuk-bls", "sja-breasts") },
    ],
    then: { story: text("The trainer goes on pushing while you put the pads on.", "Huấn luyện viên vẫn ép trong lúc bạn dán."), do: { with: "defibrillator-round", say: text("Do the whole round on the cushion.", "Làm trọn một vòng trên gối.") } },
  },
  {
    id: "no-shock-cheer",
    topic: "defibrillator-round",
    story: text(
      "The pads are on. The machine looks at the heart and says that no shock is advised. The people around you are glad.",
      "Đã dán xong. Máy phân tích nhịp tim rồi báo không cần sốc điện. Mọi người xung quanh thở phào.",
    ),
    question: text("What does it mean for you?", "Với bạn thì nghĩa là gì?"),
    answers: [
      { text: text("Push again at once", "Ép tim lại liền"), right: true, say: said("Yes. A shock would not help this rhythm. Your hands still do.", "Đúng. Nhịp tim này có sốc cũng không ích gì. Tay bạn thì vẫn có ích.", "rcuk-bls", "erc-everyone") },
      { text: text("He is out of danger", "Ông ấy qua cơn nguy hiểm rồi"), right: false, say: said("No. You stop only when he moves and breathes normally.", "Chưa đâu. Chỉ ngưng khi ông cử động và thở lại bình thường.", "rcuk-first-aid") },
      { text: text("The machine is broken, take the pads off", "Máy hư rồi, gỡ miếng dán ra"), right: false, say: said("It works. Leave the pads on, it looks again after two minutes.", "Máy vẫn chạy tốt. Để nguyên miếng dán, hai phút sau máy phân tích lại.", "sja-defibrillator") },
    ],
    then: { story: text("Your hands go back to the middle of the chest.", "Tay bạn đặt lại giữa ngực."), do: push(30, "Push for thirty seconds.", "Ép tim ba mươi giây.") },
  },
  {
    id: "boy-of-six",
    topic: "defibrillator-round",
    story: text(
      "At the swimming pool a boy of six has no normal breathing. The lifeguard gives breaths and pushes. You open the machine. The two pads look huge on his small chest.",
      "Ở hồ bơi, một bé trai sáu tuổi không thở bình thường. Nhân viên cứu hộ đang thổi ngạt và ép tim. Bạn mở máy. Hai miếng dán nhìn to quá so với ngực bé.",
    ),
    question: text("Where do they go?", "Dán ở đâu?"),
    answers: [
      { text: text("Nowhere, the machine is only for adults", "Không dán, máy này chỉ cho người lớn"), right: false, say: said("It may be used at any age. Switch the child mode on, if there is one.", "Tuổi nào cũng dùng được. Có chế độ trẻ em thì bật lên.", "rcuk-children") },
      { text: text("One in the middle of the chest, one on the back", "Một miếng giữa ngực, một miếng sau lưng"), right: true, say: said("Yes. For a child under about eight years this is the place.", "Đúng. Trẻ dưới khoảng tám tuổi thì dán như vậy.", "rcuk-children", "sja-child-cpr") },
      { text: text("Both on the chest, one over the other", "Cả hai trên ngực, chồng lên nhau"), right: false, say: said("They must not touch. One goes on the back.", "Hai miếng không được chạm nhau. Một miếng dán sau lưng.", "rcuk-children") },
    ],
    then: {
      story: text("His chest is dry, the pads are on, the machine wants everybody away.", "Ngực bé đã lau khô, dán xong, máy kêu mọi người tránh ra."),
      do: { with: "child-compressions", seconds: 30, say: text("After the shock push for thirty seconds, one hand or two.", "Sốc xong, ép tim ba mươi giây, một hoặc hai tay.") },
    },
  },
  {
    id: "his-hand-moves",
    topic: "defibrillator-round",
    story: text(
      "One minute after the shock he pushes your hands away and coughs. His chest goes up and down evenly. The machine is still on.",
      "Sốc xong một phút, ông ấy gạt tay bạn ra rồi ho. Ngực lên xuống đều. Máy vẫn đang bật.",
    ),
    question: text("What now?", "Giờ làm gì?"),
    answers: [
      { text: text("Go on pushing until the two minutes are over", "Ép tiếp cho đủ hai phút"), right: false, say: said("He moves and breathes normally. Now you may stop.", "Ông đã cử động và thở bình thường. Giờ được ngưng.", "rcuk-first-aid", "sja-defibrillator") },
      { text: text("Pull the pads off and switch the machine off", "Gỡ miếng dán và tắt máy"), right: false, say: said("You may need it again at any moment. The pads stay where they are.", "Bất cứ lúc nào cũng có thể cần lại. Cứ để nguyên miếng dán.", "sja-defibrillator") },
      { text: text("Stop, turn him onto the side, leave the pads on", "Ngưng, cho nằm nghiêng, để nguyên miếng dán"), right: true, say: said("Yes. And watch his breathing until the crew is there.", "Đúng. Rồi canh nhịp thở tới khi xe cấp cứu tới.", "sja-defibrillator") },
    ],
    then: { story: text("Three minutes later he goes limp and only gasps.", "Ba phút sau ông lả đi, lâu lâu mới hớp một hơi."), do: push(30, "On the back again. Push for thirty seconds.", "Lật nằm ngửa lại. Ép tim ba mươi giây.") },
  },
];
