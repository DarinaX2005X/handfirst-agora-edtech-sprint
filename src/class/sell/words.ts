"use client";

import { type Lang, useLang } from "@/words";

/** The page that explains classes to trainers. It promises nothing that the page of a class does not do. */

const en = {
  title: "For trainers",
  line: "Your learners practise at home before the class, and they can go on for twelve months after it. You see who has shown you a practice, and where the class should begin.",
  make: "Make your first class",
  free: "It is free and needs no account.",
  example: "An example with made-up people",
  room: "An example of a class. People kneel at cushions and push, and some cushions are still empty.",
  when: "When you look",
  moments: { week: "A week before", eve: "The day before", later: "Months later" },

  begin: {
    title: "You know where to begin",
    line: "Before a class nobody can say what people do right already. Here you read it before you open the door: what most of those who practised do wrong, how many they are, and what you can say to them.",
    second: "There is a view of it for the whole room. It shows the scale and the mistake that most of them make, and no names.",
  },

  home: {
    title: "This is what they do at home",
    line: "A lesson of about five minutes, and then a minute with their own hands on a cushion. The site counts the pushes and tells them at once what to change.",
  },

  parts: {
    title: "Your hours go to what only you can teach",
    home: "At home, on a cushion",
    homeList: ["how to see that a heart has stopped", "the call for the ambulance", "100 to 120 pushes a minute", "pushing on without a break", "the steps with a defibrillator"],
    you: "In your class, on a manikin",
    youList: ["how deep to push", "letting the chest come all the way up", "the right place on a chest", "breaths", "the questions people ask only a person"],
    note: "At home the camera of the laptop counts, or a phone under the cushion. How deep and how hard to push they feel on the manikin, with you.",
  },

  year: {
    title: "Once a year is not much",
    line: "In a trial, nurses who work in a hospital practised chest compressions for a few minutes at a time, some of them often and some rarely. Those who practised every month kept the skill best.",
    share: "Of 167 practising hospital nurses, this share still did excellent compressions after twelve months:",
    every: ["Every month", "Every three months", "Every six months", "Once a year"],
    legend: "Each field is a month. The filled ones are those with a practice.",
    honest: "Excellent means that at least nine in ten pushes had the right depth, the right speed and a full release. The nurses had a coach and a manikin that measures.",
    source: "Source",
    after: "After your class the learners stay in it on their own devices. You see who has not shown a practice for five weeks, and a message for their group is ready, with the day of your next course if you like.",
  },

  price: {
    title: "What it costs",
    line: "Learners never pay, and every lesson is open to them, with a class or without one.",
    first: { name: "The first class", price: "Free", line: "With everything in it." },
    one: { name: "One class", line: (n: number) => `Up to ${n} learners, twelve months` },
    ten: { name: "Ten classes", line: "For trainers who teach every month." },
    dong: (price: string) => `${price} in Vietnam`,
    dollars: (price: string) => `${price} everywhere else`,
    inside: [
      "You read where to begin before you open the door",
      "Your learners practise before the class, and for twelve months after it",
      "A picture of the class for the whole room, without names",
      "A message that brings people back to practise, ready to send",
      "A sheet for your files, to print or to save",
    ],
    sum: (one: string) => `A class of 20 at 400,000 dong a seat brings 8 million dong, and Handfirst costs ${one} of them. In Vietnam that is about one seat, in the United States about half of one.`,
    now: "While Handfirst is opening, your classes are free.",
  },

  limits: {
    title: "What stays with you",
    list: [
      { what: "The certificate", why: "You give it. Handfirst never puts a grade on anybody." },
      { what: "The training hours", why: "The rules for first aid at work in Vietnam and in Germany ask for a trainer in the room. The sheet you print says this too." },
      { what: "The examination", why: "Learners decide what they show you, and the numbers come from their own device. Use them as a start for your class." },
      { what: "The rest of the class", why: "Broken bones, burns, carrying people and all the practice on a manikin stay with you." },
    ],
  },

  privacy: {
    title: "What you know about your learners",
    line: "You see the name they choose and the practices they decide to show you. There are no pictures, no addresses and no phone numbers. They can leave at any time, and twelve months after the class everything is deleted.",
  },

  end: { title: "Try it with your next class", line: "Give it a name and a day, and a minute later you have a link and a code for the board." },
};

type Words = typeof en;

const vi: Words = {
  title: "Cho giảng viên",
  line: "Học viên của bạn tập ở nhà trước buổi học, và có thể tập tiếp mười hai tháng sau đó. Bạn thấy ai đã cho coi lần tập, và buổi học nên bắt đầu từ đâu.",
  make: "Mở lớp đầu tiên",
  free: "Miễn phí và không cần tài khoản.",
  example: "Ví dụ với những người không có thật",
  room: "Ví dụ về một lớp học. Nhiều người quỳ bên cái gối và ép tim, vài cái gối còn trống.",
  when: "Bạn xem lúc nào",
  moments: { week: "Trước một tuần", eve: "Tối hôm trước", later: "Ba tháng sau" },

  begin: {
    title: "Bạn biết nên bắt đầu từ đâu",
    line: "Trước buổi học chẳng ai biết học viên đã làm đúng được gì. Ở đây bạn đọc được trước khi mở cửa lớp: đa số những người đã tập còn sai chỗ nào, bao nhiêu người, và bạn có thể nói gì với họ.",
    second: "Có một màn hình riêng để chiếu cho cả phòng coi. Trên đó có thang đo và lỗi mà nhiều người mắc nhất, không có tên ai.",
  },

  home: {
    title: "Ở nhà họ làm như vầy",
    line: "Một bài học khoảng năm phút, rồi một phút tự tay ép trên cái gối. Trang đếm số lần ép và báo ngay cần sửa chỗ nào.",
  },

  parts: {
    title: "Giờ của bạn dành cho những điều chỉ bạn dạy được",
    home: "Ở nhà, với cái gối",
    homeList: ["nhận ra tim đã ngưng đập", "gọi xe cấp cứu", "ép 100 tới 120 lần mỗi phút", "ép liên tục, không nghỉ", "các bước với máy sốc tim"],
    you: "Ở lớp của bạn, với hình nộm",
    youList: ["ép sâu bao nhiêu", "để ngực nở lên hết", "đúng chỗ trên ngực", "thổi ngạt", "những câu người ta chỉ hỏi người thật"],
    note: "Ở nhà thì camera của máy tính đếm, hoặc điện thoại đặt dưới gối. Ép sâu và mạnh bao nhiêu thì họ cảm nhận trên hình nộm, ở lớp của bạn.",
  },

  year: {
    title: "Mỗi năm một lần thì ít quá",
    line: "Trong một thử nghiệm, các điều dưỡng đang làm việc ở bệnh viện tập ép tim mỗi lần vài phút, có nhóm tập dày, có nhóm tập thưa. Nhóm tập mỗi tháng giữ được tay nghề tốt nhất.",
    share: "Trong 167 điều dưỡng đang làm việc ở bệnh viện, tỷ lệ vẫn ép tim xuất sắc sau mười hai tháng:",
    every: ["Mỗi tháng", "Ba tháng một lần", "Sáu tháng một lần", "Mỗi năm một lần"],
    legend: "Mỗi ô là một tháng. Ô tô màu là tháng có tập.",
    honest: "Xuất sắc nghĩa là ít nhất chín trên mười lần ép đủ sâu, đúng nhịp và để ngực nở lên hết. Các điều dưỡng có người hướng dẫn và hình nộm có đo.",
    source: "Nguồn",
    after: "Sau buổi học, học viên vẫn ở trong lớp trên máy của họ. Bạn thấy ai đã năm tuần chưa cho coi lần tập nào, và có sẵn một tin nhắn cho nhóm của lớp, kèm ngày của lớp tiếp theo nếu bạn muốn.",
  },

  price: {
    title: "Giá bao nhiêu",
    line: "Học viên không bao giờ phải trả tiền, và bài học nào cũng mở cho họ, có lớp hay không có lớp.",
    first: { name: "Lớp đầu tiên", price: "Miễn phí", line: "Có đủ mọi thứ như các lớp khác." },
    one: { name: "Một lớp", line: (n) => `Tối đa ${n} học viên, mười hai tháng` },
    ten: { name: "Mười lớp", line: "Dành cho giảng viên tháng nào cũng dạy." },
    dong: (price) => `${price} ở Việt Nam`,
    dollars: (price) => `${price} ở các nước khác`,
    inside: [
      "Bạn biết nên bắt đầu từ đâu trước khi mở cửa lớp",
      "Học viên tập trước buổi học, và tập tiếp được mười hai tháng sau đó",
      "Một màn hình về cả lớp để chiếu cho mọi người coi, không có tên ai",
      "Tin nhắn soạn sẵn để rủ học viên tập lại",
      "Một tờ giấy cho hồ sơ của bạn, in ra hoặc lưu vào máy",
    ],
    sum: (one) => `Lớp 20 người, mỗi người 400.000 đồng, thu về 8 triệu đồng, trong đó Handfirst là ${one}. Ở Việt Nam đó là khoảng một chỗ học, ở Mỹ khoảng nửa chỗ.`,
    now: "Trong thời gian Handfirst mới mở cửa, các lớp của bạn đều miễn phí.",
  },

  limits: {
    title: "Phần của bạn",
    list: [
      { what: "Chứng chỉ", why: "Bạn là người cấp. Handfirst không chấm điểm ai." },
      { what: "Giờ huấn luyện", why: "Quy định về sơ cứu ở nơi làm việc tại Việt Nam và Đức đều đòi hỏi có giảng viên trong phòng. Tờ giấy bạn in ra cũng ghi rõ như vậy." },
      { what: "Phần thi", why: "Học viên tự chọn cho bạn coi gì, và các con số đến từ máy của họ. Hãy dùng để bắt đầu buổi học." },
      { what: "Phần còn lại của buổi học", why: "Gãy xương, phỏng, khiêng người và mọi phần tập trên hình nộm vẫn là của bạn." },
    ],
  },

  privacy: {
    title: "Bạn biết gì về học viên",
    line: "Bạn thấy tên họ tự chọn và những lần tập họ chọn cho bạn coi. Không có hình, không địa chỉ, không số điện thoại. Họ rời lớp lúc nào cũng được, và mười hai tháng sau buổi học mọi thứ sẽ bị xóa.",
  },

  end: { title: "Thử với lớp sắp tới của bạn", line: "Đặt tên, chọn ngày, và một phút sau bạn có đường dẫn cùng mã để viết lên bảng." },
};

const ALL: Record<Lang, Words> = { en, vi };
export const useSellWords = () => ALL[useLang()];
