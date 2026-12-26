import type { Lang } from "../types";

/** Recognition often writes an address in small letters. Names get their capitals back for the screen. */

const SMALL_EN = new Set("the a an of on in at near and with by to from behind opposite outside inside corner crossing between beside next front floor flat block unit number second first third fourth fifth ground alley after before past just apartment room building house level".split(" "));
const SMALL_VI = new Set(
  "số nhà đường phố ngõ hẻm ngách kiệt phường quận huyện xã thôn ấp xóm khu tổ tầng lầu phòng tòa toà chung cư chợ trường tiểu học mầm non đại bệnh viện quán tiệm nhà hàng khách sạn ngã tư ba năm sáu bảy với và góc gần đối diện cạnh trước sau bên cổng cây xăng cầu quốc lộ km công viên siêu thị ngay ở tại hồ bơi bãi biển sân bay bến xe ga lớp căn hộ kế sát cái dãy hàng ký túc trạm y tế thu phí nha khoa thuốc hủ tiếu cơm phở cà phê nhậu vàng tạp hoá hóa sửa so nha duong pho ngo hem phuong quan cho truong toa tang lau".split(" "),
);

export function prettyPlace(says: string, lang: Lang): string {
  const words = says.split(" ");
  if (words.filter((w) => /^\p{Lu}/u.test(w)).length >= 2) return says.slice(0, 1).toUpperCase() + says.slice(1);
  const small = lang === "vi" ? SMALL_VI : SMALL_EN;
  const up = (w: string) => w.slice(0, 1).toUpperCase() + w.slice(1);
  // "Kiệt" is an alley with a number, and the second half of a famous general.
  const name = (w: string, i: number) => lang === "vi" && w.toLowerCase() === "kiệt" && i > 0 && !/^\d/.test(words[i + 1] ?? "") && !small.has(words[i - 1].toLowerCase());
  return up(words.map((w, i) => (small.has(w.toLowerCase()) && !name(w, i) ? w : up(w))).join(" "));
}
