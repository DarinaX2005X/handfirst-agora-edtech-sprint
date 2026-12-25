import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** A baby from the first days at home up to one year. */
export const babyCompressions: Lesson = {
  id: "baby-compressions",
  slug: "baby-compressions",
  title: text("Compressions on a baby", "Ép tim cho em bé"),
  able: text(
    "You can give a baby small breaths and push on the tiny chest with two thumbs, deep enough and fast enough.",
    "Bạn biết thổi ngạt nhẹ cho em bé và ép tim bằng hai ngón cái, đủ sâu và đủ nhanh.",
  ),
  steps: [
    // A baby of about six months lies on its back on a table with a thin blanket. A grown-up stands before it and taps the sole of one foot with a finger.
    {
      id: "answer",
      name: text("Answer", "Gọi bé"),
      title: text("Does the baby react?", "Em bé có phản ứng không?"),
      line: said(
        "The baby lies silent and limp, without strength in its arms and legs. Tap the sole of the foot and call it by its name. Never shake a baby.",
        "Em bé nằm im, người mềm nhũn. Búng nhẹ vào lòng bàn chân và gọi tên bé. Đừng bao giờ lắc em bé.",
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
        "Gọi cấp cứu, bật loa ngoài rồi để máy kế bên bé. Nếu có một mình mà không có điện thoại trong tầm tay thì cứ làm tiếp các bước sau: thổi năm hơi, ép tim một phút. Xong mới bế bé theo đi tìm điện thoại.",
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
        "One hand lies on the forehead, one fingertip lifts the chin. Which position keeps the airway of a baby open?",
        "Một tay đặt trên trán, một đầu ngón tay nâng cằm. Để đầu bé thế nào thì đường thở mới thông?",
        "sja-baby-check",
        "rcuk-children",
      ),
      say: text("Face flat to the ceiling. Lift the chin with one finger.", "Để mặt bé ngửa thẳng lên trần. Một ngón tay nâng cằm."),
      wrong: said("Lift only the bone of the chin. Do not press into the soft part below it.", "Chỉ nâng ở xương cằm. Đừng ấn vào phần mềm dưới cằm.", "rcuk-children"),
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
      say: text("Ear to the mouth, eyes on the chest. Ten seconds.", "Tai kề miệng, mắt nhìn ngực. Tối đa mười giây."),
      wrong: said("If you have any doubt, act as if the breathing were not normal.", "Còn nghi ngờ thì cứ coi như bé thở không bình thường.", "rcuk-children"),
      picture: "baby-breath",
      task: {
        kind: "tell",
        choices: [text("Normal", "Bình thường"), text("Not normal", "Không bình thường")],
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
      say: text("Mouth over mouth and nose. Five small breaths.", "Miệng trùm kín miệng và mũi bé. Thổi nhẹ năm hơi."),
      why: said("A baby's heart mostly stops because of a problem with breathing. Air is what it needs first. In some countries people give two breaths, or begin with the pushes. If the operator tells you so, do as the operator says.", "Tim em bé ngưng thường là vì trước đó bé đã khó thở. Bé cần không khí trước tiên. Có nơi hướng dẫn thổi hai hơi, có nơi ép tim trước. Nếu điều phối viên chỉ khác thì cứ làm theo điều phối viên.", "sja-baby-cpr", "rcuk-children", "nhi-trung-uong", "korea-children"),
      wrong: said("If the chest does not rise, put the head right again and look into the mouth. Take out only what you can see, and never search with a finger. After five tries begin to push, even if no air went in.", "Nếu ngực không nhô lên, chỉnh lại đầu bé và nhìn vào miệng. Chỉ lấy ra thứ bạn thấy rõ, không thấy thì đừng thò tay móc. Thử đủ năm lần thì bắt đầu ép tim, dù hơi không vào được.", "rcuk-children", "sja-baby-cpr"),
      picture: "baby-breaths",
      task: {
        kind: "act",
        act: text("Give a small breath", "Thổi nhẹ một hơi"),
        times: 5,
        again: text("The chest rose. Next one.", "Ngực nhô lên rồi. Hơi nữa."),
        done: said("Five breaths. Now the heart.", "Đủ năm hơi. Giờ tới tim.", "rcuk-children"),
      },
    },
    // From above: the baby's bare chest. Two hands hold it from both sides, the fingers go around to the back, the two thumbs lie side by side.
    {
      id: "thumbs",
      name: text("Thumbs", "Hai ngón cái"),
      title: text("Where do the thumbs go?", "Đặt hai ngón cái ở đâu?"),
      line: said(
        "Hold the chest with both hands, the fingers around the back. Pull the two thumbs to the lower half of the breastbone.",
        "Hai bàn tay ôm quanh ngực bé, các ngón vòng ra sau lưng. Kéo hai ngón cái tới nửa dưới xương ức.",
        "rcuk-children",
        "erc-everyone",
      ),
      say: text("Hands around the chest, two thumbs on the breastbone.", "Hai tay ôm quanh ngực, hai ngón cái trên xương ức."),
      why: said("For years people were taught to use two fingers. Two thumbs reach the right depth better and tire later.", "Hồi trước người ta dạy ép bằng hai ngón tay. Hai ngón cái dễ ép đủ sâu hơn và lâu mỏi hơn.", "korea-children", "rcuk-children"),
      wrong: said("If your hands do not reach around the chest, use the heel of one hand.", "Nếu tay bạn không ôm hết ngực bé thì dùng gót một bàn tay.", "rcuk-children", "hsf-2025"),
      picture: "baby-thumbs",
      task: {
        kind: "place",
        far: { along: text("cm too close to the belly", "cm lố xuống phía bụng"), back: text("cm too close to the throat", "cm lố lên phía cổ"), side: text("cm away from the middle", "cm lệch khỏi giữa ngực") },
        done: said("Here, just below the line between the nipples. The thumbs lie side by side.", "Đúng chỗ rồi, ngay dưới đường nối hai núm vú. Hai ngón cái nằm sát nhau.", "sja-baby-choking", "korea-children"),
      },
    },
    // Close side view: the two thumbs press the small chest down by a third and let it come up. The learner sets the speed.
    {
      id: "speed",
      name: text("Push", "Ép"),
      title: text("Deep enough, fast enough", "Đủ sâu, đủ nhanh"),
      line: said(
        "A third of the chest is about four centimetres. Push 100 to 120 times a minute and let the chest come up each time. Hold the speed for ten seconds.",
        "Một phần ba bề dày ngực bé là khoảng bốn xăng-ti-mét. Ép 100 tới 120 lần mỗi phút, mỗi lần đều để ngực nở lên hết. Giữ tốc độ đó mười giây.",
        "rcuk-children",
        "sja-baby-cpr",
      ),
      say: text("Four centimetres deep. Almost two pushes a second.", "Sâu bốn xăng-ti-mét. Gần hai lần mỗi giây."),
      picture: "baby-speed",
      task: { kind: "pace", seconds: 10, done: said("Right. After 30 pushes come two small breaths.", "Đúng rồi. Ép đủ 30 cái thì thổi nhẹ hai hơi.", "rcuk-children", "sja-baby-cpr") },
    },
    // The whole row in small pictures: foot, phone, mouth on mouth and nose, thumbs on the chest, mouth on mouth and nose.
    {
      id: "order",
      name: text("Order", "Thứ tự"),
      title: text("Put it in order", "Xếp lại cho đúng"),
      line: said("On the rolled towel you only train the thumbs. With a real baby this is the whole row.", "Trên khăn cuộn bạn chỉ tập hai ngón cái. Với em bé thật thì đủ các bước là vầy.", "rcuk-children"),
      say: text("Call, five breaths, thirty pushes, two breaths, and again.", "Gọi, năm hơi, ba mươi lần ép, hai hơi, rồi lặp lại."),
      picture: "baby-round",
      task: {
        kind: "order",
        items: [text("Tap the foot and call the baby", "Búng chân và gọi bé"), text("Call the ambulance", "Gọi cấp cứu"), text("Five small breaths", "Thổi nhẹ năm hơi"), text("Thirty pushes with the thumbs", "Ép ba mươi lần bằng ngón cái"), text("Two small breaths", "Thổi nhẹ hai hơi")],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("Go on until the baby breathes normally again or the crew takes over.", "Cứ làm tới khi bé thở lại bình thường hoặc có xe cấp cứu tới thay.", "rcuk-children", "sja-baby-cpr"),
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
    ADVICE["rub-oil"],
    ADVICE["take-my-motorbike"],
  ],
  call: [
    { fact: "place", say: text("42 slash 5 Nguyễn Trãi Street, in the alley beside the market, the blue gate.", "Số 42 xuyệt 5 đường Nguyễn Trãi, trong hẻm kế bên chợ, nhà cổng xanh.") },
    { fact: "what", say: text("My baby is six months old. He is limp and does not react.", "Con tôi sáu tháng tuổi. Người bé mềm nhũn, gọi không phản ứng.") },
    { fact: "breathing", say: text("He does not breathe. His lips are blue.", "Bé không thở. Môi tím rồi.") },
    { fact: "more", say: text("I am alone with him. The phone is on speaker.", "Ở nhà chỉ có mình tôi. Tôi bật loa ngoài rồi.") },
  ],
  others: [
    { who: text("A big baby close to one year", "Em bé lớn, gần một tuổi"), text: said("If your hands do not reach around, use the heel of one hand.", "Nếu tay ôm không hết ngực thì dùng gót một bàn tay.", "korea-children", "hsf-2025") },
    { who: text("A child over one year", "Trẻ trên một tuổi"), text: said("One hand or two, about five centimetres deep.", "Ép bằng một hoặc hai tay, sâu khoảng năm xăng-ti-mét.", "rcuk-children", "sja-child-cpr") },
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
