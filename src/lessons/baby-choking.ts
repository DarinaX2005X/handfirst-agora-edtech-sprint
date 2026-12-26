import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** A baby under one year with something in the airway. */
export const babyChoking: Lesson = {
  id: "baby-choking",
  slug: "choking-baby",
  title: text("When a baby chokes", "Khi em bé bị hóc"),
  able: text(
    "Learn to hold a choking baby safely, to give five blows on the back and five pushes on the chest, and to change quickly between them.",
    "Học cách giữ em bé bị hóc cho chắc, vỗ lưng năm cái, ấn ngực năm cái và lật bé thật nhanh giữa hai bước.",
  ),
  steps: [
    // A baby of about eight months in a high chair, a spoon and pieces of fruit before it. Four scenes: it coughs loudly and red in the face; the mouth is wide open without a sound, the arms are stiff; the face is still red and the cough gets weaker; it cries.
    {
      id: "silent",
      name: text("Sound", "Tiếng khóc"),
      title: text("Can the baby still cry?", "Bé còn khóc được không?"),
      line: said(
        "The baby was eating, and something went down the wrong way. The white arcs beside its head are what you hear. Do you begin with blows on the back, or do you let it cough?",
        "Bé đang ăn thì bị sặc. Mấy vạch trắng bên đầu bé là tiếng bạn nghe được. Bạn vỗ lưng liền hay để bé tự ho?",
        "sja-baby-choking",
        "nhi-trung-uong",
      ),
      must: said("Do not wait until it is quite silent. When the cough or the cry gets weak, help at once.", "Đừng chờ tới lúc bé im hẳn. Tiếng ho hay tiếng khóc yếu đi là phải giúp liền.", "rcuk-children", "nhi-trung-uong", "skds-parents"),
      say: text("Loud cough or cry: wait. Weak or silent: help now.", "Ho to, khóc to thì chờ. Ho yếu, khóc yếu hoặc im bặt thì giúp liền."),
      picture: "baby-choking-found",
      task: {
        kind: "react",
        act: text("Begin with the blows", "Vỗ lưng liền"),
        rounds: [
          {
            show: "coughs",
            press: false,
            right: said("Right. The baby coughs loudly and gets air. Stay beside it and let it cough.", "Đúng. Bé ho to, vậy là còn thở được. Ở sát bên và để bé ho.", "sja-baby-choking", "nhi-trung-uong"),
            wrong: said("Too early. The baby coughs loudly and gets air. Let it cough and stay beside it.", "Sớm quá. Bé ho to, vậy là còn thở được. Để bé ho, bạn ở sát bên.", "sja-baby-choking", "nhi-trung-uong"),
          },
          {
            show: "silent",
            press: true,
            right: said("Now. The mouth is open and nothing comes out, no cry and no cough. Take the baby up and begin.", "Đúng lúc. Miệng há ra mà không khóc, không ho được. Bế bé lên và làm liền.", "sja-baby-choking", "rcuk-children"),
            wrong: said("The mouth was open and no sound came. A baby that cannot cry or cough gets no air.", "Miệng bé há ra mà không có tiếng nào. Bé không khóc, không ho được là không thở được.", "sja-baby-choking", "rcuk-children"),
          },
          {
            show: "weak",
            press: true,
            right: said("Now. The face is still red, but the cough gets weaker and weaker. Do not wait until it is silent.", "Đúng lúc. Mặt bé còn đỏ, nhưng tiếng ho yếu dần. Đừng chờ tới lúc im hẳn.", "rcuk-children", "nhi-trung-uong"),
            wrong: said("The cough gets weaker and weaker. This is the moment to help, although the face is still red.", "Tiếng ho yếu dần. Đây là lúc phải giúp liền, dù mặt bé còn đỏ.", "rcuk-children", "nhi-trung-uong"),
          },
          {
            show: "cries",
            press: false,
            right: said("Right. A baby that cries loudly gets air.", "Đúng. Còn khóc to được là còn thở được.", "sja-baby-choking", "nhi-trung-uong"),
            wrong: said("It cries loudly, so it gets air. Stay close and watch it.", "Bé khóc to, vậy là còn thở được. Ở sát bên và canh bé.", "sja-baby-choking", "nhi-trung-uong"),
          },
        ],
      },
    },
    // A second grown-up with a phone in the doorway of the kitchen. The first one has the baby already on the arm.
    {
      id: "call",
      name: text("Call", "Gọi cấp cứu"),
      title: text("Who calls?", "Ai gọi cấp cứu?"),
      line: said("The baby makes no sound, and its lips turn blue. When is the ambulance called?", "Bé không ra tiếng, môi tím dần. Gọi cấp cứu lúc nào?", "rcuk-children", "nhi-trung-uong"),
      say: text("Somebody calls now. Alone: help first, phone on speaker.", "Có người thì nhờ gọi liền. Một mình thì cứu bé trước, bật loa ngoài."),
      picture: "baby-choking-call",
      task: {
        kind: "choose",
        options: [
          { text: text("The other person calls at once", "Người kia gọi liền"), right: true, say: said("Yes. As soon as somebody can.", "Đúng. Có người là gọi ngay.", "rcuk-children") },
          { text: text("Alone: first five blows and five pushes, then I call with the baby in my arms", "Một mình: vỗ năm, ấn năm trước, rồi bế bé theo mà gọi"), right: true, say: said("Yes. Take the baby with you to the phone and go on in between.", "Đúng. Bế bé theo tới chỗ điện thoại rồi làm tiếp.", "sja-baby-choking") },
          { text: text("I put the baby down and look for my phone", "Đặt bé xuống rồi đi kiếm điện thoại"), right: false, say: said("No. The baby stays with you. Never leave it alone now.", "Không. Bé phải ở với bạn. Lúc này đừng rời bé.", "sja-baby-choking") },
        ],
      },
    },
    // The grown-up sits on a chair, the forearm on the thigh. The baby lies face down along the forearm, the jaw in the hand, the head lower than the chest, the legs left and right of the elbow.
    {
      id: "face-down",
      name: text("Face down", "Nằm sấp"),
      title: text("Face down on your arm", "Đặt nằm sấp trên tay"),
      line: said(
        "Sit down. Lay the baby face down on your forearm and rest the arm on your thigh. Your hand holds the head, and the head is lower than the chest.",
        "Ngồi xuống. Đặt bé nằm sấp dọc cẳng tay, tựa cẳng tay lên đùi. Bàn tay đỡ đầu bé, đầu thấp hơn ngực.",
        "rcuk-children",
        "nhi-trung-uong",
      ),
      must: said("Hold the bone of the jaw. Mouth and nose stay free, and your fingers must not press on the throat.", "Đỡ ở xương hàm. Miệng và mũi bé phải để trống, ngón tay không được ấn vào cổ.", "nhi-trung-uong", "rcuk-children"),
      say: text("Face down on your forearm, the head lower than the chest.", "Nằm sấp trên cẳng tay, đầu thấp hơn ngực."),
      picture: "baby-face-down",
      task: {
        kind: "act",
        act: text("Turn the baby face down", "Đặt bé nằm sấp"),
        times: 1,
        done: said("The head is supported and lower than the chest. Your other hand is free.", "Đầu bé được đỡ chắc và thấp hơn ngực. Tay kia của bạn đang rảnh.", "rcuk-children"),
      },
    },
    // Close from above: the baby's back on the forearm, the heel of the other hand comes down between the tiny shoulder blades.
    {
      id: "blows",
      name: text("Five blows", "Vỗ lưng"),
      title: text("Five blows on the back", "Vỗ lưng năm cái"),
      line: said(
        "Hit with the heel of the hand, the hard part next to the wrist, between the shoulder blades. Firmly, one after another, up to five. Stop as soon as the baby cries or coughs.",
        "Dùng gót bàn tay, tức là phần cứng sát cổ tay, vỗ vào giữa hai bả vai. Vỗ dứt khoát, từng cái một, tối đa năm cái. Bé khóc hay ho được là ngưng.",
        "rcuk-children",
        "nhi-trung-uong",
        "msd-choking",
      ),
      say: text("Five blows with the heel of the hand, between the shoulder blades.", "Gót bàn tay vỗ năm cái, ngay giữa hai bả vai."),
      picture: "baby-blows",
      task: {
        kind: "strike",
        act: text("Hit", "Vỗ"),
        times: 5,
        fast: text("That was too quick. One after another.", "Nhanh quá. Từng cái một thôi."),
        done: said("Five blows. The baby is still silent.", "Đủ năm cái. Bé vẫn im.", "rcuk-children"),
      },
    },
    // The grown-up holds the baby between both forearms like a sandwich and turns it. The baby lies on its back on the thighs, the head towards the knees and a little lower.
    {
      id: "turn",
      name: text("Turn over", "Lật ngửa"),
      title: text("Turn the baby over", "Lật bé lại"),
      line: said(
        "Lay your free arm along the back, hold the head and turn the baby over. Now it lies on its back on your knees.",
        "Áp cánh tay kia dọc lưng bé, đỡ chắc đầu rồi lật lại. Giờ bé nằm ngửa trên đùi bạn.",
        "rcuk-children",
        "sja-baby-choking",
      ),
      say: text("Hold the head and turn the baby onto its back.", "Đỡ chắc đầu, lật bé nằm ngửa trên đùi."),
      picture: "baby-turn",
      task: {
        kind: "act",
        act: text("Turn over", "Lật lại"),
        times: 1,
        done: said("Look into the mouth. Take out only what you can see.", "Nhìn vào miệng bé. Thấy rõ thì mới lấy ra.", "rcuk-children", "msd-choking"),
      },
    },
    // From above: both hands around the baby's chest, the two thumbs on the lower half of the breastbone, pressing sharply.
    {
      id: "pushes",
      name: text("Five pushes", "Ấn ngực"),
      title: text("Five pushes on the chest", "Ấn ngực năm cái"),
      line: said(
        "Your hands go around the chest, both thumbs on the breastbone, just below the line between the nipples. Push sharply, up to five times.",
        "Hai tay ôm quanh ngực, hai ngón cái đặt trên xương ức, ngay dưới đường nối hai núm vú. Ấn dứt khoát, tối đa năm cái.",
        "rcuk-children",
        "sja-baby-choking",
      ),
      must: said("Never press on the belly of a baby.", "Tuyệt đối không ép bụng em bé.", "skds-parents", "brc-choking"),
      say: text("Two thumbs on the breastbone. Five sharp pushes.", "Hai ngón cái trên xương ức. Ấn mạnh năm cái."),
      why: said(
        "It is the same place as for compressions, only sharper and slower, about one push a second. In Vietnam many still teach two fingers, and in Korea it is the heel of one hand. The British guideline of 2025 takes the thumbs.",
        "Vẫn đúng chỗ ép tim, nhưng dứt khoát hơn và chậm hơn, khoảng mỗi giây một cái. Ở Việt Nam nhiều nơi vẫn dạy bằng hai ngón tay, còn Hàn Quốc dùng gót một bàn tay. Hướng dẫn năm 2025 của Anh thì dùng hai ngón cái.",
        "rcuk-children",
        "skds-parents",
        "sja-baby-choking",
        "korea-children",
      ),
      picture: "baby-pushes",
      task: {
        kind: "strike",
        act: text("Push", "Ấn"),
        times: 5,
        fast: text("That was too quick. Let the chest come up first.", "Nhanh quá. Để ngực nở lên trước đã."),
        done: said("Five pushes. Is it still stuck and nobody has called? Then call now, with the baby in your arms and the phone on speaker, and turn it face down again.", "Đủ năm cái. Còn kẹt mà chưa ai gọi cấp cứu thì gọi liền, bế bé trên tay, bật loa ngoài, rồi lật bé nằm sấp trở lại.", "rcuk-children", "sja-baby-choking"),
      },
    },
    // The baby lies limp on the thighs, the arms hang down. A phone with a lit screen lies on the table.
    {
      id: "limp",
      name: text("Limp or crying", "Khóc hay lả"),
      title: text("What do you do now?", "Giờ làm gì đây?"),
      line: said("In the middle of the third round the baby goes limp and no longer reacts. What now?", "Đang làm tới vòng thứ ba thì bé lả đi, không còn phản ứng. Giờ sao?", "rcuk-children", "sja-baby-choking"),
      say: text("No reaction: five breaths, then compressions. Crying: stop.", "Bé lả thì thổi năm hơi rồi ép tim. Bé khóc thì ngưng."),
      picture: "baby-limp",
      task: {
        kind: "choose",
        options: [
          { text: text("Five breaths, then compressions with two thumbs", "Thổi năm hơi, rồi ép tim bằng hai ngón cái"), right: true, say: said("Yes, at once. Lay the baby on something firm, open the mouth and take out what you can see. Then five breaths. If no air goes in, push all the same, that can drive the thing out. And the ambulance has to be called by now.", "Đúng, làm liền. Đặt bé lên chỗ cứng, mở miệng ra coi, thấy gì thì lấy ra. Rồi thổi năm hơi. Hơi không vào thì vẫn ép tim, vì ép có thể đẩy vật đó ra. Và tới lúc này phải gọi cấp cứu rồi.", "rcuk-children", "sja-baby-cpr", "erc-everyone") },
          { text: text("Go on with blows on the back", "Vỗ lưng tiếp"), right: false, say: said("No. Blows and pushes are for a baby that is awake.", "Không. Vỗ lưng, ấn ngực chỉ dành cho bé còn tỉnh.", "rcuk-children") },
          { text: text("Shake the baby awake", "Lắc cho bé tỉnh"), right: false, say: said("No. Never shake a baby.", "Không. Đừng bao giờ lắc em bé.", "skds-parents") },
        ],
      },
    },
    // The whole row in small pictures: face down with blows, turning, thumbs on the chest, turning back.
    {
      id: "order",
      name: text("Order", "Thứ tự"),
      title: text("Put it in order", "Xếp lại cho đúng"),
      line: said("You go round like this until the baby cries, coughs or breathes.", "Bạn làm vòng này tới khi bé khóc, ho hay thở được.", "rcuk-children", "sja-baby-choking"),
      say: text("Five blows, turn, five pushes, call, turn, and again.", "Vỗ năm, lật, ấn năm, gọi cấp cứu, lật, rồi làm lại."),
      picture: "baby-choking-round",
      task: {
        kind: "order",
        items: [
          text("Baby face down, head low", "Bé nằm sấp, đầu thấp"),
          text("Five blows on the back", "Vỗ lưng năm cái"),
          text("Turn it over and look into the mouth", "Lật ngửa, nhìn vào miệng"),
          text("Five pushes with the thumbs", "Ấn ngực năm cái bằng ngón cái"),
          text("Nobody has called yet: call now, on speaker", "Chưa ai gọi cấp cứu thì gọi liền, bật loa ngoài"),
          text("Face down again", "Lật sấp trở lại"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("After pushes on the chest every baby has to be checked in a hospital, even when it laughs again.", "Bé nào đã bị ấn ngực cũng phải đưa đi bệnh viện khám, dù bé cười lại rồi.", "sja-baby-choking"),
      },
    },
  ],
  inside: [
    { show: "baby-airway-closed", text: said("The airway of a baby is narrow. A nut or a grape can close it completely.", "Đường thở của em bé rất hẹp. Một hạt đậu hay trái nho cũng đủ bít kín.", "msd-choking", "nhi-trung-uong") },
    { show: "baby-head-low", text: said("With the head low the blow drives the thing towards the mouth.", "Đầu thấp thì cú vỗ đẩy vật đó về phía miệng.", "nhi-trung-uong") },
    { show: "baby-chest-push", text: said("The pushes on the chest press air out of the lungs from below.", "Ấn ngực thì hơi trong phổi bị đẩy từ dưới lên.", "erc-everyone", "msd-choking") },
  ],
  signs: [
    { how: "hear", text: said("The baby cannot cry or cough, or only weakly or without a sound.", "Bé không khóc, không ho được, hoặc chỉ khóc yếu, ho yếu, ho không ra tiếng.", "sja-baby-choking", "rcuk-children", "nhi-trung-uong", "skds-parents") },
    { how: "see", text: said("It happens while eating or playing, all of a sudden.", "Xảy ra bất ngờ khi đang ăn hoặc đang chơi.", "rcuk-children") },
    { how: "see", text: said("The lips and the face turn blue.", "Môi và mặt bé tím dần.", "nhi-trung-uong") },
  ],
  advice: [ADVICE["hold-upside-down"], ADVICE["stroke-the-chest"], ADVICE["squeeze-baby-belly"], ADVICE["finger-in-mouth"], ADVICE["drink-it-down"]],
  call: [
    { fact: "place", say: text("Block C2, seventh floor, flat 704, Thanh Đa housing estate.", "Lô C2, lầu bảy, căn 704, cư xá Thanh Đa.") },
    { fact: "what", say: text("My baby is eight months old and is choking on a piece of fruit.", "Con tôi tám tháng, bị hóc miếng trái cây.") },
    { fact: "breathing", say: text("She cannot cry and cannot breathe. Her lips are blue.", "Bé không khóc được, không thở được. Môi tím rồi.") },
    { fact: "more", say: text("I am giving blows on the back and pushes on the chest. The phone is on speaker.", "Tôi đang vỗ lưng và ấn ngực cho bé. Tôi bật loa ngoài rồi.") },
  ],
  others: [
    { who: text("A child over one year", "Trẻ trên một tuổi"), text: said("Blows on the back while it leans forward, then thrusts on the belly from behind.", "Cho bé cúi tới trước rồi vỗ lưng, sau đó đứng sau lưng ép bụng.", "rcuk-children") },
    { who: text("A baby too heavy for your forearm", "Em bé nặng quá, không để trên cẳng tay được"), text: said("Lay it face down along your thigh, the head low, and support the head.", "Cho bé nằm sấp dọc trên đùi, đầu thấp, tay đỡ đầu bé.", "sja-baby-choking", "brc-choking") },
  ],
  stop: [
    said("As soon as the baby cries, coughs or breathes loudly, stop at once.", "Hễ bé khóc, ho hay thở thành tiếng thì ngưng liền.", "rcuk-children"),
    said("If the baby goes limp and no longer reacts, begin with five breaths and compressions.", "Nếu bé lả đi, không còn phản ứng, thì thổi năm hơi rồi ép tim.", "rcuk-children"),
    said("After pushes on the chest take the baby to a hospital, also when all seems well.", "Đã ấn ngực rồi thì đưa bé đi bệnh viện, dù thấy bé bình thường.", "sja-baby-choking"),
    said("Also without pushes on the chest let a doctor look at the baby. A piece can stay behind in the airway.", "Dù chưa phải ấn ngực thì cũng nên cho bác sĩ khám. Có thể còn một mẩu kẹt lại trong đường thở.", "nhi-trung-uong"),
  ],
  home: {
    things: text("A doll or a rolled towel as long as your forearm", "Một con búp bê hoặc khăn cuộn dài cỡ cẳng tay"),
    prepare: text("Sit on a chair and lay the doll along your forearm, the head in your hand.", "Ngồi trên ghế, đặt búp bê dọc cẳng tay, đầu nằm trong lòng bàn tay."),
    safety: text("Practise on a doll only, never on a baby.", "Chỉ tập trên búp bê, tuyệt đối không tập trên em bé."),
  },
};
