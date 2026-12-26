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
  "place.street": say("calm", "And which street is it? Look for a plate or a sign.", "Còn đường nào? Bạn coi bảng tên đường hay bảng hiệu.", "nhs-call"),
  "place.lost": say("urgent", "The crew has reached this address and does not find you. Look at the signs once more: which street is it?", "Xe tới địa chỉ đó rồi mà không thấy bạn. Bạn nhìn kỹ bảng hiệu lại đi: đường nào vậy?", "nhs-call"),
  "place.home": say("calm", "At home, good. Which street and which number?", "Ở nhà, được rồi. Đường nào, số nhà mấy?"),
  "place.around": say("calm", "Look around you. A shop sign, a house number, a crossing: read to me what you see.", "Bạn nhìn quanh đi. Bảng hiệu, số nhà, ngã tư: thấy gì thì đọc cho tôi.", "nhs-call"),
  "place.ask-somebody": say("calm", "Ask somebody beside you for the address, or open the map on your phone. I stay here.", "Bạn hỏi người bên cạnh địa chỉ, hoặc mở bản đồ trên điện thoại. Tôi vẫn giữ máy."),
  "place.first": say("firm", "I will tell you what to do in a moment. First the place, so that the ambulance can start.", "Tôi sẽ chỉ bạn làm ngay. Nhưng trước hết cho tôi địa chỉ để xe chạy.", "nhs-call", "center-115"),
  "place.read": say("calm", "This is the address I have.", "Đây là địa chỉ tôi ghi được."),
  "place.right": say("calm", "Is it right?", "Đúng chưa bạn?"),
  "place.sent": say("firm", "The ambulance is on its way.", "Xe cấp cứu đang tới."),
  "place.wrong": say("calm", "Then once more, slowly. Where are you?", "Vậy nói lại chậm giùm tôi. Bạn đang ở đâu?"),
  "place.two": say("calm", "Now I have two places. At which one are you?", "Giờ tôi có tới hai địa chỉ. Bạn đang ở chỗ nào?"),

  /* ---------------------------------------------------------- the questions */
  "ask.happened": say("calm", "What has happened?", "Chuyện gì xảy ra vậy?"),
  "ask.happened.again": say("calm", "Tell me what you see. What happened to {him}?", "Kể cho tôi những gì bạn thấy. Người bệnh bị sao?"),
  /** After a fire, gas or a crash, when everybody has got away and nobody was named yet. */
  "ask.hurt": say("calm", "Is anybody hurt or unwell? Who is it, and what do you see?", "Có ai bị thương hay thấy khó chịu trong người không? Ai vậy, bạn thấy sao?"),
  "ask.awake": say("calm", "{Is} {he} awake? {Does} {he} answer you?", "Người bệnh còn tỉnh không? Gọi có trả lời không?", "erc-everyone", "rcuk-bls"),
  "ask.awake.again": say("firm", "Shake {his} shoulders and ask loudly: can you hear me? What {does} {he} do?", "Lay hai vai người bệnh rồi hỏi to: có nghe không? Người bệnh phản ứng sao?", "sja-cpr"),
  /** A baby is never shaken. */
  "ask.awake.baby": say("firm", "Call the baby by its name and tap the sole of its foot. Do not shake it. What does it do?", "Gọi tên bé và búng nhẹ vào lòng bàn chân. Đừng lắc bé. Bé phản ứng sao?", "sja-baby-check", "rcuk-children", "skds-parents"),
  /** For a child, and for everybody after a fall or a crash. */
  "ask.awake.child": say("firm", "Touch {his} arm and call {him} loudly. Do not shake {him}. What {does} {he} do?", "Chạm nhẹ vào tay và gọi thật to. Đừng lay. Người đó phản ứng sao?", "rcuk-children", "sja-spine"),
  "ask.breathing": say("calm", "{Is} {he} breathing normally?", "Người bệnh thở có bình thường không?", "erc-everyone", "rcuk-bls"),
  "ask.breathing.how": say("firm", "How {does} {he} breathe? Evenly, or only a gasp now and then?", "Thở ra sao? Thở đều, hay lâu lâu mới há miệng hớp một hơi?", "rcuk-bls", "erc-everyone"),
  "ask.breathing.look": say("firm", "Look at {his} chest for ten seconds. Does it rise and fall?", "Nhìn ngực người bệnh trong mười giây. Ngực có lên xuống không?", "sja-cpr"),
  "ask.people": say("calm", "How many people are hurt?", "Có mấy người bị?", "center-115", "nguyen-tri-phuong-115"),
  "ask.age": say("calm", "How old {is} {he}? A guess is enough.", "Người bệnh bao nhiêu tuổi? Áng chừng cũng được.", "center-115"),
  "ask.bleeding": say("calm", "{Is} {he} bleeding anywhere?", "Có chảy máu ở đâu không?", "who-first-aid", "sja-questions"),
  "ask.bleeding.much": say("calm", "How much blood is it? Does it spurt or run without stopping?", "Máu ra nhiều không? Có phun ra hay chảy hoài không ngưng?", "acs-bleeding", "sja-life-bleeding"),
  "ask.danger": say("calm", "Is anything dangerous near you? Traffic, fire, electricity, water?", "Quanh bạn có gì nguy hiểm không? Xe cộ, lửa, điện, nước?", "skds-seizure", "erc-everyone", "nguyen-tri-phuong-115"),
  /** Before the first blow. A weak cough is a no: then the blows begin. */
  "ask.cough": say("firm", "Can {he} speak, or cough loudly?", "Người bệnh còn nói được, hay còn ho to được không?", "msd-choking", "rcuk-first-aid"),
  "ask.cough.baby": say("firm", "Can the baby cry, or cough loudly?", "Bé còn khóc to, hay còn ho to được không?", "sja-baby-choking", "rcuk-children"),
  /** After safe.electricity. No hand on the patient before the answer is yes. */
  "ask.power": say("firm", "Is the power switched off now? Do not touch {him} before it is.", "Cúp cầu dao điện chưa? Chưa cúp thì khoan đụng vô người bệnh.", "sja-electric"),
  /** After any other safe line. No instruction for the hands before the answer is yes. */
  "ask.safe": say("firm", "Are you in a safe place now, and the person who is hurt too?", "Bạn với người bị nạn đã ra chỗ an toàn hết chưa?", "sja-duties", "erc-everyone"),
  "ask.phone": say("calm", "Which number can I call if we are cut off?", "Nếu bị ngắt máy thì tôi gọi lại số nào?", "nhs-call", "center-115"),
  "phone.dying": say("firm", "Then listen to me first. If your phone goes out, call again from another one. The ambulance is coming all the same.", "Vậy nghe tôi nói trước đã. Máy tắt thì mượn máy khác gọi lại. Xe cấp cứu vẫn đang tới."),
  "ask.phone.again": say("calm", "The number was not complete. Tell me the digits once more, slowly.", "Số chưa đủ. Bạn đọc lại từng số, chậm thôi."),
  "ask.last-well": say("calm", "When did it begin? When was {he} still well?", "Bắt đầu từ lúc nào? Lần cuối thấy người bệnh còn bình thường là mấy giờ?", "skds-stroke"),
  "ask.illness": say("calm", "{Does} {he} have an illness, or take any medicine?", "Người bệnh có bệnh gì, hay đang uống thuốc gì không?", "sja-questions"),
  "ask.changed": say("calm", "How {is} {he} now? Has anything changed?", "Giờ người bệnh ra sao? Có gì thay đổi không?", "nhs-call"),

  /* ------------------------------------------- the caller is the ill person */
  "self.door": say("calm", "If you can, unlock the door, then sit down again. Put the phone on speaker.", "Nếu được thì bạn mở khóa cửa rồi ngồi xuống lại. Bật loa ngoài lên.", "singhealth-alone", "rcuk-first-aid"),
  "self.alone": say("warm", "Are you alone? Is there anybody you can call out to?", "Bạn có một mình không? Có ai gần đó để gọi không?"),
  "self.happened": say("calm", "Tell me what has happened to you.", "Bạn kể tôi nghe bạn bị sao."),
  "self.bleeding": say("calm", "Are you bleeding anywhere?", "Bạn có chảy máu ở đâu không?", "who-first-aid", "sja-questions"),
  "self.wait": say("calm", "You have told me what I need. Stay where you are and keep talking to me. If anything changes, tell me at once.", "Tôi có đủ thông tin rồi. Bạn ở yên đó và cứ nói chuyện với tôi. Có gì thay đổi thì báo tôi liền.", "nhs-call"),
  "self.changed": say("calm", "How are you now? Has anything changed?", "Giờ bạn thấy sao rồi? Có gì thay đổi không?", "nhs-call"),
  "self.illness": say("calm", "Do you have an illness, or take any medicine?", "Bạn có bệnh gì, hay đang uống thuốc gì không?", "sja-questions"),
  "self.stay": say("warm", "I am glad that you called me. You do not have to talk about everything now. Stay on the line with me, help is on its way.", "Bạn gọi cho tôi là tốt rồi. Giờ chưa cần kể hết đâu. Bạn cứ ở lại nói chuyện với tôi, sắp có người tới rồi."),
  "self.age": say("calm", "How old are you?", "Bạn bao nhiêu tuổi?"),
  /** After a fall, a crash or with a broken bone. */
  "self.still": say("firm", "Stay just as you are and do not try to get up. Keep your head still.", "Bạn cứ giữ nguyên như vậy, đừng ráng ngồi dậy. Giữ yên đầu, đừng quay qua quay lại.", "sja-spine", "anzcor-spine", "sja-fractures"),
  "self.blood": say("urgent", "Press on the wound yourself with a clean cloth, as hard as you can. Do not let go.", "Bạn lấy vải sạch tự đè lên vết thương, đè hết sức. Đừng buông tay.", "ifrc-first-aid", "icrc-first-aid", "sja-bleeding"),
  /** Nobody knows whether the caller is pregnant, so both ways are named. */
  "self.blood.lie": say("firm", "Lie down, on your left side if you are pregnant, and keep warm. Go on pressing.", "Bạn nằm xuống, có bầu thì nằm nghiêng bên trái, đắp cho ấm. Vẫn đè tiếp nha.", "sja-bleeding", "who-first-aid"),
  "self.sit": say("firm", "Sit down on the floor and lean back against something. Do not walk about any more.", "Bạn ngồi xuống sàn, dựa lưng vô tường hay vô giường. Đừng đi lại nữa.", "nhs-heart-attack", "singhealth-alone", "ifrc-first-aid"),
  "self.aspirin": say("calm", "If you have aspirin, and you are an adult, not pregnant and not allergic to it, chew three hundred milligrams slowly.", "Nếu có aspirin, mà bạn là người lớn, không có bầu và không bị dị ứng, thì nhai chậm ba trăm miligam.", "nhs-heart-attack", "rcuk-first-aid", "sja-heart-attack", "nhs-aspirin-pregnancy"),
  "self.air": say("firm", "Sit up straight. If you have an inhaler of your own, use it now.", "Bạn ngồi thẳng lưng lên. Có thuốc xịt của mình thì xịt ngay đi.", "nhs-asthma", "rcuk-first-aid"),
  "self.allergy": say("urgent", "Do you have an adrenaline pen? Press it into the outer side of your thigh now, as it says on the pen.", "Bạn có bút tiêm adrenaline không? Tiêm ngay vô mặt ngoài đùi, làm đúng như hướng dẫn trên bút.", "nhs-allergy", "sja-allergy", "rcuk-first-aid"),
  "self.allergy.lie": say("firm", "Lie down, on your left side if you are pregnant, and do not get up again. If breathing is hard, sit with your legs stretched out.", "Bạn nằm xuống, có bầu thì nằm nghiêng bên trái, đừng đứng dậy nữa. Khó thở thì ngồi, duỗi hai chân ra.", "nhs-allergy", "ascia-allergy"),
  "self.allergy.again": say("firm", "If it is no better five minutes after the first pen, use a second one, best in the other thigh. Do not get up.", "Tiêm được năm phút mà không đỡ thì tiêm thêm cây thứ hai, tốt nhất là vô đùi bên kia. Đừng đứng dậy.", "nhs-allergy", "rcuk-first-aid", "sja-allergy"),
  "self.poison": say("firm", "Do not make yourself vomit, and do not eat or drink anything. Keep the packet or the bottle beside you for the crew.", "Đừng móc họng cho ói, cũng đừng ăn uống gì nữa. Để vỏ thuốc hay chai ngay bên cạnh cho người của xe cấp cứu coi.", "sja-poisoning", "anzcor-poisoning"),
  "self.sugar": say("calm", "Sit down and drink something sweet now, juice or sugar water. If you cannot swallow well, put nothing into your mouth.", "Bạn ngồi xuống, uống liền nước trái cây hay nước đường. Nuốt không được thì đừng bỏ gì vô miệng.", "nhs-low-sugar", "sja-low-sugar", "rcuk-first-aid", "nice-pregnancy-diabetes"),
  /** Good for somebody who is hurt too: nobody has to get up for it. */
  "self.warm": say("firm", "Cover yourself with whatever is dry, your head too. If you can, put something between you and the ground.", "Lấy cái gì khô đắp lên người, trùm luôn đầu cho ấm. Nếu được thì lót gì đó ở dưới, đừng nằm sát đất.", "nhs-hypothermia", "sja-hypothermia", "ifrc-first-aid"),
  "self.birth": say("firm", "Take the position that is most comfortable for you, and put clean cloths under you. When the baby comes, hold it and do not pull.", "Bạn nằm hay ngồi sao cho dễ chịu nhất, lót khăn sạch ở dưới. Em bé ra thì đỡ bé, đừng kéo.", "ifrc-first-aid"),
  /** In place of may.drink and may.drive. */
  "self.drink": say("firm", "No, do not eat or drink anything for now, and take no pills unless I tell you.", "Khoan ăn uống gì hết, cũng đừng uống thuốc, trừ khi tôi dặn.", "nhs-broken-leg", "singhealth-alone", "sja-stroke", "anzcor-bleeding"),
  "self.drive": say("firm", "Do not drive to the hospital yourself. The ambulance comes to you.", "Bạn đừng tự chạy xe tới bệnh viện. Xe cấp cứu sẽ tới chỗ bạn.", "nhs-heart-attack", "nhs-asthma", "singhealth-alone"),

  /* ---------------------------------------------- when things do not fit */
  "clear.gasps": say("firm", "Gasping now and then is not breathing. We act as if {his} heart has stopped.", "Lâu lâu mới hớp một hơi thì không phải là thở. Mình coi như tim người bệnh ngưng rồi.", "rcuk-bls", "erc-everyone"),
  "clear.breathing": say("firm", "First you told me one thing about the breathing, and now another. Look at {his} chest. Does it rise and fall evenly?", "Lúc nãy bạn nói khác, giờ bạn nói khác. Nhìn ngực người bệnh đi. Ngực có lên xuống đều không?", "sja-cpr"),
  "clear.awake": say("firm", "I am not sure that I understand. {Does} {he} answer when you speak to {him}, yes or no?", "Tôi chưa rõ. Bạn gọi thì người bệnh có trả lời không, có hay không?"),
  "clear.talks": say("firm", "Whoever talks to you also breathes. Is it hard for {him} to get air?", "Còn nói được là còn thở. Người bệnh có khó thở không?", "sja-choking", "msd-choking"),
  "clear.unsure": say("firm", "If you are not sure, we begin to push. It is safer than to wait.", "Không chắc thì mình ép tim luôn. Vậy an toàn hơn là chờ.", "rcuk-bls", "msd-cpr"),

  /* ------------------------------------------------- fear, and small words */
  "calm.1": say("warm", "I am here and I will help you. One breath. Now tell me where you are.", "Tôi đây, tôi sẽ giúp bạn. Hít vô một hơi. Giờ nói tôi nghe bạn đang ở đâu."),
  "calm.2": say("warm", "Listen to my voice. Only one thing now: the name of the street.", "Bạn nghe tôi nói nè. Chỉ một chuyện thôi: tên đường là gì?"),
  "calm.3": say("warm", "I hear that you are frightened. You are doing the right thing. Stay with me.", "Tôi biết bạn đang sợ. Bạn gọi vậy là đúng rồi. Cứ nói chuyện với tôi."),
  "calm.hands": say("warm", "You are not alone with this. We do it together.", "Bạn không phải làm một mình đâu. Tôi làm cùng bạn."),
  "why.questions": say("calm", "The ambulance is already driving. My questions do not slow it down.", "Xe đã chạy rồi. Tôi hỏi không làm xe chậm lại đâu.", "center-115", "erc-everyone"),
  "why.place": say("firm", "It starts as soon as I know where you are.", "Tôi biết bạn ở đâu là xe chạy liền.", "center-115"),
  "wait.for-you": say("calm", "I am waiting. Do not hang up.", "Tôi chờ. Bạn đừng cúp máy.", "nguyen-tri-phuong-115", "skds-street"),
  "still.there": say("calm", "Are you still there? Tell me what you see.", "Bạn còn đó không? Nói tôi nghe bạn thấy gì."),
  "still.there.2": say("firm", "I cannot hear you. If you cannot speak, make any sound you can.", "Tôi không nghe bạn. Nếu không nói được thì bạn làm ra tiếng gì cũng được."),
  "stay": say("firm", "Stay on the line, please. I tell you when you can hang up.", "Bạn đừng cúp máy. Khi nào cúp được thì tôi sẽ nói.", "nguyen-tri-phuong-115", "skds-street", "nhs-call"),
  "thanks": say("warm", "Good. That helps me.", "Tốt lắm. Vậy là tôi rõ rồi."),
  "good": say("warm", "Good. Go on like this.", "Tốt. Cứ làm vậy."),
  "again.short": say("calm", "I say it once more.", "Tôi nói lại nha."),

  /* ------------------------------------------------------------ first of all */
  "speaker": say("firm", "Put the phone on speaker and lay it beside {him}. Now both your hands are free.", "Bật loa ngoài rồi để điện thoại kế bên người bệnh. Vậy là hai tay bạn rảnh.", "rcuk-bls"),
  "safe.traffic": say("urgent", "Do not become the next one who is hurt. Let somebody stop the cars first.", "Đừng để mình cũng bị nạn. Nhờ người chặn xe lại trước đã.", "sja-traffic"),
  "safe.fire": say("urgent", "Get out now, all of you, and close the door behind you.", "Ra ngoài ngay, tất cả mọi người, rồi đóng cửa lại.", "usfa-escape"),
  "safe.electricity": say("urgent", "Do not touch {him} yet. First switch off the power at the main switch.", "Khoan đụng vô người bệnh. Cúp cầu dao điện trước đã.", "sja-electric"),
  "safe.water": say("urgent", "Do not go into the water. Stay on land and throw something that floats.", "Đừng xuống nước. Đứng trên bờ rồi quăng cho họ vật gì nổi được.", "rcuk-first-aid", "erc-everyone"),
  "safe.gas": say("urgent", "Go out into the fresh air at once, all of you.", "Tất cả ra ngoài chỗ thoáng ngay.", "sja-fumes"),
  /** When ask.safe gets a no after fire, smoke or gas: the caller may be inside himself, or somebody else is. */
  "safe.stay": say("urgent", "If you are still inside, get out now. Once you are outside, do not go back in. Tell the firefighters who is still inside, and where.", "Nếu bạn còn ở trong thì ra ngoài ngay. Ra rồi thì đừng quay vô nữa. Báo cho lính cứu hỏa biết còn ai kẹt bên trong và kẹt ở chỗ nào.", "usfa-escape", "sja-fumes"),
  "safe.violence": say("urgent", "Go to a safe place first. Can you hear me from there?", "Bạn tránh tới chỗ an toàn trước. Tới đó còn nghe tôi không?", "sja-duties"),
  "safe.falling": say("urgent", "Move away from there. Go back only when nothing can fall any more.", "Tránh xa chỗ đó ra. Khi nào không còn gì rơi xuống nữa mới quay lại.", "sja-duties", "nguyen-tri-phuong-115"),

  /* ------------------------------------------------- the heart has stopped */
  "heart.1": say("firm", "{His} heart may have stopped. You can help {him} now, and I tell you how.", "Có thể tim người bệnh ngưng rồi. Bạn giúp được, tôi sẽ chỉ từng bước.", "rcuk-bls"),
  "heart.2": say("firm", "Lay {him} flat on {his} back and kneel beside {his} chest.", "Để người bệnh nằm ngửa trên mặt phẳng, bạn quỳ sát bên ngực.", "sja-cpr", "erc-everyone", "skds-cardiac-arrest", "sja-child-cpr"),
  "heart.3": say("firm", "One hand goes on the middle of the chest, its heel on the bone. The other hand on top, and your arms straight.", "Đặt gót bàn tay vô giữa ngực, tay kia chồng lên. Hai tay thẳng.", "rcuk-bls", "sja-cpr"),
  "heart.4": say("urgent", "Push hard, five centimetres deep, almost twice a second. Let the chest come up again each time. Now!", "Ép mạnh, sâu năm phân, mỗi giây gần hai cái. Mỗi lần ép xong để ngực nảy lên lại. Bắt đầu đi!", "rcuk-bls", "sja-child-cpr"),
  /** After heart.4. From about the middle of a pregnancy the belly presses on the big vessels. */
  "heart.pregnant": say("firm", "If one more person is free, let them move {his} belly with both hands to {his} left side. You go on pushing on the chest.", "Nếu còn dư một người thì nhờ họ dùng hai tay đẩy bụng bầu qua bên trái của người bệnh. Còn bạn vẫn ép tim tiếp.", "rcuk-special", "rcuk-questions"),
  /** Before heart.2, for somebody who sits in a wheelchair or another chair. */
  "heart.chair": say("urgent", "{He} {has} to lie on the floor for this. Put the brakes on, call others to help, hold the head and bring {him} down carefully.", "Muốn ép tim thì phải để nằm dưới sàn. Khóa bánh xe lại, kêu người phụ, đỡ đầu rồi cẩn thận đưa người bệnh xuống.", "rcuk-handling"),
  "heart.count": say("firm", "Count aloud with me. One, two, three, four. One, two, three, four.", "Đếm to cùng tôi. Một, hai, ba, bốn. Một, hai, ba, bốn.", "skds-street"),
  "heart.on": say("firm", "Do not stop. Go on until {he} breathe{s} normally or the crew takes over.", "Đừng ngưng. Ép tới khi người bệnh thở lại bình thường hoặc có người của xe cấp cứu tới thay.", "rcuk-first-aid", "sja-cpr", "sja-baby-cpr", "sja-child-cpr"),
  "heart.aed": say("firm", "Is there a defibrillator near you? Send somebody to fetch it, and stay with {him} yourself.", "Gần đó có máy sốc tim không? Nhờ người chạy đi lấy, còn bạn ở lại với người bệnh.", "rcuk-bls", "sja-defibrillator"),
  "heart.swap": say("firm", "Change over when somebody can help, every two minutes at the latest. No pause.", "Có người phụ thì thay phiên, trễ nhất hai phút đổi một lần. Đừng để hở lúc nào.", "msd-cpr", "sja-cpr", "skds-cardiac-arrest", "rcuk-children"),
  "heart.child": say("firm", "For a child push with one hand, or with both if one is not enough. Push down a third of the chest.", "Trẻ em thì ép bằng một tay, không đủ sâu thì hai tay. Ép lún xuống một phần ba ngực.", "rcuk-children", "erc-everyone"),
  "heart.child.breaths": say("firm", "If you can do it, give five breaths first. Blow until the chest rises. If you cannot, only push.", "Nếu làm được thì thổi ngạt năm hơi trước, thổi tới khi thấy ngực nhô lên. Không được thì chỉ ép tim.", "rcuk-children", "sja-child-cpr"),
  /** The caller says that the breaths are done. For a baby and for a child. */
  "heart.breaths.done": say("firm", "Good. Now push, fast, thirty times. Then two breaths, and push again.", "Tốt. Giờ ép nhanh ba mươi cái. Rồi thổi hai hơi và ép tiếp.", "rcuk-children", "sja-child-cpr", "sja-baby-cpr"),
  /** The first step for a baby, in place of heart.2. */
  "heart.baby.lay": say("firm", "Lay the baby on its back on something firm, a table or the floor. The face looks straight up.", "Đặt bé nằm ngửa trên chỗ phẳng và cứng, như mặt bàn hay sàn nhà. Mặt bé hướng thẳng lên trần.", "sja-baby-cpr", "rcuk-children"),
  "heart.baby": say("firm", "Put both thumbs side by side in the middle of the chest, with your fingers around the body. Push down a third of the chest, almost twice a second.", "Đặt hai ngón cái kế nhau vô giữa ngực bé, các ngón kia ôm quanh người. Ấn lún một phần ba ngực, mỗi giây gần hai cái.", "rcuk-children", "sja-baby-cpr"),
  "heart.drowned": say("firm", "If you can do it, give five breaths first. Blow until the chest rises. If you cannot, only push.", "Nếu làm được thì thổi ngạt năm hơi trước, thổi tới khi thấy ngực nhô lên. Không được thì chỉ ép tim.", "rcuk-first-aid", "erc-everyone"),
  "heart.ribs": say("warm", "To do nothing would be worse. A rib heals. Push on.", "Không làm gì mới là tệ nhất. Gãy xương sườn thì lành được. Ép tiếp đi.", "brc-not-breathing", "rcuk-bls", "brc-child-not-breathing"),
  "heart.ribs.child": say("warm", "The ribs of a small child are flexible and seldom break. To do nothing would be worse. Push on.", "Xương sườn trẻ nhỏ mềm nên ít khi gãy. Không làm gì mới là tệ nhất. Ép tiếp đi.", "brc-baby-not-breathing", "brc-child-not-breathing"),
  "heart.no-change": say("warm", "You may see nothing change, and still it helps: every push moves the blood. Do not stop.", "Có thể bạn không thấy gì thay đổi, nhưng vẫn có ích: mỗi lần ép là máu được đẩy đi. Đừng ngưng.", "rcuk-questions", "msd-cpr"),
  "heart.tired": say("firm", "I know it is hard. Who can take over? Until then, do not stop.", "Tôi biết mệt lắm. Có ai thay được không? Chưa có thì đừng ngưng.", "sja-cpr", "rcuk-bls"),
  "heart.cannot": say("firm", "Then call out loudly for somebody who can. I explain it to them.", "Vậy bạn kêu to nhờ người khác làm. Tôi sẽ chỉ cho họ.", "rcuk-bls"),
  /** Vomit, or water that comes up, while somebody pushes. The same for every age. In place of side.vomit, which stays on the side. */
  "heart.vomit": say("urgent", "Turn {him} onto {his} side, let it run out and wipe the mouth. Then at once onto the back again, and go on pushing.", "Lật nằm nghiêng cho chảy ra, lau sạch miệng. Rồi lật ngửa lại liền và ép tiếp.", "anzcor-drowning", "anzcor-airway"),
  /** Only froth: it comes again and again, and whoever wipes it stops pushing for nothing. */
  "heart.foam": say("firm", "Leave the foam, it will come again. Do not stop for it, go on pushing.", "Bọt thì cứ để, lau rồi cũng ra lại. Đừng ngưng, cứ ép tiếp.", "anzcor-drowning"),
  /** Somebody wants to get the water out of a drowned person first. Before the pushing and in the middle of it; the next sentence is about the breaths or the pushing. */
  "water.out": say("urgent", "No. Do not press on the belly, and do not carry {him} upside down. That only costs time: lay {him} flat on {his} back.", "Đừng. Đừng ép bụng, đừng dốc ngược hay vác lên vai chạy. Vậy chỉ mất thời gian, đặt nằm ngửa xuống liền.", "anzcor-drowning", "vnexpress-drowning", "korea-children"),
  "heart.stop": say("firm", "Stop pushing and look. {Is} {he} breathing evenly?", "Ngưng ép rồi nhìn thử. Người bệnh thở đều chưa?", "rcuk-first-aid"),
  "aed.on": say("firm", "Switch the machine on and do what it says. Somebody goes on pushing until the pads are on.", "Bật máy lên rồi làm theo lời máy. Người kia vẫn ép tới khi dán xong miếng dán.", "rcuk-bls", "rcuk-children", "sja-baby-cpr", "sja-child-cpr", "erc-everyone"),
  /** Some machines give the shock by themselves, so the button is pressed only when the machine asks for it. */
  "aed.shock": say("urgent", "Nobody may touch {him} now. Press the button when the machine tells you, and then push on at once.", "Giờ không ai được chạm vào người bệnh. Bấm nút khi máy kêu, sốc xong ép tiếp liền.", "rcuk-bls", "rcuk-children", "sja-baby-cpr", "sja-child-cpr", "erc-everyone"),
  "aed.clear": say("firm", "Right, nobody touches {him} now. Listen to what the machine says next.", "Đúng rồi, giờ đừng ai chạm vào người bệnh. Nghe coi máy nói gì tiếp.", "rcuk-bls", "rcuk-children", "sja-baby-cpr", "sja-child-cpr", "erc-everyone"),
  "aed.no-shock": say("firm", "Then push on at once. The machine says when it is time to stop.", "Vậy ép tiếp liền. Khi nào cần ngưng máy sẽ báo.", "rcuk-bls", "sja-baby-cpr", "sja-child-cpr", "erc-everyone"),
  /** After aed.on, for a baby and for a child under eight. On a small chest two pads side by side would touch. */
  "aed.child": say("firm", "If the machine has a mode for children, switch it on. If not, use it as it is. One pad goes on the middle of the chest, the other on the back between the shoulder blades.", "Máy có chế độ trẻ em thì bật lên, không có thì cứ dùng bình thường. Một miếng dán giữa ngực, miếng kia dán sau lưng, giữa hai bả vai.", "rcuk-children", "sja-baby-cpr", "sja-child-cpr", "erc-everyone"),
  "aed.none": say("firm", "Then your hands are the most important thing. Push on.", "Vậy đôi tay của bạn là quan trọng nhất. Ép tiếp đi.", "erc-everyone"),

  /* --------------------------------------------------- unconscious, breathes */
  "side.1": say("firm", "{He} breathe{s}, that is good. Roll {him} onto {his} side and tilt the head back a little.", "Còn thở là tốt. Cho nằm nghiêng qua một bên, đầu hơi ngửa ra sau.", "sja-recovery", "rcuk-first-aid", "rcuk-children"),
  "side.pregnant": say("firm", "{He} breathe{s}, that is good. Roll {him} onto {his} left side and tilt the head back a little.", "Còn thở là tốt. Cho nằm nghiêng qua bên trái, đầu hơi ngửa ra sau.", "ifrc-first-aid", "who-first-aid", "rcuk-children"),
  "side.baby": say("firm", "The baby breathes, that is good. Hold it in your arms, the head a little lower than the body.", "Bé còn thở là tốt. Bế bé trên tay, để đầu hơi thấp hơn người.", "sja-baby-recovery", "brc-baby-breathing"),
  "side.2": say("firm", "Watch {his} chest all the time. If the breathing changes, tell me at once.", "Nhìn ngực người bệnh liên tục. Thở khác đi là báo tôi liền.", "rcuk-children", "sja-recovery", "nhs-call"),
  "side.fell": say("firm", "Leave {him} as {he} lie{s} and hold the head still with both hands. Watch the breathing.", "Để yên như vậy, hai tay giữ đầu cho khỏi nhúc nhích. Canh chừng nhịp thở.", "rcuk-first-aid", "sja-spine", "rcuk-children", "anzcor-spine"),
  "side.vomit": say("urgent", "Turn {him} onto {his} side now, so that it can run out of the mouth.", "Lật nằm nghiêng ngay cho chất ói chảy ra ngoài.", "sja-recovery", "brc-breathing", "rcuk-children", "brc-baby-breathing"),
  "side.awake": say("warm", "That is good news. Let {him} rest and do not let {him} stand up. Stay with {him}.", "Vậy là mừng rồi. Để người bệnh nằm nghỉ, đừng cho đứng dậy. Bạn ở bên cạnh nha.", "skds-seizure", "anzcor-shock"),
  "side.awake.baby": say("warm", "That is good news. Hold the baby in your arms, keep it warm and talk to it.", "Vậy là mừng rồi. Bế bé trên tay, giữ ấm và nói chuyện với bé nha.", "anzcor-shock", "brc-children-poisoning"),

  /* ---------------------------------------------------------------- choking */
  "choke.cough": say("firm", "If {he} cough{s} loudly, let {him} cough. Do not hit {him} yet. When the cough gets weak, tell me at once.", "Còn ho to thì cứ để ho. Khoan vỗ lưng. Ho yếu đi thì báo tôi liền.", "rcuk-first-aid", "msd-choking", "nhi-trung-uong", "rcuk-children", "sja-baby-choking"),
  "choke.back": say("urgent", "Bend {him} forward. Hit {him} hard between the shoulder blades with the heel of your hand, up to five times.", "Cho cúi người tới trước. Dùng gót bàn tay vỗ mạnh giữa hai bả vai, tối đa năm cái.", "rcuk-first-aid", "brc-choking", "anzcor-airway"),
  "choke.child": say("urgent", "Kneel beside the child and bend it forward. Hit between the shoulder blades with the heel of your hand, up to five times, not as hard as with an adult.", "Quỳ kế bên, cho bé cúi người tới trước. Dùng gót bàn tay vỗ giữa hai bả vai, tối đa năm cái, nhẹ tay hơn người lớn.", "rcuk-children", "brc-choking", "medline-choking"),
  /** After choke.back, for somebody in a wheelchair. */
  "choke.chair": say("urgent", "{He} can stay in the chair. Bend {him} forward and hit {him} hard between the shoulder blades with the heel of your hand, up to five times.", "Cứ để ngồi trên xe lăn. Cho cúi người tới trước, dùng gót bàn tay vỗ mạnh giữa hai bả vai, tối đa năm cái.", "arc-choking", "rcuk-first-aid"),
  /** Asked together with the first blows. A yes to either means choke.pull.chest. */
  "ask.pregnant": say("firm", "{Is} {he} pregnant, or so big that your arms do not reach around {him}?", "Người bệnh có bầu không, hay to quá bạn ôm không hết?", "rcuk-questions", "medline-choking"),
  "choke.pull": say("urgent", "Nothing? Stand behind {him}, fist above the belly button, your other hand around it. Now jerk it in and up, hard. Five times at most.", "Chưa ra hả? Đứng sau lưng, đặt nắm đấm phía trên rốn, tay kia nắm chặt bên ngoài. Giờ giật mạnh vô trong và hướng lên. Năm cái là cùng.", "rcuk-first-aid", "sja-choking"),
  /** For a pregnant woman, and for somebody whom one cannot reach around. Never the belly. */
  "choke.pull.chest": say("urgent", "Nothing? Get behind {him}, fist in the middle of the breastbone and never on the belly. Pull sharply straight back, up to five times.", "Chưa ra hả? Vòng ra sau lưng, đặt nắm đấm ngay giữa xương ức, tuyệt đối không ép bụng. Giật mạnh thẳng về phía sau, tối đa năm cái.", "medline-choking", "korea-bls", "ifrc-first-aid", "arc-choking", "anzcor-airway"),
  "choke.pull.child": say("urgent", "Nothing? Kneel behind the child, fist above the belly button, your other hand around it. Jerk it in and up, less hard than with an adult. Five times at most.", "Chưa ra hả? Quỳ sau lưng bé, đặt nắm đấm phía trên rốn, tay kia nắm bên ngoài. Giật vô trong và hướng lên, nhẹ tay hơn người lớn. Năm cái là cùng.", "rcuk-children", "msd-choking"),
  "choke.on": say("firm", "Five blows, five pulls, in turn, until it comes out. If {he} pass{es} out, tell me at once.", "Năm cái vỗ, năm cái giật, luân phiên tới khi văng ra. Nếu ngất đi thì báo tôi liền.", "rcuk-first-aid", "rcuk-children"),
  "choke.baby": say("urgent", "Lay the baby face down on your forearm, the head low. Give up to five blows between the shoulder blades.", "Để bé nằm sấp trên cẳng tay, đầu thấp. Vỗ giữa hai bả vai, tối đa năm cái.", "rcuk-children", "nhi-trung-uong"),
  "choke.baby.chest": say("urgent", "Turn the baby over. Push sharply in the middle of the chest with both thumbs, up to five times.", "Lật bé ngửa lên. Dùng hai ngón cái ấn mạnh giữa ngực, tối đa năm cái.", "rcuk-children", "sja-baby-choking"),
  "choke.baby.on": say("firm", "Five blows on the back, five pushes on the chest, in turn, until the baby cries or coughs. If it goes limp, tell me at once.", "Vỗ lưng năm cái, ấn ngực năm cái, luân phiên tới khi bé khóc hay ho được. Bé lả đi thì báo tôi liền.", "rcuk-children", "sja-baby-choking"),
  "choke.out": say("relieved", "Very good. A doctor still has to look at {him}, so the ambulance comes.", "Tốt lắm. Vẫn phải cho bác sĩ khám, nên xe vẫn tới.", "rcuk-first-aid", "sja-baby-choking", "sja-child-choking"),

  /* --------------------------------------------------------------- bleeding */
  "blood.press": say("urgent", "Press on the wound with both hands and a clean cloth, as hard as you can. Do not lift it to look.", "Lấy vải sạch đè lên vết thương bằng hai tay, đè hết sức. Đừng nhấc ra coi.", "acs-bleeding", "rcuk-first-aid", "skds-parents"),
  /** For a baby and a child, and for a son or a daughter whose age is not known yet. */
  "blood.press.child": say("urgent", "Press on the wound with a clean cloth, firmly enough to stop the blood, and do not let go.", "Lấy vải sạch đè lên vết thương, đè đủ mạnh để cầm máu, rồi giữ luôn, đừng buông tay.", "anzcor-bleeding", "brc-children-bleeding"),
  "blood.lie": say("firm", "Lay {him} down and keep {him} warm. Go on pressing.", "Cho nằm xuống và giữ ấm. Vẫn đè tiếp nha.", "sja-bleeding", "brc-bleeding", "who-first-aid", "anzcor-bleeding", "brc-children-bleeding"),
  /** In the second half of a pregnancy nobody lies flat on the back. */
  "blood.lie.pregnant": say("firm", "Lay {him} down on {his} left side and keep {him} warm. Go on pressing.", "Cho nằm nghiêng bên trái và giữ ấm. Vẫn đè tiếp nha.", "who-first-aid"),
  /** For a woman of whom nobody has said it. */
  "blood.lie.woman": say("firm", "Lay {him} down and keep {him} warm. If {he} {is} pregnant, then on {his} left side. Go on pressing.", "Cho nằm xuống và giữ ấm, có bầu thì nằm nghiêng bên trái. Vẫn đè tiếp nha.", "sja-bleeding", "who-first-aid", "anzcor-bleeding", "brc-children-bleeding"),
  "blood.through": say("urgent", "Put more cloth on top and press harder, right on the spot. If it is an arm or a leg and you have a tourniquet, tie it between the wound and the body, as tight as you can.", "Đắp thêm vải rồi đè mạnh hơn, ngay chỗ máu ra. Nếu là tay hoặc chân mà có dây ga rô thì cột giữa vết thương và thân người, siết thật chặt.", "who-first-aid", "rcuk-first-aid", "arc-child-tourniquet"),
  /** Without a tourniquet: under two years nobody has shown that one works. */
  "blood.through.small": say("urgent", "Put more cloth on top and press harder, right on the spot. Do not let go.", "Đắp thêm vải rồi đè mạnh hơn, ngay chỗ máu ra. Đừng buông tay.", "arc-child-tourniquet", "anzcor-bleeding"),
  "blood.thing": say("firm", "If something is stuck in the wound, leave it there and press beside it.", "Nếu có vật gì cắm trong vết thương thì để yên, đè hai bên thôi.", "sja-bleeding", "skds-bleeding", "anzcor-bleeding", "brc-children-bleeding"),
  "blood.small": say("calm", "Put a clean cloth on it and hold it firmly.", "Lấy vải sạch đặt lên rồi giữ chặt.", "sja-bleeding", "skds-parents", "anzcor-bleeding"),

  /* ---------------------------------------------------- the other problems */
  "stroke.1": say("firm", "It may be a stroke. Ask {him} to smile and to lift both arms. What do you see?", "Có thể là đột quỵ. Kêu người bệnh cười và giơ hai tay lên. Bạn thấy sao?", "skds-stroke", "sja-stroke", "anzcor-stroke"),
  "stroke.2": say("firm", "Let {him} sit or lie the way it is comfortable. Give {him} nothing to eat, to drink or to swallow.", "Cho ngồi hay nằm sao cho thoải mái. Đừng cho ăn, uống hay nuốt thuốc gì hết.", "skds-stroke", "sja-stroke", "anzcor-stroke"),
  "fit.1": say("firm", "Do not hold {him} down and put nothing into the mouth. Move hard things away and look at the clock.", "Đừng đè giữ, đừng nhét gì vô miệng. Dẹp đồ cứng ra xa rồi coi đồng hồ.", "skds-seizure", "sja-seizure", "nhs-febrile", "brc-children-seizure"),
  "fit.2": say("firm", "Tell me as soon as the shaking stops. Then we look at the breathing.", "Hết giật thì báo tôi liền. Lúc đó mình coi nhịp thở.", "skds-seizure", "sja-seizure", "rcuk-bls", "nhs-febrile"),
  "burn.1": say("firm", "Open the tap and let cool water run over the burn. Keep it there for twenty minutes, with no ice, no toothpaste and no cream.", "Xả nước mát lên chỗ phỏng, đủ hai mươi phút. Đừng dùng nước đá, kem đánh răng hay thoa gì hết.", "sja-burns", "nhs-burns", "bach-mai-burns", "brc-children-burns", "anzcor-burns"),
  "burn.warm": say("firm", "Only the burn gets the water. Cover the rest of {his} body and keep {him} warm, because small children get cold quickly.", "Chỉ xả nước lên chỗ phỏng thôi. Chỗ khác thì đắp lại cho ấm, vì trẻ nhỏ dễ bị lạnh lắm.", "anzcor-burns"),
  "burn.2": say("calm", "Take off rings and clothes near it. Leave what sticks to the skin.", "Tháo nhẫn và quần áo gần đó ra. Cái gì dính vô da thì để yên.", "sja-burns", "nhs-burns", "anzcor-burns"),
  "chest.1": say("firm", "Let {him} sit down on the floor and lean back, the way it is most comfortable. Stay with {him}.", "Cho ngồi xuống sàn, dựa lưng sao cho dễ chịu nhất. Bạn ở bên cạnh nha.", "sja-heart-attack", "rcuk-first-aid"),
  "chest.2": say("calm", "If you have aspirin, and {he} {is} an adult and not allergic to it, let {him} chew three hundred milligrams slowly.", "Nếu có aspirin, mà người bệnh là người lớn và không bị dị ứng, thì cho nhai chậm ba trăm miligam.", "rcuk-first-aid", "sja-heart-attack"),
  /** For a woman of whom nobody has said whether she is pregnant. No guideline for lay people offers aspirin in a pregnancy. */
  "chest.2.woman": say("calm", "If you have aspirin, and {he} {is} an adult, not pregnant and not allergic to it, let {him} chew three hundred milligrams slowly.", "Nếu có aspirin, mà người bệnh là người lớn, không có bầu và không bị dị ứng, thì cho nhai chậm ba trăm miligam.", "rcuk-first-aid", "sja-heart-attack", "nhs-aspirin-pregnancy"),
  "air.1": say("firm", "Let {him} sit up straight, the way it is easiest to breathe.", "Cho ngồi thẳng lưng, sao cho dễ thở nhất.", "nhs-asthma", "who-first-aid", "anzcor-asthma"),
  "air.baby": say("firm", "Hold the baby upright in your arms. That makes it easier to breathe.", "Bế bé thẳng người lên, như vậy bé dễ thở hơn.", "nhs-bronchiolitis"),
  "air.2": say("calm", "If {he} {has} an inhaler of {his} own, help {him} to use it now.", "Nếu người bệnh có thuốc xịt của mình thì giúp họ xịt ngay.", "rcuk-first-aid", "nhs-asthma", "sja-asthma", "anzcor-asthma", "brc-children-asthma"),
  "allergy.1": say("urgent", "{Does} {he} have an adrenaline pen? Press it into the outer side of the thigh, as it says on the pen.", "Người bệnh có bút tiêm adrenaline không? Tiêm vô mặt ngoài đùi, làm đúng như hướng dẫn trên bút.", "rcuk-first-aid", "sja-allergy", "anzcor-allergy", "brc-children-allergy"),
  "allergy.2": say("firm", "Let {him} lie down. If breathing is hard, {he} may sit with {his} legs stretched out.", "Cho nằm xuống. Nếu khó thở thì cho ngồi, duỗi hai chân ra.", "rcuk-first-aid", "ascia-allergy"),
  "allergy.2.pregnant": say("firm", "Let {him} lie on {his} left side. If breathing is hard, {he} may sit with {his} legs stretched out.", "Cho nằm nghiêng bên trái. Nếu khó thở thì cho ngồi, duỗi hai chân ra.", "nhs-allergy", "ascia-allergy"),
  "allergy.2.woman": say("firm", "Let {him} lie down, on {his} left side if {he} {is} pregnant. If breathing is hard, {he} may sit with {his} legs stretched out.", "Cho nằm xuống, có bầu thì nằm nghiêng bên trái. Nếu khó thở thì cho ngồi, duỗi hai chân ra.", "nhs-allergy", "ascia-allergy"),
  "allergy.baby": say("firm", "Hold the baby flat in your arms, not upright.", "Bế bé nằm ngang trên tay, đừng dựng bé thẳng lên.", "ascia-allergy"),
  /** The first pen has been given and nothing is better. */
  "allergy.again": say("firm", "If it is no better five minutes after the first pen, use a second one, best in the other thigh. Do not let {him} stand up.", "Tiêm được năm phút mà không đỡ thì tiêm thêm cây thứ hai, tốt nhất là vô đùi bên kia. Đừng cho đứng dậy.", "rcuk-first-aid", "anzcor-allergy", "nhs-allergy", "sja-allergy", "ascia-allergy"),
  "allergy.again.baby": say("firm", "If it is no better five minutes after the first pen, use a second one, best in the other thigh. Keep the baby flat in your arms.", "Tiêm được năm phút mà không đỡ thì tiêm thêm cây thứ hai, tốt nhất là vô đùi bên kia. Vẫn bế bé nằm ngang trên tay.", "anzcor-allergy", "ascia-allergy", "rcuk-first-aid"),
  "crash.1": say("firm", "Do not move {him}. Tell {him} to keep the head still.", "Đừng di chuyển người bị nạn. Dặn họ giữ yên đầu.", "sja-spine", "sja-traffic", "rcuk-first-aid", "anzcor-spine"),
  "crash.baby": say("firm", "Do not move the baby. If it sits in a car seat, leave it in there.", "Đừng di chuyển bé. Nếu bé đang ngồi trong ghế trẻ em trên xe thì cứ để yên trong ghế.", "anzcor-spine"),
  "injury.1": say("calm", "Let {him} keep still. Support the place with your hands, so that it does not move.", "Dặn người bị thương nằm yên. Bạn lấy tay đỡ chỗ đau cho khỏi xê dịch.", "sja-fractures", "brc-children-bones"),
  "poison.1": say("firm", "Do not make {him} vomit, and give {him} nothing to eat or to drink. Keep the packet or the bottle for the crew.", "Đừng móc họng cho ói, đừng cho ăn uống gì. Giữ lại vỏ thuốc hay chai để đưa cho người của xe cấp cứu.", "sja-poisoning", "anzcor-poisoning", "brc-children-poisoning"),
  /** An overdose of opioids, and somebody has naloxone. For adults: no source for helpers speaks of a child. */
  "poison.naloxone": say("firm", "Good. Give it now, as it says on the pack. If somebody is with you, let them do it, so that you can go on.", "Tốt. Dùng liền đi, làm theo hướng dẫn trên hộp. Có người bên cạnh thì nhờ họ làm, để bạn khỏi phải ngưng.", "erc-everyone", "ifrc-first-aid"),
  "sugar.1": say("calm", "If {he} {is} awake and can swallow, give {him} something sweet, juice or sugar water. If not, nothing into the mouth.", "Nếu còn tỉnh và nuốt được thì cho uống nước trái cây hay nước đường. Không thì đừng cho gì vô miệng.", "rcuk-first-aid", "sja-low-sugar", "anzcor-low-sugar", "nice-pregnancy-diabetes"),
  /** For a baby. How much sugar it gets is decided by its doctors, no guideline for lay people names it. */
  "sugar.plan": say("firm", "If {his} diabetes team has shown you what to do, do exactly that.", "Nếu bác sĩ điều trị tiểu đường đã chỉ cách xử trí cho người bệnh thì bạn làm đúng như vậy.", "nice-children-low-sugar"),
  "heat.1": say("firm", "Bring {him} into the shade, take off what you can, and cool {him} with water and a fan.", "Đưa vô chỗ mát, cởi bớt đồ, lấy nước với quạt làm mát ngay.", "rcuk-first-aid", "sja-heatstroke", "anzcor-heat"),
  "rest.1": say("calm", "Let {him} lie or sit as it is comfortable, and stay with {him}.", "Cho nằm hay ngồi sao cho dễ chịu, và bạn ở bên cạnh.", "icrc-first-aid", "nhs-call", "anzcor-shock"),
  /** Where no source knows more for this person: nothing is tried, but nobody is left alone. */
  "watch.1": say("warm", "Keep {him} warm, talk to {him} calmly and watch {his} breathing. If anything changes, tell me at once.", "Giữ ấm, nói chuyện nhẹ nhàng cho người bệnh yên tâm và canh nhịp thở. Có gì khác là báo tôi liền.", "anzcor-shock"),

  /* ------------------------------------------------- out in the cold and wet */
  "cold.1": say("firm", "Cover {him} with something dry and warm, the head too. If {he} {is} not injured, bring {him} out of the wind and take off what is wet.", "Lấy mền hay đồ khô đắp lên người, che luôn đầu, chừa mặt ra. Nếu không bị thương thì đưa vô chỗ kín gió, thay đồ ướt ra.", "nhs-hypothermia", "sja-hypothermia", "anzcor-cold", "ifrc-first-aid"),

  /* ---------------------------------------------------------------- a birth */
  // Two people are spoken of, so the lines name the mother and the baby and use no {him}.
  "birth.1": say("firm", "Let the mother take the position that is most comfortable, and lay clean cloths under her. When the baby comes, hold it and do not pull.", "Để sản phụ nằm hay ngồi sao cho dễ chịu nhất, lót khăn sạch ở dưới. Em bé ra thì đỡ bé, đừng kéo.", "ifrc-first-aid"),
  "birth.head": say("firm", "The baby is slippery, so hold its head in both hands as it comes out. Do not pull, and do not push on the mother's belly.", "Bé trơn lắm, nên lấy hai tay đỡ đầu bé khi bé ra. Đừng kéo bé, cũng đừng đè bụng mẹ.", "ifrc-first-aid"),
  "birth.2": say("firm", "Dry the baby with a clean cloth and lay it on the mother's bare chest. Cover both of them, the baby's head too, and leave its face free.", "Lấy khăn sạch lau khô bé, rồi đặt bé nằm lên ngực trần của mẹ. Đắp ấm cho cả hai mẹ con, che luôn đầu bé, chừa mặt ra.", "ifrc-first-aid", "rcuk-newborn"),
  "birth.3": say("firm", "Leave the cord as it is, do not cut it and do not pull on it. The afterbirth comes by itself, keep it for the crew.", "Dây rốn thì để yên, đừng cắt, đừng kéo. Nhau sẽ tự ra, giữ lại đưa cho người của xe cấp cứu.", "ifrc-first-aid"),
  "birth.breath": say("urgent", "Rub the baby dry, its back and the soles of its feet. Tell me at once: does it breathe or cry?", "Lấy khăn khô chà lưng và lòng bàn chân bé. Nói tôi nghe liền: bé có thở hay khóc không?", "ifrc-first-aid", "rcuk-newborn"),
  /** The mother bleeds heavily after the birth. In place of blood.press: there is no wound to press on. */
  "birth.blood": say("firm", "Lay the mother down and keep her warm. Do not push on her belly and do not pull on the cord.", "Cho người mẹ nằm xuống và giữ ấm. Đừng đè lên bụng, cũng đừng kéo dây rốn.", "ifrc-first-aid"),

  /* ----------------------------------------------------- what callers ask */
  "may.drink": say("firm", "No, nothing to eat or to drink for now, and no pills unless I tell you. {He} could choke on it, or may need an operation.", "Khoan cho ăn uống gì hết, thuốc cũng vậy, trừ khi tôi dặn. Người bệnh có thể bị sặc, hoặc lát nữa phải mổ.", "sja-stroke", "anzcor-stroke", "anzcor-bleeding", "nhs-broken-leg"),
  /** In labour, in the heat and in the cold. */
  "may.drink.yes": say("calm", "Yes, if {he} {is} fully awake and can swallow. No alcohol.", "Được, nếu còn tỉnh táo và nuốt được. Đừng cho uống rượu bia.", "ifrc-first-aid", "anzcor-heat", "anzcor-cold"),
  "may.move": say("firm", "Leave {him} where {he} {is}, as long as it is safe there. The crew will carry {him}.", "Cứ để nguyên chỗ đó, miễn là chỗ đó an toàn. Đội cấp cứu tới sẽ khiêng.", "erc-everyone", "ifrc-first-aid", "sja-spine", "anzcor-spine"),
  "may.drive": say("firm", "Please wait for the ambulance. The crew can treat {him} as soon as they arrive, and on the way in your car nobody could.", "Bạn chờ xe cấp cứu nha. Đội cấp cứu tới là xử trí liền, còn tự chở đi thì dọc đường không ai làm được.", "vnexpress-stroke"),

  /* ------------------------------------------------------------- the people */
  "people.door": say("calm", "Send somebody down to the street to wave to the ambulance.", "Nhờ người ra đầu đường đón xe cấp cứu.", "nguyen-tri-phuong-115"),
  "people.doctor": say("firm", "Good. Let the doctor come to {him} and leave the phone on speaker.", "Tốt. Mời bác sĩ tới chỗ người bệnh, cứ bật loa ngoài.", "rcuk-first-aid", "rcuk-bls"),
  "people.helper": say("firm", "Good. One of you stays with {him}, the other one does what I say.", "Tốt. Một người ở bên người bệnh, người kia làm theo lời tôi."),
  "change.stopped": say("urgent", "Then we begin now.", "Vậy mình làm ngay."),
  "change.worse": say("firm", "Tell me exactly. {Is} {he} still awake, and {does} {he} breathe?", "Nói rõ cho tôi. Người bệnh còn tỉnh không, còn thở không?", "rcuk-bls"),
  "change.fit-over": say("firm", "Now look at {his} chest. {Does} {he} breathe evenly?", "Giờ nhìn ngực đi. Người bệnh thở đều không?", "skds-seizure", "sja-seizure"),

  /* ---------------------------------------------------------------- the end */
  "end.wait": say("calm", "You have told me what I need. Stay with {him}, and tell me at once if anything changes.", "Tôi có đủ thông tin rồi. Bạn ở bên người bệnh, có gì thay đổi là báo tôi liền.", "nhs-call"),
  /** In place of end.wait, when nobody was named who is hurt. */
  "end.unhurt": say("calm", "Stay where it is safe until the crew comes. If somebody is hurt or feels unwell, tell me at once.", "Cứ ở chỗ an toàn chờ xe tới. Có ai bị thương hay thấy khó chịu thì báo tôi liền.", "usfa-escape", "sja-duties"),
  "end.near": say("calm", "They are almost there. I stay with you.", "Xe gần tới rồi. Tôi vẫn ở đây."),
  "end.crew": say("relieved", "Good, now they take over. Tell them what you have told me. You can hang up.", "Tốt rồi, giờ có họ lo. Bạn kể lại cho họ những gì đã nói với tôi. Bạn cúp máy được rồi."),
} as const satisfies Record<string, Line>;
