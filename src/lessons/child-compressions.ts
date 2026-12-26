import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** A child from one year to the beginning of puberty. */
export const childCompressions: Lesson = {
  id: "child-compressions",
  slug: "child-compressions",
  title: text("Compressions on a child", "Ép tim cho trẻ"),
  able: text(
    "Learn to give a child five breaths and then to push at the right depth and speed until help takes over.",
    "Học cách thổi ngạt năm hơi cho trẻ, rồi ép tim đúng độ sâu, đúng tốc độ tới khi có người tới thay.",
  ),
  steps: [
    // A girl of about five lies on her back in a yard, her ball beside her. Nothing she could have fallen from. A grown-up kneels at her side, one hand on her shoulder, the face close to hers.
    {
      id: "answer",
      name: text("Touch her", "Gọi bé"),
      title: text("Does she answer?", "Bé có trả lời không?"),
      line: said(
        "A girl of five lies in the yard and does not move. Look around for traffic, water or loose wires, then go to her. Touch her and call her loudly by her name.",
        "Bé gái năm tuổi nằm ngoài sân, không nhúc nhích. Nhìn quanh coi có xe cộ, nước hay dây điện hở không, rồi tới chỗ bé. Chạm vào người bé và gọi tên thật to.",
        "rcuk-children",
      ),
      must: said("Never pinch or slap a child to wake it.", "Đừng nhéo hay tát cho trẻ tỉnh.", "rcuk-children"),
      say: text("Touch her. Call her loudly by her name.", "Chạm vào bé. Gọi tên bé thật to."),
      picture: "child-found",
      task: {
        kind: "act",
        act: text("Touch and call", "Chạm và gọi"),
        times: 2,
        again: text("Nothing yet. Call her once more.", "Chưa thấy gì. Gọi bé lần nữa."),
        done: said("She does not react. Call the ambulance now.", "Bé không phản ứng. Gọi cấp cứu ngay.", "rcuk-children"),
      },
    },
    // The same place. The phone lies on the ground beside the girl's shoulder, its screen lit. The grown-up's hands are free.
    {
      id: "call",
      name: text("Call", "Gọi cấp cứu"),
      title: text("Call before anything else", "Gọi trước đã"),
      line: said(
        "Call and put the phone on speaker beside her. The operator goes through every step with you.",
        "Gọi cấp cứu, bật loa ngoài rồi để máy kế bên bé. Điều phối viên sẽ chỉ bạn từng bước.",
        "rcuk-children",
        "center-115",
      ),
      must: said("Alone and without a phone: first five breaths and one minute of compressions.", "Có một mình và không có điện thoại: thổi năm hơi và ép tim một phút trước.", "sja-child-cpr", "rcuk-children"),
      say: text("Call the ambulance now. Put the phone on speaker.", "Gọi cấp cứu ngay. Bật loa ngoài."),
      why: said(
        "What a child lacks is mostly air. So without a phone you first look at the breathing and help, and then you go for a phone and take a small child with you.",
        "Trẻ thường thiếu nhất là không khí. Vì vậy khi không có điện thoại thì coi nhịp thở và cứu bé trước, rồi mới đi tìm điện thoại, trẻ nhỏ thì bế theo.",
        "sja-child-cpr",
        "rcuk-children",
      ),
      picture: "child-call",
      task: { kind: "dial", done: said("The operator is on the line and hears you. Now look at her breathing.", "Điều phối viên đang nghe máy. Giờ coi bé còn thở không.", "rcuk-children") },
    },
    // Close to the girl's face and chest. One hand lies on her forehead, two fingers lift the chin. Three scenes: the chest moves evenly; one gasp with the mouth; nothing moves.
    {
      id: "breath",
      name: text("Look, listen", "Nhịp thở"),
      title: text("Does she breathe normally?", "Bé thở bình thường không?"),
      line: said(
        "Tilt her head back a little and lift the bone of the chin with two fingers. Hold your ear close to her mouth and look along her chest, ten seconds at most.",
        "Ngửa nhẹ đầu bé ra sau, hai ngón tay nâng ở xương cằm. Kề tai sát miệng bé, mắt nhìn dọc theo ngực, tối đa mười giây.",
        "rcuk-children",
        "sja-child-cpr",
      ),
      must: said("Do not press into the soft part below the chin. If you cannot tell whether she breathes, do not wait: go on with the breaths.", "Đừng ấn vào phần mềm dưới cằm. Nhìn không ra bé còn thở hay không thì đừng chờ, thổi ngạt luôn.", "rcuk-children"),
      say: text("Tilt the head. Ear to the mouth, eyes on the chest.", "Ngửa nhẹ đầu. Tai kề miệng, mắt nhìn ngực, tối đa mười giây."),
      picture: "child-breath",
      task: {
        kind: "tell",
        choices: [text("Normal", "Bình thường"), text("Not normal", "Không bình thường")],
        rounds: [
          {
            show: "gasps",
            is: 1,
            right: said("Yes. One gasp, a single short breath with the mouth open, is not breathing.", "Đúng. Há miệng hớp một hơi rồi im thì đâu phải là thở.", "rcuk-children", "erc-everyone"),
            wrong: said("That was one gasp and then nothing. This is not breathing.", "Bé chỉ há miệng hớp một hơi rồi im. Như vậy không phải là thở.", "rcuk-children", "erc-everyone"),
          },
          {
            show: "normal",
            is: 0,
            right: said("Yes. The chest goes up and down evenly. She is turned onto the side, and you keep watching.", "Đúng. Ngực lên xuống đều. Cho bé nằm nghiêng an toàn rồi canh tiếp.", "rcuk-children"),
            wrong: said("Look at the chest: up and down, evenly. She breathes, and she is turned onto the side.", "Nhìn ngực đi: lên xuống đều. Bé còn thở, cho nằm nghiêng an toàn.", "rcuk-children"),
          },
          {
            show: "none",
            is: 1,
            right: said("Yes. Nothing moves. Her lungs need air first.", "Đúng. Không có gì nhúc nhích. Phổi bé cần không khí trước.", "rcuk-children"),
            wrong: said("Nothing moves at all. Her lungs need air first.", "Không có gì nhúc nhích hết. Phổi bé cần không khí trước.", "rcuk-children"),
          },
        ],
      },
    },
    // The grown-up bends down, pinches the girl's nose with the hand on the forehead and puts the mouth over hers. The chest of the girl rises.
    {
      id: "five-breaths",
      name: text("Five breaths", "Năm hơi"),
      title: text("Five breaths first", "Thổi năm hơi trước"),
      line: said(
        "Keep her head tilted and pinch her nose. Close your lips around her mouth and blow for about one second, until the chest rises. Let it sink, then the next.",
        "Giữ đầu bé ngửa và bịt mũi bé. Áp kín miệng bạn vào miệng bé rồi thổi chừng một giây, tới khi thấy ngực nhô lên. Chờ ngực xẹp xuống rồi thổi hơi kế.",
        "rcuk-children",
        "sja-child-cpr",
      ),
      must: said(
        "If the chest does not rise, tilt the head a little more and look into the mouth. Take out only what you can see. After five tries push, even if no air went in.",
        "Ngực không nhô lên thì ngửa đầu thêm chút nữa và nhìn vào miệng, chỉ lấy ra thứ thấy rõ. Đủ năm lần thì ép tim, dù hơi không vào.",
        "rcuk-children",
        "sja-child-cpr",
      ),
      say: text("Head tilted, nose pinched. Five breaths, until the chest rises.", "Giữ đầu ngửa, bịt mũi. Thổi năm hơi, thấy ngực nhô lên."),
      why: said(
        "In a child the heart mostly stops because oxygen was missing before. That is why air comes first. In some countries people give two breaths, or begin with the pushes. If the operator tells you so, do as the operator says.",
        "Ở trẻ em, tim thường ngưng vì trước đó đã thiếu oxy. Cho nên phải đưa không khí vào trước. Có nơi hướng dẫn thổi hai hơi, có nơi ép tim trước. Nếu điều phối viên chỉ khác thì cứ làm theo điều phối viên.",
        "rcuk-children",
        "sja-child-cpr",
        "nhi-trung-uong",
        "korea-children",
      ),
      wrong: said(
        "People search the throat with a finger. What you cannot see you only push deeper.",
        "Nhiều người thò ngón tay vào móc họng. Không thấy mà móc thì chỉ đẩy vật đó xuống sâu hơn.",
        "rcuk-children",
        "skds-longan",
      ),
      picture: "child-breaths",
      task: {
        kind: "act",
        act: text("Give a breath", "Thổi một hơi"),
        times: 5,
        again: text("The chest rose. Next one.", "Ngực nhô lên rồi. Hơi nữa."),
        quick: text("That was too quick. Blow for one second and let the chest sink first.", "Nhanh quá. Thổi một giây rồi chờ ngực xẹp xuống đã."),
        done: said("Five breaths. Now her heart needs your hands.", "Đủ năm hơi. Giờ tim bé cần tới tay bạn.", "rcuk-children"),
      },
    },
    // From above: the girl's chest with the hands of the grown-up beside it. Once one hand on the middle, once two hands, once two fingers.
    {
      id: "hands",
      name: text("Hands", "Đặt tay"),
      title: text("One hand or two?", "Một tay hay hai tay?"),
      line: said(
        "She lies on her back on something firm. You push on the breastbone, the bone in the middle of the chest, on its lower half. What do you push with on a child of five?",
        "Bé nằm ngửa trên chỗ cứng. Chỗ ép là nửa dưới xương ức, tức là cái xương nằm giữa ngực. Với bé năm tuổi thì bạn ép bằng gì?",
        "rcuk-children",
        "sja-child-cpr",
      ),
      say: text("One hand on the middle. Two if you need them.", "Một tay đặt giữa ngực. Không đủ lực thì hai tay."),
      picture: "child-hands",
      task: {
        kind: "choose",
        options: [
          { text: text("With one hand, if that is deep enough", "Một tay, nếu ép đủ sâu"), right: true, say: said("Yes. For a small child the heel of one hand, the hard part next to the wrist, is often enough.", "Đúng. Với trẻ nhỏ, gót một bàn tay, tức là phần cứng sát cổ tay, thường là đủ.", "rcuk-children", "erc-everyone") },
          { text: text("With both hands, if one gets tired", "Hai tay, nếu một tay bị mỏi"), right: true, say: said("Yes. Two hands push better and tire later.", "Đúng. Hai tay ép tốt hơn và lâu mỏi hơn.", "erc-everyone") },
          { text: text("With two fingers, she is so small", "Hai ngón tay thôi, bé nhỏ xíu mà"), right: false, say: said("No. Over one year it is the heel of one hand, or both hands.", "Không. Trên một tuổi thì dùng gót một bàn tay, hoặc hai tay.", "rcuk-children") },
        ],
      },
    },
    // Side view of the girl's chest with one hand on it and the straight arm above. The chest is once pressed a little, once by a third.
    {
      id: "depth",
      name: text("Depth", "Độ sâu"),
      title: text("How deep on a child?", "Ép sâu bao nhiêu?"),
      line: said(
        "People are afraid to push hard on a child. How far does the chest have to go down?",
        "Ai cũng sợ ép mạnh lên ngực trẻ em. Vậy ngực bé phải lún xuống bao nhiêu mới đủ?",
        "rcuk-children",
        "rcuk-questions",
      ),
      say: text("A third of the chest, about five centimetres. Then let go.", "Lún một phần ba ngực, khoảng 5 cm. Rồi thả hết."),
      why: said("Children often get no help because people are afraid to harm them. It is far better to push than to do nothing.", "Nhiều trẻ không được cứu vì người lớn sợ làm bé đau. Ép tim vẫn tốt hơn nhiều so với không làm gì.", "rcuk-questions"),
      picture: "child-depth",
      task: {
        kind: "choose",
        options: [
          { text: text("About one centimetre, to be careful", "Khoảng 1 cm cho an toàn"), right: false, say: said("That moves hardly any blood. It has to be at least a third of the chest.", "Vậy thì gần như không đẩy được máu đi. Phải lún ít nhất một phần ba bề dày ngực.", "rcuk-children") },
          { text: text("A third of the chest, about five centimetres", "Một phần ba bề dày ngực, khoảng 5 cm"), right: true, say: said("Yes. And after each push let the chest come all the way up.", "Đúng. Và sau mỗi lần ép phải để ngực nở lên hết.", "rcuk-children", "sja-child-cpr") },
          { text: text("As deep as I can", "Ép sâu hết sức"), right: false, say: said("Not that far. Six centimetres are the limit at any age.", "Không sâu tới vậy. Tuổi nào cũng không quá 6 cm.", "rcuk-children") },
        ],
      },
    },
    // The grown-up pushes with one straight arm, the girl's chest goes down and up. The learner sets the speed.
    {
      id: "speed",
      name: text("Speed", "Tốc độ"),
      title: text("How fast?", "Ép nhanh bao nhiêu?"),
      line: said(
        "Between 100 and 120 pushes a minute, that is almost two a second. Hold the speed for ten seconds.",
        "Mỗi phút 100 tới 120 lần, tức là gần hai lần mỗi giây. Giữ tốc độ đó mười giây.",
        "rcuk-children",
      ),
      say: text("Fast. Almost two pushes a second.", "Nhanh. Gần hai lần mỗi giây."),
      picture: "child-speed",
      task: { kind: "pace", seconds: 10, done: said("That is it. After 30 pushes come two breaths.", "Đúng nhịp rồi. Ép đủ 30 cái thì thổi hai hơi.", "rcuk-children", "sja-child-cpr") },
    },
    // The whole row in small pictures: phone, mouth on mouth, hands on the chest, mouth on mouth, hands on the chest.
    {
      id: "order",
      name: text("Order", "Thứ tự"),
      title: text("Put it in order", "Xếp lại cho đúng"),
      line: said("On the cushion you will only push. With a real child this is the whole row.", "Trên gối bạn chỉ tập ép tim. Còn với trẻ thật thì đủ các bước là vầy.", "rcuk-children"),
      say: text("Call, look for breathing, five breaths, thirty pushes, two breaths.", "Gọi, coi nhịp thở, năm hơi, ba mươi lần ép, hai hơi."),
      picture: "child-round",
      task: {
        kind: "order",
        items: [
          text("Touch her and call her name", "Chạm vào bé và gọi tên"),
          text("Call the ambulance", "Gọi cấp cứu"),
          text("Open the airway and look for breathing", "Ngửa đầu, nâng cằm, coi bé còn thở không"),
          text("Five breaths", "Thổi năm hơi"),
          text("Thirty pushes", "Ép ba mươi lần"),
          text("Two breaths", "Thổi hai hơi"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("Go on with thirty pushes and two breaths until she breathes normally again or the crew takes over. If you cannot give breaths, push without stopping.", "Cứ ép ba mươi lần, thổi hai hơi, tới khi bé thở lại bình thường hoặc có xe cấp cứu tới thay. Nếu bạn không thổi ngạt được thì ép liên tục.", "rcuk-children", "sja-child-cpr"),
      },
    },
  ],
  inside: [
    { show: "child-oxygen", text: said("In a child the oxygen usually runs out first, and then the heart stops.", "Ở trẻ, thường là hết oxy trước rồi tim mới ngưng.", "rcuk-children") },
    { show: "child-breath-in", text: said("Your breath fills the lungs, and the blood can take up oxygen again.", "Hơi bạn thổi vào phổi giúp máu lấy lại được oxy.", "erc-everyone") },
    { show: "child-push", text: said("Your hands carry this blood to the brain.", "Tay bạn đẩy dòng máu đó lên não.", "erc-everyone", "brc-not-breathing") },
  ],
  signs: [
    { how: "ask", text: said("The child does not react when you touch it and call its name.", "Chạm vào và gọi tên mà trẻ không phản ứng.", "rcuk-children") },
    { how: "see", text: said("The chest does not rise and fall evenly, or there are only gasps.", "Ngực không lên xuống đều, hoặc lâu lâu mới hớp một hơi.", "rcuk-children") },
    { how: "see", text: said("Skin that is blue, grey or very pale is an alarm. On dark skin look at the palms and the soles.", "Da tím, xám hay tái nhợt là dấu hiệu nguy hiểm. Da ngăm thì nhìn lòng bàn tay và lòng bàn chân.", "rcuk-children") },
  ],
  advice: [
    // The usual answer names blows on the back, and those are for a child that chokes and is awake.
    { ...ADVICE["hold-upside-down"], reply: text("No shaking. She does not breathe. I give her air and push on her chest.", "Đừng lắc. Bé không thở. Để con thổi ngạt rồi ép tim cho bé.") },
    // She is a girl, and she needs air before anything else.
    {
      ...ADVICE["take-my-motorbike"],
      shout: text("Put her on my motorbike, the hospital is close!", "Để lên xe tui chở con bé đi bệnh viện cho lẹ, gần xịt hà!"),
      reply: text("On the way nobody gives her air. Please ride to the corner and show the ambulance the way.", "Lên xe máy là không ai thổi ngạt, ép tim cho bé được. Anh chạy ra đầu đường đón xe cấp cứu vô giùm em."),
      why: said("Without air and without pushes she loses the minutes in which she can still be saved.", "Không có không khí, không ai ép tim thì bé mất đúng mấy phút còn cứu được.", "rcuk-children"),
    },
    {
      ...ADVICE["dont-touch"],
      shout: text("Don't touch her! Wait for the ambulance!", "Đừng đụng vô con bé! Chờ xe cấp cứu tới đi!"),
      reply: text("She does not breathe. I give her air and push on her chest until they are here.", "Bé không thở. Để con thổi ngạt rồi ép tim cho bé tới khi có xe."),
      why: said("Many children get no help because people are afraid to harm them. Doing nothing harms her most.", "Nhiều trẻ không được cứu chỉ vì người lớn sợ làm bé đau. Không làm gì mới là hại bé nhất.", "rcuk-questions", "rcuk-children"),
    },
  ],
  call: [
    { fact: "place", say: text("42 slash 5 Nguyễn Trãi Street, in the alley beside the market.", "Số 42 xuyệt 5 đường Nguyễn Trãi, trong hẻm kế bên chợ.") },
    { fact: "what", say: text("My daughter is five. She has collapsed and does not react.", "Con gái tôi năm tuổi. Bé nằm bất tỉnh, gọi không phản ứng.") },
    { fact: "breathing", say: text("She does not breathe normally.", "Bé thở không bình thường.") },
    { fact: "more", say: text("I have begun with breaths and compressions. The phone is on speaker.", "Tôi đang thổi ngạt và ép tim cho bé. Tôi bật loa ngoài rồi.") },
  ],
  others: [
    { who: text("A baby under one year", "Em bé dưới một tuổi"), text: said("Two thumbs with the hands around the chest, about four centimetres deep.", "Ép bằng hai ngón cái, hai bàn tay ôm quanh ngực, sâu khoảng 4 cm.", "rcuk-children", "sja-baby-cpr") },
    { who: text("A teenager", "Tuổi dậy thì trở lên"), text: said("As for an adult: both hands, five to six centimetres.", "Làm như người lớn: hai tay, sâu 5 tới 6 cm.", "rcuk-children", "erc-everyone") },
    { who: text("If you cannot give breaths", "Nếu bạn không thổi ngạt được"), text: said("Push without stopping. That is better than nothing, but a child needs air as well. As soon as somebody can give breaths, add them.", "Cứ ép liên tục. Vậy vẫn tốt hơn là không làm gì, nhưng trẻ còn cần không khí. Hễ có người thổi ngạt được thì thổi thêm.", "rcuk-children", "rcuk-questions", "korea-children") },
    { who: text("A child taken out of the water", "Trẻ vừa vớt dưới nước lên"), text: said("The same: five breaths first. Do not press on the belly and do not carry the child upside down to get the water out, that only loses time.", "Cũng vậy: thổi năm hơi trước. Đừng ép bụng, đừng dốc ngược hay vác lên vai chạy cho ra nước, vậy chỉ mất thời gian.", "rcuk-children", "korea-children", "anzcor-drowning", "vnexpress-drowning") },
  ],
  stop: [
    said("When the child coughs, opens its eyes or speaks and begins to breathe normally, stop, turn it onto the side and watch the breathing. A gasp is no reason to stop.", "Khi bé ho, mở mắt hay nói được và thở lại bình thường thì ngưng ép, cho nằm nghiêng an toàn và canh nhịp thở. Bé chỉ lâu lâu hớp một hơi thì đừng ngưng.", "sja-child-cpr", "rcuk-children"),
    said("When the ambulance crew arrives, go on until their hands replace yours.", "Khi xe cấp cứu tới, cứ ép tiếp tới khi tay của họ thay tay bạn.", "skds-street"),
    said("When a defibrillator arrives, switch it on and do what it says. Under about eight years or 25 kilos one pad goes on the middle of the chest and one on the back between the shoulder blades, with the child mode on. If there is no child mode, use it all the same.", "Khi có máy sốc tim thì bật lên và làm theo lời máy. Trẻ dưới khoảng tám tuổi hoặc dưới 25 ký thì một miếng dán giữa ngực, một miếng dán sau lưng, giữa hai bả vai, và bật chế độ trẻ em. Máy không có chế độ đó thì vẫn cứ dùng.", "rcuk-children", "sja-child-cpr"),
  ],
  home: {
    things: text("A smaller cushion and room to kneel", "Một cái gối nhỏ hơn và chỗ để quỳ"),
    prepare: text("Lay the cushion on the floor. Try one hand first, then two.", "Để cái gối xuống sàn. Tập một tay trước, rồi tới hai tay."),
    safety: text("Never practise on a child, and never press on a chest for fun.", "Tuyệt đối không tập trên trẻ em, cũng không ấn ngực bé để giỡn."),
  },
};
