import type { Lesson } from "./types";

/** The model for all lessons: an adult who has collapsed and does not breathe normally. */
export const cardiacArrest: Lesson = {
  id: "compressions",
  slug: "cardiac-arrest",
  title: { en: "Chest compressions", vi: "Ép tim ngoài lồng ngực" },
  steps: [
    {
      id: "found",
      name: { en: "Start", vi: "Bắt đầu" },
      title: { en: "A man has collapsed", vi: "Một người vừa ngã gục" },
      line: {
        en: "He lies on the floor and does not move. In about five minutes you will know what to look for and what to do. Then you do it yourself, on a cushion.",
        vi: "Anh ấy nằm trên sàn và không cử động. Khoảng năm phút nữa bạn sẽ biết cần nhìn gì và phải làm gì. Sau đó bạn tự làm trên một chiếc gối.",
        sources: [],
      },
      say: { en: "Somebody lies still. Go to him.", vi: "Có người nằm bất động. Hãy lại gần." },
      picture: "found",
      task: { kind: "look" },
    },
    {
      id: "answer",
      name: { en: "Answer", vi: "Gọi hỏi" },
      title: { en: "Does he answer?", vi: "Anh ấy có trả lời không?" },
      line: {
        en: "Make sure it is safe to come close. Then shake his shoulders gently and ask loudly: are you OK?",
        vi: "Nhìn xem lại gần có an toàn không. Sau đó lay nhẹ hai vai và hỏi to: anh ơi, anh có sao không?",
        sources: ["sja-cpr"],
      },
      say: { en: "Shake his shoulders. Ask loudly: are you OK?", vi: "Lay hai vai. Hỏi to: anh có sao không?" },
      why: {
        en: "Somebody who is asleep or has fainted moves or makes a sound. Somebody whose heart has stopped does not.",
        vi: "Người đang ngủ hoặc bị ngất sẽ cử động hay phát ra tiếng. Người ngừng tim thì không.",
        sources: ["rcuk-bls"],
      },
      picture: "answer",
      task: {
        kind: "act",
        act: { en: "Shake and ask", vi: "Lay và hỏi" },
        times: 2,
        again: { en: "Nothing yet. Ask him once more.", vi: "Chưa thấy gì. Hỏi thêm một lần nữa." },
        done: {
          en: "He does not answer and does not move. Shout for help.",
          vi: "Anh ấy không trả lời và không cử động. Hãy hô to gọi người giúp.",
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
        vi: "Anh ấy không trả lời, vậy là đủ để gọi. Bạn chưa cần chắc chắn về nhịp thở. Ở nơi bạn sống, bạn gọi số nào?",
        sources: ["rcuk-bls"],
      },
      say: { en: "Call the ambulance now. Put the phone on speaker.", vi: "Gọi cấp cứu ngay. Bật loa ngoài." },
      why: {
        en: "The operator helps you to judge the breathing and tells you what to do. The ambulance is already on its way while you begin.",
        vi: "Người trực tổng đài giúp bạn đánh giá nhịp thở và chỉ bạn phải làm gì. Xe cấp cứu đã lên đường trong lúc bạn bắt đầu.",
        sources: ["rcuk-bls"],
      },
      picture: "call",
      task: {
        kind: "dial",
        done: {
          en: "Put the phone on speaker and lay it beside him. Now both hands are free.",
          vi: "Bật loa ngoài và đặt điện thoại bên cạnh. Giờ hai tay bạn đã rảnh.",
          sources: ["rcuk-bls"],
        },
      },
    },
    {
      id: "breath",
      name: { en: "Breath", vi: "Nhịp thở" },
      title: { en: "Is he breathing normally?", vi: "Anh ấy thở bình thường không?" },
      line: {
        en: "Tilt his head back and lift his chin. Look at the chest for up to ten seconds, and listen.",
        vi: "Ngửa đầu anh ấy ra sau và nâng cằm lên. Nhìn lồng ngực tối đa mười giây và lắng nghe.",
        sources: ["sja-cpr"],
      },
      say: { en: "Tilt the head. Look at the chest, ten seconds at most.", vi: "Ngửa đầu. Nhìn lồng ngực, tối đa mười giây." },
      wrong: {
        en: "Many people take a gasp for breathing and wait. If there is any doubt, start compressions.",
        vi: "Nhiều người tưởng ngáp cá là thở nên cứ chờ. Hễ còn nghi ngờ, hãy bắt đầu ép tim.",
        sources: ["rcuk-bls"],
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
              vi: "Đúng. Lồng ngực lên xuống đều. Người như vậy được đặt nằm nghiêng.",
              sources: ["rcuk-first-aid"],
            },
            wrong: {
              en: "Look at the chest: it rises and falls evenly. This one is breathing. A person like this is turned onto the side.",
              vi: "Nhìn lồng ngực: nó lên xuống đều. Người này đang thở. Người như vậy được đặt nằm nghiêng.",
              sources: ["rcuk-first-aid"],
            },
          },
          {
            show: "gasps",
            is: 1,
            right: {
              en: "Yes. One gasp and then nothing is not breathing. It is common when a heart has just stopped.",
              vi: "Đúng. Ngáp một cái rồi thôi thì không phải là thở. Điều này hay gặp khi tim vừa ngừng.",
              sources: ["sja-cpr", "rcuk-bls"],
            },
            wrong: {
              en: "It looks like breathing, and it is not. A gasp now and then is common when a heart has just stopped. Start compressions.",
              vi: "Trông giống thở nhưng không phải. Thỉnh thoảng ngáp một cái hay gặp khi tim vừa ngừng. Hãy bắt đầu ép tim.",
              sources: ["sja-cpr", "rcuk-bls"],
            },
          },
          {
            show: "none",
            is: 1,
            right: {
              en: "Yes. Nothing moves. Act as if his heart has stopped: your hands take over now.",
              vi: "Đúng. Không có gì chuyển động. Hãy coi như tim đã ngừng: giờ đôi tay bạn làm thay.",
              sources: ["rcuk-bls"],
            },
            wrong: {
              en: "The chest does not move at all. Act as if his heart has stopped: your hands take over now.",
              vi: "Lồng ngực không hề chuyển động. Hãy coi như tim đã ngừng: giờ đôi tay bạn làm thay.",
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
        en: "Pull the hands to the lower half of the breastbone, in the middle of the chest.",
        vi: "Kéo đôi tay tới nửa dưới xương ức, ở giữa lồng ngực.",
        sources: ["rcuk-bls"],
      },
      say: { en: "Both hands on the middle of the chest.", vi: "Hai tay đặt giữa lồng ngực." },
      why: {
        en: "If his clothes hide the place, push them aside. Locked fingers keep the pressure off the ribs.",
        vi: "Nếu quần áo che mất vị trí, hãy vén sang bên. Đan các ngón tay để không đè lên xương sườn.",
        sources: ["rcuk-bls"],
      },
      picture: "hands",
      task: {
        kind: "place",
        far: {
          along: { en: "cm too close to the belly", vi: "cm quá gần bụng" },
          back: { en: "cm too close to the throat", vi: "cm quá gần cổ" },
          side: { en: "cm away from the middle", vi: "cm lệch khỏi chính giữa" },
        },
        done: {
          en: "Here. The heel of one hand on the bone, the other hand on top. Lock your fingers, so that nothing presses on the ribs.",
          vi: "Đúng chỗ. Gốc bàn tay này đặt lên xương, bàn tay kia đặt lên trên. Đan các ngón tay để không đè lên xương sườn.",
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
        vi: "Giữ thẳng tay, vai ở ngay phía trên bàn tay. Kéo mốc xuống từ 5 đến 6 centimet rồi thả ra hoàn toàn. Làm đúng ba lần.",
        sources: ["rcuk-bls"],
      },
      say: { en: "Arms straight. Push deep, then let go completely.", vi: "Thẳng tay. Ép sâu, rồi thả hết." },
      why: {
        en: "A push sends the blood to the brain. When the chest comes all the way up, the heart fills again.",
        vi: "Mỗi lần ép đẩy máu lên não. Khi lồng ngực nở lại hoàn toàn, tim lại đầy máu.",
        sources: ["rcuk-bls", "brc-not-breathing"],
      },
      wrong: {
        en: "Do not lean on the chest between two pushes, because then it cannot come back up.",
        vi: "Đừng tì tay lên ngực giữa hai lần ép, vì khi đó lồng ngực không nở lại được.",
        sources: ["rcuk-bls"],
      },
      picture: "inside",
      task: {
        kind: "depth",
        times: 3,
        shallow: { en: "Too shallow. Deeper than 5 centimetres.", vi: "Nông quá. Phải sâu hơn 5 centimet." },
        deep: { en: "Too deep. Stay above 6 centimetres.", vi: "Sâu quá. Đừng quá 6 centimet." },
        good: { en: "Good.", vi: "Tốt." },
        done: {
          en: "That is how far a real chest has to move. A cushion cannot show you this, so remember it.",
          vi: "Lồng ngực thật phải lún xuống chừng đó. Chiếc gối không cho bạn thấy điều này, nên hãy nhớ kỹ.",
          sources: ["rcuk-bls"],
        },
      },
    },
    {
      id: "speed",
      name: { en: "Speed", vi: "Tốc độ" },
      title: { en: "How fast?", vi: "Ép nhanh bao nhiêu?" },
      line: {
        en: "Between 100 and 120 pushes a minute. Push with the button, the space bar or right on his chest, and hold the speed for ten seconds.",
        vi: "Từ 100 đến 120 lần mỗi phút. Ép bằng nút, phím cách hoặc ngay trên ngực anh ấy, và giữ tốc độ trong mười giây.",
        sources: ["rcuk-bls"],
      },
      say: { en: "Hard and fast. Almost two pushes a second.", vi: "Mạnh và nhanh. Gần hai lần mỗi giây." },
      picture: "speed",
      task: {
        kind: "pace",
        seconds: 10,
        done: {
          en: "That is the rhythm. Your hands will need it in a moment.",
          vi: "Đó chính là nhịp cần giữ. Lát nữa đôi tay bạn sẽ cần tới nó.",
          sources: ["rcuk-bls"],
        },
      },
    },
    {
      id: "goon",
      name: { en: "Go on", vi: "Không dừng" },
      title: { en: "Do not stop", vi: "Đừng dừng lại" },
      line: {
        en: "When you stop, the blood stops. Go on until help takes over, until he breathes normally again, or until you cannot go on. Somebody has come running. What do you ask him?",
        vi: "Bạn dừng thì máu cũng dừng. Tiếp tục cho đến khi có người thay, khi anh ấy thở bình thường trở lại, hoặc khi bạn kiệt sức. Có người vừa chạy tới. Bạn nhờ người đó làm gì?",
        sources: ["rcuk-first-aid", "sja-cpr"],
      },
      say: { en: "Do not stop. Change over every one to two minutes.", vi: "Đừng dừng. Đổi người sau mỗi một đến hai phút." },
      picture: "goon",
      task: {
        kind: "choose",
        options: [
          {
            text: { en: "Find a defibrillator and bring it", vi: "Tìm máy sốc tim và mang tới đây" },
            right: true,
            say: {
              en: "Yes. As soon as it is here, switch it on and do what it says.",
              vi: "Đúng. Máy tới nơi thì bật lên ngay và làm theo lời máy hướng dẫn.",
              sources: ["rcuk-bls"],
            },
          },
          {
            text: { en: "Hold him still while I check his heart", vi: "Giữ anh ấy để tôi kiểm tra tim" },
            right: false,
            say: {
              en: "No. Every check is a pause. Go on until he starts to breathe normally.",
              vi: "Không. Mỗi lần kiểm tra là một lần ngắt quãng. Cứ ép cho tới khi anh ấy thở bình thường.",
              sources: ["rcuk-bls", "sja-cpr"],
            },
          },
          {
            text: { en: "Take over when I say so", vi: "Thay tôi khi tôi ra hiệu" },
            right: true,
            say: {
              en: "Yes. Change every one to two minutes, and as quickly as you can.",
              vi: "Đúng. Đổi người sau mỗi một đến hai phút, và đổi thật nhanh.",
              sources: ["sja-cpr"],
            },
          },
        ],
      },
    },
  ],
  signs: [
    {
      how: "ask",
      text: { en: "He does not answer and does not move when you shake his shoulders.", vi: "Lay vai mà anh ấy không trả lời, không cử động.", sources: ["sja-cpr"] },
    },
    {
      how: "see",
      text: { en: "The chest does not rise evenly, or he only gasps now and then.", vi: "Lồng ngực không lên xuống đều, hoặc chỉ thỉnh thoảng ngáp một cái.", sources: ["rcuk-bls"] },
    },
  ],
  others: [
    {
      who: { en: "A child older than one year", vi: "Trẻ trên một tuổi" },
      text: { en: "One hand or two, at the same speed, a third of the depth of the chest.", vi: "Một hoặc hai tay, cùng tốc độ, sâu bằng một phần ba bề dày lồng ngực.", sources: ["rcuk-children"] },
    },
    {
      who: { en: "A baby", vi: "Trẻ sơ sinh và trẻ dưới một tuổi" },
      text: { en: "Two thumbs on the breastbone, the hands around the chest.", vi: "Hai ngón cái đặt trên xương ức, hai bàn tay ôm quanh ngực.", sources: ["rcuk-children"] },
    },
  ],
  stop: [
    {
      en: "Go on until help takes over, until he breathes normally again, or until you cannot go on.",
      vi: "Tiếp tục cho đến khi có người thay, khi anh ấy thở bình thường trở lại, hoặc khi bạn kiệt sức.",
      sources: ["rcuk-first-aid"],
    },
  ],
  home: {
    things: { en: "A firm cushion and room to kneel on the floor", vi: "Một chiếc gối chắc và chỗ để quỳ trên sàn" },
    prepare: { en: "Lay the cushion on the floor and kneel beside it.", vi: "Đặt gối xuống sàn và quỳ bên cạnh." },
    safety: { en: "Never practise on a healthy person.", vi: "Không bao giờ tập trên người khoẻ mạnh." },
  },
};
