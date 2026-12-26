import { ADVICE } from "./advice";
import { said, text } from "./say";
import type { Lesson } from "./types";

/** The model for all lessons: an adult who has collapsed and does not breathe normally. */
export const cardiacArrest: Lesson = {
  id: "compressions",
  slug: "cardiac-arrest",
  title: { en: "Chest compressions on an adult", vi: "Ép tim cho người lớn" },
  able: {
    en: "Learn to recognise that somebody's heart has stopped, to call for help and to keep the blood moving with your hands until the ambulance takes over.",
    vi: "Học cách nhận ra người bị ngưng tim, gọi cấp cứu và dùng đôi tay giữ cho máu chảy tới khi xe cấp cứu tới thay.",
  },
  steps: [
    {
      id: "found",
      name: { en: "Look around", vi: "Nhìn quanh" },
      title: { en: "A man has collapsed", vi: "Một người vừa ngã quỵ" },
      line: {
        en: "He lies on the floor and does not move. Look around for traffic, fire or loose wires, then go to him. In about five minutes you will know what to do, and then you do it yourself on a cushion.",
        vi: "Anh ấy nằm trên sàn, không nhúc nhích. Nhìn quanh coi có xe cộ, lửa hay dây điện hở không, rồi tới chỗ anh ấy. Khoảng năm phút nữa bạn sẽ biết phải làm gì, sau đó bạn tự tay làm trên một cái gối.",
        sources: ["sja-cpr", "skds-seizure"],
      },
      say: { en: "Look around for danger. Then go to him.", vi: "Nhìn quanh coi có nguy hiểm không. Rồi tới gần." },
      picture: "found",
      task: { kind: "look" },
    },
    {
      id: "answer",
      name: { en: "Ask him", vi: "Gọi hỏi" },
      title: { en: "Does he answer?", vi: "Anh ấy có trả lời không?" },
      line: {
        en: "Kneel beside him, shake his shoulders gently and ask loudly: are you OK?",
        vi: "Quỳ xuống bên cạnh, lay nhẹ hai vai rồi hỏi thật to: anh ơi, anh có nghe tôi nói không?",
        sources: ["sja-cpr", "skds-seizure"],
      },
      say: { en: "Shake his shoulders. Ask loudly: are you OK?", vi: "Lay hai vai. Hỏi to: anh ơi, có nghe không?" },
      why: {
        en: "Anybody who does not answer may be in cardiac arrest. This is the first thing you have to know.",
        vi: "Ai gọi mà không trả lời đều có thể đang ngưng tim. Đây là điều đầu tiên bạn cần biết.",
        sources: ["rcuk-bls"],
      },
      wrong: {
        en: "People sit him up or give him water. Leave him lying and give him nothing to drink.",
        vi: "Nhiều người đỡ nạn nhân ngồi dậy hoặc cho uống nước. Hãy để nằm yên và đừng cho uống gì hết.",
        sources: ["skds-seizure"],
      },
      picture: "answer",
      task: {
        kind: "act",
        act: { en: "Shake and ask", vi: "Lay và hỏi" },
        times: 2,
        again: { en: "Nothing yet. Ask him once more.", vi: "Chưa thấy gì. Hỏi lại lần nữa." },
        done: {
          en: "He does not answer and does not move. Shout for help.",
          vi: "Anh ấy không trả lời, không nhúc nhích. La lớn kêu người tới giúp.",
          sources: ["sja-cpr"],
        },
      },
    },
    {
      id: "call",
      name: { en: "Call", vi: "Gọi cấp cứu" },
      title: { en: "Call first", vi: "Gọi cấp cứu trước" },
      line: {
        en: "He does not answer, and that is enough to call. You do not have to be sure about his breathing. Which number do you dial where you live?",
        vi: "Anh ấy không trả lời, vậy là đủ để gọi rồi. Bạn chưa cần biết chắc anh ấy còn thở hay không. Chỗ bạn ở thì gọi số nào?",
        sources: ["rcuk-bls"],
      },
      say: { en: "Call the ambulance now. Put the phone on speaker.", vi: "Gọi cấp cứu ngay. Bật loa ngoài." },
      why: {
        en: "In many places the operator, the person who answers your call, helps you to judge the breathing and tells you what to do, while an ambulance is being sent. If nobody guides you, do not wait and go on to the next step.",
        vi: "Ở nhiều nơi, điều phối viên, tức là người nghe máy, giúp bạn coi nhịp thở và chỉ bạn phải làm gì, trong lúc xe cấp cứu được điều tới. Không ai hướng dẫn thì đừng chờ, cứ làm bước kế tiếp.",
        sources: ["rcuk-bls", "erc-everyone", "center-115"],
      },
      wrong: {
        en: "People shout for help to everybody at once, or hang up too early. Point at one person and ask him to call, and stay on the line.",
        vi: "Nhiều người chỉ la chung chung cho ai cũng nghe, hoặc cúp máy quá sớm. Hãy chỉ thẳng vào một người và nhờ gọi, rồi đừng cúp máy.",
        sources: ["skds-street"],
      },
      picture: "call",
      task: {
        kind: "dial",
        done: {
          en: "Put the phone on speaker and lay it beside him. Now both hands are free.",
          vi: "Bật loa ngoài rồi để điện thoại ngay bên cạnh. Vậy là hai tay bạn rảnh.",
          sources: ["rcuk-bls", "skds-cardiac-arrest"],
        },
      },
    },
    {
      id: "breath",
      name: { en: "Look, listen", vi: "Nhịp thở" },
      title: { en: "Is he breathing normally?", vi: "Anh ấy thở bình thường không?" },
      line: {
        en: "He has to lie on his back. Put one hand on his forehead and two fingers under his chin, and tilt the head back. Look at the chest for up to ten seconds, and listen.",
        vi: "Phải để anh ấy nằm ngửa. Một tay đặt lên trán, hai ngón tay nâng cằm, cho đầu ngửa ra sau. Nhìn ngực và lắng nghe, tối đa mười giây.",
        sources: ["sja-cpr", "msd-cpr"],
      },
      must: {
        en: "If you cannot tell, do not wait: start compressions.",
        vi: "Nhìn không ra thì đừng chờ: ép tim ngay.",
        sources: ["rcuk-bls", "erc-everyone"],
      },
      say: { en: "Tilt the head. Look at the chest, ten seconds at most.", vi: "Ngửa đầu, nâng cằm. Nhìn ngực, tối đa mười giây." },
      why: {
        en: "When somebody is unconscious, the tongue can fall back and close the airway. Tilting the head opens it.",
        vi: "Khi bất tỉnh, lưỡi có thể tụt ra sau và bít đường thở. Ngửa đầu ra thì đường thở mở lại.",
        sources: ["brc-not-breathing"],
      },
      wrong: {
        en: "Many people see a gasp, one short breath with the mouth open and then nothing, and think that he breathes. Others lose time searching for a pulse.",
        vi: "Nhiều người thấy lâu lâu há miệng hớp một hơi, còn gọi là thở ngáp cá, thì tưởng còn thở nên cứ chờ. Có người lại mất thời gian bắt mạch.",
        sources: ["rcuk-bls", "erc-everyone", "skds-cardiac-arrest"],
      },
      picture: "breath",
      task: {
        kind: "tell",
        choices: [
          { en: "Normal", vi: "Bình thường" },
          { en: "Not normal", vi: "Không bình thường" },
        ],
        rounds: [
          {
            show: "normal",
            is: 0,
            right: {
              en: "Yes. The chest rises and falls evenly. A person like this is turned onto the side.",
              vi: "Đúng rồi. Ngực lên xuống đều. Người như vậy thì cho nằm nghiêng an toàn.",
              sources: ["rcuk-first-aid"],
            },
            wrong: {
              en: "Look at the chest: it rises and falls evenly. This one is breathing. A person like this is turned onto the side.",
              vi: "Nhìn ngực đi: lên xuống đều. Người này đang thở. Người như vậy thì cho nằm nghiêng an toàn.",
              sources: ["rcuk-first-aid"],
            },
          },
          {
            show: "gasps",
            is: 1,
            right: {
              en: "Yes. One gasp and then nothing is not breathing. It is common when a heart has just stopped.",
              vi: "Đúng rồi. Hớp một hơi rồi im luôn thì đâu phải là thở. Tim vừa ngưng thường hay như vậy.",
              sources: ["sja-cpr", "rcuk-bls"],
            },
            wrong: {
              en: "It looks like breathing, and it is not. A gasp now and then is common when a heart has just stopped. Start compressions.",
              vi: "Nhìn giống đang thở nhưng không phải. Tim vừa ngưng thì hay hớp từng hơi như vậy. Ép tim ngay.",
              sources: ["sja-cpr", "rcuk-bls"],
            },
          },
          {
            show: "none",
            is: 1,
            right: {
              en: "Yes. Nothing moves. Act as if his heart has stopped: your hands take over now.",
              vi: "Đúng rồi. Không có gì nhúc nhích. Hãy coi như tim đã ngưng: giờ tới lượt đôi tay bạn.",
              sources: ["rcuk-bls"],
            },
            wrong: {
              en: "The chest does not move at all. Act as if his heart has stopped: your hands take over now.",
              vi: "Ngực không nhúc nhích chút nào. Hãy coi như tim đã ngưng: giờ tới lượt đôi tay bạn.",
              sources: ["rcuk-bls"],
            },
          },
        ],
      },
    },
    {
      id: "hands",
      name: { en: "Hands", vi: "Đặt tay" },
      title: { en: "Where do the hands go?", vi: "Đặt tay ở đâu?" },
      line: {
        en: "Put your finger or the mouse on the hands in the picture and pull them to the lower half of the breastbone, in the middle of the chest.",
        vi: "Đặt ngón tay hoặc chuột lên đôi tay trong hình rồi kéo tới giữa ngực, ngay nửa dưới xương ức.",
        sources: ["rcuk-bls"],
      },
      say: { en: "Both hands on the middle of the chest.", vi: "Hai tay chồng lên nhau, đặt giữa ngực." },
      why: {
        en: "If his clothes hide the place, push them aside. Locked fingers keep the pressure off the ribs.",
        vi: "Quần áo che mất chỗ đặt tay thì vén qua một bên. Đan các ngón tay vào nhau để không đè lên xương sườn.",
        sources: ["rcuk-bls"],
      },
      picture: "hands",
      task: {
        kind: "place",
        far: {
          along: { en: "cm too close to the belly", vi: "cm lố xuống phía bụng" },
          back: { en: "cm too close to the throat", vi: "cm lố lên phía cổ" },
          side: { en: "cm away from the middle", vi: "cm lệch khỏi giữa ngực" },
        },
        done: {
          en: "Here. The heel of one hand, the hard part next to the wrist, lies on the bone, the other hand on top. Lock your fingers, so that nothing presses on the ribs.",
          vi: "Đúng chỗ rồi. Gót bàn tay này, tức là phần cứng sát cổ tay, đặt lên xương ức, bàn tay kia chồng lên trên. Đan các ngón tay lại để không đè lên xương sườn.",
          sources: ["rcuk-bls"],
        },
      },
    },
    {
      id: "depth",
      name: { en: "Depth", vi: "Độ sâu" },
      title: { en: "How deep?", vi: "Ép sâu bao nhiêu?" },
      line: {
        en: "Keep your arms straight and your shoulders above your hands. Pull the marker down to between 5 and 6 centimetres, and let go completely. Three good ones.",
        vi: "Hai tay giữ thẳng, vai ở ngay phía trên bàn tay. Kéo nút trượt xuống mức 5 tới 6 cm rồi thả ra hết. Làm đúng ba lần.",
        sources: ["rcuk-bls"],
      },
      must: {
        en: "Only for an adult. A child and a baby need breaths first and another depth, and each has a lesson of its own.",
        vi: "Chỉ dành cho người lớn. Trẻ em và em bé phải được thổi ngạt trước và ép với độ sâu khác, nên có bài học riêng.",
        sources: ["rcuk-children"],
      },
      say: { en: "Arms straight. Push deep, then let the chest come up.", vi: "Hai tay thẳng. Ép sâu, rồi để ngực nở lên hết." },
      why: {
        en: "A push sends the blood to the brain. When the chest comes all the way up, the blood flows back to the heart for the next push.",
        vi: "Mỗi lần ép đẩy máu lên não. Khi ngực nở lên hết, máu chảy về lại tim cho lần ép kế tiếp.",
        sources: ["brc-not-breathing", "aha-recoil"],
      },
      wrong: {
        en: "Do not lean on the chest between two pushes, because then it cannot come back up.",
        vi: "Đừng tì tay lên ngực giữa hai lần ép, vì như vậy ngực không nở lên lại được.",
        sources: ["rcuk-bls"],
      },
      picture: "inside",
      task: {
        kind: "depth",
        times: 3,
        shallow: { en: "Too shallow. Deeper than 5 centimetres.", vi: "Cạn quá. Phải sâu hơn 5 cm." },
        deep: { en: "Too deep. Not more than 6 centimetres.", vi: "Sâu quá. Đừng quá 6 cm." },
        good: { en: "Good.", vi: "Được rồi." },
        done: {
          en: "That is how far a real chest has to move. A cushion cannot show you this, so remember it.",
          vi: "Ngực người thật phải lún xuống chừng đó. Cái gối không cho bạn thấy điều này, nên hãy nhớ kỹ.",
          sources: ["rcuk-bls"],
        },
      },
    },
    {
      id: "speed",
      name: { en: "Speed", vi: "Tốc độ" },
      title: { en: "How fast?", vi: "Ép nhanh bao nhiêu?" },
      line: {
        en: "Between 100 and 120 pushes a minute. Push with the button or right on his chest, and hold the speed for ten seconds.",
        vi: "Mỗi phút từ 100 tới 120 lần. Bấm nút hoặc nhấn ngay lên ngực anh ấy, rồi giữ tốc độ đó mười giây.",
        sources: ["rcuk-bls"],
      },
      say: { en: "Hard and fast. Almost two pushes a second.", vi: "Mạnh và nhanh. Gần hai lần mỗi giây." },
      picture: "speed",
      task: {
        kind: "pace",
        seconds: 10,
        done: {
          en: "That is the rhythm. Your hands will need it in a moment.",
          vi: "Đúng nhịp rồi đó. Lát nữa tay bạn sẽ cần tới nhịp này.",
          sources: ["rcuk-bls"],
        },
      },
    },
    {
      id: "goon",
      name: { en: "Ask for help", vi: "Nhờ giúp" },
      title: { en: "Do not stop", vi: "Đừng dừng tay" },
      line: {
        en: "His heart is not beating, so the blood moves only while you push. Somebody has come running. What do you ask him?",
        vi: "Tim anh ấy không đập, nên máu chỉ chảy khi bạn còn ép. Có người vừa chạy tới. Bạn nhờ người đó làm gì?",
        sources: ["rcuk-questions", "rcuk-bls"],
      },
      say: { en: "Do not stop. Change over every one to two minutes.", vi: "Đừng dừng. Cứ một tới hai phút thì đổi người." },
      picture: "goon",
      task: {
        kind: "choose",
        options: [
          {
            text: { en: "Find a defibrillator (AED) and bring it", vi: "Đi tìm máy sốc tim (AED) đem lại đây" },
            right: true,
            say: {
              en: "Yes. As soon as it is here, switch it on and do what it says.",
              vi: "Đúng. Có máy là bật lên liền và làm theo lời máy nói.",
              sources: ["rcuk-bls"],
            },
          },
          {
            text: { en: "Hold him still while I check his heart", vi: "Giữ anh ấy để tôi coi tim còn đập không" },
            right: false,
            say: {
              en: "No. Every check is a pause. Go on until he starts to breathe normally.",
              vi: "Không. Mỗi lần coi lại là một lần ngưng ép. Cứ ép tới khi anh ấy thở lại bình thường.",
              sources: ["rcuk-bls", "sja-cpr"],
            },
          },
          {
            text: { en: "Take over when I say so", vi: "Vô thay khi tôi kêu" },
            right: true,
            say: {
              en: "Yes. Change every one to two minutes, and as quickly as you can.",
              vi: "Đúng. Cứ một tới hai phút thì đổi người, đổi cho thật lẹ.",
              sources: ["sja-cpr"],
            },
          },
        ],
      },
    },
  ],
  inside: [
    {
      show: "heart-stopped",
      text: said(
        "The heart has stopped, and no blood reaches the brain. After about five minutes without help, damage to the brain is likely.",
        "Tim ngưng đập, máu không lên não nữa. Quá khoảng năm phút mà không ai cứu thì não dễ bị tổn thương.",
        "rcuk-questions",
        "msd-cpr",
      ),
    },
    {
      show: "push-moves-blood",
      text: said("Each push on the chest pumps blood out of the heart and up to the brain.", "Mỗi lần ép là máu được đẩy ra khỏi tim và lên não.", "rcuk-questions", "msd-cpr"),
    },
    {
      show: "chest-comes-up",
      text: said("When the chest comes all the way up, the blood flows back to the heart.", "Khi ngực nở lên hết, máu chảy về lại tim.", "aha-recoil"),
    },
    {
      show: "hands-stop",
      text: said("The heart does not beat by itself. When your hands stop, the blood stands still.", "Tim không tự đập. Tay bạn ngưng thì máu cũng đứng lại.", "rcuk-questions"),
    },
  ],
  advice: [
    ADVICE["still-breathing"],
    ADVICE["dont-touch"],
    ADVICE["prick-fingers"],
    ADVICE["rub-oil"],
    ADVICE["give-water"],
    ADVICE["spoon-between-teeth"],
    ADVICE["take-my-motorbike"],
    ADVICE["sit-him-up"],
    ADVICE["broken-ribs"],
    ADVICE["feel-the-pulse"],
    ADVICE["take-a-rest"],
    ADVICE["too-late"],
  ],
  call: [
    { fact: "place", say: text("On Nguyễn Trãi Street, right in front of the market.", "Đường Nguyễn Trãi, ngay trước cổng chợ.") },
    { fact: "what", say: text("A man of about sixty has collapsed. He does not answer.", "Có một bác khoảng sáu mươi tuổi ngã quỵ, kêu không trả lời.") },
    { fact: "breathing", say: text("He does not breathe normally. He only gasps now and then.", "Bác ấy thở không bình thường, lâu lâu mới hớp một hơi.") },
    { fact: "more", say: text("I am pushing on his chest. The phone is on speaker.", "Tôi đang ép tim cho bác ấy. Tôi bật loa ngoài rồi.") },
    { fact: "number", say: text("Call me back on this number, it is my own phone.", "Có gì gọi lại số này, máy của tôi đây.") },
  ],
  signs: [
    {
      how: "ask",
      text: {
        en: "He does not answer and does not move when you shake his shoulders.",
        vi: "Lay vai mà anh ấy không trả lời, không nhúc nhích.",
        sources: ["sja-cpr"],
      },
    },
    {
      how: "see",
      text: {
        en: "The chest does not rise and fall evenly, or he only gasps now and then.",
        vi: "Ngực không lên xuống đều, hoặc lâu lâu mới hớp một hơi.",
        sources: ["rcuk-bls", "skds-cardiac-arrest"],
      },
    },
    {
      how: "hear",
      text: {
        en: "Snoring, groaning or a wet, bubbling sound from somebody who does not answer is not normal breathing.",
        vi: "Gọi không trả lời mà nghe tiếng ngáy, tiếng ọc ọc hay tiếng rên thì đó không phải là thở bình thường.",
        sources: ["erc-everyone", "skds-seizure"],
      },
    },
    {
      how: "see",
      text: {
        en: "The arms and legs may shake hard for a short time, as in epilepsy. When the shaking stops, look at the breathing at once.",
        vi: "Người có thể giật giật một lúc ngắn giống động kinh. Hết giật thì coi nhịp thở liền.",
        sources: ["rcuk-bls", "skds-seizure"],
      },
    },
  ],
  others: [
    {
      who: { en: "Somebody who sits or lies face down", vi: "Người đang ngồi hoặc nằm sấp" },
      text: {
        en: "Lay him flat on his back on the ground first. Only then can you see the chest and push.",
        vi: "Trước hết đặt người đó nằm ngửa xuống sàn. Có vậy bạn mới coi được ngực và ép tim được.",
        sources: ["erc-everyone", "msd-cpr", "skds-cardiac-arrest"],
      },
    },
    {
      who: { en: "A child older than one year", vi: "Trẻ trên một tuổi" },
      text: {
        en: "Five breaths first, if you can give them. Then one hand or two, at the same speed, a third of the depth of the chest.",
        vi: "Thổi ngạt năm hơi trước, nếu bạn thổi được. Rồi ép bằng một hoặc hai tay, cùng tốc độ, sâu một phần ba bề dày của ngực.",
        sources: ["rcuk-children"],
      },
    },
    {
      who: { en: "A baby", vi: "Em bé dưới một tuổi" },
      text: {
        en: "Five breaths first, if you can give them. Then two thumbs on the breastbone, with the hands around the chest.",
        vi: "Thổi ngạt năm hơi trước, nếu bạn thổi được. Rồi ép bằng hai ngón cái trên xương ức, hai bàn tay ôm quanh ngực.",
        sources: ["rcuk-children"],
      },
    },
    {
      who: { en: "A woman who is clearly pregnant", vi: "Phụ nữ mang thai bụng đã lớn" },
      text: {
        en: "Push in the same place and just as deep, and use a defibrillator as on anybody else. If one more helper is free, he moves the belly with both hands towards her left side while you go on.",
        vi: "Vẫn ép đúng chỗ đó, sâu như vậy, và dùng máy sốc tim như với mọi người. Nếu còn dư một người, nhờ người đó dùng hai tay đẩy bụng bầu qua bên trái của chị ấy trong lúc bạn ép tiếp.",
        sources: ["rcuk-special", "rcuk-questions"],
      },
    },
    {
      who: { en: "A very large person", vi: "Người to con, mập" },
      text: { en: "Everything stays the same.", vi: "Mọi thứ vẫn làm y như vậy.", sources: ["rcuk-special"] },
    },
    {
      who: { en: "Somebody in a bed", vi: "Người đang nằm trên giường" },
      text: {
        en: "Do not lose time with lifting. Start on the bed and push deeper, because the mattress gives way.",
        vi: "Đừng mất thời gian khiêng xuống. Cứ ép ngay trên giường và ép sâu hơn, vì nệm bị lún.",
        sources: ["rcuk-bls"],
      },
    },
    {
      who: { en: "Somebody taken out of the water", vi: "Người vừa vớt dưới nước lên" },
      text: {
        en: "Give five breaths first if you can, then push as usual.",
        vi: "Nếu biết thổi ngạt thì thổi năm hơi trước, rồi ép tim như thường.",
        sources: ["rcuk-first-aid", "erc-everyone"],
      },
    },
    {
      who: { en: "If you have learned rescue breaths", vi: "Nếu bạn đã học thổi ngạt" },
      text: {
        en: "After every 30 pushes give two breaths, just until the chest rises. If you have not learned it, push without stopping.",
        vi: "Cứ 30 lần ép thì thổi hai hơi, vừa đủ thấy ngực nhô lên. Chưa học thì cứ ép liên tục.",
        sources: ["rcuk-bls", "skds-cardiac-arrest"],
      },
    },
  ],
  stop: [
    {
      en: "When the ambulance crew arrives, go on until their hands replace yours.",
      vi: "Khi xe cấp cứu tới, cứ ép tiếp cho tới khi tay của họ thay tay bạn.",
      sources: ["skds-street"],
    },
    {
      en: "When he moves, opens his eyes and breathes normally, stop, turn him onto the side and watch the breathing.",
      vi: "Khi anh ấy cử động, mở mắt và thở lại bình thường thì ngưng ép, cho nằm nghiêng an toàn và canh nhịp thở.",
      sources: ["rcuk-first-aid", "sja-defibrillator"],
    },
    {
      en: "When you have no strength left and nobody can take over, you may stop.",
      vi: "Khi bạn đã kiệt sức mà không có ai thay, bạn được phép ngưng.",
      sources: ["rcuk-first-aid"],
    },
    {
      en: "When a defibrillator tells you to keep away, take your hands off, and push again as soon as it allows.",
      vi: "Khi máy sốc tim kêu tránh xa thì bỏ tay ra, máy cho phép là ép lại liền.",
      sources: ["rcuk-bls"],
    },
  ],
  home: {
    things: { en: "A firm cushion and room to kneel on the floor", vi: "Một cái gối cứng và chỗ để quỳ trên sàn" },
    prepare: { en: "Lay the cushion on the floor and kneel beside it.", vi: "Để cái gối xuống sàn rồi quỳ sát bên." },
    safety: { en: "Never practise on a healthy person.", vi: "Tuyệt đối không tập trên người khỏe mạnh." },
  },
};
