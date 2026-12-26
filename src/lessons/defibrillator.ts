import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** A helper has brought a defibrillator while somebody is already pushing on the chest. */
export const defibrillator: Lesson = {
  id: "defibrillator-round",
  slug: "defibrillator",
  title: text("Using a defibrillator (AED)", "Dùng máy sốc tim (AED)"),
  able: text(
    "Learn to switch a defibrillator on, to put the pads in the right places and to keep the pauses between the pushes short.",
    "Học cách bật máy sốc tim, dán đúng chỗ và chỉ ngưng ép thật ngắn trong lúc làm.",
  ),
  steps: [
    // The man lies on his back. The first helper kneels at his side and pushes on the chest. The second helper comes running with the closed machine in her hand.
    {
      id: "arrives",
      name: text("It is here", "Có máy"),
      title: text("The machine is here", "Máy sốc tim tới rồi"),
      line: said(
        "You are pushing on his chest, and a woman comes running with a defibrillator. Go on pushing while she opens it. Anybody may use this machine, also without a course.",
        "Bạn đang ép tim thì có chị chạy tới, tay xách máy sốc tim. Bạn cứ ép tiếp trong lúc chị ấy mở máy. Ai cũng dùng được máy này, chưa học lớp nào cũng được.",
        "rcuk-bls",
      ),
      say: text("Keep pushing while somebody opens the machine.", "Cứ ép tiếp trong lúc người kia mở máy."),
      why: said(
        "Every minute until the shock lowers the chance to survive by about a tenth. That is why the machine is used as soon as it is there.",
        "Cứ trễ một phút thì cơ hội sống giảm khoảng mười phần trăm. Vì vậy có máy là dùng liền.",
        "erc-everyone",
        "rcuk-bls",
      ),
      picture: "aed-arrives",
      task: { kind: "look" },
    },
    // The second helper kneels at the head on the other side, the lid is open, her finger is above the big button. The first helper goes on pushing.
    {
      id: "switch",
      name: text("Switch on", "Bật máy"),
      title: text("Switch it on first", "Bật máy lên trước"),
      line: said(
        "Some machines switch on when the lid opens, others have a button. From now on it tells you aloud what comes next.",
        "Có máy mở nắp là tự bật, có máy phải bấm nút. Từ lúc đó máy sẽ nói từng bước cho bạn làm theo.",
        "rcuk-bls",
        "sja-defibrillator",
      ),
      say: text("Open it, switch it on and listen.", "Mở nắp, bật máy và nghe máy nói."),
      wrong: said(
        "People read the instructions first. Switch it on, and it speaks to you.",
        "Nhiều người lo đọc hướng dẫn trước. Cứ bật lên, máy sẽ tự nói.",
        "rcuk-bls",
      ),
      picture: "aed-switch-on",
      task: {
        kind: "act",
        act: text("Switch it on", "Bật máy"),
        times: 1,
        done: said("It speaks. Do what it says, and go on pushing until it tells you to take your hands off.", "Máy nói rồi đó. Làm theo lời máy, và cứ ép tiếp tới khi máy kêu bỏ tay ra.", "rcuk-bls", "erc-everyone"),
      },
    },
    // The second helper has scissors at the hem of the shirt. The chest is half bare and shiny with sweat. The first helper goes on pushing.
    {
      id: "bare",
      name: text("Bare chest", "Để trần ngực"),
      title: text("What about the shirt?", "Còn cái áo thì sao?"),
      line: said(
        "The pads stick only to bare, dry skin. What do you ask the helper to do?",
        "Miếng dán chỉ dính trên da trần và khô. Bạn nhờ người phụ làm gì?",
        "rcuk-bls",
        "sja-defibrillator",
      ),
      say: text("Take the clothes off the chest and wipe it dry.", "Để trần ngực và lau cho khô."),
      picture: "aed-bare-chest",
      task: {
        kind: "choose",
        options: [
          { text: text("Open the shirt or cut it", "Mở áo ra hoặc cắt áo"), right: true, say: said("Yes. Nobody needs the shirt now.", "Đúng. Giờ này cái áo không quan trọng.", "sja-defibrillator") },
          { text: text("Wipe the sweat or the rain off", "Lau mồ hôi hoặc nước mưa"), right: true, say: said("Yes. On a wet chest the pads do not stick.", "Đúng. Ngực ướt thì miếng dán không dính.", "rcuk-questions", "sja-defibrillator") },
          { text: text("Stick the pads on a thin shirt", "Áo mỏng thì dán lên áo luôn"), right: false, say: said("No. Through cloth the machine does not work.", "Không được. Dán qua lớp vải thì máy không có tác dụng.", "sja-breasts", "rcuk-bls") },
          { text: text("Push a bra aside if it is in the way", "Áo ngực vướng thì đẩy qua một bên"), right: true, say: said("Yes. If the right place is still covered, take it off.", "Đúng. Nếu vẫn che mất chỗ dán thì cởi ra.", "rcuk-bls", "erc-everyone") },
        ],
      },
    },
    // Seen from above. The first pad goes below the man's right collarbone, the second on his left side below the armpit. The hands of the first helper go on pushing between them.
    {
      id: "pads",
      name: text("Pads", "Dán miếng"),
      title: text("Two pads, two places", "Hai miếng, hai chỗ"),
      line: said(
        "Peel each pad off its backing and press it firmly onto the skin. One goes below his right collarbone, the other on his left side below the armpit. Right and left are his, and the drawing on each pad shows the place.",
        "Gỡ lớp giấy lót phía sau rồi dán chặt từng miếng lên da. Một miếng dưới xương đòn phải, tức là xương quai xanh, miếng kia bên sườn trái, ngay dưới nách. Phải trái là tính theo người nằm, và trên mỗi miếng đều có hình chỉ chỗ.",
        "rcuk-bls",
        "erc-everyone",
        "sja-defibrillator",
      ),
      say: text("One below the right collarbone, one below the left armpit.", "Một miếng dưới xương đòn phải, một miếng dưới nách trái."),
      wrong: said(
        "The one who pushes stops to watch. If there are two of you, the pushing goes on while the pads are stuck on.",
        "Người đang ép dừng lại để coi. Có hai người thì một người dán, người kia vẫn ép.",
        "rcuk-bls",
      ),
      picture: "aed-pads",
      task: {
        kind: "act",
        act: text("Peel it off and stick it on", "Gỡ giấy rồi dán"),
        times: 2,
        again: text("Good. Now the one on his left side.", "Được rồi. Giờ tới miếng bên trái."),
        done: said("Both are in place. When the machine says that it is looking at the heart, everybody takes their hands off, also the one who pushes.", "Đủ hai miếng rồi. Khi máy báo đang phân tích nhịp tim thì mọi người bỏ tay ra, cả người đang ép cũng vậy.", "rcuk-bls", "sja-defibrillator"),
      },
    },
    // Three scenes at the same place: a relative still holds the man's hand; everybody has moved back and shows empty hands; the first helper is just putting her hands back on the chest.
    {
      id: "clear",
      name: text("Hands off", "Tránh ra"),
      title: text("Is everybody away?", "Mọi người tránh ra hết chưa?"),
      line: said(
        "The machine wants to give a shock, and some machines do it without a button. Look along his whole body and say loudly: stand clear, do not touch him. Press only when nobody touches him.",
        "Máy báo cần sốc điện, và có loại máy tự sốc, không cần bấm nút. Nhìn hết từ đầu tới chân anh ấy rồi hô to: tránh ra. Chỉ bấm khi không còn ai chạm vào.",
        "rcuk-bls",
        "sja-defibrillator",
      ),
      say: text("Stand clear, nobody touches him. Then press the button.", "Tránh ra hết, đừng ai chạm vào. Rồi bấm nút."),
      why: said(
        "Nobody touches him while the machine looks at the rhythm either.",
        "Lúc máy đang phân tích nhịp tim cũng không ai được chạm vào.",
        "rcuk-bls",
      ),
      picture: "aed-clear",
      task: {
        kind: "react",
        act: text("Shock", "Sốc điện"),
        rounds: [
          {
            show: "relative-holds-hand",
            press: false,
            right: said("Right. His wife is still holding his hand. Send her back first.", "Đúng. Vợ anh ấy còn nắm tay. Kêu chị ấy buông ra trước.", "rcuk-bls"),
            wrong: said("Too early. His wife was still holding his hand.", "Sớm quá. Vợ anh ấy còn đang nắm tay.", "rcuk-bls"),
          },
          {
            show: "all-clear",
            press: true,
            right: said("Now. Nobody touches him.", "Bấm đi. Không ai chạm vào hết.", "rcuk-bls"),
            wrong: said("Nobody touches him any more. Every second you wait is a second without pushes.", "Không còn ai chạm vào rồi. Chờ thêm giây nào là mất thêm giây đó không được ép tim.", "rcuk-bls"),
          },
        ],
      },
    },
    // The shock has been given. The first helper's hands are in the air above the chest, the pads stay on.
    {
      id: "after",
      name: text("Push again", "Ép lại"),
      title: text("And after the shock?", "Sốc xong thì làm gì?"),
      line: said(
        "The shock has been given. He lies there as before. What do you do in this second?",
        "Máy đã sốc xong. Anh ấy vẫn nằm y như cũ. Ngay giây này bạn làm gì?",
        "rcuk-bls",
      ),
      say: text("Push again at once. Leave the pads on.", "Ép lại liền. Để nguyên miếng dán."),
      why: said(
        "The pushing goes on for two minutes. Then the machine asks you to take your hands off and looks at the rhythm again.",
        "Ép tiếp hai phút. Sau đó máy sẽ kêu bỏ tay ra để phân tích lại nhịp tim.",
        "sja-defibrillator",
      ),
      picture: "aed-after-shock",
      task: {
        kind: "choose",
        options: [
          { text: text("Push again at once", "Ép tim lại liền"), right: true, say: said("Yes. Do not wait for a sign of life.", "Đúng. Đừng chờ coi anh ấy có tỉnh không.", "rcuk-bls") },
          { text: text("Feel for a pulse", "Bắt mạch thử"), right: false, say: said("No. After a shock the compressions start again immediately.", "Không. Sốc xong là phải ép tim lại ngay.", "rcuk-bls") },
          { text: text("Take the pads off", "Gỡ miếng dán ra"), right: false, say: said("No. They stay on, because the machine will need them again.", "Không. Cứ để đó, lát nữa máy còn cần.", "sja-defibrillator") },
        ],
      },
    },
    // The same place. The screen of the machine shows a crossed-out flash. The two helpers look at each other.
    {
      id: "no-shock",
      name: text("No shock", "Không sốc"),
      title: text("It says: no shock advised", "Máy báo: không cần sốc"),
      line: said(
        "Somebody is glad and says that his heart must be beating again. What does the machine really tell you?",
        "Có người mừng quá, nói chắc tim đập lại rồi. Thật ra máy muốn nói gì?",
        "rcuk-bls",
      ),
      say: text("No shock advised means: push again at once.", "Không cần sốc nghĩa là: ép tim lại ngay."),
      picture: "aed-no-shock",
      task: {
        kind: "choose",
        options: [
          { text: text("A shock would not help now, so push", "Giờ sốc không ích gì, cứ ép tim"), right: true, say: said("Yes. Not every arrest can be treated with a shock. Your pushes go on.", "Đúng. Không phải ca ngưng tim nào cũng sốc được. Bạn cứ ép tiếp.", "rcuk-bls", "erc-everyone") },
          { text: text("His heart beats again, so stop", "Tim đập lại rồi, ngưng ép"), right: false, say: said("No. You stop only when he moves and breathes normally.", "Không. Chỉ ngưng khi anh ấy cử động và thở lại bình thường.", "rcuk-first-aid", "sja-defibrillator") },
        ],
      },
    },
    // Everything once more from above, small: machine, bare chest, pads, hands in the air, shock, hands on the chest.
    {
      id: "order",
      name: text("Order", "Thứ tự"),
      title: text("Put it in order", "Xếp lại cho đúng"),
      line: said(
        "Soon you do the whole round on a cushion with two sheets of paper. What comes after what?",
        "Lát nữa bạn sẽ làm trọn một vòng trên gối với hai tờ giấy. Cái gì trước, cái gì sau?",
        "rcuk-bls",
      ),
      say: text("On, bare chest, pads, hands off, shock, push again.", "Bật máy, trần ngực, dán, tránh ra, sốc, ép lại."),
      picture: "aed-round",
      task: {
        kind: "order",
        items: [
          text("Switch the machine on", "Bật máy"),
          text("Uncover the chest and dry it", "Để trần ngực, lau khô"),
          text("Stick both pads on", "Dán hai miếng"),
          text("Everybody away", "Mọi người tránh ra"),
          text("Give the shock", "Bấm sốc điện"),
          text("Push again at once", "Ép tim lại liền"),
        ],
        slip: text("Something has to come before that.", "Trước bước đó còn thiếu một bước."),
        done: said("That is the whole round. Somebody keeps pushing until the machine says hands off, and again right after the shock.", "Đủ một vòng rồi đó. Lúc nào cũng có người ép tim cho tới khi máy kêu tránh ra, và sốc xong là ép lại liền.", "rcuk-bls", "sja-defibrillator"),
      },
    },
  ],
  inside: [
    { show: "heart-trembles", text: said("In many cardiac arrests the electric signals of the heart are in chaos. It trembles and moves no blood.", "Trong nhiều ca ngưng tim, tín hiệu điện của tim bị rối loạn. Tim chỉ rung lên chứ không bơm được máu.", "rcuk-questions") },
    { show: "shock-through-heart", text: said("The shock can bring the normal rhythm back.", "Cú sốc điện có thể đưa nhịp tim trở lại bình thường.", "rcuk-questions") },
    { show: "push-moves-blood", text: said("Until the heart beats by itself, your pushes carry the blood to the brain.", "Cho tới khi tim tự đập lại, chính tay bạn đang đẩy máu lên não.", "rcuk-questions", "brc-not-breathing") },
  ],
  signs: [
    { how: "see", text: said("Somebody does not answer and does not breathe normally. Compressions have begun.", "Có người gọi không trả lời, thở không bình thường, và đã có người ép tim.", "rcuk-bls") },
    { how: "ask", text: said("Ask the operator where the nearest defibrillator is, and send somebody else for it.", "Hỏi điều phối viên máy sốc tim gần nhất ở đâu, rồi nhờ người khác chạy đi lấy.", "sja-defibrillator", "rcuk-bls") },
    { how: "see", text: said("Look for the letters AED at stations, airports and shopping centres. In Ho Chi Minh City, Metro line 1 has been given machines.", "Tìm bảng có chữ AED ở nhà ga, sân bay, trung tâm thương mại. Tên đầy đủ là máy khử rung tim tự động. Ở TP.HCM, tuyến Metro số 1 đã được trao máy.", "rcuk-bls", "metro-aed") },
  ],
  advice: [ADVICE["only-doctors"], ADVICE["wet-ground"], ADVICE["cover-her"]],
  call: [
    { fact: "place", say: text("We are at Bến Thành metro station, on the lower floor next to the ticket gates.", "Tụi tôi đang ở ga metro Bến Thành, tầng dưới, kế cổng soát vé.") },
    { fact: "what", say: text("A man of about fifty has collapsed. He does not answer.", "Có một chú khoảng năm mươi tuổi ngã quỵ, kêu không trả lời.") },
    { fact: "breathing", say: text("He does not breathe normally. We are pushing on his chest.", "Chú ấy thở không bình thường. Tụi tôi đang ép tim.") },
    { fact: "more", say: text("We have a defibrillator here. It is switched on and the pads are on his chest.", "Ở đây có máy sốc tim. Tụi tôi bật máy và dán lên ngực rồi.") },
  ],
  others: [
    { who: text("A child under about eight years, or under 25 kilos", "Trẻ dưới khoảng tám tuổi, hoặc dưới 25 ký"), text: said("One pad in the middle of the chest, the other on the back between the shoulder blades. Switch the child mode on. If there is none, use it as it is.", "Một miếng dán giữa ngực, miếng kia dán sau lưng, giữa hai bả vai. Bật chế độ trẻ em. Máy không có chế độ đó thì cứ dùng như thường.", "rcuk-children", "sja-child-cpr") },
    { who: text("A baby", "Em bé dưới một tuổi"), text: said("The same: one pad in front, one on the back, child mode on.", "Cũng vậy: một miếng phía trước, một miếng sau lưng, bật chế độ trẻ em.", "rcuk-children", "sja-baby-cpr") },
    { who: text("A woman with large breasts", "Phụ nữ ngực lớn"), text: said("Lift the left breast towards the middle, so that the second pad sticks to the side of the chest, below the armpit.", "Nâng bầu ngực trái vào giữa để dán miếng thứ hai vào bên sườn, ngay dưới nách.", "sja-breasts", "erc-everyone") },
    { who: text("Somebody lying in the rain or on metal", "Người nằm dưới mưa hoặc trên sàn kim loại"), text: said("Dry the chest. With well stuck pads and nobody touching him the shock is safe.", "Lau khô ngực. Miếng dán dính chắc và không ai chạm vào thì sốc điện vẫn an toàn.", "rcuk-questions") },
    { who: text("If you are alone", "Nếu bạn chỉ có một mình"), text: said("Do not leave him to look for a machine. Call and push.", "Đừng bỏ người bệnh để đi tìm máy. Gọi cấp cứu và ép tim.", "sja-defibrillator") },
  ],
  stop: [
    said("When he moves, opens his eyes and breathes normally, stop and turn him onto the side. The pads stay on.", "Khi anh ấy cử động, mở mắt và thở lại bình thường thì ngưng ép, cho nằm nghiêng an toàn. Vẫn để nguyên miếng dán.", "sja-defibrillator"),
    said("When the ambulance crew arrives, go on until their hands replace yours, and leave the machine on.", "Khi xe cấp cứu tới, cứ ép tiếp tới khi tay của họ thay tay bạn, và đừng tắt máy.", "skds-street", "sja-defibrillator"),
  ],
  home: {
    things: text("A firm cushion and two sheets of paper", "Một cái gối cứng và hai tờ giấy"),
    prepare: text("Fold the two sheets in half and lay them beside the cushion. You kneel at his right side, and his head is at your left hand.", "Gấp đôi hai tờ giấy, để kế bên cái gối. Bạn quỳ bên phải người bệnh, đầu người bệnh ở phía tay trái của bạn."),
    safety: text("Practise on the cushion only. A real machine on a wall stays there for an emergency.", "Chỉ tập trên gối. Máy thật gắn trên tường là để dành cho lúc cấp cứu."),
  },
};
