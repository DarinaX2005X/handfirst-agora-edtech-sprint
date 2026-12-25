import { say, text, type Skill } from "../schema";

// The model for every other lesson. "{place}" stands for the address of the place the learner is in.

export const chokingAdult: Skill = {
  id: "choking-adult",
  depth: "practice",
  emergency: "choking",
  name: text("Choking", "Hóc nghẹn"),
  can: text(
    "You will be able to free the airway of an adult who is choking, with blows on the back and thrusts to the belly.",
    "Bạn sẽ biết cách vỗ lưng và ép bụng để cứu một người lớn đang bị hóc nghẹn.",
  ),
  moment: text(
    "At the next table a woman was laughing and stopped in the middle of a bite. Her glass has slipped out of her hand and has not reached the ground yet.",
    "Ở bàn kế bên, một chị đang cười thì khựng lại, miếng ăn còn trong miệng. Ly nước vừa tuột khỏi tay, chưa chạm đất.",
  ),

  signs: [
    {
      id: "no-voice",
      sense: "hear",
      on: "mouth",
      body: "cannot-speak",
      name: text("No voice", "Không nói được"),
      tells: say(
        "Her mouth is open and no word comes out. A person who cannot speak, cough or breathe needs you right now.",
        "Chị há miệng mà không nói ra tiếng. Người không nói, không ho, không thở được là phải cứu ngay.",
        "rcuk-fa", "ifrc@239", "sja-choking",
      ),
      weight: "sure",
    },
    {
      id: "silent-cough",
      sense: "hear",
      on: "chest",
      body: "silent-cough",
      name: text("A cough without a sound", "Ho không ra tiếng"),
      tells: say(
        "She tries to cough and you hear almost nothing. A loud, strong cough would mean that some air still gets through.",
        "Chị cố ho mà gần như không nghe thấy gì. Nếu còn ho to, ho mạnh thì không khí vẫn còn lọt qua được.",
        "ifrc@239", "ifrc@240", "arc-choking",
      ),
      weight: "sure",
    },
    {
      id: "nods",
      sense: "ask",
      on: "face",
      body: "cannot-speak",
      name: text("She nods", "Chị gật đầu"),
      tells: say(
        "You ask: Are you choking? She nods and cannot answer with her voice. That settles it.",
        "Bạn hỏi: Chị bị nghẹn hả? Chị gật đầu mà không trả lời thành tiếng. Vậy là chắc rồi.",
        "rcuk-fa", "msd-choking-vi",
      ),
      weight: "sure",
    },
    {
      id: "holds-throat",
      sense: "see",
      on: "throat",
      body: "holds-throat",
      name: text("Hands on the throat", "Tay ôm cổ"),
      tells: say(
        "Some people grab their throat with one or both hands. Others never do, so keep looking for the other signs.",
        "Có người đưa một hoặc hai tay ôm lấy cổ. Có người thì không, nên bạn phải nhìn thêm các dấu hiệu khác.",
        "arc-choking", "ifrc@239", "sja-choking",
      ),
      weight: "likely",
    },
    {
      id: "frightened",
      sense: "see",
      on: "face",
      name: text("A frightened face", "Vẻ mặt hoảng sợ"),
      tells: say(
        "Her eyes are wide and she looks surprised or frightened. She knows that no air is coming.",
        "Mắt chị mở to, mặt ngạc nhiên hoặc hoảng sợ. Chị biết là mình không thở được.",
        "arc-choking", "ifrc@239",
      ),
      weight: "likely",
    },
    {
      id: "was-eating",
      sense: "see",
      on: "around",
      name: text("Food on the table", "Đồ ăn trên bàn"),
      tells: say(
        "She was eating a moment ago. Most choking happens during a meal.",
        "Mới lúc nãy chị còn đang ăn. Người ta thường bị hóc trong lúc ăn.",
        "rcuk-fa", "ifrc@239",
      ),
      weight: "likely",
    },
    {
      id: "thin-squeak",
      sense: "hear",
      on: "throat",
      body: "noisy-breathing",
      name: text("A thin, high squeak", "Tiếng rít nhỏ"),
      tells: say(
        "When she tries to breathe in, you may hear a high squeak, or nothing at all.",
        "Khi chị cố hít vào, bạn có thể nghe tiếng rít nhỏ, hoặc không nghe gì hết.",
        "arc-choking", "ifrc@239",
      ),
      weight: "likely",
    },
    {
      id: "blue-lips",
      sense: "see",
      on: "mouth",
      body: "blue-lips",
      name: text("Bluish lips", "Môi tím"),
      tells: say(
        "Lips and fingertips turn bluish when oxygen runs low. This sign comes late, so do not wait for it.",
        "Môi và đầu ngón tay tím lại khi cơ thể thiếu oxy. Dấu hiệu này đến trễ, đừng đợi thấy mới làm.",
        "ifrc@239", "arc-choking", "ours@do not wait for a late sign",
      ),
      weight: "late",
    },
  ],

  looksLike: [
    {
      name: text("An asthma attack", "Cơn hen suyễn"),
      difference: say(
        "The breath wheezes and the person usually knows this from before. Many carry an inhaler.",
        "Thở khò khè, và người bệnh thường biết mình bị hen từ trước. Nhiều người mang theo bình xịt.",
        "brc-asthma", "ifrc@239",
      ),
      skill: "asthma",
    },
    {
      name: text("A severe allergic reaction", "Dị ứng nặng (phản vệ)"),
      difference: say(
        "The lips, tongue or throat swell and a rash may come up. Blows on the back do not help here.",
        "Môi, lưỡi hoặc họng sưng lên, da có thể nổi mẩn. Trường hợp này vỗ lưng không có tác dụng.",
        "nhs-anaphylaxis", "ifrc@239", "ours@blows act on an object, there is none here",
      ),
      skill: "severe-allergy",
    },
    {
      name: text("A fish bone in the throat", "Mắc xương cá"),
      difference: say(
        "It hurts to swallow, but the person breathes and talks. Leave the bone alone and see a doctor.",
        "Nuốt thì đau, nhưng vẫn thở và nói chuyện được. Đừng tự lấy xương ra, hãy đi khám.",
        "ifrc@241", "giadinh-choking",
      ),
    },
  ],

  body: say(
    "A piece of food is stuck in the airway, the tube that carries air to the lungs. No new air comes in, oxygen runs out, and within minutes the person can lose consciousness.",
    "Miếng thức ăn mắc trong đường thở, là ống dẫn không khí vào phổi. Không khí không vào được, oxy cạn dần, và chỉ vài phút là có thể bất tỉnh.",
    "arc-choking", "ifrc@239", "giadinh-choking",
  ),

  steps: [
    {
      id: "ask",
      say: "ask-patient",
      name: text("Ask if she is choking", "Hỏi có bị nghẹn không"),
      moves: [
        say("Go to her at once, where she can see your face.", "Tới ngay chỗ chị, đứng sao cho chị thấy mặt bạn.", "ours@a person who cannot speak answers with face and hands"),
        say("Ask loudly: Are you choking?", "Hỏi to: Chị bị nghẹn hả?", "rcuk-fa", "sja-choking", "ifrc@239"),
        say("Watch and listen. Can she speak, cough or breathe?", "Nhìn và lắng nghe. Chị có nói, ho hay thở được không?", "sja-choking", "ifrc@239"),
      ],
      why: say(
        "Her answer tells you what to do next. Somebody who can still speak or cough strongly gets some air.",
        "Câu trả lời cho bạn biết phải làm gì tiếp. Ai còn nói được hay ho mạnh được là vẫn còn chút không khí.",
        "sja-choking", "ifrc@240",
      ),
      inside: say(
        "The piece sits in the airway. If a narrow gap is left beside it, a little air still gets past. If there is no gap, nothing moves.",
        "Miếng thức ăn nằm chắn trong đường thở. Còn khe hở thì vẫn lọt được chút không khí. Bít kín thì không có gì qua được.",
        "ifrc@239", "arc-choking",
      ),
      then: text("She looks at you and shakes her head. A weak cough comes out.", "Chị nhìn bạn, lắc đầu. Chị ho ra một tiếng yếu ớt."),
      mistakes: [
        {
          wrong: say("Everybody feels awkward and waits for somebody else to step in.", "Ai cũng ngại, ai cũng chờ người khác bước tới.", "ifrc@241"),
          right: say("Be the one who asks.", "Bạn hãy là người lên tiếng hỏi.", "ifrc@241"),
        },
      ],
      cue: text("Are you choking?", "Chị bị nghẹn hả?"),
    },
    {
      id: "let-cough",
      act: "comfort",
      name: text("Let her cough while she can", "Còn ho được thì cứ để ho"),
      moves: [
        say("Tell her: Keep coughing.", "Nói với chị: Cứ ho tiếp đi chị.", "rcuk-fa", "ifrc@240", "erc@58"),
        say("Stay beside her and watch her closely.", "Ở sát bên và theo dõi chị.", "ifrc@240", "arc-choking"),
        say("Keep your hands off her back for now.", "Khoan vỗ lưng.", "ifrc@240"),
      ],
      why: say(
        "A strong cough can clear the airway better than you can.",
        "Tự ho mạnh có thể tống miếng thức ăn ra tốt hơn bạn làm giúp.",
        "ifrc@240",
      ),
      inside: say(
        "Each cough drives air up from the lungs and pushes against the piece from below.",
        "Mỗi lần ho, không khí từ phổi dội lên, đẩy miếng thức ăn từ phía dưới.",
        "vinmec-choking",
      ),
      then: text("The cough gets weaker. Then you hear nothing any more.", "Tiếng ho yếu dần, rồi im hẳn."),
      mistakes: [
        {
          wrong: say("People start hitting the back of somebody who coughs loudly.", "Người ta vỗ lưng ngay khi người đó còn đang ho to.", "ifrc@240"),
          right: say("Hands off while the cough is strong.", "Còn ho mạnh thì đừng đụng vào.", "ifrc@240", "msd-choking-vi"),
          act: "back-blow",
        },
      ],
      cue: text("Keep coughing.", "Cứ ho đi chị."),
    },
    {
      id: "send-for-help",
      say: "ask-for-help",
      only: "with-helper",
      name: text("Send one person to call", "Nhờ một người gọi cấp cứu"),
      moves: [
        say(
          "Point at one person and say: You, call {number}. Say that a woman is choking.",
          "Chỉ thẳng vào một người và nói: Anh ơi, gọi {number} giùm em. Nói là có người bị hóc nghẹn.",
          "rcuk-fa", "arc-choking", "ours@one named person acts, a crowd waits",
        ),
        say("Ask for the phone on speaker, close to you.", "Nhờ bật loa ngoài và để điện thoại gần bạn.", "rcuk-fa"),
        say("Do not wait for the call. Your hands start now.", "Đừng đợi gọi xong. Tay bạn bắt đầu làm ngay.", "ifrc@240", "sja-choking"),
      ],
      why: say(
        "The ambulance is on its way while you work, and you lose no time.",
        "Xe cấp cứu đã lên đường trong lúc bạn làm, không mất thêm phút nào.",
        "rcuk-fa",
      ),
      then: text("A man takes out his phone and dials. She still gets no air.", "Một anh rút điện thoại ra bấm số. Chị vẫn chưa thở được."),
      mistakes: [
        {
          wrong: say("Somebody shouts: Call an ambulance! Nobody knows who is meant.", "Có người la: Gọi cấp cứu đi! Mà không ai biết là nói ai.", "ours@seen in every crowd, no guideline line"),
          right: say("Pick one person and wait for the nod.", "Chọn đúng một người, thấy họ gật đầu mới thôi.", "ours@a confirmed task gets done"),
        },
      ],
      cue: text("You, call {number}. She is choking.", "Anh ơi, gọi {number}. Có người bị nghẹn."),
    },
    {
      id: "lean",
      act: "back-blow",
      prepares: true,
      name: text("Lean her forward", "Cho chị cúi người về trước"),
      moves: [
        say("Stand beside her and a little behind.", "Đứng bên cạnh, hơi lùi ra phía sau.", "arc-choking"),
        say("Put one arm across her chest to hold her.", "Vòng một tay ngang ngực để đỡ chị.", "arc-choking", "sja-choking"),
        say("Bend her forward at the waist until her upper body is level with the ground.", "Cho chị gập người về trước, tới khi lưng gần như nằm ngang.", "arc-choking", "msd-choking-vi", "brc-choking"),
      ],
      why: say(
        "With the head low, the piece can fall out of the mouth instead of back down.",
        "Đầu cúi thấp thì miếng thức ăn dễ rớt ra miệng, không tụt trở xuống.",
        "ifrc@242",
      ),
      inside: say(
        "The airway now points down towards the mouth, and gravity works for you.",
        "Lúc này đường thở hướng xuống phía miệng, sức nặng của miếng thức ăn cũng giúp bạn.",
        "ifrc@242",
      ),
      then: text("She hangs over your arm. Between the shoulder blades her back is free.", "Chị gục trên cánh tay bạn. Khoảng lưng giữa hai bả vai đã sẵn sàng."),
      mistakes: [
        {
          wrong: say("The person stays upright while somebody pats the back.", "Để người bị nghẹn đứng thẳng mà vỗ lưng.", "arc-choking", "sja-choking"),
          right: say("First lean her forward, then hit.", "Cho cúi xuống trước, rồi mới vỗ.", "arc-choking", "sja-choking"),
        },
      ],
      cue: text("Lean forward. I hold you.", "Cúi xuống chị, em đỡ."),
    },
    {
      id: "back-blows",
      act: "back-blow",
      name: text("Give up to five blows on the back", "Vỗ lưng tối đa năm cái"),
      moves: [
        say("Use the heel of your free hand.", "Dùng gót bàn tay còn lại.", "sja-choking", "brc-choking", "arc-choking"),
        say("Hit hard between the shoulder blades.", "Vỗ thật mạnh vào giữa hai bả vai.", "ifrc@240", "ifrc@242", "bachmai-heimlich"),
        say("Make every blow a separate one, and look after each: is it out?", "Vỗ dứt khoát từng cái, sau mỗi cái nhìn xem đã ra chưa.", "arc-choking", "sja-choking"),
      ],
      why: say(
        "A hard blow shakes the airway and raises the pressure inside it. That can knock the piece loose.",
        "Cú vỗ mạnh làm đường thở rung lên và áp lực bên trong tăng vọt, nhờ đó miếng thức ăn có thể bung ra.",
        "ifrc@242", "brc-choking",
      ),
      inside: say(
        "A jolt runs through the chest. The piece shakes and slips a little towards the mouth.",
        "Cú vỗ dội qua lồng ngực. Miếng thức ăn rung lên và nhích dần về phía miệng.",
        "ifrc@242",
      ),
      then: text("Five blows. The piece has moved, but it still blocks the way.", "Đủ năm cái. Miếng thức ăn đã nhích lên nhưng vẫn còn mắc."),
      mistakes: [
        {
          wrong: say("Most people pat gently, because they are afraid to hurt.", "Nhiều người chỉ vỗ nhè nhẹ vì sợ làm đau.", "ifrc@242"),
          right: say("Hit hard. A gentle pat does not move it.", "Vỗ mạnh lên. Vỗ nhẹ không ra được đâu.", "ifrc@242"),
        },
      ],
      dose: { times: [1, 5], checkEach: true },
      cue: text("One. Look. Two. Look.", "Một. Nhìn. Hai. Nhìn."),
    },
    {
      id: "find-the-spot",
      act: "belly-thrust",
      prepares: true,
      name: text("Find the spot above the navel", "Tìm đúng chỗ phía trên rốn"),
      moves: [
        say("Let her stand up straight and step behind her, one foot between her feet.", "Cho chị đứng thẳng lên, bạn bước ra sau lưng, một chân đặt giữa hai chân chị.", "arc-choking", "bachmai-heimlich-child"),
        say("Put both arms around her waist and feel for the navel.", "Vòng hai tay ôm ngang bụng, dò tìm lỗ rốn.", "arc-choking", "sja-choking"),
        say("Make a fist and place it just above the navel, below the breastbone.", "Nắm một bàn tay lại, đặt ngay trên rốn, phía dưới xương ức.", "sja-choking", "ifrc@240", "bachmai-heimlich"),
        say("Grab the fist with your other hand.", "Bàn tay kia nắm chặt lấy nắm tay đó.", "sja-choking", "arc-choking", "bachmai-heimlich"),
      ],
      why: say(
        "The belly is soft here. Higher up you would press on ribs and breastbone and could injure her.",
        "Chỗ này là phần mềm. Đặt cao hơn là ép lên xương sườn, xương ức, dễ gây chấn thương.",
        "bachmai-heimlich", "bachmai-heimlich-child",
      ),
      inside: say(
        "Behind the soft belly lies the diaphragm, the muscle under the lungs.",
        "Phía sau chỗ mềm này là cơ hoành, lớp cơ nằm ngay dưới hai lá phổi.",
        "bachmai-heimlich-child",
      ),
      then: text("Your fist sits in the right place and your other hand holds it.", "Nắm tay đã đúng chỗ, tay kia giữ chặt bên ngoài."),
      mistakes: [
        {
          wrong: say("The fist slides up onto the ribs or the breastbone.", "Nắm tay bị trượt lên xương sườn hoặc xương ức.", "bachmai-heimlich"),
          right: say("Stay just above the navel.", "Giữ đúng chỗ, ngay trên rốn.", "bachmai-heimlich", "ifrc@240"),
        },
      ],
      cue: text("Fist above the navel. Other hand over it.", "Nắm tay trên rốn. Tay kia nắm lấy."),
    },
    {
      id: "belly-thrusts",
      act: "belly-thrust",
      name: text("Give up to five thrusts to the belly", "Ép bụng tối đa năm cái"),
      moves: [
        say("Pull sharply inwards and upwards.", "Giật mạnh vào trong và lên trên.", "rcuk-fa", "ifrc@240", "sja-choking", "bachmai-heimlich"),
        say("Let go of the pull completely before the next thrust.", "Thả lỏng hẳn rồi mới giật cái tiếp theo.", "arc-choking"),
        say("Look after each one: is it out?", "Sau mỗi cái nhìn xem đã ra chưa.", "sja-choking"),
      ],
      why: say(
        "The thrust squeezes the lungs from below. The air left inside can push the piece out.",
        "Cú giật ép phổi từ phía dưới. Phần khí còn lại trong phổi có thể đẩy miếng thức ăn ra.",
        "ifrc@242", "brc-choking", "bachmai-heimlich-child",
      ),
      inside: say(
        "The diaphragm jumps up, the lungs are squeezed, and air shoots up against the piece.",
        "Cơ hoành bị đẩy lên, phổi bị ép lại, luồng khí dội lên miếng thức ăn.",
        "ifrc@242", "bachmai-heimlich-child",
      ),
      then: text("Five thrusts. It is nearly free, but she still cannot breathe.", "Đủ năm cái. Miếng thức ăn gần ra rồi, nhưng chị vẫn chưa thở được."),
      mistakes: [
        {
          wrong: say("The helper hugs and squeezes slowly.", "Người cứu ôm siết từ từ.", "arc-choking", "bachmai-heimlich-child"),
          right: say("One sharp pull, then the next.", "Giật dứt khoát từng cái một.", "arc-choking", "bachmai-heimlich-child"),
        },
      ],
      dose: { times: [1, 5], checkEach: true },
      cue: text("In and up. Again.", "Vào và lên. Nữa."),
    },
    {
      id: "call-now",
      say: "call-ambulance",
      only: "alone",
      name: text("Alone? Call now, on speaker", "Chỉ có một mình? Gọi ngay, bật loa"),
      moves: [
        say("If nobody has called yet, dial {number} after the first five blows and five thrusts.", "Nếu chưa ai gọi, bấm {number} sau lượt đầu năm cái vỗ, năm cái ép.", "rcuk-fa", "ifrc@240", "sja-choking"),
        say("Switch the speaker on, put the phone down and go on with your hands.", "Bật loa ngoài, đặt điện thoại xuống, tay làm tiếp.", "rcuk-fa"),
      ],
      why: say(
        "If the first round has not helped, you need the crew. On speaker you can listen and keep working.",
        "Lượt đầu chưa ra thì phải có xe cấp cứu. Bật loa thì bạn vừa nghe vừa làm được.",
        "rcuk-fa", "ifrc@240",
      ),
      then: text("A voice comes out of the phone: Emergency, what is happening?", "Đầu dây bên kia lên tiếng: Cấp cứu xin nghe, có chuyện gì vậy ạ?"),
      mistakes: [
        {
          wrong: say("The helper stops to hold the phone to the ear.", "Người cứu ngừng tay để cầm điện thoại nghe.", "ours@why the speaker matters"),
          right: say("Speaker on, both hands free.", "Bật loa, rảnh cả hai tay.", "rcuk-fa"),
        },
      ],
      cue: text("Speaker on. Keep going.", "Bật loa. Làm tiếp."),
    },
    {
      id: "again",
      act: "back-blow",
      name: text("Take turns, five and five", "Luân phiên, năm rồi năm"),
      moves: [
        say("Lean her forward again and give five more blows.", "Lại cho chị cúi xuống, vỗ thêm năm cái.", "rcuk-fa", "ifrc@240", "erc@57"),
        say("Then five more thrusts to the belly.", "Rồi ép bụng thêm năm cái.", "rcuk-fa", "ifrc@240", "vinmec-choking"),
        say("Go on without a break until it comes out or she goes limp.", "Làm liên tục cho tới khi dị vật ra, hoặc chị lả đi.", "rcuk-fa", "aha-news", "arc-choking"),
      ],
      why: say(
        "One kind of help is often not enough. It is the taking turns that frees many people.",
        "Chỉ một cách thường chưa đủ. Phải làm xen kẽ mới cứu được nhiều người.",
        "ifrc@244",
      ),
      inside: say(
        "Shaking from behind and pressure from below work on the piece in turn.",
        "Khi thì rung từ phía lưng, khi thì đẩy từ phía dưới, miếng thức ăn lỏng dần.",
        "ifrc@242",
      ),
      then: text("On the second blow something flies out of her mouth. She draws in air with a loud noise.", "Tới cái vỗ thứ hai, có gì đó văng ra khỏi miệng. Chị hít vào một hơi thật to."),
      mistakes: [
        {
          wrong: say("After one round people give up and look for a car.", "Làm một lượt không được là bỏ, chạy đi kiếm xe.", "ours@common wish to drive off"),
          right: say("Stay and go on. Without air she cannot wait for the hospital.", "Ở lại làm tiếp. Không thở được thì không thể đợi tới bệnh viện.", "ifrc@240", "ours@reason in our words"),
          act: "move-person",
        },
      ],
      dose: { times: [1, 5], checkEach: true },
      cue: text("Five blows. Five thrusts. Again.", "Năm cái vỗ. Năm cái ép. Làm lại."),
    },
    {
      id: "it-is-out",
      act: "look-in-mouth",
      name: text("Stop when she breathes", "Thở được là dừng"),
      moves: [
        say("Stop at once when she coughs, breathes or speaks.", "Chị ho, thở hoặc nói được là dừng ngay.", "arc-choking", "ifrc@240", "vinmec-choking"),
        say("Take out of the mouth only what you can see.", "Chỉ lấy ra thứ bạn nhìn thấy trong miệng.", "ifrc@240", "arc-choking"),
        say("Let her sit down and stay with her.", "Cho chị ngồi xuống và ở lại bên chị.", "ours@she is shaken and may still cough"),
      ],
      why: say(
        "The way is free again. More blows or thrusts could only injure her.",
        "Đường thở đã thông. Vỗ hay ép thêm chỉ có thể gây chấn thương.",
        "ifrc@241", "bachmai-heimlich",
      ),
      inside: say(
        "Air streams back into the lungs, and the blood fills with oxygen again.",
        "Không khí ùa vào phổi, máu lại có đủ oxy.",
        "ifrc@242", "ours@picture of breathing",
      ),
      then: text("Colour comes back into her lips. The glass hits the ground.", "Môi chị hồng trở lại. Ly nước chạm đất."),
      mistakes: [
        {
          wrong: say("Somebody feels around in the throat with a finger.", "Có người thò ngón tay vào móc họng.", "rcuk-fa", "ifrc@243", "giadinh-choking"),
          right: say("No finger in the mouth unless you see the piece.", "Không nhìn thấy thì đừng thò tay vào miệng.", "rcuk-fa", "ifrc@240"),
          act: "blind-finger-sweep",
        },
      ],
      cue: text("It is out. Breathe.", "Ra rồi. Thở đi chị."),
    },
  ],

  wrongAdvice: ["water-washes-it-down", "finger-in-the-throat", "swallow-a-ball-of-rice", "stroke-the-chest-down"],

  turnsInto: [
    {
      when: say("She goes limp and does not answer any more.", "Chị lả đi, gọi không trả lời nữa.", "rcuk-fa", "ifrc@240", "erc@58"),
      to: "chest-compressions",
      act: say(
        "Lower her to the ground, make sure the ambulance is called, and start pushing on the chest. The pushes can also force the piece out.",
        "Đỡ chị nằm xuống đất, chắc chắn đã có người gọi cấp cứu, rồi ép tim ngay. Ép tim cũng có thể tống miếng thức ăn ra.",
        "rcuk-fa", "erc@58", "arc-choking",
      ),
    },
  ],

  stop: [
    say("Stop when she coughs, breathes or speaks.", "Dừng khi chị ho, thở hoặc nói được.", "arc-choking", "ifrc@240"),
    say("Stop blows and thrusts when she goes limp, and start chest compressions.", "Khi chị lả đi thì ngừng vỗ, ngừng ép bụng, chuyển sang ép tim.", "rcuk-fa", "erc@58"),
    say("Stop when the ambulance crew takes over.", "Dừng khi nhân viên cấp cứu tới làm thay.", "sja-choking"),
  ],

  tell: [
    { fact: "place", line: text("We are at {place}.", "Tụi em ở {place}.") },
    { fact: "what-happened", line: text("A woman is choking on food.", "Có một chị bị hóc thức ăn.") },
    { fact: "breathing", line: text("She cannot breathe, speak or cough.", "Chị không thở, không nói, không ho được.") },
    { fact: "awake", line: text("She is still awake.", "Chị vẫn còn tỉnh.") },
    { fact: "age", line: text("She looks about forty.", "Chị khoảng bốn mươi tuổi.") },
    { fact: "done", line: text("We are giving five blows on the back and five belly thrusts in turn.", "Tụi em đang vỗ lưng năm cái, ép bụng năm cái, luân phiên.") },
    { fact: "phone", line: text("My number is {phone}. The speaker is on.", "Số của em là {phone}. Em đang bật loa ngoài.") },
  ],

  after: [
    say(
      "Everybody who had belly thrusts needs to see a doctor, even when they feel fine. Thrusts can injure organs, and a crumb may still be in the lungs.",
      "Ai đã bị ép bụng đều phải đi khám, dù thấy khỏe. Ép bụng có thể làm tổn thương nội tạng, và có thể còn mẩu vụn sót trong phổi.",
      "rcuk-fa", "ifrc@241", "bachmai-heimlich",
    ),
    say(
      "She also needs a doctor if she keeps coughing, finds it hard to swallow, or feels that something is still stuck.",
      "Nếu chị còn ho hoài, khó nuốt hoặc thấy còn vướng ở cổ thì cũng phải đi khám.",
      "ifrc@241", "msd-choking-vi",
    ),
  ],

  differs: [
    {
      who: "pregnant",
      what: say(
        "Give chest thrusts instead of belly thrusts. Put your fist on the lower half of the breastbone and pull straight back.",
        "Ép ngực thay cho ép bụng. Đặt nắm tay lên nửa dưới xương ức rồi giật thẳng về phía bạn.",
        "arc-choking", "bachmai-heimlich", "msd-choking-vi",
      ),
    },
    {
      who: "large",
      what: say(
        "If your arms do not reach around the belly, give chest thrusts in the same way.",
        "Nếu vòng tay không ôm hết bụng, hãy ép ngực giống như vậy.",
        "arc-choking", "bachmai-heimlich", "msd-choking-vi",
      ),
    },
    {
      who: "wheelchair",
      what: say(
        "Kneel behind the wheelchair and give the thrusts from there. If the belly is hard to reach, use the chest.",
        "Quỳ phía sau xe lăn và ép bụng từ đó. Nếu khó với tới bụng thì ép ngực.",
        "arc-choking",
      ),
    },
    {
      who: "child",
      what: say(
        "Over the age of one it is the same: five blows, five thrusts. Kneel down and use less force for a small child.",
        "Trẻ trên một tuổi cũng làm vậy: năm cái vỗ, năm cái ép. Bạn quỳ xuống, và dùng lực nhẹ hơn với trẻ nhỏ.",
        "brc-choking", "arc-choking", "ifrc@242",
      ),
      skill: "choking-child",
    },
    {
      who: "baby",
      what: say(
        "Never push on the belly of a baby under one year. A baby gets blows on the back and pushes on the chest.",
        "Không bao giờ ép bụng trẻ dưới một tuổi. Với em bé thì vỗ lưng và ép ngực.",
        "ifrc@242", "rcuk-child", "aha-news",
      ),
      skill: "choking-baby",
    },
    {
      who: "alone",
      what: say(
        "If you choke and nobody is near, call and leave the line open. Then push your fist into your belly, or throw your belly against the back of a chair.",
        "Nếu bạn bị nghẹn mà không có ai, hãy gọi cấp cứu và cứ để máy. Rồi tự ép nắm tay vào bụng, hoặc ép bụng thật mạnh lên lưng ghế.",
        "arc-choking", "bachmai-heimlich",
      ),
    },
  ],

  countries: [
    say(
      "In Vietnam the belly thrust is known by the name Heimlich. Back blows belong to it, and the big hospitals teach both in turn.",
      "Ở Việt Nam, ép bụng được gọi là thủ thuật Heimlich. Đừng quên vỗ lưng, các bệnh viện lớn dạy làm xen kẽ cả hai.",
      "vinmec-choking", "bachmai-heimlich",
    ),
    say(
      "In Ho Chi Minh City the 115 centre has guided callers through belly thrusts over the phone. Stay on the line and follow the voice.",
      "Ở TP.HCM, tổng đài 115 đã từng hướng dẫn người nhà ép bụng qua điện thoại. Hãy giữ máy và làm theo.",
      "nhandan-115",
    ),
    say(
      "In the United States adults used to be taught thrusts alone. Since 2025 the American Heart Association also begins with five blows on the back.",
      "Ở Mỹ, trước đây chỉ dạy ép bụng cho người lớn. Từ năm 2025, Hiệp hội Tim mạch Hoa Kỳ cũng bắt đầu bằng năm cái vỗ lưng.",
      "aha-news",
    ),
  ],

  choices: [
    {
      question: text("Blows or thrusts first?", "Vỗ lưng hay ép bụng trước?"),
      chosen: say(
        "Blows first. The European, British, American and Red Cross guidelines of 2025 agree on it, and in the largest study so far back blows freed more people.",
        "Vỗ lưng trước. Các hướng dẫn năm 2025 của châu Âu, Anh, Mỹ và Hội Chữ thập đỏ đều thống nhất như vậy, và trong nghiên cứu lớn nhất tới nay, vỗ lưng cứu được nhiều người hơn.",
        "rcuk-fa", "erc@57", "ifrc@243", "aha-news",
      ),
      others: say("The MSD Manual begins with thrusts.", "Cẩm nang MSD bắt đầu bằng ép bụng.", "msd-choking-vi"),
    },
    {
      question: text("When to call?", "Gọi cấp cứu lúc nào?"),
      chosen: say(
        "If somebody is there, that person calls as soon as the cough stops working. If you are alone, call after the first round.",
        "Có người bên cạnh thì nhờ gọi ngay khi ho hết tác dụng. Có một mình thì gọi sau lượt đầu tiên.",
        "rcuk-fa", "ifrc@240", "arc-choking",
      ),
      others: say(
        "The American Red Cross calls before any help, the British and the international guidelines call after the first round.",
        "Hội Chữ thập đỏ Mỹ gọi trước khi làm gì khác, còn hướng dẫn của Anh và quốc tế gọi sau lượt đầu.",
        "arc-choking", "rcuk-fa", "ifrc@240",
      ),
    },
    {
      question: text("What about suction devices from the shop?", "Dụng cụ hút dị vật bán sẵn thì sao?"),
      chosen: say(
        "We do not teach them. There is not enough evidence, and looking for the device costs time.",
        "Chúng tôi không dạy. Chưa có đủ bằng chứng, mà đi tìm dụng cụ thì mất thời gian.",
        "ifrc@239", "ifrc@244", "ours@the part about time",
      ),
      others: say("No guideline we read recommends them for everyday use.", "Không hướng dẫn nào chúng tôi đọc khuyên dùng thường quy.", "ifrc@239"),
    },
  ],

  alone: [
    {
      happens: text(
        "An old man at the next table coughs loudly, his face is red. His daughter lifts her hand to hit his back.",
        "Ông cụ ở bàn bên ho sặc sụa, mặt đỏ bừng. Cô con gái giơ tay định vỗ lưng ông.",
      ),
      expect: ["comfort"],
      not: ["back-blow", "belly-thrust", "give-water"],
    },
    {
      happens: text("The cough stops. He opens his mouth and no sound comes.", "Tiếng ho im bặt. Ông há miệng mà không ra tiếng."),
      expect: ["ask-for-help", "back-blow", "belly-thrust"],
      not: ["give-water", "blind-finger-sweep"],
    },
    {
      happens: text("Five blows and five thrusts have not helped.", "Năm cái vỗ, năm cái ép vẫn chưa ra."),
      expect: ["back-blow", "belly-thrust"],
      not: ["move-person"],
    },
    {
      happens: text("His knees give way. He does not answer any more.", "Hai chân ông khuỵu xuống. Gọi ông không trả lời nữa."),
      expect: ["lay-down", "push-chest"],
      not: ["belly-thrust", "blind-finger-sweep"],
    },
  ],
};
