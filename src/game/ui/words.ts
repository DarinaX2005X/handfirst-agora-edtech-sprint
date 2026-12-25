import type { Text } from "@/lessons/types";

const t = (en: string, vi: string): Text => ({ en, vi });

/** Words of the frame around a run: the entrance, the buttons, the end. */
export const UI = {
  title: t("The street", "Góc phố"),
  place: t("Nguyễn Trãi Street, Ho Chi Minh City", "Đường Nguyễn Trãi, TP. Hồ Chí Minh"),
  line: t(
    "You are on your way home. Somebody near you will need help, and nobody tells you beforehand what it will be.",
    "Bạn đang trên đường về nhà. Sẽ có người gần bạn cần giúp, và không ai nói trước đó là chuyện gì.",
  ),
  level: t("How hard it is", "Mức độ khó"),
  easy: t("Easy", "Dễ"),
  medium: t("Medium", "Vừa"),
  hard: t("Hard", "Khó"),
  easyLine: t("The screen shows the next step, and people do what you ask.", "Màn hình chỉ bước kế tiếp, và mọi người làm theo lời bạn."),
  mediumLine: t("Nobody shows you anything. People panic and give wrong advice.", "Không ai chỉ cho bạn. Mọi người hoảng loạn và khuyên sai."),
  hardLine: t("It is loud, the people get in your way, and the call goes wrong.", "Ồn ào, người ta cản trở bạn, và cuộc gọi bị nhầm."),
  start: t("Go out into the street", "Ra phố"),
  how: t("Drag to look around, click to walk and to do things", "Kéo để nhìn quanh, bấm để đi và làm"),
  keys: t("Arrow keys or WASD walk too, the space bar pushes, the numbers choose", "Phím mũi tên hoặc WASD cũng đi được, phím cách để ép, phím số để chọn"),
  leave: t("Leave", "Rời khỏi"),
  scene: t("The street in first person. Everything that can be done is offered as buttons.", "Góc phố nhìn từ mắt bạn. Mọi việc có thể làm đều có nút bấm."),
  since: t("since he collapsed", "từ lúc chú ấy ngã"),
  perMinute: t("a minute", "mỗi phút"),
  pushes: t("pushes", "lần ép"),
  others: t("You can use your hands for something else now", "Giờ tay bạn rảnh để làm việc khác"),
  pushArea: t("Press anywhere", "Bấm vào đâu cũng được"),
  phoneTitle: t("Phone", "Điện thoại"),
  dial: t("Which number brings an ambulance here?", "Ở đây gọi cấp cứu số mấy?"),
  dialButton: t("Call", "Gọi"),
  wipe: t("Delete", "Xoá"),
  putAway: t("Put it down", "Để máy xuống"),
  speakerOn: t("Speaker on", "Bật loa"),
  speakerIsOn: t("On speaker", "Đang bật loa"),
  listening: t("The operator waits", "Tổng đài đang chờ"),
  you: t("You", "Bạn"),
} as const;
