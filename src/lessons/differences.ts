import type { SourceId } from "@/data/sources";
import { said, text } from "./say";
import type { LessonId, Said, Text } from "./types";

/**
 * Where good sources say different things. The site takes one way, so that nobody has to choose beside a
 * patient, and tells openly which one and why.
 */
export interface Difference {
  id: string;
  lessons: LessonId[];
  about: Text;
  /** What the site teaches. */
  taken: Said;
  /** What others say. */
  other: Said;
  why: Text;
  /** The source to look at again when a new edition comes out. */
  watch: SourceId;
}

export const DIFFERENCES: readonly Difference[] = [
  {
    id: "call-or-look",
    lessons: ["compressions", "defibrillator-round"],
    about: text("Call first or look at the breathing first", "Gọi trước hay coi nhịp thở trước"),
    taken: said("Whoever does not answer is reason enough to call. Then look at the breathing with the phone on speaker.", "Gọi không trả lời là đủ để gọi cấp cứu. Sau đó bật loa ngoài và coi nhịp thở.", "rcuk-bls", "erc-everyone"),
    other: said("Older instructions look at the breathing first and call afterwards.", "Hướng dẫn cũ thì coi nhịp thở trước rồi mới gọi.", "brc-not-breathing", "sja-breasts"),
    why: text("This is the main change of 2025. Many people are unsure about the breathing, and the operator can help them with it.", "Đây là thay đổi lớn nhất của năm 2025. Nhiều người không chắc nạn nhân còn thở hay không, và điều phối viên giúp được chuyện đó."),
    watch: "rcuk-bls",
  },
  {
    id: "bed-or-floor",
    lessons: ["compressions"],
    about: text("Somebody lies in a soft bed", "Người bệnh nằm trên nệm êm"),
    taken: said("Begin on the bed and push deeper.", "Ép ngay trên giường và ép sâu hơn.", "rcuk-bls", "erc-everyone"),
    other: said("Move the person to the floor if that is safe.", "Đưa xuống sàn nếu làm được an toàn.", "sja-cpr"),
    why: text("Lifting takes time and often a second person. In that time nobody pushes.", "Khiêng xuống mất thời gian và thường phải có thêm người. Trong lúc đó không ai ép tim."),
    watch: "rcuk-bls",
  },
  {
    id: "baby-thumbs",
    lessons: ["baby-compressions", "baby-choking"],
    about: text("With what to push on a baby's chest", "Ép ngực em bé bằng gì"),
    taken: said("With two thumbs, the hands around the chest.", "Bằng hai ngón cái, hai bàn tay ôm quanh ngực.", "rcuk-children", "erc-everyone", "sja-baby-cpr"),
    other: said(
      "With two fingers. Hospitals and papers in Vietnam and the British Red Cross still describe it so. In Canada the heel of one hand is allowed as well, and in Korea it is the way for a baby that is choking.",
      "Bằng hai ngón tay. Bệnh viện và báo ở Việt Nam, cả Hội Chữ thập đỏ Anh, vẫn viết như vậy. Ở Canada thì gót một bàn tay cũng được, còn ở Hàn Quốc thì dùng cách đó khi em bé bị hóc.",
      "nhi-trung-uong",
      "skds-parents",
      "brc-not-breathing",
      "hsf-2025",
      "korea-children",
    ),
    why: said("For compressions the British, European and Korean guidelines of 2025 all take the thumbs, because they reach the right depth better.", "Khi ép tim, hướng dẫn năm 2025 của Anh, châu Âu và Hàn Quốc đều chọn ngón cái, vì ép đủ sâu dễ hơn.", "rcuk-children", "erc-everyone", "korea-children"),
    watch: "rcuk-children",
  },
  {
    id: "soaked-cloth",
    lessons: ["wound-pressure"],
    about: text("Blood comes through the cloth", "Máu thấm qua lớp vải"),
    taken: said("Leave the cloth, put more on top and press harder.", "Để nguyên, đắp thêm lên trên và đè mạnh hơn.", "who-first-aid", "icrc-first-aid", "skds-parents"),
    other: said("Take the soaked cloth off once and press again with a fresh one.", "Bỏ lớp vải ướt đẫm ra một lần rồi đè lại bằng miếng mới.", "sja-bleeding", "brc-bleeding"),
    why: text("Without a kit and without training it is safer when the hands never leave the wound. If the operator asks for a fresh cloth, change it.", "Khi không có dụng cụ và chưa được học thì tay không rời vết thương là an toàn hơn. Nếu điều phối viên kêu thay miếng mới thì hãy thay."),
    watch: "sja-bleeding",
  },
  {
    id: "loosen-or-not",
    lessons: ["wound-pressure"],
    about: text("A tourniquet that has been on for a while", "Ga rô đã cột một lúc"),
    taken: said("It stays closed until the hospital.", "Để nguyên tới khi vào bệnh viện.", "rcuk-first-aid", "who-first-aid", "sja-life-bleeding"),
    other: said("In Vietnam it is still taught, also by a public hospital, to open it for a few minutes every hour.", "Ở Việt Nam, kể cả bệnh viện công, vẫn còn hướng dẫn cứ một giờ thì nới ra vài phút.", "nguyen-tri-phuong-vessels"),
    why: said("Opening it lets the bleeding start again, and nobody at the scene can replace the blood. The British guidelines and the World Health Organization are clear about it.", "Nới ra là máu chảy lại, mà ở hiện trường không ai bù máu được. Hướng dẫn của Anh và Tổ chức Y tế Thế giới đều nói rõ điều này.", "sja-life-bleeding", "rcuk-first-aid", "who-first-aid"),
    watch: "who-first-aid",
  },
  {
    id: "band-at-once",
    lessons: ["wound-pressure"],
    about: text("A tourniquet at once or after pressing", "Cột ga rô liền hay đè trước"),
    taken: said("Press first. The tourniquet comes when an arm or a leg goes on bleeding dangerously under your pressure.", "Đè trước. Tay hoặc chân vẫn chảy máu nguy hiểm dù đã đè thì mới dùng ga rô.", "rcuk-first-aid", "who-first-aid"),
    other: said("The American leaflet uses a real tourniquet at once, when one is at hand and an arm or a leg bleeds dangerously. St John Ambulance names it for a limb that has been torn off.", "Tờ hướng dẫn của Mỹ dùng ga rô chuyên dụng liền, nếu có sẵn và tay hoặc chân đang chảy máu nguy hiểm. St John Ambulance nhắc tới ga rô khi tay hoặc chân bị đứt lìa.", "acs-bleeding", "sja-life-bleeding"),
    why: text("Firm pressure stops most bleeding, and hands are always there. Nobody has to look for a band first.", "Đè mạnh là cầm được hầu hết, mà tay thì lúc nào cũng có sẵn. Không phải mất thời gian đi kiếm dây."),
    watch: "rcuk-first-aid",
  },
  {
    id: "raise-the-arm",
    lessons: ["wound-pressure"],
    about: text("Raising a bleeding arm", "Giơ cao cánh tay đang chảy máu"),
    taken: said("Allowed, as long as the pressure goes on. It is not a step of its own.", "Được, miễn là vẫn đè. Không tính là một bước riêng.", "who-first-aid", "skds-bleeding"),
    other: said("The British guideline of 2025 does not name it.", "Hướng dẫn năm 2025 của Anh không nhắc tới.", "rcuk-first-aid"),
    why: text("What counts is the pressure. A second task draws the hands away.", "Quan trọng là lực đè. Thêm việc thì tay dễ rời ra."),
    watch: "rcuk-first-aid",
  },
  {
    id: "choking-call",
    lessons: ["back-blows", "abdominal-thrusts"],
    about: text("When to call for somebody who is choking", "Khi nào gọi cấp cứu cho người bị nghẹn"),
    taken: said("If you are two, one calls at once. Alone: after the first five blows and five thrusts.", "Có hai người thì một người gọi liền. Một mình thì vỗ năm, ép năm xong rồi gọi.", "msd-choking", "rcuk-first-aid"),
    other: said("For a child the call comes as early as possible.", "Với trẻ em thì gọi càng sớm càng tốt.", "rcuk-children"),
    why: text("Alone you have no free hand for the phone, and every second without air counts.", "Có một mình thì không rảnh tay cầm điện thoại, mà mỗi giây không thở được đều đáng kể."),
    watch: "rcuk-first-aid",
  },
  {
    id: "thrusts-pregnant",
    lessons: ["abdominal-thrusts"],
    about: text("Thrusts for a pregnant or very large person", "Người mang thai hoặc quá to bị nghẹn"),
    taken: said("On the middle of the breastbone.", "Ấn ở giữa xương ức.", "medline-choking", "korea-bls"),
    other: said("The Resuscitation Council UK puts the hands a little lower, over the lower end of the breastbone.", "Hội đồng Hồi sức Anh đặt tay thấp hơn một chút, ở đầu dưới xương ức.", "rcuk-questions"),
    why: text("All of them agree on the main thing: on the breastbone and never on a pregnant belly. The middle is easier to find.", "Các nguồn đều giống nhau ở điều chính: ấn trên xương ức, không bao giờ ép bụng người mang thai. Chỗ giữa thì dễ tìm hơn."),
    watch: "medline-choking",
  },
  {
    id: "side-after-a-fall",
    lessons: ["recovery-position"],
    about: text("Unconscious after a fall or a crash", "Bất tỉnh sau khi té hoặc bị xe đụng"),
    taken: said("Leave him as he lies and hold the head still. Turn him if he vomits or the airway closes.", "Để yên và giữ đầu. Chỉ lật khi bị ói hoặc đường thở nghẹt.", "rcuk-first-aid", "erc-everyone", "sja-recovery"),
    other: said("The British Red Cross always turns somebody who is unconscious onto the side.", "Hội Chữ thập đỏ Anh thì luôn cho người bất tỉnh nằm nghiêng.", "brc-breathing"),
    why: text("Both want an open airway. While it is open, the neck is better left alone.", "Hai bên đều muốn đường thở thông. Khi còn thông thì tốt nhất đừng đụng tới cổ."),
    watch: "rcuk-first-aid",
  },
  {
    id: "breaths",
    lessons: ["compressions"],
    about: text("Breaths for an adult", "Thổi ngạt cho người lớn"),
    taken: said("Whoever has learned it gives two breaths after 30 pushes. Everybody else pushes without stopping.", "Ai đã học thì cứ 30 lần ép thổi hai hơi. Ai chưa học thì ép liên tục.", "rcuk-bls", "sja-cpr", "skds-cardiac-arrest"),
    other: said("The advice for the street in Vietnam says that breaths may be left out altogether.", "Hướng dẫn cấp cứu trên phố ở Việt Nam nói có thể bỏ hẳn thổi ngạt.", "skds-street"),
    why: said("Both agree on the main thing: the hands must not stop. After drowning it is different: there five breaths come first, because oxygen is what is missing.", "Hai bên giống nhau ở điều chính: tay không được ngưng. Người đuối nước thì khác: phải thổi năm hơi trước, vì cái đang thiếu là oxy.", "rcuk-first-aid", "erc-everyone"),
    watch: "rcuk-bls",
  },
];
