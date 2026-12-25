import type { SourceId } from "@/data/sources";
import type { Line, MoodId } from "./types";

const say = (mood: MoodId, en: string, vi: string, ...sources: SourceId[]): Line => ({ who: "dispatcher", mood, en, vi, ...(sources.length ? { sources } : {}) });

/**
 * Everything the dispatcher can say. Short sentences: the caller is frightened and has something in the
 * hands. In Vietnamese the dispatcher speaks as in the south, and to a caller of unknown age: "bạn".
 */
export const DISPATCHER = {
  /* -------------------------------------------------------------- the place */
  "hello": say("calm", "Ambulance service. Where exactly are you?", "Cấp cứu nghe đây. Bạn đang ở đâu, cho tôi địa chỉ chính xác."),
  "place.again": say("calm", "I need the place. Without it nobody can come. Where are you?", "Tôi cần địa chỉ. Không có địa chỉ thì xe không tới được. Bạn đang ở đâu?", "nhs-call", "center-115"),
  "place.number": say("calm", "Which house number? If you do not see one, what is right beside you?", "Số nhà mấy? Nếu không thấy số thì ngay bên cạnh bạn có gì?", "nhs-call"),
  "place.name": say("calm", "What is it called? Read me a sign that you can see.", "Chỗ đó tên gì? Bạn đọc cho tôi một bảng hiệu mà bạn nhìn thấy."),
  "place.home": say("calm", "At home, good. Which street and which number?", "Ở nhà, được rồi. Đường nào, số nhà mấy?"),
  "place.around": say("calm", "Look around you. A shop sign, a house number, a crossing: read to me what you see.", "Bạn nhìn quanh đi. Bảng hiệu, số nhà, ngã tư: thấy gì thì đọc cho tôi.", "nhs-call"),
  "place.ask-somebody": say("calm", "Ask somebody beside you for the address, or open the map on your phone. I stay here.", "Bạn hỏi người bên cạnh địa chỉ, hoặc mở bản đồ trên điện thoại. Tôi vẫn giữ máy."),
  "place.first": say("firm", "I will tell you what to do in a moment. First the place, so that the ambulance can start.", "Tôi sẽ chỉ bạn làm ngay. Nhưng trước hết cho tôi địa chỉ để xe chạy.", "nhs-call"),
  "place.read": say("calm", "This is the address I have.", "Đây là địa chỉ tôi ghi được."),
  "place.right": say("calm", "Is it right?", "Đúng chưa bạn?"),
  "place.sent": say("firm", "The ambulance is on its way.", "Xe cấp cứu đang tới."),
  "place.wrong": say("calm", "Then once more, slowly. Where are you?", "Vậy nói lại chậm giùm tôi. Bạn đang ở đâu?"),
  "place.two": say("calm", "Now I have two places. At which one are you?", "Giờ tôi có tới hai địa chỉ. Bạn đang ở chỗ nào?"),

  /* ---------------------------------------------------------- the questions */
  "ask.happened": say("calm", "What has happened?", "Chuyện gì xảy ra vậy?"),
  "ask.happened.again": say("calm", "Tell me what you see. What happened to {him}?", "Kể cho tôi những gì bạn thấy. Người bệnh bị sao?"),
  "ask.awake": say("calm", "{Is} {he} awake? {Does} {he} answer you?", "Người bệnh còn tỉnh không? Gọi có trả lời không?", "rcuk-bls"),
  "ask.awake.again": say("firm", "Shake {his} shoulders and ask loudly: can you hear me? What {does} {he} do?", "Lay hai vai người bệnh rồi hỏi to: có nghe không? Người bệnh phản ứng sao?", "sja-cpr"),
  "ask.breathing": say("calm", "{Is} {he} breathing normally?", "Người bệnh thở có bình thường không?", "rcuk-bls"),
  "ask.breathing.how": say("firm", "How {does} {he} breathe? Evenly, or only a gasp now and then?", "Thở ra sao? Thở đều, hay lâu lâu mới ngáp một cái?", "rcuk-bls", "erc-everyone"),
  "ask.breathing.look": say("firm", "Look at {his} chest for ten seconds. Does it rise and fall?", "Nhìn ngực người bệnh trong mười giây. Ngực có lên xuống không?", "sja-cpr"),
  "ask.people": say("calm", "How many people are hurt?", "Có mấy người bị?", "center-115"),
  "ask.age": say("calm", "How old {is} {he}? A guess is enough.", "Người bệnh bao nhiêu tuổi? Áng chừng cũng được.", "center-115"),
  "ask.bleeding": say("calm", "{Is} {he} bleeding anywhere?", "Có chảy máu ở đâu không?", "sja-questions"),
  "ask.bleeding.much": say("calm", "How much blood is it? Does it spurt or run without stopping?", "Máu ra nhiều không? Có phun ra hay chảy hoài không ngưng?", "sja-life-bleeding"),
  "ask.danger": say("calm", "Is anything dangerous near you? Traffic, fire, electricity, water?", "Quanh bạn có gì nguy hiểm không? Xe cộ, lửa, điện, nước?", "rcuk-questions"),
  "ask.phone": say("calm", "Which number can I call if we are cut off?", "Nếu bị ngắt máy thì tôi gọi lại số nào?", "nhs-call", "center-115"),
  "ask.phone.again": say("calm", "The number was not complete. Tell me the digits once more, slowly.", "Số chưa đủ. Bạn đọc lại từng số, chậm thôi."),
  "ask.last-well": say("calm", "When did it begin? When was {he} still well?", "Bắt đầu từ lúc nào? Lần cuối thấy người bệnh còn bình thường là mấy giờ?", "skds-stroke"),
  "ask.illness": say("calm", "{Does} {he} have an illness, or take any medicine?", "Người bệnh có bệnh gì, hay đang uống thuốc gì không?", "sja-questions"),
  "ask.changed": say("calm", "How {is} {he} now? Has anything changed?", "Giờ người bệnh ra sao? Có gì thay đổi không?", "nhs-call"),

  /* ------------------------------------------- the caller is the ill person */
  "self.door": say("calm", "Open the door if you can do it, then sit down again. Put the phone on speaker.", "Nếu được thì bạn mở sẵn cửa rồi ngồi xuống lại. Bật loa ngoài lên."),
  "self.alone": say("warm", "Are you alone? Is there anybody you can call out to?", "Bạn có một mình không? Có ai gần đó để gọi không?"),
  "self.age": say("calm", "How old are you?", "Bạn bao nhiêu tuổi?"),

  /* ---------------------------------------------- when things do not fit */
  "clear.gasps": say("firm", "Gasping now and then is not breathing. {His} heart has stopped.", "Lâu lâu ngáp một cái thì không phải là thở. Tim người bệnh ngưng rồi.", "rcuk-bls", "erc-everyone"),
  "clear.breathing": say("firm", "First you told me one thing about the breathing, and now another. Look at {his} chest. Does it rise and fall evenly?", "Lúc nãy bạn nói khác, giờ bạn nói khác. Nhìn ngực người bệnh đi. Ngực có lên xuống đều không?", "sja-cpr"),
  "clear.awake": say("firm", "I am not sure that I understand. {Does} {he} answer when you speak to {him}, yes or no?", "Tôi chưa rõ. Bạn gọi thì người bệnh có trả lời không, có hay không?"),
  "clear.talks": say("firm", "Whoever talks to you also breathes. Is it hard for {him} to get air?", "Còn nói được là còn thở. Người bệnh có khó thở không?", "rcuk-questions"),
  "clear.unsure": say("firm", "If you are not sure, we begin to push. It is safer than to wait.", "Không chắc thì mình ép tim luôn. Vậy an toàn hơn là chờ.", "rcuk-bls"),

  /* ------------------------------------------------- fear, and small words */
  "calm.1": say("warm", "I am here and I will help you. One breath. Now tell me where you are.", "Tôi đây, tôi sẽ giúp bạn. Hít vô một hơi. Giờ nói tôi nghe bạn đang ở đâu."),
  "calm.2": say("warm", "Listen to my voice. Only one thing now: the name of the street.", "Bạn nghe tôi nói nè. Chỉ một chuyện thôi: tên đường là gì?"),
  "calm.3": say("warm", "I hear that you are frightened. You are doing the right thing. Stay with me.", "Tôi biết bạn đang sợ. Bạn gọi vậy là đúng rồi. Cứ nói chuyện với tôi."),
  "calm.hands": say("warm", "You are not alone with this. We do it together.", "Bạn không phải làm một mình đâu. Tôi làm cùng bạn."),
  "why.questions": say("calm", "The ambulance is already driving. My questions do not slow it down.", "Xe đã chạy rồi. Tôi hỏi không làm xe chậm lại đâu.", "nhs-call"),
  "why.place": say("firm", "It starts as soon as I know where you are.", "Tôi biết bạn ở đâu là xe chạy liền."),
  "wait.for-you": say("calm", "I am waiting. Do not hang up.", "Tôi chờ. Bạn đừng cúp máy."),
  "still.there": say("calm", "Are you still there? Tell me what you see.", "Bạn còn đó không? Nói tôi nghe bạn thấy gì."),
  "still.there.2": say("firm", "I cannot hear you. If you cannot speak, tap on the phone.", "Tôi không nghe bạn. Nếu không nói được thì bạn gõ vô điện thoại."),
  "stay": say("firm", "Stay on the line, please. I tell you when you can hang up.", "Bạn đừng cúp máy. Khi nào cúp được thì tôi sẽ nói.", "center-115", "nhs-call"),
  "thanks": say("warm", "Good. That helps me.", "Tốt lắm. Vậy là tôi rõ rồi."),
  "good": say("warm", "Good. Go on like this.", "Tốt. Cứ làm vậy."),
  "again.short": say("calm", "I say it once more.", "Tôi nói lại nha."),

  /* ------------------------------------------------------------ first of all */
  "speaker": say("firm", "Put the phone on speaker and lay it beside {him}. Now both your hands are free.", "Bật loa ngoài rồi để điện thoại kế bên người bệnh. Vậy là hai tay bạn rảnh.", "rcuk-bls"),
  "safe.traffic": say("urgent", "Do not become the next one who is hurt. Let somebody stop the cars first.", "Đừng để mình cũng bị nạn. Nhờ người chặn xe lại trước đã.", "rcuk-questions"),
  "safe.fire": say("urgent", "Get out now, all of you, and close the door behind you. Take nothing with you.", "Ra ngoài ngay, tất cả mọi người, rồi đóng cửa lại. Đừng lấy đồ gì hết."),
  "safe.electricity": say("urgent", "Do not touch {him} yet. First switch off the power at the main switch.", "Khoan đụng vô người bệnh. Cúp cầu dao điện trước đã.", "rcuk-special"),
  "safe.water": say("urgent", "Do not go into the water. Throw something that floats, and move to high ground.", "Đừng xuống nước. Quăng cho họ vật gì nổi được, còn bạn lên chỗ cao.", "rcuk-first-aid"),
  "safe.gas": say("urgent", "Go out into the fresh air at once. Do not touch any switch.", "Ra ngoài chỗ thoáng ngay. Đừng bật tắt công tắc nào hết."),
  "safe.violence": say("urgent", "Go to a safe place first. Can you hear me from there?", "Bạn tránh tới chỗ an toàn trước. Tới đó còn nghe tôi không?"),
  "safe.falling": say("urgent", "Move away from there. Go back only when nothing can fall any more.", "Tránh xa chỗ đó ra. Khi nào không còn gì rơi xuống nữa mới quay lại."),

  /* ------------------------------------------------- the heart has stopped */
  "heart.1": say("firm", "{His} heart may have stopped. You can help {him} now, and I tell you how.", "Có thể tim người bệnh ngưng rồi. Bạn cứu được, tôi sẽ chỉ từng bước.", "rcuk-bls"),
  "heart.2": say("firm", "Lay {him} flat on {his} back and kneel beside {his} chest.", "Để người bệnh nằm ngửa trên mặt phẳng, bạn quỳ sát bên ngực.", "sja-cpr"),
  "heart.3": say("firm", "Put the heel of one hand in the middle of the chest and the other hand on top. Straight arms.", "Đặt gốc bàn tay vô giữa ngực, tay kia chồng lên. Hai tay thẳng.", "rcuk-bls", "sja-cpr"),
  "heart.4": say("urgent", "Push hard, five centimetres deep, almost twice a second. Let the chest come up again each time. Now!", "Ép mạnh, sâu năm phân, mỗi giây gần hai cái. Mỗi lần ép xong để ngực nảy lên lại. Bắt đầu đi!", "rcuk-bls"),
  "heart.count": say("firm", "Count aloud with me. One, two, three, four. One, two, three, four.", "Đếm to cùng tôi. Một, hai, ba, bốn. Một, hai, ba, bốn.", "rcuk-bls"),
  "heart.on": say("firm", "Do not stop. Go on until {he} breathe{s} normally or the crew takes over.", "Đừng ngưng. Ép tới khi người bệnh thở lại bình thường hoặc có người của xe cấp cứu tới thay.", "rcuk-bls"),
  "heart.aed": say("firm", "Is there a defibrillator near you? Send somebody to fetch it, and stay with {him} yourself.", "Gần đó có máy sốc tim không? Nhờ người chạy đi lấy, còn bạn ở lại với người bệnh.", "rcuk-bls", "sja-defibrillator"),
  "heart.swap": say("firm", "Change over when somebody can help, every two minutes at the latest. No pause.", "Có người phụ thì thay phiên, trễ nhất hai phút đổi một lần. Đừng để hở lúc nào.", "msd-cpr", "sja-cpr"),
  "heart.child": say("firm", "For a child one hand is enough, or both. Push down a third of the chest.", "Trẻ em thì một tay là đủ, hoặc hai tay. Ép lún xuống một phần ba ngực.", "rcuk-children"),
  "heart.child.breaths": say("firm", "If you know how, give five breaths first. If not, only push.", "Nếu bạn biết thổi ngạt thì thổi năm hơi trước. Không biết thì chỉ ép tim.", "rcuk-children"),
  "heart.baby": say("firm", "Put both thumbs side by side in the middle of the chest, with your fingers around the body. Push down a third of the chest.", "Đặt hai ngón cái kế nhau vô giữa ngực bé, các ngón kia ôm quanh người. Ấn lún một phần ba ngực.", "rcuk-children"),
  "heart.drowned": say("firm", "If you know how, give five breaths first. If not, only push.", "Nếu bạn biết thổi ngạt thì thổi năm hơi trước. Không biết thì chỉ ép tim.", "rcuk-first-aid"),
  "heart.ribs": say("warm", "You cannot make it worse. A rib heals. Push on.", "Bạn không làm tệ hơn được đâu. Gãy xương sườn thì lành được. Ép tiếp đi.", "sja-hard-moments"),
  "heart.tired": say("firm", "I know it is hard. Who can take over? Until then, do not stop.", "Tôi biết mệt lắm. Có ai thay được không? Chưa có thì đừng ngưng.", "msd-cpr"),
  "heart.cannot": say("firm", "Then call out loudly for somebody who can. I explain it to them.", "Vậy bạn kêu to nhờ người khác làm. Tôi sẽ chỉ cho họ."),
  "heart.stop": say("firm", "Stop pushing and look. {Is} {he} breathing evenly?", "Ngưng ép rồi nhìn thử. Người bệnh thở đều chưa?", "rcuk-bls"),
  "aed.on": say("firm", "Switch the machine on and do what it says. Somebody goes on pushing until the pads are on.", "Bật máy lên rồi làm theo lời máy. Người kia vẫn ép tới khi dán xong miếng dán.", "rcuk-bls"),
  "aed.none": say("firm", "Then your hands are the most important thing. Push on.", "Vậy đôi tay của bạn là quan trọng nhất. Ép tiếp đi.", "rcuk-bls"),

  /* --------------------------------------------------- unconscious, breathes */
  "side.1": say("firm", "{He} breathe{s}, that is good. Roll {him} onto {his} side and tilt the head back a little.", "Còn thở là tốt. Cho nằm nghiêng qua một bên, đầu hơi ngửa ra sau.", "sja-recovery", "rcuk-first-aid"),
  "side.2": say("firm", "Watch {his} chest all the time. If the breathing changes, tell me at once.", "Nhìn ngực người bệnh liên tục. Thở khác đi là báo tôi liền.", "sja-recovery"),
  "side.fell": say("firm", "Leave {him} as {he} lie{s} and hold the head still with both hands. Watch the breathing.", "Để yên như vậy, hai tay giữ đầu cho khỏi nhúc nhích. Canh chừng nhịp thở.", "rcuk-first-aid"),
  "side.vomit": say("urgent", "Turn {him} onto {his} side now, so that it can run out of the mouth.", "Lật nằm nghiêng ngay cho chất ói chảy ra ngoài.", "sja-recovery"),
  "side.awake": say("warm", "That is good news. Let {him} rest and do not let {him} stand up. Stay with {him}.", "Vậy là mừng rồi. Để người bệnh nằm nghỉ, đừng cho đứng dậy. Bạn ở bên cạnh nha."),

  /* ---------------------------------------------------------------- choking */
  "choke.cough": say("firm", "If {he} can cough, let {him} cough. Do not hit {him} yet.", "Còn ho được thì cứ để ho. Khoan vỗ lưng.", "rcuk-first-aid", "brc-choking"),
  "choke.back": say("urgent", "Bend {him} forward. Hit {him} hard between the shoulder blades with the heel of your hand, up to five times.", "Cho cúi người tới trước. Dùng gốc bàn tay vỗ mạnh giữa hai bả vai, tối đa năm cái.", "rcuk-first-aid", "brc-choking"),
  "choke.pull": say("urgent", "Nothing? Stand behind {him}, fist above the belly button, and pull sharply inwards and upwards, up to five times.", "Chưa ra hả? Đứng sau lưng, để nắm tay phía trên rốn, giật mạnh vô trong và lên trên, tối đa năm cái.", "rcuk-first-aid", "sja-choking"),
  "choke.on": say("firm", "Five blows, five pulls, in turn, until it comes out. If {he} pass{es} out, tell me at once.", "Năm cái vỗ, năm cái giật, luân phiên tới khi văng ra. Nếu ngất đi thì báo tôi liền.", "rcuk-first-aid"),
  "choke.baby": say("urgent", "Lay the baby face down on your forearm, the head low. Give up to five blows between the shoulder blades.", "Để bé nằm sấp trên cẳng tay, đầu thấp. Vỗ giữa hai bả vai, tối đa năm cái.", "rcuk-children"),
  "choke.baby.chest": say("urgent", "Turn the baby over. Push sharply in the middle of the chest with both thumbs, up to five times.", "Lật bé ngửa lên. Dùng hai ngón cái ấn mạnh giữa ngực, tối đa năm cái.", "rcuk-children"),
  "choke.out": say("relieved", "Very good. A doctor still has to look at {him}, so the ambulance comes.", "Tốt lắm. Vẫn phải cho bác sĩ coi lại, nên xe vẫn tới.", "rcuk-first-aid"),

  /* --------------------------------------------------------------- bleeding */
  "blood.press": say("urgent", "Press on the wound with both hands and a clean cloth, as hard as you can. Do not lift it to look.", "Lấy vải sạch đè lên vết thương bằng hai tay, đè hết sức. Đừng nhấc ra coi.", "rcuk-first-aid", "acs-bleeding"),
  "blood.lie": say("firm", "Lay {him} down and keep {him} warm. Go on pressing.", "Cho nằm xuống và giữ ấm. Vẫn đè tiếp nha.", "sja-bleeding"),
  "blood.through": say("urgent", "Press harder, right on the spot where it comes from. If you have a tourniquet, put it on above the wound.", "Đè mạnh hơn, ngay chỗ máu ra. Nếu có dây ga rô thì cột phía trên vết thương.", "rcuk-first-aid", "acs-bleeding"),
  "blood.thing": say("firm", "If something is stuck in the wound, leave it there and press beside it.", "Nếu có vật gì cắm trong vết thương thì để yên, đè hai bên thôi.", "sja-bleeding"),
  "blood.small": say("calm", "Put a clean cloth on it and hold it firmly.", "Lấy vải sạch đặt lên rồi giữ chặt.", "sja-bleeding"),

  /* ---------------------------------------------------- the other problems */
  "stroke.1": say("firm", "It may be a stroke. Ask {him} to smile and to lift both arms. What do you see?", "Có thể là đột quỵ. Kêu người bệnh cười và giơ hai tay lên. Bạn thấy sao?", "skds-stroke"),
  "stroke.2": say("firm", "Let {him} lie down comfortably. Give {him} nothing to eat, to drink or to swallow.", "Cho nằm thoải mái. Đừng cho ăn, uống hay nuốt thuốc gì hết.", "skds-stroke"),
  "fit.1": say("firm", "Do not hold {him} down and put nothing into the mouth. Move hard things away and look at the clock.", "Đừng đè giữ, đừng nhét gì vô miệng. Dẹp đồ cứng ra xa rồi coi đồng hồ.", "skds-seizure", "who-first-aid"),
  "fit.2": say("firm", "Tell me as soon as the shaking stops. Then we look at the breathing.", "Hết giật thì báo tôi liền. Lúc đó mình coi nhịp thở.", "skds-seizure", "rcuk-bls"),
  "burn.1": say("firm", "Hold the burn under cool running water, for twenty minutes. No ice, no toothpaste, no cream.", "Xả nước mát lên chỗ phỏng, đủ hai mươi phút. Đừng dùng nước đá, kem đánh răng hay thoa gì hết.", "icrc-first-aid"),
  "burn.2": say("calm", "Take off rings and clothes near it. Leave what sticks to the skin.", "Tháo nhẫn và quần áo gần đó ra. Cái gì dính vô da thì để yên.", "icrc-first-aid"),
  "chest.1": say("firm", "Let {him} sit down, lean back and not walk one step more.", "Cho ngồi dựa xuống, đừng đi thêm bước nào nữa.", "rcuk-first-aid"),
  "chest.2": say("calm", "If you have aspirin and {he} {is} not allergic to it, let {him} chew one tablet of three hundred milligrams.", "Nếu có aspirin và người bệnh không bị dị ứng thì cho nhai một viên ba trăm miligam.", "rcuk-first-aid"),
  "air.1": say("firm", "Let {him} sit upright and lean forward a little. Open tight clothes.", "Cho ngồi thẳng, hơi chồm tới trước. Nới quần áo chật ra."),
  "air.2": say("calm", "If {he} {has} an inhaler of {his} own, help {him} to use it now.", "Nếu người bệnh có thuốc xịt của mình thì giúp họ xịt ngay."),
  "allergy.1": say("urgent", "{Does} {he} have an adrenaline pen? Push it into the outer side of the thigh, through the clothes.", "Người bệnh có bút tiêm adrenaline không? Đâm vô mặt ngoài đùi, xuyên qua quần cũng được.", "rcuk-first-aid"),
  "allergy.2": say("firm", "Let {him} lie down. If breathing is hard, {he} may sit with {his} legs stretched out.", "Cho nằm xuống. Nếu khó thở thì cho ngồi, duỗi hai chân ra.", "rcuk-first-aid"),
  "crash.1": say("firm", "Do not move {him}. Tell {him} to keep the head still.", "Đừng di chuyển người bị nạn. Dặn họ giữ yên đầu.", "rcuk-first-aid"),
  "injury.1": say("calm", "Leave it in the position it is in, and do not pull on it.", "Để yên như vậy, đừng nắn hay kéo gì hết.", "icrc-first-aid"),
  "poison.1": say("firm", "Do not make {him} vomit. Keep the packet or the bottle for the crew.", "Đừng móc họng cho ói. Giữ lại vỏ thuốc hay chai để đưa cho người của xe cấp cứu.", "who-first-aid"),
  "sugar.1": say("calm", "If {he} can swallow well, give {him} something sweet to drink. If not, nothing at all.", "Nếu nuốt được thì cho uống nước ngọt hay nước đường. Không nuốt được thì đừng cho gì hết.", "rcuk-first-aid"),
  "heat.1": say("firm", "Bring {him} into the shade, take off what you can, and cool {him} with water and a fan.", "Đưa vô chỗ mát, cởi bớt đồ, lấy nước với quạt làm mát ngay.", "rcuk-first-aid"),
  "shock.1": say("calm", "Is the power off? Then you can touch {him}.", "Cúp điện chưa? Cúp rồi thì mới được đụng vô.", "rcuk-special"),
  "rest.1": say("calm", "Let {him} lie or sit as it is comfortable. Give {him} nothing to eat or to drink.", "Cho nằm hay ngồi sao cho dễ chịu. Đừng cho ăn uống gì.", "sja-questions"),

  /* ------------------------------------------------------------- the people */
  "people.door": say("calm", "Send somebody down to the street to wave to the ambulance.", "Nhờ người ra đầu đường đón xe cấp cứu.", "nguyen-tri-phuong-115"),
  "people.doctor": say("firm", "Good. Let the doctor come to {him} and leave the phone on speaker.", "Tốt. Mời bác sĩ tới chỗ người bệnh, cứ bật loa ngoài.", "rcuk-first-aid"),
  "people.helper": say("firm", "Good. One of you stays with {him}, the other one does what I say.", "Tốt. Một người ở bên người bệnh, người kia làm theo lời tôi."),
  "change.stopped": say("urgent", "Then we begin now.", "Vậy mình làm ngay."),
  "change.worse": say("firm", "Tell me exactly. {Is} {he} still awake, and {does} {he} breathe?", "Nói rõ cho tôi. Người bệnh còn tỉnh không, còn thở không?", "rcuk-bls"),
  "change.fit-over": say("firm", "Now look at {his} chest. {Does} {he} breathe evenly?", "Giờ nhìn ngực đi. Người bệnh thở đều không?", "rcuk-bls"),

  /* ---------------------------------------------------------------- the end */
  "end.wait": say("calm", "You have told me what I need. Stay with {him}, and tell me at once if anything changes.", "Tôi có đủ thông tin rồi. Bạn ở bên người bệnh, có gì thay đổi là báo tôi liền.", "nhs-call"),
  "end.near": say("calm", "They are almost there. I stay with you.", "Xe gần tới rồi. Tôi vẫn ở đây."),
  "end.crew": say("relieved", "Good, now they take over. Tell them what you have told me. You can hang up.", "Tốt rồi, giờ có họ lo. Bạn kể lại cho họ những gì đã nói với tôi. Bạn cúp máy được rồi."),
} as const satisfies Record<string, Line>;
