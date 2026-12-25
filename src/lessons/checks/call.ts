import { said, text } from "../say";
import type { Check } from "./types";

const aloud = (en: string, vi: string) => ({ with: "voice" as const, say: text(en, vi) });

export const CALL: Check[] = [
  {
    id: "park-without-number",
    topic: "call",
    story: text("In the park a woman has collapsed. The operator asks for the address. There is no house number here.", "Trong công viên có chị ngã quỵ. Điều phối viên hỏi địa chỉ. Ở đây làm gì có số nhà."),
    question: text("What do you say?", "Bạn nói sao?"),
    answers: [
      { text: text("I don't know, somewhere in the park", "Tôi không biết, đâu đó trong công viên"), right: false, say: said("Then the ambulance searches. Say what can be seen from the street.", "Vậy xe phải đi kiếm. Hãy nói cái gì nhìn từ ngoài đường thấy được.", "nhs-call") },
      { text: text("The name of the park, the nearest gate and what stands beside us", "Tên công viên, cổng gần nhất và cái gì ở kế bên"), right: true, say: said("Yes. Something that is easy to find is as good as a house number, and the gate is where they can stop.", "Đúng. Chỗ nào dễ nhận ra thì cũng tốt như số nhà, còn cổng là chỗ xe dừng được.", "nhs-call", "nguyen-tri-phuong-115") },
      { text: text("My home address", "Địa chỉ nhà tôi"), right: false, say: said("The ambulance goes to the place you name.", "Bạn nói chỗ nào thì xe tới chỗ đó.", "nhs-call", "center-115") },
    ],
    then: { story: text("Look around you, now.", "Nhìn quanh bạn ngay bây giờ."), do: aloud("Say aloud where you are, so that a stranger could find you.", "Nói lớn bạn đang ở đâu, sao cho người lạ cũng tìm ra.") },
  },
  {
    id: "so-many-questions",
    topic: "call",
    story: text("Your father lies on the floor. The operator asks for his age, what happened, how he breathes. You are getting angry: just send the car.", "Ba bạn nằm dưới sàn. Điều phối viên hỏi bao nhiêu tuổi, bị sao, thở thế nào. Bạn bắt đầu bực: cho xe tới lẹ đi chứ."),
    question: text("What do you do?", "Bạn làm gì?"),
    answers: [
      { text: text("Hang up and drive him myself", "Cúp máy, tự chở ba đi"), right: false, say: said("Do not hang up. She is telling you how to help him right now.", "Đừng cúp máy. Người ta đang chỉ bạn cứu ba ngay lúc này.", "skds-street") },
      { text: text("Answer briefly, she is helping while the car is on its way", "Trả lời ngắn gọn, xe vẫn đang đi trong lúc hỏi"), right: true, say: said("Yes. In an emergency one asks and guides you while another sends the ambulance.", "Đúng. Ca khẩn cấp có hai người: một người hỏi và hướng dẫn, người kia điều xe.", "center-115", "rcuk-bls") },
      { text: text("Shout the address once more and hang up", "Hét lại địa chỉ rồi cúp máy"), right: false, say: said("Wait until the operator ends the call.", "Chờ điều phối viên cúp máy trước.", "nguyen-tri-phuong-115") },
    ],
    then: { story: text("She asks: does he breathe normally?", "Điều phối viên hỏi: ba bạn thở có bình thường không?"), do: aloud("Answer aloud in one sentence: he does not answer, and how he breathes.", "Trả lời lớn trong một câu: ba không trả lời, và ba thở thế nào.") },
  },
  {
    id: "first-sentence",
    topic: "call",
    story: text("The operator picks up. Your battery shows two percent.", "Tổng đài bắt máy. Pin điện thoại còn hai phần trăm."),
    question: text("What is your first sentence?", "Câu đầu tiên bạn nói gì?"),
    answers: [
      { text: text("Where we are", "Chỗ mình đang ở"), right: true, say: said("Yes. With the place alone they can already set off.", "Đúng. Chỉ cần biết chỗ là xe đã đi được.", "nhs-call", "center-115") },
      { text: text("What he ate today", "Hôm nay ông ấy ăn gì"), right: false, say: said("That comes much later, if at all.", "Chuyện đó để sau, có khi không cần.", "sja-questions") },
      { text: text("My name and since when I know him", "Tên tôi và quen ông ấy bao lâu"), right: false, say: said("Your number helps if the line breaks. The place comes first.", "Số điện thoại thì có ích nếu rớt mạng. Nhưng phải nói mình đang ở đâu trước đã.", "nhs-call", "nguyen-tri-phuong-115") },
    ],
    then: { story: text("You have ten seconds.", "Bạn có mười giây."), do: aloud("Say aloud: the place, what happened, how he breathes.", "Nói lớn: ở đâu, bị gì, thở thế nào.") },
  },
  {
    id: "something-changed",
    topic: "call",
    story: text("You called eight minutes ago because of chest pain. The call is over. Now your neighbour no longer answers.", "Tám phút trước bạn gọi cấp cứu vì bác hàng xóm đau ngực. Cuộc gọi đã xong. Giờ gọi bác không trả lời nữa."),
    question: text("Do you call again?", "Có gọi lại không?"),
    answers: [
      { text: text("No, they are on their way already", "Không, xe đang tới rồi mà"), right: false, say: said("They think that he is awake. Tell them that it has changed.", "Người ta tưởng bác còn tỉnh. Phải báo là tình trạng đã đổi.", "nhs-call") },
      { text: text("Yes, on speaker, while I look at his breathing", "Có, bật loa ngoài, vừa gọi vừa coi bác còn thở không"), right: true, say: said("Yes. Call again whenever his state changes.", "Đúng. Hễ tình trạng thay đổi là gọi lại.", "nhs-call", "rcuk-bls") },
      { text: text("Later, when I know more", "Để lát nữa biết rõ hơn rồi gọi"), right: false, say: said("You know enough: he does not answer.", "Biết vậy là đủ rồi: bác không trả lời.", "rcuk-bls") },
    ],
    then: { story: text("He does not breathe normally. The line is open.", "Bác thở không bình thường. Điều phối viên đang nghe máy."), do: { with: "compressions", seconds: 30, say: text("Say it aloud once, then push for thirty seconds.", "Nói lớn một lần, rồi ép tim ba mươi giây.") } },
  },
  {
    id: "deep-in-the-alley",
    topic: "call",
    story: text("Your house stands deep in an alley, too narrow for a car. The ambulance is on its way. Your cousin and a neighbour are with you.", "Nhà bạn nằm sâu trong hẻm, xe hơi không vào được. Xe cấp cứu đang tới. Bên cạnh có em họ và một chú hàng xóm."),
    question: text("How do they find you?", "Làm sao họ tìm ra nhà bạn?"),
    answers: [
      { text: text("They have a map, they will manage", "Họ có bản đồ, tự tìm được"), right: false, say: said("In a narrow alley minutes are lost at the door.", "Hẻm nhỏ thì dễ mất mấy phút mới tới cửa.", "nguyen-tri-phuong-115") },
      { text: text("I go to the street myself and wait", "Tôi tự ra đường đứng chờ"), right: false, say: said("You stay with the patient. Send somebody else.", "Bạn ở lại với người bệnh. Nhờ người khác đi.", "nhs-call", "rcuk-bls") },
      { text: text("The neighbour waits at the entrance and leads them in", "Nhờ chú hàng xóm ra đầu hẻm đón và dẫn vào"), right: true, say: said("Yes. Tell the operator too where he stands.", "Đúng. Nói cho điều phối viên biết chú đứng chỗ nào luôn.", "nguyen-tri-phuong-115") },
    ],
    then: { story: text("The operator asks where the car can stop.", "Điều phối viên hỏi xe dừng chỗ nào được."), do: aloud("Describe aloud the way from the street to your own door.", "Tả lớn tiếng đường đi từ ngoài đường vào tới cửa nhà bạn.") },
  },
];
