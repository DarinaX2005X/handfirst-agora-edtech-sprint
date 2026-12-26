import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** A baby from the first days at home up to one year. */
export const babyCompressions: Lesson = {
  id: "baby-compressions",
  slug: "baby-compressions",
  title: text("Compressions on a baby", "Ép tim cho em bé"),
  able: text(
    "Learn to give a baby small breaths and to push on the tiny chest with two thumbs, deep enough and fast enough.",
    "Học cách thổi ngạt nhẹ cho em bé và ép tim bằng hai ngón cái, đủ sâu và đủ nhanh.",
  ),
  steps: [
    // A baby of about six months lies on its back on a table with a thin blanket. A grown-up stands before it and taps the sole of one foot with a finger.
    {
      id: "answer",
      name: text("Answer", "Gọi bé"),
      title: text("Does the baby react?", "Em bé có phản ứng không?"),
      line: said(
        "The baby lies silent and limp. Look around for danger, then tap the sole of its foot and call it by its name. Never shake a baby.",
        "Em bé nằm im, người mềm nhũn. Nhìn quanh coi có gì nguy hiểm không, rồi búng nhẹ vào lòng bàn chân và gọi tên bé. Đừng bao giờ lắc em bé.",
        "sja-baby-check",
        "rcuk-children",
        "skds-parents",
      ),
      say: text("Tap the sole of the foot. Call the baby.", "Búng nhẹ lòng bàn chân. Gọi tên bé."),
      picture: "baby-found",
      task: {
        kind: "act",
        act: text("Tap the foot", "Búng lòng bàn chân"),
        times: 2,
        again: text("Nothing yet. Tap once more.", "Chưa thấy gì. Búng lần nữa."),
        done: said("No movement, no sound. Call the ambulance now.", "Không nhúc nhích, không một tiếng khóc. Gọi cấp cứu ngay.", "rcuk-children", "sja-baby-check"),
      },
    },
    // The phone lies on the table beside the baby's head, its screen lit. Both hands of the grown-up are free.
    {
      id: "call",
      name: text("Call", "Gọi cấp cứu"),
      title: text("Call and stay with it", "Gọi mà không rời bé"),
      line: said(
        "Call, put the phone on speaker and lay it beside the baby. If you are alone and no phone is within reach, go on with the next steps: five breaths and one minute of pushes. Only then carry the baby with you to a phone.",
        "Gọi cấp cứu, bật loa ngoài rồi để máy kế bên bé. Nếu có một mình mà không có điện thoại trong tầm tay thì thổi năm hơi, ép tim một phút, rồi mới bế bé theo đi tìm.",
        "rcuk-children",
        "sja-baby-cpr",
      ),
      say: text("Call the ambulance now. Put the phone on speaker.", "Gọi cấp cứu ngay. Bật loa ngoài."),
      picture: "baby-call",
      task: { kind: "dial", done: said("The operator is on the line. Both hands belong to the baby now.", "Điều phối viên đang nghe máy. Giờ hai tay bạn lo cho bé.", "rcuk-children") },
    },
    // Side view of the baby's head and neck, three times: the face flat to the ceiling; the head tipped far back; the chin on the chest. A hand on the forehead, a fingertip under the chin.
    {
      id: "head",
      name: text("Head", "Tư thế đầu"),
      title: text("How far back?", "Ngửa đầu bao nhiêu?"),
      line: said(
        "Lay the baby on its back on something firm, a table or the floor. One hand lies on the forehead, one fingertip lifts the chin. Which position keeps the airway open?",
        "Đặt bé nằm ngửa trên chỗ cứng, như mặt bàn hay sàn nhà. Một tay đặt trên trán, một đầu ngón tay nâng cằm. Để đầu bé thế nào thì đường thở mới thông?",
        "sja-baby-check",
        "rcuk-children",
        "sja-baby-cpr",
      ),
      must: said("Lift only the bone of the chin. Do not press into the soft part below it.", "Chỉ nâng ở xương cằm. Đừng ấn vào phần mềm dưới cằm.", "rcuk-children"),
      say: text("Face flat to the ceiling. Lift the chin with one finger.", "Để mặt bé ngửa thẳng lên trần. Một ngón tay nâng cằm."),
      picture: "baby-head",
      task: {
        kind: "choose",
        options: [
          { text: text("The face looks flat at the ceiling", "Mặt bé ngửa thẳng lên trần nhà"), right: true, say: said("Yes. Only a slight tilt, much less than for an adult.", "Đúng. Chỉ ngửa nhẹ, ít hơn nhiều so với người lớn.", "rcuk-children", "sja-baby-check") },
          { text: text("Far back, as for an adult", "Ngửa hết ra sau như người lớn"), right: false, say: said("Too far. Do not tip a baby's head beyond the point where the face is flat.", "Quá rồi. Mặt bé ngửa thẳng lên trần là đủ, đừng ngửa thêm nữa.", "sja-baby-check") },
          { text: text("The chin on the chest", "Cằm gập xuống ngực"), right: false, say: said("No. The head has to be tilted a little and the chin lifted, or no air gets through.", "Không. Phải ngửa nhẹ đầu và nâng cằm thì không khí mới vào được.", "rcuk-children") },
        ],
      },
    },
    // Close to the baby's face and belly. Three scenes: chest and belly move evenly; one gasp; nothing.
    {
      id: "breath",
      name: text("Breath", "Nhịp thở"),
      title: text("Does it breathe normally?", "Bé thở bình thường không?"),
      line: said("Put your ear above the mouth and look along the chest. Take ten seconds at most.", "Kề tai sát miệng bé, mắt nhìn dọc theo ngực. Tối đa mười giây.", "sja-baby-check", "rcuk-children"),
      must: said("If you have any doubt, act as if the breathing were not normal.", "Còn nghi ngờ thì cứ coi như bé thở không bình thường.", "rcuk-children"),
      say: text("Ear to the mouth, eyes on the chest. Ten seconds.", "Tai kề miệng, mắt nhìn ngực. Tối đa mười giây."),
      picture: "baby-breath",
      task: {
        kind: "tell",
        choices: [text("Normal", "Bình thường"), text("Not normal", "Không")],
        rounds: [
          {
            show: "normal",
            is: 0,
            right: said("Yes. Take the baby into your arms with the head a little lower than the body, and keep watching.", "Đúng. Bế bé trên tay, đầu hơi thấp hơn người, và canh nhịp thở.", "sja-baby-recovery"),
            wrong: said("The chest moves evenly. This baby breathes. Hold it in your arms, the head a little lower than the body.", "Ngực lên xuống đều. Bé này còn thở. Bế bé trên tay, đầu hơi thấp hơn người.", "sja-baby-recovery"),
          },
          {
            show: "gasps",
            is: 1,
            right: said("Yes. A single gasp, one short breath with the mouth open, does not fill the lungs.", "Đúng. Há miệng hớp một hơi rồi im thì không đủ hơi vào phổi.", "rcuk-children", "erc-everyone"),
            wrong: said("That was one gasp. It does not count as breathing.", "Bé chỉ há miệng hớp một hơi. Như vậy không tính là thở.", "rcuk-children", "erc-everyone"),
          },
        ],
      },
    },
    // The grown-up bends over the baby, the mouth covers mouth and nose of the baby together. The little chest rises.
    {
      id: "five-breaths",
      name: text("Five breaths", "Năm hơi"),
      title: text("Five small breaths first", "Thổi năm hơi nhẹ trước"),
      line: said(
        "Close your lips around the mouth and the nose together. Blow gently for one second, only until the chest rises. Let it sink, then the next.",
        "Áp miệng bạn trùm kín cả miệng và mũi bé. Thổi nhẹ một giây, vừa đủ thấy ngực nhô lên. Chờ ngực xẹp xuống rồi thổi hơi kế.",
        "rcuk-children",
        "sja-baby-cpr",
      ),
      must: said("If the chest does not rise, put the head right again and look into the mouth. Take out only what you can see. After five tries begin to push, even if no air went in.", "Nếu ngực không nhô lên, chỉnh lại đầu bé và nhìn vào miệng. Chỉ lấy ra thứ bạn thấy rõ. Thử đủ năm lần thì bắt đầu ép tim, dù hơi không vào được.", "rcuk-children", "sja-baby-cpr"),
      say: text("Mouth over mouth and nose. Five small breaths.", "Miệng trùm kín miệng và mũi bé. Thổi nhẹ năm hơi."),
      why: said("A baby's heart mostly stops because of a problem with breathing. Air is what it needs first. In some countries people give two breaths, or begin with the pushes. If the operator tells you so, do as the operator says.", "Tim em bé ngưng thường là vì trước đó bé đã khó thở. Bé cần không khí trước tiên. Có nơi hướng dẫn thổi hai hơi, có nơi ép tim trước. Nếu điều phối viên chỉ khác thì cứ làm theo điều phối viên.", "sja-baby-cpr", "rcuk-children", "nhi-trung-uong", "korea-children"),
      wrong: said("People search the throat with a finger. What you cannot see you only push deeper.", "Nhiều người thò ngón tay vào móc họng. Không thấy mà móc thì chỉ đẩy vật đó xuống sâu hơn.", "rcuk-children", "skds-longan"),
      picture: "baby-breaths",
      task: {
        kind: "act",
        act: text("Give a small breath", "Thổi nhẹ một hơi"),
        times: 5,
        again: text("The chest rose. Next one.", "Ngực nhô lên rồi. Hơi nữa."),
        quick: text("That was too quick. Blow for one second and let the chest sink first.", "Nhanh quá. Thổi một giây rồi chờ ngực xẹp xuống đã."),
        done: said("Five breaths. Now the heart.", "Đủ năm hơi. Giờ tới tim.", "rcuk-children"),
      },
    },
    // From above: the baby's bare chest. Two hands hold it from both sides, the fingers go around to the back, the two thumbs lie side by side.
    {
      id: "thumbs",
      name: text("Thumbs", "Hai ngón cái"),
      title: text("Where do the thumbs go?", "Đặt hai ngón cái ở đâu?"),
      line: said(
        "Hold the chest with both hands, the fingers around the back, the thumbs side by side. Put your finger or the mouse on the hands in the picture and pull the thumbs to the lower half of the breastbone, the bone in the middle of the chest.",
        "Hai bàn tay ôm quanh ngực bé, các ngón vòng ra sau lưng, hai ngón cái nằm sát nhau. Đặt ngón tay hoặc chuột lên đôi tay trong hình rồi kéo hai ngón cái tới nửa dưới xương ức, tức là cái xương nằm giữa ngực.",
        "rcuk-children",
        "erc-everyone",
      ),
      must: said("Take care not to go too low: just below the bone lies the belly. If your hands do not reach around the chest, use the heel of one hand.", "Coi chừng đặt thấp quá: ngay dưới xương ức là bụng bé. Tay bạn không ôm hết ngực bé thì dùng gót một bàn tay.", "korea-children", "rcuk-children", "hsf-2025"),
      say: text("Hands around the chest, two thumbs on the breastbone.", "Hai tay ôm quanh ngực, hai ngón cái trên xương ức."),
      why: said("For years people were taught to use two fingers. Two thumbs reach the right depth better and tire later.", "Hồi trước người ta dạy ép bằng hai ngón tay. Hai ngón cái dễ ép đủ sâu hơn và lâu mỏi hơn.", "korea-children", "rcuk-children"),
      picture: "baby-thumbs",
      task: {
        kind: "place",
        far: { along: text("cm too close to the belly", "cm lố xuống phía bụng"), back: text("cm too close to the throat", "cm lố lên phía cổ"), side: text("cm away from the middle", "cm lệch khỏi giữa ngực") },
        // The bone of a baby is short: a centimetre lower the thumbs already press on the belly.
        near: { along: 0.6, back: 1, side: 0.8 },
        done: said("Here, just below the line between the nipples. The thumbs lie side by side.", "Đúng chỗ rồi, ngay dưới đường nối hai núm vú. Hai ngón cái nằm sát nhau.", "sja-baby-choking", "korea-children"),
      },
    },
    // Side view of the baby's chest under the two thumbs. The chest is once pressed a little, once by a third, once too far.
    {
      id: "depth",
      name: text("Depth", "Độ sâu"),
      title: text("How deep on a baby?", "Ép sâu bao nhiêu?"),
      line: said("The chest is tiny, and people are afraid to push. How far does it have to go down?", "Ngực bé nhỏ xíu, ai cũng sợ ép mạnh. Vậy phải lún xuống bao nhiêu mới đủ?", "rcuk-children", "rcuk-questions"),
      say: text("A third of the chest, about four centimetres. Then let go.", "Lún một phần ba ngực, khoảng 4 cm. Rồi thả hết."),
      picture: "baby-speed",
      task: {
        kind: "choose",
        options: [
          { text: text("About one centimetre, to be careful", "Khoảng 1 cm cho an toàn"), right: false, say: said("That moves hardly any blood. It has to be at least a third of the chest.", "Vậy thì gần như không đẩy được máu đi. Phải lún ít nhất một phần ba bề dày ngực.", "rcuk-children") },
          { text: text("A third of the chest, about four centimetres", "Một phần ba bề dày ngực, khoảng 4 cm"), right: true, say: said("Yes. And after each push let the chest come all the way up.", "Đúng. Và sau mỗi lần ép phải để ngực nở lên hết.", "rcuk-children", "sja-baby-cpr") },
          { text: text("As deep as I can", "Ép sâu hết sức"), right: false, say: said("No. A third of the chest is enough, and on a baby that is about four centimetres.", "Không. Một phần ba bề dày ngực là đủ, với em bé là khoảng 4 cm.", "rcuk-children", "sja-baby-cpr") },
        ],
      },
    },
    // Close side view: the two thumbs press the small chest down by a third and let it come up. The learner sets the speed.
    {
      id: "speed",
      name: text("Speed", "Tốc độ"),
      title: text("How fast?", "Ép nhanh bao nhiêu?"),
      line: said(
        "Between 100 and 120 pushes a minute, that is almost two a second. Let the chest come up each time. Hold the speed for ten seconds.",
        "Mỗi phút 100 tới 120 lần, tức là gần hai lần mỗi giây. Mỗi lần đều để ngực nở lên hết. Giữ tốc độ đó mười giây.",
        "rcuk-children",
        "sja-baby-cpr",
      ),
      say: text("Fast. Almost two pushes a second.", "Nhanh. Gần hai lần mỗi giây."),
      picture: "baby-speed",
      task: { kind: "pace", seconds: 10, done: said("That is the right speed. After 30 pushes come two small breaths.", "Đúng nhịp rồi. Ép đủ 30 cái thì thổi nhẹ hai hơi.", "rcuk-children", "sja-baby-cpr") },
    },
    // The whole row in small pictures: foot, phone, mouth on mouth and nose, thumbs on the chest, mouth on mouth and nose.
    {
      id: "order",
      name: text("Order", "Thứ tự"),
      title: text("Put it in order", "Xếp lại cho đúng"),
      line: said("On the rolled towel you only train the thumbs. With a real baby this is the whole row.", "Trên khăn cuộn bạn chỉ tập hai ngón cái. Với em bé thật thì đủ các bước là vầy.", "rcuk-children"),
      say: text("Call, look for breathing, five breaths, thirty pushes, two breaths.", "Gọi, coi nhịp thở, năm hơi, ba mươi lần ép, hai hơi."),
      picture: "baby-round",
      task: {
        kind: "order",
        items: [
          text("Tap the foot and call the baby", "Búng chân và gọi bé"),
          text("Call the ambulance", "Gọi cấp cứu"),
          text("Open the airway and look for breathing", "Chỉnh đầu, nâng cằm, coi bé còn thở không"),
          text("Five small breaths", "Thổi nhẹ năm hơi"),
          text("Thirty pushes with the thumbs", "Ép ba mươi lần bằng ngón cái"),
          text("Two small breaths", "Thổi nhẹ hai hơi"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("Go on with thirty pushes and two breaths until the baby breathes normally again or the crew takes over.", "Cứ ép ba mươi lần, thổi hai hơi, tới khi bé thở lại bình thường hoặc có xe cấp cứu tới thay.", "rcuk-children", "sja-baby-cpr"),
      },
    },
  ],
  inside: [
    { show: "baby-airway", text: said("The airway of a baby is open when its face lies flat to the ceiling and the chin is lifted a little.", "Đường thở của em bé thông khi mặt ngửa thẳng lên trần và cằm được nâng nhẹ.", "sja-baby-check", "rcuk-children") },
    { show: "baby-oxygen", text: said("Your small breaths bring oxygen into the lungs.", "Mấy hơi thổi nhẹ của bạn đưa oxy vào phổi bé.", "erc-everyone") },
    { show: "baby-push", text: said("Each push with the two thumbs sends blood to the brain.", "Mỗi lần hai ngón cái ép xuống là máu được đẩy lên não.", "erc-everyone", "brc-not-breathing") },
  ],
  signs: [
    { how: "ask", text: said("The baby does not react when you tap the sole of its foot and call it.", "Búng lòng bàn chân và gọi mà em bé không phản ứng.", "sja-baby-check") },
    { how: "see", text: said("It is limp, and its skin is blue, grey or very pale.", "Người bé mềm nhũn, da tím, xám hoặc tái nhợt.", "rcuk-children") },
    { how: "see", text: said("The chest does not rise and fall evenly, or there are only gasps.", "Ngực không lên xuống đều, hoặc lâu lâu mới ngáp cá một cái.", "rcuk-children") },
  ],
  advice: [
    // The usual answer names blows on the back, and those are for a baby that chokes and is awake.
    { ...ADVICE["hold-upside-down"], reply: text("No shaking. The baby does not breathe. I give it air and push on its chest.", "Đừng lắc. Bé không thở. Để con thổi ngạt rồi ép tim cho bé.") },
    {
      ...ADVICE["rub-oil"],
      shout: text("The baby caught a bad wind! Rub oil on it and scrape its back!", "Trúng gió rồi! Thoa dầu, cạo gió cho bé đi!"),
      reply: text("This is not the wind. The baby does not breathe. I give it air and push on its chest.", "Không phải trúng gió đâu. Bé không thở. Để con thổi ngạt rồi ép tim cho bé."),
      why: said("Oil and coin rubbing bring no air into the lungs, and they cost time.", "Thoa dầu hay cạo gió không đưa được chút không khí nào vào phổi, chỉ mất thêm thời gian.", "skds-fingers", "rcuk-children"),
    },
    {
      ...ADVICE["take-my-motorbike"],
      shout: text("Get on my motorbike with the baby, the hospital is close!", "Bế bé lên xe tui chở đi bệnh viện cho lẹ, gần xịt hà!"),
      reply: text("On the way nobody gives the baby air. Please ride to the corner and show the ambulance the way.", "Lên xe máy là không ai thổi ngạt, ép tim cho bé được. Anh chạy ra đầu đường đón xe cấp cứu vô giùm em."),
      why: said("Without air and without pushes the baby loses the minutes in which it can still be saved.", "Không có không khí, không ai ép tim thì bé mất đúng mấy phút còn cứu được.", "rcuk-children"),
    },
  ],
  call: [
    { fact: "place", say: text("42 slash 5 Nguyễn Trãi Street, in the alley beside the market, the blue gate.", "Số 42 xuyệt 5 đường Nguyễn Trãi, trong hẻm kế bên chợ, nhà cổng xanh.") },
    { fact: "what", say: text("My baby is six months old. He is limp and does not react.", "Con tôi sáu tháng tuổi. Người bé mềm nhũn, gọi không phản ứng.") },
    { fact: "breathing", say: text("He does not breathe. His lips are blue.", "Bé không thở. Môi tím rồi.") },
    { fact: "more", say: text("I am alone with him. The phone is on speaker.", "Ở nhà chỉ có mình tôi. Tôi bật loa ngoài rồi.") },
  ],
  others: [
    { who: text("A big baby close to one year", "Em bé lớn, gần một tuổi"), text: said("If your hands do not reach around, use the heel of one hand.", "Nếu tay ôm không hết ngực thì dùng gót một bàn tay.", "korea-children", "hsf-2025") },
    { who: text("A child over one year", "Trẻ trên một tuổi"), text: said("One hand or two, about five centimetres deep.", "Ép bằng một hoặc hai tay, sâu khoảng 5 cm.", "rcuk-children", "sja-child-cpr") },
    { who: text("If you are alone without a phone", "Nếu bạn chỉ có một mình, không có điện thoại"), text: said("Five breaths and one minute of compressions first. Then carry the baby with you to a phone.", "Thổi năm hơi và ép tim một phút trước. Rồi bế bé theo đi tìm điện thoại.", "sja-baby-cpr") },
    { who: text("If you cannot give breaths", "Nếu bạn không thổi ngạt được"), text: said("Push without stopping. But for a baby the breaths count most, so add them as soon as somebody can give them.", "Cứ ép liên tục. Nhưng với em bé, thổi ngạt là quan trọng nhất, nên hễ có ai thổi ngạt được thì thổi thêm ngay.", "rcuk-children", "korea-children") },
  ],
  stop: [
    said("When the baby cries, coughs or opens its eyes and begins to breathe normally, stop. Hold it with the head a little lower than the body and watch the breathing. A gasp is no reason to stop.", "Khi bé khóc, ho hay mở mắt và thở lại bình thường thì ngưng ép. Bế bé, đầu hơi thấp hơn người, và canh nhịp thở. Bé chỉ ngáp cá thì đừng ngưng.", "sja-baby-cpr", "sja-baby-recovery", "rcuk-children"),
    said("When the ambulance crew arrives, go on until their hands replace yours.", "Khi xe cấp cứu tới, cứ ép tiếp tới khi tay của họ thay tay bạn.", "skds-street"),
    said("When a defibrillator arrives, switch it on and do what it says, one pad in front and one on the back. Turn the child mode on. If there is none, use it all the same.", "Khi có máy sốc tim thì bật lên và làm theo lời máy, một miếng dán trước ngực, một miếng sau lưng. Bật chế độ trẻ em. Máy không có chế độ đó thì vẫn cứ dùng.", "rcuk-children", "sja-baby-cpr"),
  ],
  home: {
    things: text("A rolled towel, as thick as a baby's chest", "Một cái khăn cuộn lại, dày cỡ ngực em bé"),
    prepare: text("Lay the roll on a table and put your hands around it, the thumbs on top.", "Để cuộn khăn lên bàn, hai tay ôm quanh, hai ngón cái ở trên."),
    safety: text("Never practise on a baby.", "Tuyệt đối không tập trên em bé."),
  },
};
