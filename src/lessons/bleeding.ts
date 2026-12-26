import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** A wound that bleeds so heavily that it cannot wait. */
export const bleeding: Lesson = {
  id: "wound-pressure",
  slug: "bleeding",
  title: text("Stopping heavy bleeding", "Cầm máu khi chảy nhiều"),
  able: text(
    "You can tell which bleeding is dangerous and press on it so that the blood stops, without letting go until help is there.",
    "Bạn biết vết thương nào nguy hiểm và biết đè sao cho máu ngưng chảy, không buông tay tới khi có người tới giúp.",
  ),
  steps: [
    // Three forearms, one after another, close: a graze with a few drops; blood that spurts in time with the pulse; a cloth soaked through with a dark pool under the elbow.
    {
      id: "which",
      name: text("Look", "Nhìn máu"),
      title: text("Which bleeding cannot wait?", "Máu chảy vầy có nguy hiểm không?"),
      line: said(
        "A shop window has broken. Look where you kneel and push the glass away with your shoe. Then look at how the blood comes out, and decide quickly.",
        "Tấm kính trong tiệm vừa bể. Nhìn chỗ mình sắp quỳ, lấy giày gạt mảnh kính ra. Rồi coi máu chảy ra kiểu nào và quyết định cho nhanh.",
        "acs-bleeding",
        "who-first-aid",
        "rcuk-first-aid",
      ),
      say: text("Look: does the blood shoot out, pour or make a pool?", "Nhìn coi máu có phun, tuôn ra hay đọng thành vũng không."),
      picture: "wounds",
      task: {
        kind: "tell",
        choices: [text("It can wait", "Chưa gấp"), text("Dangerous", "Nguy hiểm")],
        rounds: [
          {
            show: "drops",
            is: 0,
            right: said("Yes. A few drops from scratched skin. Clean it and cover it.", "Đúng. Trầy sơ, rịn vài giọt. Rửa sạch rồi băng lại.", "who-first-aid"),
            wrong: said("These are a few drops from scratched skin. This one can wait.", "Chỉ là trầy sơ, rịn vài giọt. Cái này chưa gấp.", "who-first-aid"),
          },
          {
            show: "spurts",
            is: 1,
            right: said("Yes. Blood that shoots out has to be stopped at once.", "Đúng. Máu phun ra thành tia là phải chặn liền.", "acs-bleeding", "sja-life-bleeding"),
            wrong: said("It shoots out of the wound. Somebody can bleed to death from this within minutes.", "Máu đang phun thành tia. Chảy kiểu này có thể chết trong vài phút.", "acs-bleeding", "sja-life-bleeding"),
          },
          {
            show: "pool",
            is: 1,
            right: said("Yes. The cloth is soaked and there is a pool on the floor. That is far too much.", "Đúng. Khăn ướt đẫm, máu đọng thành vũng dưới sàn. Vậy là quá nhiều.", "acs-bleeding"),
            wrong: said("It flows quietly, but the cloth is soaked and there is a pool on the floor. That is dangerous.", "Máu không phun, nhưng khăn đã ướt đẫm và dưới sàn có vũng máu. Vậy là nguy hiểm.", "acs-bleeding", "who-first-aid"),
          },
        ],
      },
    },
    // A man of about forty sits on the floor with his back against the counter, his forearm across his lap. The helper kneels before him, both hands with a folded towel on the wound, arms straight, shoulders above the hands.
    {
      id: "press",
      name: text("Press", "Đè"),
      title: text("Press at once", "Đè vào liền"),
      line: said(
        "Lay his arm on something firm. Take the cleanest cloth you can reach, or only your hands, and press right on the spot where the blood comes from. Both hands, as hard as you can, and hold it.",
        "Đặt cánh tay anh ấy lên chỗ cứng. Lấy miếng vải sạch nhất trong tầm tay, không có thì dùng tay không, đè thẳng vào chỗ máu chảy ra. Dùng hai tay, đè hết sức rồi giữ nguyên vậy.",
        "acs-bleeding",
        "who-first-aid",
        "skds-bleeding",
      ),
      say: text("Both hands on the wound. Press hard, do not let go.", "Hai tay đè lên vết thương. Đè mạnh, đừng buông."),
      why: said("Your hands close the wound. Under your pressure the blood gets thick, it clots, and the bleeding stops.", "Tay bạn đang bịt vết thương lại. Nhờ tay bạn đè, máu mới đông lại và ngưng chảy.", "brc-bleeding"),
      wrong: said("People run to look for a proper bandage and lose the first minute. Press with what you have. A plastic bag protects your hands.", "Nhiều người chạy đi kiếm băng gạc và mất phút đầu tiên. Có gì dùng nấy mà đè. Sợ dính máu thì bọc tay bằng bịch ni lông.", "skds-bleeding", "brc-bleeding"),
      picture: "wound-press",
      task: {
        kind: "hold",
        act: text("Press with both hands", "Đè bằng hai tay"),
        seconds: 10,
        let: text("You let go, and it bleeds again. Press once more.", "Bạn buông ra là máu chảy lại. Đè lại đi."),
        done: said("Good. With a real person you go on like this until the crew takes over.", "Được rồi. Với người thật thì cứ đè vậy tới khi xe cấp cứu tới thay.", "brc-bleeding", "acs-bleeding"),
      },
    },
    // The same two. A young woman stands beside them with her hands before her mouth. The helper looks up at her without taking the hands off the wound.
    {
      id: "call",
      name: text("Call", "Gọi cấp cứu"),
      title: text("Your hands are busy", "Tay bạn đang bận"),
      line: said(
        "The ambulance has to be called now, and you cannot let go. What works?",
        "Phải gọi cấp cứu ngay, mà bạn không buông tay được. Cách nào ổn?",
        "rcuk-first-aid",
        "sja-bleeding",
      ),
      say: text("Send one person to call, or use the speaker.", "Chỉ tay vào một người nhờ gọi cấp cứu, hoặc bật loa ngoài."),
      picture: "wound-call",
      task: {
        kind: "choose",
        options: [
          { text: text("I point at her: you, please call the ambulance", "Chỉ thẳng vào chị đó: chị gọi cấp cứu giùm em"), right: true, say: said("Yes. One person who knows that she is meant.", "Đúng. Phải chỉ đích danh một người thì họ mới gọi.", "skds-street") },
          { text: text("He presses himself while I dial on speaker", "Để anh ấy tự đè, tôi bấm số và bật loa ngoài"), right: true, say: said("Yes. He can press for these seconds, and then you take over again.", "Đúng. Anh ấy tự đè được mấy giây đó, xong bạn đè lại.", "sja-bleeding") },
          { text: text("I bandage it first and call afterwards", "Băng xong xuôi rồi mới gọi"), right: false, say: said("No. The ambulance needs time to come. Call while you press.", "Không. Xe cấp cứu cần thời gian mới tới. Vừa đè vừa gọi.", "rcuk-first-aid", "sja-bleeding") },
        ],
      },
    },
    // Close: a forearm with a long piece of glass standing in the wound. Two hands beside it, one on each side, press the edges towards the glass.
    {
      id: "object",
      name: text("Glass", "Mảnh kính"),
      title: text("Glass sticks in it", "Có mảnh kính cắm vào"),
      line: said("With another man a piece of glass sticks in the arm, as long as a finger. What do you do with it?", "Một người khác thì có mảnh kính cắm vào tay, dài cỡ ngón tay. Bạn làm gì với nó?", "sja-bleeding", "skds-bleeding"),
      say: text("Leave it in. Press on both sides of it.", "Để yên đó. Đè hai bên mảnh kính."),
      why: said("The glass closes the wound like a cork. Without it the blood would run freely.", "Mảnh kính đang bít vết thương như cái nút. Rút ra là máu tuôn.", "sja-bleeding", "brc-bleeding"),
      picture: "wound-glass",
      task: {
        kind: "choose",
        options: [
          { text: text("Leave it in and press on both sides", "Để yên, đè hai bên"), right: true, say: said("Yes. Push the edges of the wound towards the glass.", "Đúng. Đè cho hai mép vết thương ép sát vào mảnh kính.", "sja-bleeding", "skds-bleeding") },
          { text: text("Pull it out and press on the wound", "Rút ra rồi đè lên vết thương"), right: false, say: said("No. That can make the bleeding much worse.", "Không. Rút ra có thể làm máu chảy dữ hơn nhiều.", "brc-bleeding", "who-first-aid") },
          { text: text("Press right on top of the glass", "Đè thẳng lên mảnh kính"), right: false, say: said("No. Nothing may push on the glass itself. Press beside it.", "Không. Đừng để gì đè lên mảnh kính. Đè ở hai bên thôi.", "skds-bleeding") },
        ],
      },
    },
    // The helper's hands on the towel, red comes through between the fingers. A second folded cloth lies within reach.
    {
      id: "soaked",
      name: text("Soaked", "Thấm máu"),
      title: text("Blood comes through", "Máu thấm qua khăn"),
      line: said("Back to the first man. The towel under your hands turns red. What now?", "Quay lại với người đầu tiên. Cái khăn dưới tay bạn đỏ dần. Giờ sao?", "who-first-aid", "icrc-first-aid"),
      say: text("More cloth on top. Press harder on the same spot.", "Đắp thêm khăn lên trên. Đè mạnh hơn, đúng chỗ đó."),
      why: said("Under the first cloth a clot is forming, and lifting the cloth can tear it away. That is why more pressure comes first.", "Dưới lớp khăn đầu, máu đang đông lại, nhấc khăn ra là có thể bong mất. Vì vậy phải đè mạnh hơn trước đã.", "icrc-first-aid"),
      wrong: said(
        "People pile up cloth after cloth. One or two are enough, a thick pile takes the force away.",
        "Nhiều người cứ chồng hết khăn này tới khăn khác. Một hai lớp là đủ, dày quá thì lực đè yếu đi.",
        "anzcor-bleeding",
      ),
      picture: "wound-soaked",
      task: {
        kind: "choose",
        options: [
          { text: text("Put more cloth on top and press harder", "Đắp thêm khăn và đè mạnh hơn"), right: true, say: said("Yes. If it still comes through after that, you may be pressing beside the spot: take the cloths off once, look where the blood comes from, and press right there at once with a fresh cloth. On an arm or a leg a tourniquet, a very tight band, comes next.", "Đúng. Làm vậy mà máu vẫn thấm ra thì có khi bạn đang đè lệch: gỡ khăn ra một lần, nhìn đúng chỗ máu chảy rồi đè liền vào đó bằng khăn mới. Nếu là tay hoặc chân thì bước kế tiếp là ga rô, tức là cột thật chặt.", "who-first-aid", "icrc-first-aid", "skds-parents", "anzcor-bleeding", "sja-bleeding", "brc-bleeding", "rcuk-first-aid") },
          { text: text("Lift the towel to see how it looks", "Nhấc khăn ra coi sao rồi"), right: false, say: said("Not yet. Each look takes the pressure away, and it starts again. First press harder.", "Khoan đã. Mỗi lần nhấc ra coi là mất lực đè, máu lại chảy. Đè mạnh hơn trước đã.", "skds-parents", "icrc-first-aid") },
          { text: text("Rinse the wound with water", "Lấy nước rửa vết thương"), right: false, say: said("No. Washing a wound that bleeds this hard makes it bleed more.", "Không. Vết thương đang chảy dữ mà rửa thì máu càng chảy.", "brc-bleeding") },
        ],
      },
    },
    // The man lies on his back now, pale, a jacket spread over him. The helper still presses on the forearm. A second person puts his legs up on a stool.
    {
      id: "pale",
      name: text("Pale", "Tái xanh"),
      title: text("He gets pale and cold", "Anh ấy tái và lạnh"),
      line: said(
        "He is pale and dizzy, and his skin feels cold. So much blood is missing that it no longer reaches everything. What helps him while you press?",
        "Anh ấy tái xanh, chóng mặt, da lạnh ngắt. Mất máu nhiều quá nên máu không tới đủ khắp người. Trong lúc bạn đè thì làm thêm gì?",
        "brc-bleeding",
        "sja-bleeding",
      ),
      say: text("Lay him down, cover him, keep pressing.", "Cho nằm xuống, đắp ấm, tay vẫn đè."),
      picture: "wound-pale",
      task: {
        kind: "choose",
        options: [
          { text: text("Lay him down with his legs up", "Cho nằm xuống, kê chân cao"), right: true, say: said("Yes. Lying down matters most. With the legs up a little more blood reaches the heart and the brain. Leave them flat if the legs, the back, the neck or the head may be hurt.", "Đúng. Quan trọng nhất là nằm xuống. Kê chân cao thì có thêm chút máu về tim và lên não. Nếu có thể bị thương ở chân, lưng, cổ hoặc đầu thì để chân nằm thẳng.", "brc-bleeding", "sja-bleeding", "ifrc-first-aid", "medline-bleeding") },
          { text: text("Cover him with a jacket", "Đắp áo khoác cho ấm"), right: true, say: said("Yes. Somebody who loses blood also loses warmth.", "Đúng. Người mất máu cũng mất nhiệt.", "who-first-aid", "brc-bleeding") },
          { text: text("Let go and look for a blanket", "Buông tay đi kiếm mền"), right: false, say: said("No. Ask somebody else. Your hands stay where they are.", "Không. Nhờ người khác kiếm. Tay bạn vẫn đè ở đó.", "brc-bleeding") },
          { text: text("Let him walk to a taxi", "Dìu anh ấy đi ra taxi"), right: false, say: said("No. He lies down and you go on pressing until the ambulance is there. Only where no ambulance comes does somebody drive him, lying down, while you press the whole way.", "Không. Để anh ấy nằm, bạn đè tiếp tới khi xe cấp cứu tới. Chỗ nào không có xe cấp cứu thì mới nhờ người chở đi, cho nằm, còn bạn đè suốt dọc đường.", "brc-bleeding", "sja-bleeding", "who-first-aid") },
        ],
      },
    },
    // Close: the cut forearm. A cloth band about three fingers wide lies around it between the wound and the elbow, three to four fingers away from the wound and not on the elbow. A short stick is tied into the knot, and one hand turns it. Another hand still presses the towel on the wound.
    {
      id: "band",
      name: text("Tourniquet", "Ga rô"),
      title: text("It does not stop", "Đè hoài vẫn chảy"),
      line: said(
        "The blood pours out of his arm even though you press with all your strength. Only now comes a tourniquet, a very tight band, and it is for an arm or a leg only. What comes after what?",
        "Bạn đè hết sức mà máu ở cánh tay vẫn tuôn. Tới lúc này mới dùng ga rô, và chỉ dùng cho tay hoặc chân. Cái gì trước, cái gì sau?",
        "rcuk-first-aid",
        "who-first-aid",
        "sja-life-bleeding",
      ),
      must: said("Until the band is tight, somebody keeps pressing on the wound.", "Chưa siết xong thì vẫn phải có người đè lên vết thương.", "rcuk-first-aid", "sja-life-bleeding"),
      say: text("Band between wound and body. Turn until it stops, never loosen.", "Cột dải vải giữa vết thương và thân người, xoắn tới khi ngưng chảy, đừng nới."),
      why: said(
        "The blood comes from the body, so the band lies between the body and the wound. It hurts, and it has to. Without a real tourniquet you can use a scarf and a pen, and the operator tells you how.",
        "Máu từ thân người chảy ra, nên phải cột giữa thân người và vết thương. Sẽ rất đau, nhưng phải vậy. Không có ga rô chuyên dụng thì khăn choàng với cây viết cũng được, điều phối viên sẽ chỉ bạn cách làm.",
        "rcuk-first-aid",
        "sja-life-bleeding",
        "sja-bleeding",
        "medline-bleeding",
      ),
      wrong: said(
        "A band that is only half tight can make it bleed more, so turn until the blood really stops. Many people were taught to loosen it from time to time. Do not. The bleeding starts again, and only the hospital takes it off.",
        "Cột chưa đủ chặt thì máu có khi còn chảy nhiều hơn, nên phải xoắn tới khi ngưng hẳn. Nhiều người được dạy là lâu lâu phải nới ra. Đừng nới. Nới là máu chảy lại, chỉ bệnh viện mới được tháo.",
        "anzcor-bleeding",
        "sja-life-bleeding",
        "rcuk-first-aid",
        "who-first-aid",
      ),
      picture: "wound-band",
      task: {
        kind: "order",
        items: [
          text("Tie a wide band 5 to 7 cm from the wound, on the side towards the body, not on the elbow", "Cột dải vải bản rộng cách vết thương 5 tới 7 cm, về phía thân người, không cột ngay khuỷu tay"),
          text("Tie a stick into the knot", "Cột cái que vào nút thắt"),
          text("Turn the stick until the bleeding stops", "Xoắn que tới khi máu ngưng chảy"),
          text("Tie the stick down, so that it cannot turn back", "Cột chặt cái que lại cho khỏi bung"),
          text("Write down the time", "Ghi lại giờ"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("From here on nobody loosens it until the hospital. If it bleeds again, turn it tighter or put a second band beside the first, on the side towards the body. Show the crew where it is and tell them the time.", "Từ giờ không ai được nới ra tới khi vào bệnh viện. Máu chảy lại thì xoắn chặt thêm, hoặc cột thêm một dải nữa sát dải đầu, về phía thân người. Chỉ cho nhân viên cấp cứu chỗ cột và giờ cột.", "who-first-aid", "rcuk-first-aid", "sja-life-bleeding"),
      },
    },
  ],
  inside: [
    { show: "vessel-open", text: said("The heart goes on pumping, and through the open vessel the blood leaves the body.", "Tim vẫn cứ bơm, và máu theo mạch bị đứt chảy hết ra ngoài.", "acs-bleeding") },
    { show: "vessel-pressed", text: said("Your weight presses the vessel together, and the flow stops.", "Sức nặng của bạn ép mạch máu xẹp lại, máu ngưng chảy.", "acs-bleeding") },
    { show: "clot", text: said("In the quiet blood under your hands a clot forms and closes the hole.", "Dưới tay bạn, máu đứng yên và đông lại thành cục, bít chỗ thủng.", "brc-bleeding") },
    { show: "too-little-blood", text: said("If too much is lost, the brain and the other organs get too little oxygen.", "Mất máu quá nhiều thì não và các cơ quan khác thiếu oxy.", "brc-bleeding", "sja-bleeding") },
  ],
  signs: [
    { how: "see", text: said("Blood shoots out, pours without stopping or makes a pool on the ground.", "Máu phun thành tia, chảy hoài không ngưng, hoặc đọng thành vũng dưới đất.", "acs-bleeding", "who-first-aid") },
    { how: "see", text: said("Clothes or bandages are soaked through.", "Quần áo hay băng ướt đẫm máu.", "acs-bleeding") },
    { how: "ask", text: said("The person is confused, very pale or cold, or no longer answers.", "Người bị thương lơ mơ, tái nhợt, lạnh, hoặc không còn trả lời.", "acs-bleeding", "brc-bleeding") },
  ],
  advice: [
    ADVICE["tobacco-on-wound"],
    ADVICE["pull-it-out"],
    ADVICE["let-me-see"],
    ADVICE["rinse-it-first"],
    ADVICE["tie-it-off-at-once"],
    ADVICE["loosen-tourniquet"],
    ADVICE["just-raise-it"],
  ],
  call: [
    { fact: "place", say: text("The glass shop at 118 Võ Văn Tần Street, right at the traffic lights.", "Tiệm kính số 118 đường Võ Văn Tần, ngay đèn xanh đèn đỏ.") },
    { fact: "what", say: text("A man has cut his forearm on broken glass. The blood shoots out.", "Có anh bị kính cắt vào cẳng tay, máu phun ra thành tia.") },
    { fact: "breathing", say: text("He is awake and breathes, but he is getting pale.", "Anh ấy còn tỉnh, còn thở, nhưng mặt tái dần.") },
    { fact: "more", say: text("I am pressing with both hands. It has slowed down but not stopped.", "Tôi đang đè bằng hai tay. Máu chảy chậm lại nhưng chưa ngưng.") },
  ],
  others: [
    { who: text("A child", "Trẻ em"), text: said("The same: a clean cloth and steady pressure, without lifting it again and again. Under two years only press, without a tourniquet.", "Cũng vậy: vải sạch và đè liên tục, không nhấc ra coi hoài. Dưới hai tuổi thì chỉ đè, không cột ga rô.", "skds-parents", "brc-children-bleeding", "arc-child-tourniquet") },
    { who: text("A pregnant woman who turns pale", "Phụ nữ mang thai bị tái xanh"), text: said("Lay her on her left side.", "Cho nằm nghiêng qua bên trái.", "who-first-aid") },
    { who: text("A wound at the neck, the armpit or the groin, where the leg begins", "Vết thương ở cổ, nách hoặc bẹn"), text: said("No tourniquet fits there. Press with clean cloth right where the blood comes from. If the wound is deep, first push the cloth down to that spot, then press on it.", "Mấy chỗ đó không cột ga rô được. Lấy vải sạch đè ngay chỗ máu chảy ra. Vết thương sâu thì nhét vải xuống tận chỗ đó trước rồi mới đè lên.", "icrc-first-aid", "acs-bleeding") },
    { who: text("An open wound in the chest", "Vết thương hở ở ngực"), text: said("Do not cover it. Leave it open, press only where blood runs beside it, and call at once.", "Đừng bịt lại. Để hở, chỉ đè chỗ rìa đang chảy máu, và gọi cấp cứu ngay.", "rcuk-first-aid") },
    { who: text("If it is your own wound", "Nếu chính bạn bị thương"), text: said("Press with your other hand, lie down and call on speaker.", "Dùng tay kia đè lên, nằm xuống và gọi cấp cứu, bật loa ngoài.", "sja-bleeding", "brc-bleeding") },
  ],
  stop: [
    said("Press until the hands of the ambulance crew replace yours.", "Cứ đè tới khi tay của nhân viên cấp cứu thay tay bạn.", "acs-bleeding", "brc-bleeding"),
    said("If the blood pours from an arm or a leg in spite of your pressure, change to a tourniquet.", "Nếu tay hoặc chân vẫn tuôn máu dù bạn đã đè, chuyển qua ga rô.", "rcuk-first-aid"),
    said("If he no longer answers and does not breathe normally, begin compressions. Somebody else presses on the wound.", "Nếu anh ấy không còn trả lời và thở không bình thường thì bắt đầu ép tim. Nhờ người khác đè vết thương.", "sja-bleeding", "rcuk-bls"),
  ],
  home: {
    things: text("A towel, folded thick, and a firm cushion", "Một cái khăn gấp dày và một cái gối cứng"),
    prepare: text("Lay the towel on the cushion and kneel before it, so that your weight can help.", "Để khăn lên cái gối rồi quỳ sát vào, như vậy dùng được sức nặng của người."),
    safety: text("Never tie off an arm or a leg for practice.", "Tuyệt đối không cột ga rô lên tay chân ai để tập."),
  },
};
