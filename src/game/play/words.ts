import type { ActId } from "@/lessons/rules";
import type { Said, Text } from "@/lessons/types";

const t = (en: string, vi: string): Text => ({ en, vi });

/** Everything that is said and written during a run, in both languages. */
const W_ = {
  go: t("Go to him", "Tới chỗ chú ấy"),
  look: t("Look for danger", "Nhìn quanh coi có gì nguy hiểm"),
  shake: t("Shake him and ask", "Lay vai và hỏi"),
  breath: t("Check his breathing", "Coi còn thở không"),
  push: t("Push on the chest", "Ép tim"),
  pushOn: t("Go on pushing", "Ép tim tiếp"),
  side: t("Turn him on his side", "Đặt nằm nghiêng"),
  pulse: t("Feel for a pulse", "Bắt mạch"),
  call: t("Call {number}", "Gọi {number}"),
  shout: t("Call for help", "Kêu người giúp"),
  doctor: t("Ask for a doctor or a nurse", "Hỏi có bác sĩ, điều dưỡng không"),
  stand: t("Stand up", "Đứng dậy"),
  stopPushing: t("Take your hands away", "Bỏ tay ra"),
  speaker: t("Speaker on", "Bật loa ngoài"),
  back: t("Never mind", "Thôi"),

  askCall: t("Call {number} and come back", "Gọi {number} rồi quay lại đây"),
  askAed: t("Fetch the defibrillator from the metro", "Chạy ra ga metro lấy máy sốc tim"),
  askMeet: t("Wait at the corner for the ambulance", "Ra đầu đường đón xe cấp cứu"),
  askSpace: t("Keep the people back", "Kêu mọi người lùi ra"),
  askSwap: t("Kneel opposite me, you take over", "Quỳ xuống bên kia, vào thay"),
  askSwapNow: t("Change now", "Đổi người"),
  askHistory: t("Does your father have an illness?", "Ba em có bệnh gì không?"),
  faster: t("Faster!", "Nhanh lên!"),
  slower: t("A little slower", "Chậm lại chút"),
  deeper: t("Push deeper!", "Ép sâu hơn!"),
  release: t("Let the chest come up", "Để ngực nở lên lại"),
  takeBack: t("I take over again", "Để tôi ép lại"),

  bare: t("Open his shirt", "Mở áo ra"),
  pads: t("Put the pads on", "Dán miếng dán vào ngực"),
  on: t("Switch the machine on", "Bật máy"),
  clear: t("Everybody away from him!", "Mọi người tránh ra!"),
  shock: t("Press the button", "Bấm nút sốc"),

  /* the player's own voice */
  meShake: t("Hello! Can you hear me? Open your eyes!", "Chú ơi! Chú có nghe con nói không? Mở mắt ra đi chú!"),
  meHelp: t("Help! Somebody has collapsed here!", "Cứu với! Có người ngất xỉu ở đây!"),
  meClear: t("Everybody away!", "Tránh ra hết!"),
  meSafe: t("No traffic here, nothing hot, nothing loose. I can go to him.", "Không có xe, không có gì nóng hay hở điện. Tới được."),
  sinceFall: t("since he collapsed", "từ lúc chú ấy ngã"),
  fFirstPush: t("until the first push", "tới lần ép đầu tiên"),
  fPushes: t("pushes of your own", "lần bạn tự ép"),
  fSpeed: t("at the right speed", "đúng tốc độ"),
  fPause: t("longest pause", "lần ngưng lâu nhất"),
  bandBlood: t("Blood that moved through his body, as the game calculates it. When it stands still, the street loses its colour.", "Lượng máu chảy trong người chú ấy, theo tính toán của trò chơi. Máu ngưng chảy thì con phố mất màu."),
  falls: t("He collapses", "Chú ấy ngã quỵ"),
  beats: t("His heart beats again", "Tim chú ấy đập lại rồi"),
  beatsLine: t("The crew takes him to the hospital. Your hands kept his blood moving until then.", "Xe cấp cứu đưa chú ấy tới bệnh viện. Tới lúc đó, chính tay bạn giữ cho máu lưu thông."),
  going: t("The crew goes on", "Nhân viên cấp cứu làm tiếp"),
  goingLine: t("They keep pushing and take him with them. Look at the way here once more.", "Họ tiếp tục ép tim và đưa đi bệnh viện. Bạn coi lại từ đầu nha."),
  lookFirst: t("One look around first", "Nhìn quanh trước đã"),
  meBack: t("He does not breathe. Back onto his back.", "Chú ấy không thở. Đặt nằm ngửa lại."),
  meStop: t("Stop! Somebody is lying here!", "Dừng lại! Có người nằm ở đây!"),
  meMotorbike: t("A motorbike is coming along the pavement!", "Có xe máy chạy trên vỉa hè tới!"),
  stopFirst: t("Stop the motorbike first", "Chặn xe máy trước đã"),
  stopIt: t("Stop it!", "Chặn xe lại!"),
  riderSorry: t("I did not see him! I stop here and block the way.", "Tui không thấy! Tui đậu ngang đây chặn đường cho."),
  riderHorn: t("Watch out! Out of the way!", "Coi chừng! Tránh ra!"),
  daughterScream: t("His legs! That was close!", "Coi chừng chân ba em! Suýt nữa rồi!"),
  daughterBreath: t("He moved! Dad, can you hear me?", "Ba nhúc nhích rồi! Ba nghe con không?"),
  stopsHere: t("He is breathing. Stop pushing.", "Chú ấy thở rồi. Ngưng ép đi."),
  meGrill: t("The coals are behind him, far enough. I can go to him.", "Lò than ở phía sau, đủ xa. Tới được."),

  question: t("What do you see?", "Bạn thấy gì?"),
  questionLine: t("Watch the chest, listen at the mouth. Ten seconds at most.", "Nhìn ngực, nghe ở miệng. Nhiều nhất mười giây."),
  breathes: t("His chest rises and falls evenly", "Ngực lên xuống đều đặn"),
  gasps: t("One gasp, then his chest lies still", "Hớp một hơi rồi ngực im luôn"),
  breathesNot: t("His chest does not move at all", "Ngực không nhúc nhích gì hết"),

  checking: t("You look and listen", "Bạn nhìn và nghe"),
  shaking: t("You shake his shoulders", "Bạn lay hai vai"),
  feeling: t("You search for a pulse", "Bạn tìm mạch"),
  looking: t("You look around", "Bạn nhìn quanh"),
  padding: t("You press the pads on", "Bạn dán miếng dán"),
  opening: t("You open his shirt", "Bạn mở áo"),
  turning: t("You turn him on his side", "Bạn xoay người bệnh nằm nghiêng"),

  /* rhythm */
  tooSlow: t("Faster", "Nhanh lên"),
  tooFast: t("A little slower", "Chậm lại chút"),
  tooShallow: t("Deeper, hold a little longer", "Sâu hơn, giữ lâu hơn chút"),
  noRelease: t("Let the chest come all the way up", "Để ngực nở lên hết"),
  good: t("Right like this", "Đúng rồi, cứ vậy"),
  begin: t("Press, let go, press", "Ép, thả, ép"),
  tired: t("Your arms get weak. Let somebody take over.", "Tay bạn yếu dần rồi. Để người khác vào thay."),

  /* the guide on the easy level */
  gPeople: t("Click on the people around you to give them a task.", "Bấm vào người xung quanh để nhờ họ giúp một việc."),
  gPeopleTouch: t("Tap the people around you to give them a task.", "Chạm vào người xung quanh để nhờ họ giúp một việc."),
  giveTask: t("Give a task", "Nhờ giúp một việc"),
  offersHelp: t("Can I help? Tell me what to do!", "Tui giúp được gì không? Cần gì cứ nói!"),
  gWait: t("Somebody near you will need help. Click on the lit stones to walk on, drag to look around.", "Sắp có người gần bạn cần giúp. Bấm vào mấy viên gạch đang sáng để đi tiếp, kéo để nhìn quanh."),
  gWaitTouch: t("Somebody near you will need help. Tap the lit stones to walk on, drag to look around.", "Sắp có người gần bạn cần giúp. Chạm vào mấy viên gạch đang sáng để đi tiếp, kéo để nhìn quanh."),
  gRhythmTouch: t("Tap anywhere with the beat, almost twice a second.", "Chạm vào màn hình theo nhịp, gần hai lần mỗi giây."),
  gLook: t("Look for danger first, then go to him.", "Nhìn quanh coi có nguy hiểm không, rồi tới gần."),
  gGo: t("Go to him.", "Tới chỗ chú ấy."),
  gShake: t("Does he answer? Shake his shoulders and ask loudly.", "Chú ấy có trả lời không? Lay vai và hỏi thật to."),
  gHelp: t("He does not answer. Call the ambulance, or let somebody call.", "Chú ấy không trả lời. Gọi cấp cứu, hoặc nhờ người gọi."),
  gBreath: t("Now see whether he breathes normally.", "Giờ coi chú ấy có thở bình thường không."),
  gPush: t("He does not breathe normally. Push on the middle of the chest.", "Chú ấy thở không bình thường. Ép vào giữa ngực."),
  gRhythm: t("Click, tap or press the space bar with the beat, almost twice a second.", "Bấm chuột, chạm hoặc nhấn phím cách theo nhịp, gần hai lần mỗi giây."),
  gDial: t("Dial {number} and press Call.", "Bấm {number} rồi bấm Gọi."),
  gCall: t("Nobody has called yet. Call now and put the phone on speaker.", "Chưa ai gọi cấp cứu. Gọi ngay và bật loa ngoài."),
  gAed: t("Send somebody for a defibrillator.", "Nhờ người đi lấy máy sốc tim."),
  gAedNow: t("Send somebody for a defibrillator, and go on pushing.", "Nhờ người đi lấy máy sốc tim, tay vẫn ép tiếp."),
  gSwap: t("You get tired. Ask somebody to take over.", "Bạn mệt rồi. Nhờ người vào thay."),
  gOnceMore: t("Look at his chest once more. A gasp now and then is not breathing.", "Nhìn lại ngực chú ấy lần nữa. Lâu lâu mới hớp một hơi thì không phải là thở."),
  gAgain: t("He moves. Look at his breathing once more.", "Chú ấy nhúc nhích. Coi lại hơi thở."),
  gSide: t("He breathes, but he does not answer. Turn him on his side.", "Chú ấy thở nhưng chưa tỉnh. Đặt nằm nghiêng."),
  gStay: t("Stay with him and watch his breathing until the crew is there.", "Ở lại bên cạnh và coi chừng hơi thở tới khi xe cấp cứu tới."),
  gStop: t("Stop the motorbike before you go to him.", "Chặn xe máy lại trước khi tới chỗ chú ấy."),
  gKeep: t("Keep pushing until the crew takes over.", "Ép tiếp tới khi nhân viên cấp cứu vào thay."),
  gMachine: t("The defibrillator is here. Let somebody push while you switch it on.", "Có máy sốc tim rồi. Nhờ người khác ép, bạn bật máy."),
  gClear: t("Nobody may touch him now.", "Giờ không ai được chạm vào chú ấy."),

  /* the people */
  daughterFall: t("Dad? Dad! Dad, wake up!", "Ba? Ba! Ba ơi, tỉnh dậy đi!"),
  daughterPlead: t("Please, do something! What is happening to him?", "Làm ơn giúp ba em với! Ba em bị gì vậy?"),
  daughterHistory: t("High blood pressure. He takes pills for it. This morning his chest hurt.", "Ba em cao huyết áp, có uống thuốc. Hồi sáng ba kêu đau ngực."),
  daughterStay: t("I hold his head. Dad, I am here.", "Em giữ đầu cho ba. Ba ơi, con đây."),
  cookRuns: t("Heavens, what has happened?", "Trời ơi, có chuyện gì vậy?"),
  yesCall: t("Yes, I am calling!", "Dạ, để tui gọi liền!"),
  yesGo: t("I am going!", "Tui đi liền!"),
  yesMetro: t("The metro station, five minutes there and back. I am riding!", "Ga metro hả, đi về năm phút. Tui chạy liền!"),
  yesSpace: t("Step back, everybody! Give him air!", "Lùi ra mọi người ơi! Chừa chỗ!"),
  yesSwap: t("I am here. Say when.", "Tui đây. Em nói là tui vào."),
  doctorAsk: t("Is there a doctor or a nurse here?", "Ở đây có ai là bác sĩ hay điều dưỡng không ạ?"),
  wrongNumber: t("The right number for the ambulance", "Đọc đúng số nhà cho xe cấp cứu"),
  wrongDoor: t("The ambulance first drove to another address: {n} seconds", "Xe cấp cứu chạy nhầm tới địa chỉ khác, mất thêm {n} giây"),
  useMachine: t("The defibrillator beside him", "Máy sốc tim ngay bên cạnh"),
  tookForBreath: t("Took it for breathing", "Tưởng là còn thở"),
  missedBreath: t("Did not see that he breathes again", "Không nhận ra là đã thở lại"),
  gPlace: t("Look around: the number stands over the door, the street on a sign.", "Nhìn quanh đi: số nhà ở phía trên cửa, tên đường ở trên bảng."),
  callsAtLast: t("Has anybody called? Nobody? Then I am calling now!", "Có ai gọi cấp cứu chưa? Chưa hả? Vậy để tui gọi!"),
  nobodyCalled: t("Somebody has to be asked to call", "Phải chỉ đích danh một người gọi"),
  callerLate: t("They cannot find us! Wait, I am running over to read the number!", "Họ kiếm không ra! Khoan, để tui chạy lại coi số nhà!"),
  noDoctor: t("No doctor here. But I can help with my hands.", "Không có bác sĩ. Nhưng tui phụ được."),
  nurseIs: t("I am a nurse. I can help.", "Tôi là điều dưỡng. Để tôi phụ."),
  nursePush: t("I take the chest. You see to the phone and the machine.", "Tôi ép tim. Em lo điện thoại với cái máy nha."),
  callerWrong: t("Hello, 115? Nguyễn Trãi Street, number 68...", "Alô, 115 hả? Đường Nguyễn Trãi, số 68..."),
  callerAsks: t("They ask for the house number! I cannot see it from here. Look above the door!", "Họ hỏi số nhà! Đứng đây tui không thấy. Em coi trên cửa giùm tui!"),
  callerComing: t("They have the address. They are on their way!", "Họ ghi địa chỉ rồi. Họ tới liền!"),
  machineHere: t("Here is the machine!", "Máy sốc tim đây!"),
  crewHere: t("Ambulance! Please go on pushing, we get ready.", "Cấp cứu đây! Bạn cứ ép tiếp, tụi tôi chuẩn bị."),
  crewTakes: t("On three I take over. One, two, three.", "Đếm tới ba tôi vào thay. Một, hai, ba."),
  crewAsk: t("What has happened, and when?", "Chuyện gì xảy ra, từ lúc nào?"),
  crewCome: t("Ambulance! We are with you.", "Cấp cứu đây! Tụi tôi tới rồi."),
  crewDone: t("Good. What has been done?", "Được rồi. Đã làm gì cho người bệnh?"),
  crewPrecise: t("That does not fit. Once more, please.", "Nghe không khớp. Bạn nói lại giùm."),
  qFirst: t("What do you tell the crew?", "Bạn nói gì với nhân viên cấp cứu?"),
  qDone: t("What did you do before we came?", "Trước khi tụi tôi tới, bạn đã làm gì?"),
  toldFirst: t("Told the crew what happened, and when", "Kể cho cấp cứu chuyện gì xảy ra, lúc nào"),
  toldDone: t("Told the crew what was done", "Kể cho cấp cứu đã làm những gì"),
  toldVague: t("Told the crew something that was not so", "Kể cho cấp cứu một điều không đúng"),
  yes: t("Yes, do that", "Được, làm vậy đi"),
  no: t("No, not that", "Không, đừng làm vậy"),
  agreed: t("Listened to bad advice", "Nghe theo lời khuyên sai"),
  refused: t("Turned good advice away", "Bỏ qua một lời khuyên đúng"),
  numberIs: t("No! Number {n}!", "Không phải! Số {n}!"),
  numberRight: t("Yes, that is right", "Đúng rồi đó"),
  numberTold: t("Number {n}!", "Số {n}!"),
  crewShock: t("The crew gave a shock", "Nhân viên cấp cứu sốc điện"),
  crewListens: t("The crew listens", "Nhân viên cấp cứu đang nghe"),
  toldNothing: t("The crew asked and got no answer", "Cấp cứu hỏi mà không ai trả lời"),
  toldWatched: t("We have called you and stayed with him.", "Tụi em gọi cấp cứu rồi ở bên cạnh canh chừng."),
  crewClear: t("Stand clear, shocking!", "Tránh ra, sốc điện!"),
  crewBeat: t("We have a pulse. He is breathing.", "Có mạch rồi. Thở lại rồi."),
  crewOn: t("The heart does not beat yet. We go on and take him with us.", "Tim chưa đập lại. Tụi tôi làm tiếp và đưa đi."),
  thanks: t("You kept the blood moving. That is why he has a chance.", "Nhờ bạn giữ cho máu chảy liên tục mà còn cơ hội cứu được."),

  /* the machine */
  mHello: t("Remove clothing from the chest. Place the pads as shown.", "Cởi áo ở ngực. Dán miếng dán như hình."),
  mAnalyse: t("Do not touch the patient. Analysing.", "Không chạm vào người bệnh. Đang phân tích."),
  mShock: t("Shock advised. Stand clear. Press the orange button.", "Cần sốc điện. Tránh xa. Bấm nút màu cam."),
  mNone: t("No shock advised. Begin compressions.", "Không cần sốc điện. Bắt đầu ép tim."),
  mGo: t("Shock delivered. Begin compressions.", "Đã sốc điện. Bắt đầu ép tim."),
  mTouch: t("Somebody is touching the patient. Stand clear.", "Có người đang chạm vào người bệnh. Tránh ra."),
} as const;

/** Somebody chokes at a table. */
const C_ = {
  go: t("Go to him", "Tới chỗ anh ấy"),
  ask: t("Ask whether he is choking", "Hỏi có bị nghẹn không"),
  cough: t("Tell him to go on coughing", "Bảo anh ấy ho tiếp"),
  blows: t("Hit him on the back", "Vỗ lưng"),
  thrusts: t("Pull into his belly from behind", "Ép bụng từ phía sau"),
  finger: t("Reach into his mouth", "Móc họng"),
  doctorAfter: t("Tell him to see a doctor today", "Dặn đi khám trong hôm nay"),
  letGo: t("Let him go", "Buông ra"),
  catchHim: t("Lay him down", "Đỡ nằm xuống"),

  meAsk: t("Are you choking? Can you speak?", "Anh bị nghẹn hả? Nói được không?"),
  meCough: t("Go on coughing! Strong!", "Ho tiếp đi anh! Ho mạnh lên!"),
  meBlows: t("I am going to hit you on the back. Bend forward.", "Em vỗ lưng cho anh. Cúi người xuống."),
  meThrusts: t("Now I pull from behind.", "Giờ em ép bụng từ phía sau."),
  meDoctor: t("Have a doctor look at your belly today, even if you feel well.", "Hôm nay anh đi khám bụng nha, dù thấy khỏe."),
  nods: t("(He nods and cannot make a sound)", "(Anh ấy gật đầu, không phát ra tiếng)"),
  answers: t("(coughs) It went... the wrong way...", "(ho) Bị... sặc..."),
  laughs: t("And then he fell off his own motorbike!", "Rồi nó té khỏi chính xe của nó luôn!"),
  friendLaughs: t("No! Stop, I cannot eat like this!", "Trời! Thôi, cười vậy sao ăn!"),
  friendWonders: t("What is it? Did it go down the wrong way?", "Sao vậy? Sặc hả?"),
  friendScreams: t("He is not getting any air! Help!", "Ảnh không thở được! Cứu với!"),
  friendDown: t("He is not moving any more!", "Ảnh hết nhúc nhích rồi!"),
  friendRelief: t("He can breathe! Thank you, thank you!", "Ảnh thở được rồi! Cảm ơn, cảm ơn nhiều lắm!"),
  free: t("(gasps) I can... breathe...", "(thở dốc) Thở... được rồi..."),
  thanks: t("I thought that was the end. Thank you.", "Tui tưởng chết rồi. Cảm ơn nhiều."),

  since: t("since he choked", "từ lúc anh ấy bị nghẹn"),
  hit: t("Hold to raise your hand, let go to hit", "Giữ để giơ tay lên, thả ra để vỗ"),
  pull: t("Hold to take a breath, let go to pull", "Giữ để lấy đà, thả ra để giật"),
  weak: t("Too gentle. Raise the hand higher.", "Nhẹ quá. Giơ tay cao hơn."),
  weakPull: t("Too gentle. Pull sharply, inwards and up.", "Nhẹ quá. Giật mạnh vào trong và lên trên."),
  firm: t("That was firm", "Vậy là đủ mạnh"),
  nowThrusts: t("Five blows, still stuck. Now pull into the belly.", "Vỗ năm cái chưa ra. Giờ ép bụng."),
  nowBlows: t("Five pulls, still stuck. Back to the blows.", "Ép năm cái chưa ra. Vỗ lưng lại."),

  fFirst: t("until the first blow", "tới cái vỗ đầu tiên"),
  fHits: t("blows and pulls", "lần vỗ và ép"),
  fFirm: t("of them firm", "trong đó đủ mạnh"),
  fAir: t("without air", "không có không khí"),
  bandAir: t("Oxygen in his blood, as the game calculates it. The less there is, the greyer the street.", "Oxy trong máu anh ấy, theo tính toán của trò chơi. Càng thiếu thì con phố càng xám."),
  begins: t("He swallows wrong", "Anh ấy bị sặc"),
  cleared: t("He can breathe again", "Anh ấy thở lại được"),
  clearedLine: t("What was stuck is out. Your hands did that.", "Miếng đồ ăn văng ra rồi. Chính tay bạn làm được."),
  selfCleared: t("He coughed it up himself, and you stayed beside him.", "Anh ấy tự ho ra được, và bạn đứng sát bên."),
  back: t("He breathes again", "Anh ấy thở lại rồi"),
  backLine: t("He had already lost consciousness. The pushes on the chest drove the food out.", "Anh ấy đã bất tỉnh. Nhờ ép tim mà miếng đồ ăn văng ra."),
  goingLine: t("They get the food out with their instruments and go on. Look at the way here once more.", "Họ dùng dụng cụ gắp đồ ăn ra và làm tiếp. Bạn coi lại từ đầu nha."),
} as const;

/** An accident in the rain, with two people on the ground. */
const A_ = {
  goRider: t("Go to the quiet man", "Tới chỗ anh nằm im"),
  kneelHer: t("Kneel down beside her", "Quỳ xuống cạnh cô"),
  goSeller: t("Go to the fruit seller", "Tới chỗ cô bán trái cây"),
  press: t("Press on the wound", "Đè vết thương"),
  askSeller: t("Ask her where it hurts", "Hỏi cô đau ở đâu"),
  leaveSeller: t("She can wait. Go to the man", "Cô chờ được. Tới chỗ anh kia"),
  talk: t("Speak to him", "Nói chuyện với anh ấy"),
  more: t("Put gauze on top and press on", "Đắp thêm gạc rồi đè tiếp"),
  band: t("Put the tourniquet between the wound and the body", "Cột ga rô giữa vết thương và thân người"),
  time: t("Note the time", "Ghi lại giờ"),
  letGo: t("Take your hands away", "Bỏ tay ra"),
  askTraffic: t("Stop the traffic", "Chặn xe lại"),
  askKit: t("Fetch gauze and a tourniquet from the pharmacy", "Chạy qua nhà thuốc lấy gạc và ga rô"),
  askPress: t("Put your hands on mine and press", "Đè tay lên tay tôi, đè mạnh"),
  askSeller2: t("Stay with the fruit seller", "Ở lại với cô bán trái cây"),

  meTraffic: t("They come straight at us. Somebody has to stop the traffic.", "Xe chạy thẳng vô đây. Phải có người chặn xe lại."),
  meSeller: t("Where does it hurt? Are you bleeding?", "Cô đau ở đâu? Có chảy máu không?"),
  meTalk: t("I am here. I hold your arm. Look at me.", "Em đây. Em giữ tay anh nha. Nhìn em nè."),
  mePress: t("This will hurt. I press now.", "Sẽ đau đó. Em đè nha."),
  meBand: t("Five centimetres from the wound, towards the body, and tight until it stops.", "Cách vết thương năm phân, về phía thân người, xoắn chặt tới khi ngưng chảy."),
  meTime: t("Tourniquet at {time}. Nobody loosens it.", "Cột ga rô lúc {time}. Không ai được nới ra."),
  mePull: t("I pull my hands out now. Keep pressing.", "Em rút tay ra đây. Cứ đè tiếp nha."),

  sellerScream: t("Aaah! My foot! My foot! My fruit!", "Á! Chân tui! Chân tui! Trái cây của tui!"),
  sellerAgain: t("Help me! It hurts so much! Somebody!", "Cứu tui với! Đau quá trời ơi! Có ai không!"),
  sellerSays: t("My ankle! I jumped aside and twisted it. No, no blood. What is with him? He says nothing.", "Mắt cá chân tui! Tui nhảy tránh nên bị trẹo. Không, không có máu. Còn cậu kia sao im re vậy?"),
  sellerCalm: t("Yes... somebody is with me. Go to him.", "Ừ... có người ở với tui rồi. Con lo cho cậu kia đi."),
  riderWeak: t("It is... nothing. I am only... tired.", "Không... sao đâu. Chỉ hơi... mệt."),
  riderCold: t("I am so cold...", "Lạnh quá..."),
  riderThanks: t("I hear you...", "Tui nghe..."),
  yesTraffic: t("I park across the road. Nobody gets past me!", "Để tui đứng chặn. Không ai qua được!"),
  yesKit: t("The pharmacy! I am running!", "Nhà thuốc! Tui chạy liền!"),
  letThrough: t("Let me through! Let me through!", "Cho tui qua! Tránh ra cho tui qua!"),
  letSee: t("Move a bit, I cannot see anything.", "Xích qua chút, tui không thấy gì hết."),
  kitHere: t("Gauze, and a real tourniquet!", "Gạc đây, có ga rô thiệt luôn!"),
  pharmacyYes: t("Take the whole bag! The tourniquet is in the side pocket.", "Lấy nguyên cái túi đi! Ga rô ở ngăn bên hông."),
  yesPress: t("My hands are on yours. Now?", "Tay tui trên tay em rồi. Giờ hả?"),
  yesStay: t("I am with her. Look at me, auntie.", "Tui ở với cô đây. Cô nhìn con nè."),
  nurseBand: t("I am a nurse. Is the time written down?", "Tôi là điều dưỡng. Có ghi giờ chưa?"),
  crewTakes: t("Good. The band stays as it is. We take him now.", "Tốt lắm. Ga rô để nguyên. Tụi tôi đưa đi liền."),
  crewKeep: t("Ambulance! Keep pressing, do not let go.", "Cấp cứu đây! Cứ đè tiếp, đừng buông."),
  crewTakes2: t("Keep pressing until I say so. Now. We have it.", "Cứ đè tới khi tôi nói. Rồi. Để tụi tôi."),
  screech: t("Watch out!", "Coi chừng!"),

  lean: t("Lean on it with straight arms", "Duỗi thẳng tay, dồn sức nặng xuống"),
  sinks: t("Your arms give way. Press again.", "Tay lơi rồi. Đè lại đi."),
  holds: t("It holds", "Cầm được rồi"),
  through: t("The cloth is soaked. Pressing alone is not enough.", "Khăn ướt đẫm rồi. Chỉ đè thôi thì không đủ."),
  turning: t("You turn the stick until it stops", "Bạn xoắn cây tới khi máu ngưng"),

  shakeHer: t("Shake her and ask", "Lay vai và hỏi"),
  breathHer: t("Check her breathing", "Coi cô có thở không"),
  sideHer: t("Turn her on her side", "Đặt cô nằm nghiêng"),
  backToHim: t("Back to the man", "Quay lại chỗ anh kia"),
  askSide: t("See whether she breathes, then turn her on her side", "Coi cô còn thở không, rồi đặt nằm nghiêng"),
  askJacket: t("Give him your jacket, he is cold", "Đắp áo khoác cho anh ấy, anh ấy lạnh"),
  sheDoes: t("Her chest rises and falls evenly", "Ngực cô lên xuống đều đặn"),
  sheGasps: t("One gasp, then her chest lies still", "Hớp một hơi rồi ngực cô im luôn"),
  sheDoesNot: t("Her chest does not move at all", "Ngực cô không nhúc nhích gì hết"),
  shakingHer: t("You shake her shoulders", "Bạn lay hai vai cô"),
  turningHer: t("You turn her on her side", "Bạn xoay cô nằm nghiêng"),
  meHer: t("Hello! Can you hear me?", "Cô ơi! Cô nghe con không?"),
  sheIsSilent: t("She says nothing any more! Look!", "Cô kia im re rồi! Coi kìa!"),
  helperBreath: t("She breathes. I turn her.", "Cô còn thở. Để tui xoay cô nằm nghiêng."),
  yesJacket: t("Here, take mine.", "Đây, lấy áo tui."),
  sellerWakes: t("Where... where are my fruits?", "Ủa... trái cây của tui đâu rồi?"),
  meLie: t("Stay down. You fainted. Everything is all right.", "Cô nằm yên nha. Cô mới xỉu đó. Không sao đâu."),
  lookedHer: t("Looked after the one who had fallen silent", "Lo cho người vừa im bặt"),
  shakeSaid: t("Asked the woman who had fallen silent", "Hỏi cô vừa im bặt"),
  breathSaid: t("Checked her breathing", "Coi hơi thở của cô"),
  sideMissed: t("Turn her on her side", "Lật cô nằm nghiêng"),
  silentMissed: t("Look again at whoever falls silent", "Ai đột nhiên im bặt thì coi lại liền"),
  coveredHim: t("Covered him", "Đắp ấm cho anh ấy"),
  since: t("since the accident", "từ lúc tai nạn"),
  fPress: t("until hands were on the wound", "tới khi có tay đè vết thương"),
  fBlood: t("of his blood kept", "lượng máu giữ được"),
  fLetGo: t("times let go", "lần buông tay"),
  fBand: t("until the tourniquet", "tới khi cột ga rô"),
  bandLeft: t("Blood he has left, as the game calculates it. The less there is, the greyer the street.", "Lượng máu còn lại, theo tính toán của trò chơi. Càng ít thì con phố càng xám."),
  crash: t("The motorbike skids", "Xe máy trượt ngã"),
  held: t("The bleeding has stopped", "Máu đã cầm"),
  heldLine: t("He is awake when they lift him into the ambulance. The fruit seller has twisted her ankle, and she can tell everybody about it.", "Lúc lên xe cấp cứu anh ấy còn tỉnh. Cô bán trái cây bị trẹo mắt cá chân, còn kể lại được cho mọi người nghe."),
  weak: t("He is alive, and very weak", "Anh ấy còn sống, nhưng rất yếu"),
  weakLine: t("He lost much of his blood. The crew gives him fluid and drives at once.", "Anh ấy mất nhiều máu. Nhân viên cấp cứu truyền dịch và chạy ngay."),
  loudFirst: t("Went to the one who screams", "Tới chỗ người la to trước"),
} as const;

/** Why something mattered that nobody did. */
export const WHY = {
  motorbike: {
    ...t(
      "Nobody had looked around. When traffic stands, motorbikes take the pavement, and this one missed his legs by a hand's breadth.",
      "Không ai nhìn quanh. Khi kẹt xe, xe máy leo lên vỉa hè, và chiếc này suýt cán chân chú ấy.",
    ),
    sources: ["sja-cpr", "rcuk-bls"],
  } satisfies Said,
  seen: {
    ...t(
      "The motorbike was in sight, and nobody stopped it. It missed his legs by a hand's breadth. First make the place safe, then go to him.",
      "Đã thấy chiếc xe máy mà không ai chặn lại. Nó suýt cán chân chú ấy. Lo cho chỗ đó an toàn trước, rồi mới tới gần.",
    ),
    sources: ["sja-cpr", "rcuk-bls"],
  } satisfies Said,
  uncalled: {
    ...t(
      "Everybody thought that somebody else had called. Point at one person and ask him, then it is done within seconds.",
      "Ai cũng tưởng người khác đã gọi. Chỉ thẳng vào một người và nhờ, vài giây là xong.",
    ),
    sources: ["skds-street"],
  } satisfies Said,
  address: {
    ...t(
      "The caller gave the wrong house number, and the ambulance searched for more than a minute. Listen while somebody else calls.",
      "Người gọi đọc sai số nhà, xe cấp cứu phải tìm hơn một phút. Khi người khác gọi, bạn cũng nên lắng nghe.",
    ),
    sources: ["nhs-call", "rcuk-bls"],
  } satisfies Said,
  unread: {
    ...t(
      "Whoever called for you did not get the right house number, and the ambulance had to search. Read it over the door and call it out.",
      "Người gọi giúp bạn không biết đúng số nhà, nên xe cấp cứu phải đi tìm. Nhìn số ở trên cửa rồi đọc to lên.",
    ),
    sources: ["nhs-call", "rcuk-bls"],
  } satisfies Said,
  closed: {
    ...t(
      "The road is closed. Nobody rides into the accident any more, and you can kneel down in safety.",
      "Đường đã được chặn. Không còn ai lao vào chỗ tai nạn nữa, và bạn quỳ xuống được an toàn.",
    ),
    sources: ["sja-traffic"],
  } satisfies Said,
  traffic: {
    ...t(
      "Nobody had stopped the traffic. On the wet road one motorbike nearly rode into the accident.",
      "Không ai chặn xe. Đường ướt, một chiếc xe máy suýt lao vào chỗ tai nạn.",
    ),
    sources: ["sja-traffic"],
  } satisfies Said,
  unused: {
    ...t(
      "It stood beside him, and nobody switched it on. Let somebody else push, switch it on, open his shirt and put the pads on: the machine says the rest.",
      "Máy đã ở ngay bên cạnh mà không ai bật. Nhờ người khác ép, bật máy, mở áo ra rồi dán hai miếng: máy sẽ hướng dẫn tiếp.",
    ),
    sources: ["rcuk-bls", "sja-defibrillator"],
  } satisfies Said,
  gasp: {
    ...t(
      "He gasped once, and then his chest lay still. A gasp now and then is not breathing: push.",
      "Người bệnh hớp một hơi rồi ngực im luôn. Lâu lâu mới hớp một hơi thì không phải là thở: ép tim liền.",
    ),
    sources: ["rcuk-bls"],
  } satisfies Said,
  still: {
    ...t(
      "His chest did not move. Whoever does not answer and does not breathe normally needs hands on his chest.",
      "Ngực không nhúc nhích. Ai không trả lời và thở không bình thường là cần được ép tim.",
    ),
    sources: ["rcuk-bls"],
  } satisfies Said,
  breathesAgain: {
    ...t(
      "His chest rose and fell evenly. Whoever breathes and does not answer is turned on the side and watched.",
      "Ngực lên xuống đều. Ai còn thở mà không trả lời thì đặt nằm nghiêng và canh nhịp thở.",
    ),
    sources: ["sja-recovery"],
  } satisfies Said,
  ownAddress: {
    ...t(
      "The address you gave was not this one, and the ambulance went there first. Read the sign aloud, and listen when the operator reads it back.",
      "Địa chỉ bạn đọc không phải chỗ này, nên xe cấp cứu tới đó trước. Đọc to tên đường và số nhà trên bảng, rồi nghe kỹ khi tổng đài đọc lại.",
    ),
    sources: ["nhs-call", "rcuk-bls"],
  } satisfies Said,
  calledAtOnce: {
    ...t(
      "The call went out at once. With the phone on speaker you can shake him and look at his chest while you talk.",
      "Cấp cứu đã được gọi ngay. Bật loa ngoài thì vừa nói vừa lay vai, vừa nhìn ngực chú ấy được.",
    ),
    sources: ["rcuk-bls"],
  } satisfies Said,
  calledWithBlows: {
    ...t(
      "The call went out at once. With the phone on speaker both hands are free for the blows.",
      "Cấp cứu đã được gọi ngay. Bật loa ngoài thì hai tay vẫn rảnh để vỗ lưng.",
    ),
    sources: ["rcuk-first-aid", "msd-choking"],
  } satisfies Said,
  calledWithPressure: {
    ...t(
      "The call went out at once. With the phone on speaker both hands can press on the wound.",
      "Cấp cứu đã được gọi ngay. Bật loa ngoài thì hai tay vẫn đè vết thương được.",
    ),
    sources: ["sja-bleeding", "brc-bleeding"],
  } satisfies Said,
  herAsked: {
    ...t(
      "Whoever falls silent is asked once more. She did not answer, so her breathing comes next.",
      "Ai im bặt thì phải hỏi lại. Cô không trả lời, nên kế tiếp là coi cô còn thở không.",
    ),
    sources: ["sja-traffic", "sja-recovery"],
  } satisfies Said,
  herBreath: {
    ...t(
      "She breathes and does not answer. On her side her airway stays open.",
      "Cô còn thở mà không trả lời. Nằm nghiêng thì đường thở được thông.",
    ),
    sources: ["sja-recovery"],
  } satisfies Said,
  silent: {
    ...t(
      "She had screamed, and then she was silent. Whoever goes quiet has to be looked at again, even if he seemed the lighter case.",
      "Cô đang la rồi im bặt. Ai đột nhiên im thì phải coi lại liền, dù lúc nãy trông nhẹ hơn.",
    ),
    sources: ["sja-traffic", "sja-recovery"],
  } satisfies Said,
  loud: {
    ...t(
      "Help first where a life is in danger. Whoever screams has air; the quiet one may not.",
      "Cứu người nguy tới tính mạng trước. Ai còn la được là còn thở được; người nằm im thì chưa chắc.",
    ),
    sources: ["sja-traffic"],
  } satisfies Said,
};

/** The operator at the emergency number, and what one can answer. */
export const CALL = {
  wrongNumber: t("This number does not reach the ambulance.", "Số này không phải số cấp cứu."),
  lost: t("The crew has arrived and does not see you. Read the number over the door to me.", "Xe tới nơi mà không thấy bạn. Bạn đọc số nhà trên cửa cho tôi."),
} as const;

/** What one sees of a person, for lack of a name. */
const NAMES_: Record<string, Text> = {
  father: t("The man", "Người đàn ông"),
  daughter: t("His daughter", "Con gái chú ấy"),
  cook: t("The cook", "Cô bán cơm tấm"),
  granny: t("The grandmother", "Bà cụ"),
  kid: t("The boy", "Cậu bé"),
  mechanic: t("The mechanic", "Anh thợ sửa xe"),
  elder: t("The old man at the café", "Ông cụ ở quán cà phê"),
  driver: t("The motorbike driver", "Anh xe ôm"),
  pharmacist: t("The pharmacist", "Chị nhà thuốc"),
  seller: t("The fruit seller", "Cô bán trái cây"),
  nurse: t("The woman with the backpack", "Chị đeo ba lô"),
  rogue: t("The rider", "Người chạy xe"),
  filmer: t("The young man with the phone", "Cậu thanh niên cầm điện thoại"),
  eater: t("The man in blue", "Anh áo xanh"),
  friend: t("The woman in the dotted shirt", "Chị áo chấm bi"),
  crew: t("Paramedic", "Nhân viên cấp cứu"),
  crew2: t("Paramedic", "Nhân viên cấp cứu"),
  phone: t("Emergency 115", "Cấp cứu 115"),
  machine: t("Defibrillator", "Máy sốc tim"),
};

/** Only what is different in a place: its own names, addresses and things. */
export type Tongue = { W?: Partial<Record<keyof typeof W_, Text>>; C?: Partial<Record<keyof typeof C_, Text>>; A?: Partial<Record<keyof typeof A_, Text>>; NAMES?: Record<string, Text> };

/* What is said in the place where the run is. `speakAs` changes it; everybody who imports these sees the change. */
export let W: Record<keyof typeof W_, Text> = W_;
export let C: Record<keyof typeof C_, Text> = C_;
export let A: Record<keyof typeof A_, Text> = A_;
export let NAMES = NAMES_;

export function speakAs(t: Tongue) {
  W = { ...W_, ...t.W };
  C = { ...C_, ...t.C };
  A = { ...A_, ...t.A };
  NAMES = { ...NAMES_, ...t.NAMES };
}

export const fill = (x: Text, values: Record<string, string>): Text => {
  const put = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
  return { en: put(x.en), vi: put(x.vi) };
};

/** The answer to "What would have helped most", where the list of the rules says it as a rule. */
export const HELPS: Record<string, Text> = {
  "push-soon": t("Pushing sooner", "Ép tim sớm hơn"),
  "call-soon": t("Calling sooner", "Gọi cấp cứu sớm hơn"),
  "short-pauses": t("Shorter pauses", "Mỗi lần ngưng ngắn hơn"),
  "shock-soon": t("A defibrillator sooner", "Có máy sốc tim sớm hơn"),
  swap: t("Somebody who takes over", "Có người vào thay"),
  "blows-soon": t("Blows on the back sooner", "Vỗ lưng sớm hơn"),
  "press-soon": t("Pressure on the wound sooner", "Đè vết thương sớm hơn"),
  "never-let-go": t("Hands that stay on the wound", "Tay đè yên, không buông"),
};

/** What was never done is no matter of being late. */
export const NEVER: Record<string, { acts: ActId[]; why: Said }> = {
  "push-soon": {
    acts: ["compress", "resume-compressions"],
    why: {
      ...t("Nobody pushed on his chest before the crew came. As soon as somebody does not answer and does not breathe normally, push.", "Trước khi cấp cứu tới, không ai ép tim. Hễ ai không trả lời và thở không bình thường là ép tim liền."),
      sources: ["rcuk-bls", "msd-cpr"],
    },
  },
  "call-soon": {
    acts: ["call-ambulance", "send-someone-to-call"],
    why: {
      ...t("You did not call, and you asked nobody to call. Say it to one person, or call yourself with the phone on speaker.", "Bạn không gọi, cũng không nhờ ai gọi. Nhờ thẳng một người, hoặc tự gọi và bật loa ngoài."),
      sources: ["skds-street", "rcuk-bls"],
    },
  },
  "blows-soon": {
    acts: ["back-blows"],
    why: {
      ...t("Nobody hit him on the back. When somebody can neither speak nor cough, hit between the shoulder blades at once.", "Không ai vỗ lưng cho anh ấy. Ai không nói, không ho được thì phải vỗ liền vào giữa hai bả vai."),
      sources: ["rcuk-first-aid"],
    },
  },
  "press-soon": {
    acts: ["press-wound", "pack-wound"],
    why: {
      ...t("Nobody pressed on the wound before the crew came. Bare hands are enough for the first seconds.", "Trước khi cấp cứu tới, không ai đè vết thương. Mấy giây đầu chỉ cần đè bằng tay không."),
      sources: ["skds-bleeding", "acs-bleeding"],
    },
  },
};
