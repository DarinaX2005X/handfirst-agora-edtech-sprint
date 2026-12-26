import { ADVICE } from "../advice";
import { said } from "../say";
import type { ActId, Rule, StateId } from "./types";

const ARREST: StateId[] = ["unresponsive-gasping", "unresponsive-not-breathing"];
const DOWN: StateId[] = ["unresponsive-unchecked", ...ARREST, "unresponsive-breathing"];
const AWAKE: StateId[] = ["awake-unwell", "answers-again", "awake-coughing", "awake-cannot-cough", "choking-cleared", "awake-bleeding", "awake-bleeding-through", "awake-pale-confused", "bleeding-held"];
const BLEEDS: StateId[] = ["awake-bleeding", "awake-bleeding-through", "awake-pale-confused"];
const WOUND: StateId[] = [...BLEEDS, "bleeding-held"];
const ANY: StateId[] = [...DOWN, ...AWAKE];
const CHOKES: StateId[] = ["awake-coughing", "awake-cannot-cough"];
const FINE: StateId[] = ["answers-again", "choking-cleared"];

/** Order matters: the special case stands before the ordinary one. */
export const RULES: readonly Rule[] = [
  /* ---------------------------------------------------- at any moment */
  {
    key: "crew-takes-over", acts: ["hand-over"], states: ANY, crew: true, verdict: "right", skill: "compressions",
    why: said("Say what happened, when it began and what you have done. Your hands go on until theirs are in place.", "Nói chuyện gì xảy ra, lúc mấy giờ và bạn đã làm gì. Tay bạn cứ làm tiếp tới khi tay họ thay vào.", "who-first-aid", "skds-street"),
  },
  {
    key: "no-crew-yet", acts: ["hand-over"], states: ANY, verdict: "too-early", skill: "compressions",
    why: said("Nobody from the ambulance is here yet. Until then it is your job.", "Xe cấp cứu chưa tới. Tới lúc đó vẫn là việc của bạn.", "rcuk-first-aid"),
  },
  {
    key: "leaving", acts: ["leave"], states: ANY, verdict: "harmful", skill: "compressions",
    why: said("Stay until the crew takes over. His state can change at any moment.", "Ở lại tới khi nhân viên cấp cứu tới thay. Tình trạng có thể đổi bất cứ lúc nào.", "nhs-call", "rcuk-first-aid"),
  },
  {
    key: "look-around", acts: ["check-safety"], states: ANY, without: ["check-safety"], verdict: "right", skill: "compressions",
    why: said("One look around for traffic, fire, water and loose wires. You can help only as long as nothing happens to you.", "Nhìn quanh một cái coi có xe cộ, lửa, nước hay dây điện hở không. Bạn có an toàn thì mới cứu được người khác.", "rcuk-bls", "skds-seizure"),
    within: { seconds: 10, basis: "game" },
  },
  {
    key: "looked-already", acts: ["check-safety"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("You have looked around. Now he needs you.", "Bạn nhìn quanh rồi. Giờ lo cho người bệnh.", "rcuk-bls"),
  },
  {
    key: "out-of-danger", acts: ["move-person"], states: ANY, danger: true, verdict: "right", skill: "compressions",
    why: said("Here you would both be in danger. Move him only as far as it has to be.", "Ở đây cả hai đều nguy hiểm. Chỉ đưa đi vừa đủ xa thôi.", "sja-hard-moments", "nguyen-tri-phuong-115"),
  },
  {
    key: "move-in-arrest", acts: ["move-person"], states: ARREST, verdict: "harmful", skill: "compressions",
    why: said("Every metre is time without a push. Begin where he lies, even on a bed.", "Khiêng thêm một mét là mất thêm thời gian không được ép tim. Người nằm đâu ép ở đó, kể cả trên giường.", "rcuk-bls"),
  },
  {
    key: "move-for-nothing", acts: ["move-person"], states: ANY, verdict: "useless", skill: "recovery-position",
    why: said("The place is safe. Moving him costs time and can make an injury worse.", "Chỗ này an toàn. Di chuyển chỉ mất thời gian và có thể làm chấn thương nặng thêm.", "nguyen-tri-phuong-115", "sja-hard-moments"),
  },
  {
    key: "motorbike-with-wound", acts: ["ride-to-hospital-on-motorbike"], states: WOUND, verdict: "harmful", skill: "wound-pressure",
    why: said("On a motorbike nobody can go on pressing. Keep the pressure until the ambulance is there. If none can come, go by car and press the whole way.", "Lên xe máy thì không ai đè vết thương được. Cứ đè tới khi xe cấp cứu tới. Nếu không có xe cấp cứu thì đi xe hơi và đè suốt dọc đường.", "brc-bleeding", "who-first-aid"),
  },
  {
    key: "motorbike-choking", acts: ["ride-to-hospital-on-motorbike"], states: CHOKES, verdict: "harmful", skill: "back-blows",
    why: said("There is no air for a ride. Blows and thrusts have to happen here.", "Không thở được thì đi đường không kịp. Phải vỗ lưng, ép bụng ngay tại đây.", "rcuk-first-aid"),
  },
  { key: "motorbike", acts: ["ride-to-hospital-on-motorbike"], states: ANY, verdict: "harmful", skill: "compressions", why: ADVICE["take-my-motorbike"].why },
  { key: "fingers", acts: ["prick-fingers"], states: ANY, verdict: "harmful", skill: "compressions", why: ADVICE["prick-fingers"].why },
  { key: "oil", acts: ["rub-oil", "coin-rubbing"], states: ANY, verdict: "useless", skill: "compressions", why: ADVICE["rub-oil"].why },
  { key: "between-teeth", acts: ["put-something-between-teeth"], states: ANY, verdict: "harmful", skill: "recovery-position", why: ADVICE["spoon-between-teeth"].why },
  { key: "water-choking", acts: ["give-water"], states: CHOKES, verdict: "harmful", skill: "back-blows", why: ADVICE["drink-it-down"].why },
  { key: "water-down", acts: ["give-water"], states: DOWN, verdict: "harmful", skill: "recovery-position", why: ADVICE["give-water"].why },
  {
    key: "water-wound", acts: ["give-water"], states: WOUND, verdict: "useless", skill: "wound-pressure",
    why: said("Water does not stop the bleeding. Your hands on the wound do.", "Uống nước không cầm được máu. Tay bạn đè lên vết thương mới cầm được.", "brc-bleeding"),
  },
  {
    key: "water-awake", acts: ["give-water"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("He needs rest, an ambulance and somebody beside him. Drinking helps nothing here.", "Người bệnh cần nằm yên, cần xe cấp cứu và có người ở bên. Uống nước lúc này không giúp được gì.", "rcuk-first-aid", "skds-seizure"),
  },
  {
    key: "slap", acts: ["slap-face", "splash-water"], states: DOWN, verdict: "useless", skill: "compressions",
    why: said("Shaking the shoulders and asking loudly is enough. After that every second belongs to the call and the breathing.", "Lay vai và hỏi to là đủ. Sau đó mỗi giây đều dành cho việc gọi cấp cứu và coi nhịp thở.", "sja-cpr", "rcuk-bls"),
  },
  {
    key: "slap-awake", acts: ["slap-face", "splash-water"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("He is awake. This only frightens him.", "Người bệnh đang tỉnh. Làm vậy chỉ khiến họ hoảng thêm.", "sja-hard-moments"),
  },

  /* ----------------------------------------------------- help and phone */
  {
    key: "ask-before-call", acts: ["call-ambulance", "send-someone-to-call"], states: ["unresponsive-unchecked"], emergency: ["cardiac-arrest", "bleeding"], without: ["shake-and-shout", "check-breathing"], verdict: "too-early", skill: "compressions",
    why: said("Shake his shoulders and ask loudly first. If he does not answer, call at once.", "Lay vai và hỏi to trước đã. Không trả lời thì gọi liền.", "rcuk-bls", "sja-cpr"),
  },
  {
    key: "called-already", acts: ["call-ambulance", "send-someone-to-call"], states: DOWN, after: ["call-ambulance"], verdict: "useless", skill: "compressions",
    why: said("The ambulance has been called. Stay on the line and do what the operator says.", "Đã gọi cấp cứu rồi. Cứ giữ máy và làm theo điều phối viên.", "skds-street"),
  },
  {
    key: "called-already", acts: ["call-ambulance", "send-someone-to-call"], states: DOWN, after: ["send-someone-to-call"], verdict: "useless", skill: "compressions",
    why: said("The ambulance has been called. Stay on the line and do what the operator says.", "Đã gọi cấp cứu rồi. Cứ giữ máy và làm theo điều phối viên.", "skds-street"),
  },
  {
    key: "nobody-to-send", acts: ["send-someone-to-call", "send-for-aed", "send-someone-to-meet-ambulance", "swap"], states: ANY, helpers: "nobody", verdict: "useless", skill: "compressions",
    why: said("Nobody is there. Put your own phone on speaker, and your hands stay free.", "Không có ai ở đây. Bật loa ngoài điện thoại của bạn, hai tay vẫn rảnh.", "rcuk-bls"),
  },
  {
    key: "send-one", acts: ["send-someone-to-call"], states: DOWN, verdict: "right", skill: "compressions",
    why: said("You point at one person and give him one task. That works better than shouting to everybody.", "Bạn chỉ thẳng một người và giao đúng một việc. Vậy tốt hơn la chung chung.", "skds-street"),
    within: { seconds: 30, basis: "game" },
  },
  {
    key: "call-first", acts: ["call-ambulance"], states: DOWN, verdict: "right", skill: "compressions",
    why: said("Somebody who does not answer is enough to call. The operator helps you with the rest.", "Gọi không trả lời là đủ lý do để gọi cấp cứu. Còn lại điều phối viên sẽ giúp bạn.", "rcuk-bls"),
    within: { seconds: 30, basis: "game" },
  },
  {
    key: "call-chest-pain", acts: ["call-ambulance", "send-someone-to-call"], states: ["awake-unwell"], verdict: "right", skill: "compressions",
    why: said("Pressure in the chest and a grey face can be a heart attack. Call while he is still awake.", "Ngực đau tức, mặt xám ngoét có thể là nhồi máu cơ tim. Gọi ngay khi người bệnh còn tỉnh.", "rcuk-first-aid", "erc-everyone"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "cough-first", acts: ["call-ambulance", "send-someone-to-call"], states: ["awake-coughing"], verdict: "too-early", skill: "back-blows",
    why: said("He coughs loudly and gets air. Stay beside him, and call if the cough gets weak.", "Người bệnh còn ho to, còn thở được. Đứng sát bên, ho yếu đi thì gọi.", "msd-choking", "nhi-trung-uong"),
  },
  {
    key: "send-while-choking", acts: ["send-someone-to-call"], states: ["awake-cannot-cough"], verdict: "right", skill: "back-blows",
    why: said("One calls and one helps. You lose no blow by it.", "Một người gọi, một người cứu. Không mất cú vỗ nào.", "msd-choking"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "blows-before-call", acts: ["call-ambulance"], states: ["awake-cannot-cough"], without: ["back-blows"], verdict: "too-early", skill: "back-blows",
    why: said("You are the only one who can help now. First five blows and five thrusts, then the call on speaker.", "Lúc này chỉ có bạn cứu được. Vỗ năm, ép năm trước, rồi bật loa ngoài mà gọi.", "msd-choking", "rcuk-first-aid"),
  },
  {
    key: "call-while-choking", acts: ["call-ambulance"], states: ["awake-cannot-cough"], verdict: "right", skill: "back-blows",
    why: said("It is still stuck, so the ambulance has to come. Put the phone on speaker and go on.", "Vẫn còn kẹt nên phải có xe cấp cứu. Bật loa ngoài rồi làm tiếp.", "rcuk-first-aid"),
    within: { seconds: 90, basis: "game" },
  },
  {
    key: "send-while-bleeding", acts: ["send-someone-to-call"], states: WOUND, without: ["press-wound", "pack-wound", "tourniquet"], verdict: "right", skill: "wound-pressure",
    why: said("One calls, and you press on the wound at once.", "Một người gọi, còn bạn đè vết thương liền.", "sja-bleeding", "rcuk-first-aid"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "call-bleeding", acts: ["call-ambulance"], states: WOUND, without: ["press-wound", "pack-wound", "tourniquet"], verdict: "too-early", skill: "wound-pressure",
    why: said("Press first, or let him press himself. Then call with the phone on speaker.", "Đè vết thương trước, hoặc để người bị thương tự đè. Rồi bật loa ngoài mà gọi.", "sja-bleeding", "brc-bleeding"),
  },
  {
    key: "call-pressing", acts: ["call-ambulance", "send-someone-to-call"], states: WOUND, verdict: "right", skill: "wound-pressure",
    why: said("Good. The wound is under pressure, and help is on its way.", "Tốt. Vết thương đang được đè, và xe cấp cứu đang tới.", "rcuk-first-aid", "brc-bleeding"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "call-after", acts: ["call-ambulance", "send-someone-to-call"], states: FINE, verdict: "right", skill: "compressions",
    why: said("Tell the operator that his state has changed. A crew or a doctor still has to look at him.", "Báo cho điều phối viên là tình trạng đã đổi. Vẫn cần nhân viên y tế hoặc bác sĩ khám.", "nhs-call", "rcuk-first-aid"),
  },
  {
    key: "speaker", acts: ["speaker-on"], states: ANY, verdict: "right", skill: "compressions",
    why: said("Now you hear the operator, and both hands stay free.", "Giờ bạn nghe được điều phối viên mà hai tay vẫn rảnh.", "rcuk-bls", "skds-cardiac-arrest"),
  },
  {
    key: "doctor", acts: ["ask-for-doctor"], states: ANY, verdict: "right", skill: "compressions",
    why: said("Somebody with training can lead and give breaths, while you go on with your hands.", "Người có chuyên môn có thể chỉ huy và thổi ngạt, còn tay bạn cứ làm tiếp.", "rcuk-bls", "sja-cpr"),
  },
  {
    key: "meet-ambulance", acts: ["send-someone-to-meet-ambulance"], states: ANY, verdict: "right", skill: "compressions",
    why: said("In a narrow alley minutes are lost. Somebody waits where the ambulance can stop and shows the way.", "Trong hẻm nhỏ dễ mất mấy phút. Cho người ra chỗ xe đậu được mà đón và dẫn vào.", "nguyen-tri-phuong-115"),
  },
  {
    key: "space", acts: ["clear-space"], states: ANY, verdict: "right", skill: "compressions",
    why: said("Good. You need room beside him, and nobody has to stare.", "Tốt. Bạn cần chỗ trống bên cạnh, và cũng không ai cần đứng bu lại coi.", "skds-seizure", "sja-hard-moments"),
  },

  /* ------------------------------------------------- asking and looking */
  {
    key: "ask-first", acts: ["shake-and-shout"], states: ["unresponsive-unchecked"], verdict: "right", skill: "compressions",
    why: said("Shake his shoulders gently and ask loudly. Now you know whether he answers.", "Lay nhẹ vai và hỏi to. Giờ bạn biết người đó có trả lời hay không.", "sja-cpr"),
    within: { seconds: 15, basis: "game" },
  },
  {
    key: "asked-already", acts: ["shake-and-shout"], states: DOWN, verdict: "useless", skill: "compressions",
    why: said("He does not answer. You know enough to go on.", "Người bệnh không trả lời. Vậy là đủ biết để làm bước kế.", "rcuk-bls"),
  },
  {
    key: "ask-awake", acts: ["shake-and-shout"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("He is awake. Talk to him calmly and ask what has happened.", "Người bệnh đang tỉnh. Nói chuyện nhẹ nhàng và hỏi chuyện gì xảy ra.", "sja-hard-moments"),
  },
  {
    key: "breathing-again", acts: ["check-breathing"], states: ARREST, after: ["compress"], verdict: "useless", skill: "compressions",
    why: said("Every look is a pause. Go on until he moves or breathes normally by himself.", "Mỗi lần dừng lại coi là một lần ngưng ép. Cứ ép tới khi người bệnh tự cử động hoặc thở lại bình thường.", "rcuk-bls", "rcuk-first-aid"),
  },
  {
    key: "look-at-breathing", acts: ["check-breathing"], states: DOWN, verdict: "right", skill: "compressions",
    why: said("Tilt the head and look at the chest, ten seconds at most. A gasp does not count.", "Ngửa đầu và nhìn ngực, tối đa mười giây. Hớp một hơi rồi im thì không tính là thở.", "sja-cpr", "erc-everyone"),
    within: { seconds: 45, basis: "game" },
  },
  {
    key: "breathing-awake", acts: ["check-breathing"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("You can hear and see how he breathes. Do what this state needs.", "Bạn nghe và thấy được người bệnh thở thế nào. Hãy làm việc cần làm lúc này.", "sja-choking"),
  },
  { key: "pulse", acts: ["check-pulse"], states: ANY, verdict: "useless", skill: "compressions", why: ADVICE["feel-the-pulse"].why },

  /* ------------------------------------------------------ compressions */
  {
    key: "push-while-it-looks", acts: ["compress", "resume-compressions"], states: ARREST, aed: ["analysing"], verdict: "too-early", skill: "defibrillator-round",
    why: said("The machine is looking at the heart. Hands off for these few seconds, and then push again at once.", "Máy đang phân tích nhịp tim. Bỏ tay ra mấy giây này, xong là ép lại liền.", "rcuk-bls", "skds-cardiac-arrest"),
  },
  {
    key: "push-before-shock", acts: ["compress", "resume-compressions"], states: ARREST, aed: ["shock-advised"], verdict: "harmful", skill: "defibrillator-round",
    why: said("The machine is about to shock. Nobody may touch him now. Push again as soon as the shock is over.", "Máy sắp sốc điện. Lúc này không ai được chạm vào người bệnh. Sốc xong thì ép lại liền.", "rcuk-bls", "skds-cardiac-arrest"),
  },
  {
    key: "push-baby", acts: ["compress", "resume-compressions"], states: ARREST, who: ["baby"], verdict: "right", skill: "baby-compressions",
    why: said("Two thumbs on the breastbone: 100 to 120 pushes a minute, a third of the chest deep, about four centimetres. Five small breaths come before the first push.", "Hai ngón cái trên xương ức: mỗi phút 100 tới 120 lần, sâu một phần ba bề dày ngực, khoảng 4 cm. Trước lần ép đầu tiên thì thổi nhẹ năm hơi.", "rcuk-children", "sja-baby-cpr"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "push-child", acts: ["compress", "resume-compressions"], states: ARREST, who: ["child"], verdict: "right", skill: "child-compressions",
    why: said("One hand or two: 100 to 120 pushes a minute, a third of the chest deep, about five centimetres. Five breaths come before the first push.", "Một hoặc hai tay: mỗi phút 100 tới 120 lần, sâu một phần ba bề dày ngực, khoảng 5 cm. Trước lần ép đầu tiên thì thổi năm hơi.", "rcuk-children", "sja-child-cpr"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "push", acts: ["compress", "resume-compressions"], states: ARREST, verdict: "right", skill: "compressions",
    why: said("Your hands do the work of the heart: 100 to 120 pushes a minute, 5 to 6 centimetres deep.", "Tay bạn đang làm thay cho tim: mỗi phút 100 tới 120 lần, sâu 5 tới 6 cm.", "rcuk-bls"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "push-after-choking", acts: ["compress", "resume-compressions"], states: ["unresponsive-unchecked"], emergency: ["choking"], verdict: "right", skill: "compressions",
    why: said("He was choking and no longer reacts. That is reason enough: flat on the back, and push. A child gets five breaths first.", "Đang nghẹn mà không còn phản ứng nữa. Vậy là đủ lý do: đặt nằm ngửa rồi ép tim. Trẻ em thì thổi năm hơi trước.", "rcuk-first-aid", "medline-choking", "rcuk-children"),
  },
  {
    key: "push-unchecked", acts: ["compress", "resume-compressions"], states: ["unresponsive-unchecked"], verdict: "too-early", skill: "compressions",
    why: said("Ask him first and look at the breathing for up to ten seconds. If you are still in doubt then, push.", "Hỏi trước, rồi coi nhịp thở tối đa mười giây. Vẫn còn nghi ngờ thì ép.", "rcuk-bls", "sja-cpr"),
  },
  {
    key: "push-breathing", acts: ["compress", "resume-compressions"], states: ["unresponsive-breathing"], verdict: "useless", skill: "recovery-position",
    why: said("He breathes normally. It would hardly harm him, but he belongs on his side.", "Người bệnh thở bình thường. Ép cũng ít khi gây hại, nhưng điều cần làm là đặt nằm nghiêng.", "rcuk-bls", "rcuk-first-aid"),
  },
  {
    key: "push-again-awake", acts: ["compress", "resume-compressions"], states: FINE, verdict: "useless", skill: "compressions",
    why: said("He moves and breathes normally. Stop, and stay beside him.", "Người bệnh đã cử động và thở bình thường. Ngưng ép và ở bên cạnh.", "rcuk-first-aid", "sja-defibrillator"),
  },
  {
    key: "push-choking", acts: ["compress", "resume-compressions"], states: CHOKES, verdict: "too-early", skill: "back-blows",
    why: said("While he is awake, blows on the back and thrusts help him. Compressions come when he no longer reacts.", "Còn tỉnh thì vỗ lưng và ép bụng. Khi không còn phản ứng mới ép tim.", "rcuk-first-aid"),
  },
  {
    key: "push-awake", acts: ["compress", "resume-compressions"], states: ANY, verdict: "harmful", skill: "compressions",
    why: said("He is awake and his heart beats. Compressions can break ribs.", "Người bệnh đang tỉnh, tim vẫn đập. Ép tim có thể làm gãy xương sườn.", "brc-not-breathing"),
  },
  {
    key: "breaths-child", acts: ["rescue-breaths"], states: ARREST, who: ["child", "baby"], verdict: "right", skill: "child-compressions",
    why: said("Yes. Oxygen is what a child lacks: five breaths first, and later two after every 30 pushes.", "Đúng. Điều trẻ thiếu là oxy: thổi năm hơi trước, sau đó cứ 30 lần ép thì thổi hai hơi.", "rcuk-children", "sja-child-cpr"),
  },
  {
    key: "breaths-after-push", acts: ["rescue-breaths"], states: ARREST, after: ["compress"], verdict: "right", skill: "compressions",
    why: said("If you have learned it: two breaths after every 30 pushes, and then your hands at once again.", "Nếu đã học: cứ 30 lần ép thì thổi hai hơi, rồi ép lại liền.", "rcuk-bls", "skds-cardiac-arrest"),
  },
  {
    key: "breaths-first", acts: ["rescue-breaths"], states: ARREST, verdict: "too-early", skill: "compressions",
    why: said("For an adult the pushes come first. The blood still holds some oxygen.", "Với người lớn thì ép tim trước. Trong máu vẫn còn oxy.", "rcuk-questions", "rcuk-bls"),
  },
  {
    key: "breaths-not-needed", acts: ["rescue-breaths"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("Breaths belong to compressions, when somebody neither answers nor breathes normally.", "Thổi ngạt đi chung với ép tim, khi người bệnh không trả lời và thở không bình thường.", "rcuk-bls"),
  },
  {
    key: "swap", acts: ["swap"], states: ARREST, after: ["compress"], verdict: "right", skill: "compressions",
    why: said("Pushing gets weak before you feel it. Change every one to two minutes, without a gap.", "Tay yếu đi trước khi bạn kịp nhận ra. Cứ một tới hai phút đổi người, đừng để hở.", "sja-cpr", "msd-cpr"),
  },
  {
    key: "swap-wound", acts: ["swap"], states: WOUND, verdict: "right", skill: "wound-pressure",
    why: said("Let the other hands go on top of yours, and only then pull yours away.", "Để tay người kia đè lên tay bạn trước, rồi bạn mới rút tay ra.", "brc-bleeding"),
  },
  {
    key: "swap-early", acts: ["swap"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("There is nothing to take over yet. Give this person another task.", "Chưa có gì để thay. Giao cho người đó việc khác đi.", "sja-cpr"),
  },

  /* ----------------------------------------------------- defibrillator */
  {
    key: "machine-is-here", acts: ["send-for-aed", "fetch-aed"], states: ANY, aed: ["here", "pads-on", "analysing", "shock-advised", "no-shock"], verdict: "useless", skill: "defibrillator-round",
    why: said("The machine is here already.", "Máy đã có ở đây rồi.", "rcuk-bls"),
  },
  {
    key: "send-for-machine", acts: ["send-for-aed"], states: [...ARREST, "unresponsive-unchecked"], verdict: "right", skill: "defibrillator-round",
    why: said("Every minute without a shock lowers the chance to survive by about a tenth. The operator knows where a machine is.", "Cứ mỗi phút chưa sốc điện thì cơ hội sống giảm khoảng mười phần trăm. Điều phối viên có thể biết chỗ có máy.", "erc-everyone", "sja-defibrillator"),
    within: { seconds: 90, basis: "game" },
  },
  {
    key: "fetch-while-other-pushes", acts: ["fetch-aed"], states: ARREST, pushing: ["other"], verdict: "right", skill: "defibrillator-round",
    why: said("Somebody else is pushing, so you can run.", "Có người khác đang ép tim, nên bạn chạy đi lấy được.", "sja-defibrillator"),
  },
  {
    key: "fetch-alone", acts: ["fetch-aed"], states: [...ARREST, "unresponsive-unchecked"], verdict: "harmful", skill: "defibrillator-round",
    why: said("While you run, nobody pushes. Send somebody else, or stay and push.", "Bạn chạy đi thì không còn ai ép tim. Nhờ người khác đi, còn bạn ở lại ép.", "sja-defibrillator"),
  },
  {
    key: "machine-for-awake", acts: ["send-for-aed", "fetch-aed"], states: ["awake-unwell", "unresponsive-breathing", "answers-again"], verdict: "too-early", skill: "defibrillator-round",
    why: said("It is good to know where it hangs. It is used only when he no longer answers and does not breathe normally.", "Biết sẵn chỗ để máy là tốt. Nhưng chỉ dùng khi người bệnh không trả lời và thở không bình thường.", "rcuk-bls"),
  },
  {
    key: "machine-not-needed", acts: ["send-for-aed", "fetch-aed"], states: ANY, verdict: "useless", skill: "defibrillator-round",
    why: said("The machine is for a heart that has stopped. This person needs something else now.", "Máy này dành cho người ngưng tim. Người này đang cần việc khác.", "rcuk-bls"),
  },
  {
    key: "bare", acts: ["bare-chest"], states: ARREST, aed: ["here"], verdict: "right", skill: "defibrillator-round",
    why: said("The pads hold only on bare, dry skin.", "Miếng dán chỉ dính trên da trần và khô.", "rcuk-bls", "sja-defibrillator"),
  },
  {
    key: "bare-too-early", acts: ["bare-chest"], states: ARREST, verdict: "too-early", skill: "defibrillator-round",
    why: said("For pushing he does not have to be undressed. Do it when the machine is here.", "Ép tim thì không cần cởi áo. Có máy rồi hãy cởi.", "rcuk-bls"),
  },
  {
    key: "pads-on-shirt", acts: ["place-pads"], states: ARREST, aed: ["here"], without: ["bare-chest"], verdict: "useless", skill: "defibrillator-round",
    why: said("Through the shirt the machine cannot work. Bare the chest first.", "Dán qua áo thì máy không có tác dụng. Để trần ngực trước đã.", "sja-breasts", "rcuk-bls"),
  },
  {
    key: "pads-child", acts: ["place-pads"], states: ARREST, aed: ["here"], who: ["child", "baby"], verdict: "right", skill: "defibrillator-round",
    why: said("Under about eight years one pad goes on the middle of the chest and the other on the back between the shoulder blades. Switch the child mode on, if there is one.", "Dưới khoảng tám tuổi thì dán một miếng giữa ngực, miếng kia sau lưng, giữa hai bả vai. Máy có chế độ trẻ em thì bật lên.", "rcuk-children", "sja-child-cpr"),
  },
  {
    key: "pads", acts: ["place-pads"], states: ARREST, aed: ["here"], verdict: "right", skill: "defibrillator-round",
    why: said("One below the right collarbone, one on the left side below the armpit, while somebody goes on pushing.", "Một miếng dưới xương đòn phải, một miếng bên sườn trái dưới nách, trong lúc người kia vẫn ép.", "rcuk-bls"),
  },
  {
    key: "clear", acts: ["stand-clear"], states: ARREST, aed: ["analysing", "shock-advised"], verdict: "right", skill: "defibrillator-round",
    why: said("Nobody touches him while the machine thinks and while it shocks.", "Lúc máy phân tích và lúc sốc điện thì không ai được chạm vào người bệnh.", "rcuk-bls"),
  },
  {
    key: "shock-touching", acts: ["shock"], states: ARREST, aed: ["shock-advised"], without: ["stand-clear"], verdict: "harmful", skill: "defibrillator-round",
    why: said("Somebody may still be touching him. Look along his body and call out first.", "Có thể còn người đang chạm vào. Nhìn một lượt và hô tránh ra trước đã.", "rcuk-bls"),
  },
  {
    key: "shock", acts: ["shock"], states: ARREST, aed: ["shock-advised"], verdict: "right", skill: "defibrillator-round",
    why: said("Now, and then your hands go back at once.", "Bấm đi, rồi đặt tay ép lại liền.", "rcuk-bls"),
    within: { seconds: 300, basis: "source", why: said("Used within the first three to five minutes, a defibrillator saves far more people.", "Dùng máy sốc tim trong ba tới năm phút đầu thì cứu được nhiều người hơn hẳn.", "metro-aed") },
  },
  {
    key: "machine-idle", acts: ["bare-chest", "place-pads", "stand-clear", "shock"], states: ARREST, verdict: "too-early", skill: "defibrillator-round",
    why: said("The machine has not asked for that. Until it does, push.", "Máy chưa kêu làm bước đó. Chưa kêu thì cứ ép tim.", "rcuk-bls"),
  },
  {
    key: "machine-wrong-person", acts: ["bare-chest", "place-pads", "stand-clear", "shock"], states: ANY, verdict: "useless", skill: "defibrillator-round",
    why: said("Pads are for somebody who does not answer and does not breathe normally.", "Miếng dán chỉ dành cho người không trả lời và thở không bình thường.", "rcuk-bls"),
  },

  /* ----------------------------------------------------------- choking */
  {
    key: "ask-choking", acts: ["ask-choking"], states: CHOKES, verdict: "right", skill: "back-blows",
    why: said("Now you know it. Somebody who can answer you gets air.", "Giờ bạn biết rồi. Còn trả lời được là còn thở được.", "rcuk-first-aid", "sja-choking"),
    within: { seconds: 10, basis: "game" },
  },
  {
    key: "cough-on", acts: ["encourage-cough"], states: ["awake-coughing"], verdict: "right", skill: "back-blows",
    why: said("A strong cough often brings it up by itself. Stay close.", "Ho mạnh thì nhiều khi tự văng ra. Cứ đứng sát bên.", "medline-choking", "rcuk-first-aid"),
  },
  {
    key: "cough-gone", acts: ["encourage-cough"], states: ["awake-cannot-cough"], verdict: "useless", skill: "back-blows",
    why: said("He cannot cough any more. Now he needs your blows.", "Người bệnh hết ho nổi rồi. Giờ cần bạn vỗ lưng.", "rcuk-first-aid"),
  },
  { key: "blows-too-early", acts: ["back-blows", "abdominal-thrusts", "chest-thrusts"], states: ["awake-coughing"], verdict: "too-early", skill: "back-blows", why: ADVICE["squeeze-while-coughing"].why },
  {
    key: "blows-baby", acts: ["back-blows"], states: ["awake-cannot-cough"], who: ["baby"], verdict: "right", skill: "baby-choking",
    why: said("Face down on your forearm, the head low and held in your hand. Up to five blows between the shoulder blades.", "Cho bé nằm sấp trên cẳng tay, đầu thấp, tay đỡ đầu. Vỗ giữa hai bả vai, tối đa năm cái.", "rcuk-children", "sja-baby-choking"),
    within: { seconds: 20, basis: "game" },
  },
  {
    key: "blows", acts: ["back-blows"], states: ["awake-cannot-cough"], verdict: "right", skill: "back-blows",
    why: said("Bent forward, with the heel of the hand between the shoulder blades, up to five. Look after each one.", "Cho cúi người, dùng gót bàn tay vỗ giữa hai bả vai, tối đa năm cái. Mỗi cái đều nhìn coi ra chưa.", "rcuk-first-aid", "sja-choking"),
    within: { seconds: 20, basis: "game" },
  },
  { key: "belly-pregnant", acts: ["abdominal-thrusts"], states: ["awake-cannot-cough"], who: ["pregnant"], verdict: "harmful", skill: "abdominal-thrusts", why: ADVICE["squeeze-pregnant-belly"].why },
  { key: "belly-baby", acts: ["abdominal-thrusts"], states: ["awake-cannot-cough"], who: ["baby"], verdict: "harmful", skill: "baby-choking", why: ADVICE["squeeze-baby-belly"].why },
  {
    key: "thrusts-too-early", acts: ["abdominal-thrusts", "chest-thrusts"], states: ["awake-cannot-cough"], without: ["back-blows"], verdict: "too-early", skill: "abdominal-thrusts",
    why: said("Five blows on the back come first. Often they are enough.", "Vỗ lưng năm cái trước đã. Nhiều khi vậy là đủ.", "rcuk-first-aid", "brc-choking"),
  },
  {
    key: "chest-thrusts", acts: ["chest-thrusts"], states: ["awake-cannot-cough"], who: ["pregnant", "baby"], verdict: "right", skill: "abdominal-thrusts",
    why: said("On the breastbone, never on this belly. Up to five.", "Ấn ở xương ức, tuyệt đối không ép bụng người này. Tối đa năm cái.", "medline-choking", "rcuk-children"),
  },
  {
    // Australia and New Zealand teach it for everybody, others only where the belly is not possible. See "belly-or-chest" in differences.ts.
    key: "chest-thrusts-adult", acts: ["chest-thrusts"], states: ["awake-cannot-cough"], verdict: "right", skill: "abdominal-thrusts",
    why: said("This can bring it out as well. If your arms reach around him, most guidelines take the belly: between the belly button and the breastbone.", "Cách này cũng có thể làm vật đó văng ra. Nếu ôm hết người thì đa số hướng dẫn chọn ép bụng: chỗ giữa rốn và xương ức.", "anzcor-airway", "rcuk-first-aid", "medline-choking"),
  },
  {
    key: "thrusts", acts: ["abdominal-thrusts"], states: ["awake-cannot-cough"], verdict: "right", skill: "abdominal-thrusts",
    why: said("Sharply inwards and upwards, up to five. Then the blows again.", "Giật mạnh vào trong và lên trên, tối đa năm cái. Rồi vỗ lưng lại.", "rcuk-first-aid", "sja-choking"),
  },
  {
    key: "stop-when-clear", acts: ["back-blows", "abdominal-thrusts", "chest-thrusts"], states: ["choking-cleared"], verdict: "harmful", skill: "abdominal-thrusts",
    why: said("He gets air again. Stop at once.", "Người bệnh thở lại được rồi. Ngưng liền.", "rcuk-children", "sja-baby-choking"),
  },
  {
    key: "thrusts-breathing", acts: ["back-blows", "abdominal-thrusts", "chest-thrusts"], states: ["unresponsive-breathing"], emergency: ["choking"], verdict: "harmful", skill: "recovery-position",
    why: said("He breathes again. Stop, turn him onto the side and watch his breathing.", "Người bệnh thở lại rồi. Ngưng lại, cho nằm nghiêng và canh nhịp thở.", "rcuk-children", "sja-recovery"),
  },
  {
    key: "thrusts-limp-child", acts: ["back-blows", "abdominal-thrusts", "chest-thrusts"], states: DOWN, emergency: ["choking"], who: ["child", "baby"], verdict: "useless", skill: "child-compressions",
    why: said("Blows and thrusts are for a child that is awake. Lay it down: five breaths, and then push on the chest.", "Vỗ lưng, ép bụng hay ấn ngực chỉ dành cho trẻ còn tỉnh. Đặt bé nằm xuống: thổi năm hơi rồi ép tim.", "rcuk-children"),
  },
  {
    key: "thrusts-limp", acts: ["back-blows", "abdominal-thrusts", "chest-thrusts"], states: DOWN, emergency: ["choking"], verdict: "useless", skill: "compressions",
    why: said("Blows and thrusts are for somebody who is awake. Lay him down and push on the chest.", "Vỗ lưng, ép bụng chỉ dành cho người còn tỉnh. Đặt nằm xuống và ép tim.", "rcuk-first-aid", "medline-choking"),
  },
  {
    key: "not-choking", acts: ["ask-choking", "encourage-cough", "back-blows", "abdominal-thrusts", "chest-thrusts"], states: ANY, verdict: "useless", skill: "back-blows",
    why: said("Nothing is stuck in the airway here. This is for somebody who was eating and suddenly gets no air.", "Ở đây không có gì mắc trong đường thở. Cách này dành cho người đang ăn mà bỗng không thở được.", "rcuk-first-aid"),
  },
  {
    key: "look-in-mouth", acts: ["look-in-mouth"], states: [...ARREST, "awake-cannot-cough"], emergency: ["choking"], verdict: "right", skill: "back-blows",
    why: said("Take out only what you can see clearly, and do not stop for long.", "Chỉ lấy ra thứ bạn thấy rõ, và đừng dừng lâu.", "rcuk-children", "msd-choking"),
  },
  {
    key: "mouth-is-free", acts: ["look-in-mouth"], states: ANY, verdict: "useless", skill: "compressions",
    why: said("There is nothing to find there. Other things matter more now.", "Trong miệng không có gì. Lúc này có việc khác quan trọng hơn.", "rcuk-bls"),
  },
  { key: "blind-finger", acts: ["blind-finger-sweep"], states: ANY, verdict: "harmful", skill: "back-blows", why: ADVICE["finger-in-mouth"].why },

  /* ---------------------------------------------------------- bleeding */
  {
    key: "press-beside", acts: ["press-wound"], states: BLEEDS, object: true, verdict: "right", skill: "wound-pressure",
    why: said("Press on both sides of what sticks in it, never on it.", "Đè ở hai bên vật đang cắm, đừng đè lên nó.", "sja-bleeding", "skds-bleeding"),
    within: { seconds: 20, basis: "game" },
  },
  {
    key: "press", acts: ["press-wound"], states: BLEEDS, verdict: "right", skill: "wound-pressure",
    why: said("Both hands on the spot where the blood comes from, as hard as you can, and do not let go.", "Hai tay đè ngay chỗ máu chảy ra, đè hết sức, đừng buông.", "acs-bleeding", "who-first-aid"),
    within: { seconds: 20, basis: "game" },
  },
  {
    key: "keep-pressing", acts: ["press-wound"], states: ["bleeding-held"], verdict: "right", skill: "wound-pressure",
    why: said("It holds, because you press. Stay on it until the crew takes over.", "Máu ngưng là nhờ bạn đè. Cứ giữ tới khi nhân viên cấp cứu tới thay.", "brc-bleeding"),
  },
  {
    key: "press-and-push", acts: ["press-wound", "pack-wound"], states: ARREST, emergency: ["bleeding"], pushing: ["player", "other"], verdict: "right", skill: "wound-pressure",
    why: said("One pushes on the chest, another keeps the wound closed.", "Một người ép tim, người kia vẫn đè vết thương.", "sja-bleeding", "who-first-aid"),
  },
  {
    key: "push-before-press", acts: ["press-wound", "pack-wound"], states: ARREST, emergency: ["bleeding"], verdict: "useless", skill: "compressions",
    why: said("He no longer breathes. Begin compressions and let somebody else press on the wound.", "Người bệnh hết thở rồi. Bắt đầu ép tim và nhờ người khác đè vết thương.", "sja-bleeding", "rcuk-bls"),
  },
  {
    key: "pack-limb", acts: ["pack-wound"], states: BLEEDS, object: true, verdict: "harmful", skill: "wound-pressure",
    why: said("Something sticks in the wound. Push nothing in beside it, press from both sides.", "Đang có vật cắm trong vết thương. Đừng nhét gì thêm, chỉ đè hai bên.", "sja-bleeding", "who-first-aid"),
  },
  {
    key: "pack", acts: ["pack-wound"], states: BLEEDS, verdict: "right", skill: "wound-pressure",
    why: said("In a deep wound clean cloth goes down to where it bleeds, and then you press on it with both hands. This is for the neck, the armpit, the groin, an arm or a leg. An open wound in the chest is left open.", "Vết thương sâu thì nhét vải sạch xuống tận chỗ chảy máu, rồi đè lên bằng hai tay. Cách này dành cho cổ, nách, bẹn, tay hoặc chân. Vết thương hở ở ngực thì để hở.", "acs-bleeding", "icrc-first-aid", "rcuk-first-aid"),
  },
  {
    key: "bandage-held", acts: ["dress-wound"], states: ["bleeding-held"], verdict: "right", skill: "wound-pressure",
    why: said("It is under control. A tight bandage over the cloth keeps up the pressure.", "Máu đã cầm. Quấn băng chặt bên ngoài lớp vải để giữ lực đè.", "rcuk-first-aid", "who-first-aid"),
  },
  {
    key: "bandage-early", acts: ["dress-wound"], states: BLEEDS, verdict: "too-early", skill: "wound-pressure",
    why: said("A bandage alone does not hold this. Press first, and bandage when the bleeding is under control.", "Chỉ băng thôi thì không cầm nổi. Đè trước, cầm được máu rồi mới băng.", "rcuk-first-aid", "skds-bleeding"),
  },
  {
    key: "tourniquet-torso", acts: ["tourniquet"], states: [...WOUND, ...DOWN], emergency: ["bleeding"], limb: false, verdict: "harmful", skill: "wound-pressure",
    why: said("A tourniquet works only on an arm or a leg. At the neck, the armpit or the groin you fill the wound with cloth and press. A hole in the chest stays open.", "Ga rô chỉ dùng cho tay hoặc chân. Ở cổ, nách hoặc bẹn thì nhét vải vào vết thương rồi đè. Vết thương hở ở ngực thì để hở, đừng bịt.", "icrc-first-aid", "acs-bleeding", "rcuk-first-aid"),
  },
  {
    key: "tourniquet", acts: ["tourniquet"], states: ["awake-bleeding-through", "awake-pale-confused", ...ARREST], emergency: ["bleeding"], verdict: "right", skill: "wound-pressure",
    why: said("Pressure does not hold it, so now the band: five to seven centimetres from the wound, on the side towards the body, and never on a joint, tight until it stops, and write down the time.", "Đè không cầm được thì tới lúc dùng ga rô: cột cách vết thương 5 tới 7 cm về phía thân người, không cột ngay khớp, siết tới khi ngưng chảy, rồi ghi giờ.", "rcuk-first-aid", "sja-life-bleeding"),
    within: { seconds: 120, basis: "game" },
  },
  { key: "tourniquet-early", acts: ["tourniquet"], states: ["awake-bleeding", "bleeding-held"], verdict: "too-early", skill: "wound-pressure", why: ADVICE["tie-it-off-at-once"].why },
  { key: "loosen", acts: ["loosen-tourniquet"], states: ANY, verdict: "harmful", skill: "wound-pressure", why: ADVICE["loosen-tourniquet"].why },
  {
    key: "lift-and-press", acts: ["lift-limb"], states: WOUND, after: ["press-wound"], limb: true, verdict: "right", skill: "wound-pressure",
    why: said("It can help a little, as long as your hands stay on the wound.", "Có giúp được chút ít, miễn là tay bạn vẫn đè lên vết thương.", "who-first-aid"),
  },
  { key: "only-lift", acts: ["lift-limb"], states: WOUND, verdict: "useless", skill: "wound-pressure", why: ADVICE["just-raise-it"].why },
  { key: "pull-out", acts: ["remove-object"], states: ANY, verdict: "harmful", skill: "wound-pressure", why: ADVICE["pull-it-out"].why },
  { key: "rinse", acts: ["rinse-wound"], states: ANY, verdict: "harmful", skill: "wound-pressure", why: ADVICE["rinse-it-first"].why },
  { key: "tobacco", acts: ["put-something-on-wound"], states: ANY, verdict: "harmful", skill: "wound-pressure", why: ADVICE["tobacco-on-wound"].why },
  {
    key: "no-wound", acts: ["press-wound", "pack-wound", "dress-wound", "tourniquet", "lift-limb"], states: ANY, verdict: "useless", skill: "wound-pressure",
    why: said("There is no bleeding that has to be stopped here.", "Ở đây không có chỗ nào chảy máu cần cầm.", "rcuk-first-aid"),
  },

  /* ---------------------------------------------------- how he lies */
  {
    key: "side-in-arrest", acts: ["recovery-position"], states: ARREST, verdict: "harmful", skill: "recovery-position",
    why: said("He does not breathe normally. On his side nobody can push. He stays on his back.", "Người bệnh thở không bình thường. Nằm nghiêng thì không ép tim được. Phải để nằm ngửa.", "rcuk-first-aid"),
  },
  {
    key: "side-unchecked", acts: ["recovery-position"], states: ["unresponsive-unchecked"], verdict: "too-early", skill: "recovery-position",
    why: said("Look at the breathing first. Only somebody who breathes normally goes onto the side.", "Coi nhịp thở trước. Chỉ người còn thở bình thường mới cho nằm nghiêng.", "rcuk-first-aid", "sja-recovery"),
  },
  {
    key: "side-after-fall", acts: ["recovery-position", "lay-down"], states: ["unresponsive-breathing"], fell: true, verdict: "useless", skill: "recovery-position",
    why: said("After a fall like this his neck may be hurt. Leave him as he lies and hold the head still, as long as the airway is free.", "Té như vậy có thể bị thương ở cổ. Cứ để yên và giữ đầu đừng cho xoay, miễn là đường thở còn thông.", "rcuk-first-aid"),
  },
  {
    key: "side", acts: ["recovery-position"], states: ["unresponsive-breathing"], verdict: "right", skill: "recovery-position",
    why: said("On the side his airway stays open, and vomit can run out. Look at his breathing every minute.", "Nằm nghiêng thì đường thở thông và đồ ói chảy ra được. Mỗi phút coi nhịp thở một lần.", "sja-recovery", "rcuk-children"),
    within: { seconds: 60, basis: "game" },
  },
  {
    key: "side-awake-again", acts: ["recovery-position"], states: ["answers-again"], verdict: "right", skill: "recovery-position",
    why: said("Good. He is still drowsy, and on the side he is safe. If pads are on his chest, leave them there.", "Tốt. Người bệnh còn lơ mơ, nằm nghiêng là an toàn. Nếu đã dán máy thì để nguyên miếng dán.", "sja-defibrillator"),
  },
  {
    key: "side-not-now", acts: ["recovery-position"], states: ANY, verdict: "useless", skill: "recovery-position",
    why: said("He is awake. The side is for somebody who does not answer but breathes.", "Người bệnh đang tỉnh. Nằm nghiêng dành cho người gọi không trả lời mà còn thở.", "sja-recovery"),
  },
  {
    key: "lie-with-wound", acts: ["lay-down", "raise-legs", "keep-warm"], states: WOUND, after: ["press-wound"], verdict: "right", skill: "wound-pressure",
    why: said("Lying flat, the legs up and covered, more blood reaches his heart and brain. Your hands stay on the wound.", "Nằm xuống, kê chân cao, đắp ấm thì máu về tim và lên não nhiều hơn. Tay bạn vẫn đè vết thương.", "brc-bleeding", "sja-bleeding"),
  },
  {
    key: "lie-before-press", acts: ["lay-down", "raise-legs", "keep-warm"], states: WOUND, verdict: "too-early", skill: "wound-pressure",
    why: said("Press first. Then somebody else can lay him down and cover him.", "Đè vết thương trước. Rồi nhờ người khác cho nằm xuống và đắp ấm.", "brc-bleeding", "who-first-aid"),
  },
  {
    key: "legs-in-arrest", acts: ["raise-legs", "keep-warm"], states: ARREST, verdict: "useless", skill: "compressions",
    why: said("His heart does not beat. Only pushing moves the blood.", "Tim không đập. Chỉ có ép tim mới làm máu chảy.", "rcuk-questions"),
  },
  {
    key: "back-while-breathing", acts: ["lay-down"], states: ["unresponsive-breathing"], verdict: "useless", skill: "recovery-position",
    why: said("He breathes normally. On his back the tongue or vomit can close the airway, so turn him onto the side.", "Người bệnh thở bình thường. Nằm ngửa thì lưỡi hoặc đồ ói có thể bít đường thở, nên hãy cho nằm nghiêng.", "brc-breathing", "sja-recovery"),
  },
  {
    key: "flat-on-back", acts: ["lay-down"], states: [...ARREST, "unresponsive-unchecked"], verdict: "right", skill: "compressions",
    why: said("Flat on the back, so that you can see the chest and push.", "Để nằm ngửa thẳng, bạn mới nhìn được ngực và ép tim được.", "erc-everyone", "skds-cardiac-arrest"),
  },
  { key: "sit-up-down", acts: ["sit-up"], states: DOWN, verdict: "harmful", skill: "compressions", why: ADVICE["sit-him-up"].why },
  {
    key: "comfortable", acts: ["sit-up", "lay-down", "keep-warm"], states: ["awake-unwell", "answers-again", "choking-cleared"], verdict: "right", skill: "compressions",
    why: said("Let him sit or lie as it is easiest for him, and stay beside him.", "Để người bệnh ngồi hoặc nằm sao cho dễ chịu nhất, và ở bên cạnh.", "rcuk-first-aid"),
  },
  {
    key: "lay-down-choking", acts: ["lay-down", "sit-up", "raise-legs", "keep-warm"], states: CHOKES, verdict: "useless", skill: "back-blows",
    why: said("He needs air. Let him stand and lean forward.", "Người bệnh cần thở. Để đứng và cúi người tới trước.", "sja-choking"),
  },
  {
    key: "sit-with-wound", acts: ["sit-up"], states: WOUND, verdict: "useless", skill: "wound-pressure",
    why: said("Lying down is better. Sitting he faints more easily.", "Nằm xuống tốt hơn. Ngồi thì dễ xỉu.", "brc-breathing", "brc-bleeding"),
  },
  {
    key: "legs-otherwise", acts: ["raise-legs", "keep-warm"], states: ANY, verdict: "useless", skill: "recovery-position",
    why: said("That is not what he needs most now. Look at how he breathes.", "Đó chưa phải việc cần nhất lúc này. Hãy coi nhịp thở.", "rcuk-first-aid"),
  },
  {
    key: "talk-to-him", acts: ["reassure"], states: AWAKE, verdict: "right", skill: "compressions",
    why: said("A calm voice helps him. Say your name and what you are going to do.", "Giọng nói bình tĩnh giúp người bệnh đỡ hoảng. Nói tên bạn và bạn sắp làm gì.", "sja-hard-moments", "icrc-first-aid"),
  },
  {
    key: "talk-to-others", acts: ["reassure"], states: DOWN, verdict: "right", skill: "compressions",
    why: said("Talk to the family while your hands go on. Give the most frightened one a small task.", "Vừa làm vừa trấn an người nhà. Ai hoảng nhất thì giao cho một việc nhỏ.", "sja-hard-moments", "icrc-first-aid"),
  },
];

/** The acts that nobody should ever learn from this game as good ones. */
export const NEVER_RIGHT: readonly ActId[] = [
  "check-pulse", "blind-finger-sweep", "loosen-tourniquet", "remove-object", "rinse-wound", "put-something-on-wound",
  "slap-face", "splash-water", "give-water", "ride-to-hospital-on-motorbike", "prick-fingers", "rub-oil", "coin-rubbing", "put-something-between-teeth", "leave",
];
