import type { Heard, Lang } from "../types";
import { VI_NAMES } from "./names.vi";

/**
 * A sentence that is an address and nothing else: a number, a few words, a street. The rules for places look for
 * addresses inside of sentences and have to be careful there. When the whole answer has this form, the words
 * between the number and the street are a name, even if they are "gas", "baby" or "old mill".
 */
const START_EN = String.raw`(?:(?:hello|hi|yes|okay|ok|um|uh|it's|it is|we are|we're|i am|i'm|this is|the address is|my address is|address)[\s,]+)*(?:at\s+|in\s+)?`;
const FLAT_EN = String.raw`(?:(?:flat|apartment|apt|unit|room|suite|block|floor)\s+\w{1,4}[\s,]+){0,2}`;
const TYPE_EN = "street|st|road|rd|avenue|ave|lane|drive|close|court|place|terrace|square|boulevard|crescent|gardens|hill|walk|grove|mews|parade|row|way|park|view|yard|quay";
const NOT_IN_A_NAME = /\b(?:the|a|an|on|in|of|by|near|is|are|was|and|to|from|down|up|along|off|behind|people|persons?|men|women|cars?|bikes?|minutes?|hours?|years?|kids|children|boys|girls|met(?:re|er)s?|miles?|km|ago|my|his|her|he|she|they|we|i)\b/i;
const EN = new RegExp(String.raw`^\s*${START_EN}(${FLAT_EN}(?:number\s+|no\.?\s+)?\d{1,5}[a-z]?[\s,]+((?:[\p{L}'’.-]+\s+){1,4})(?:${TYPE_EN})\b\.?(?:[\s,]+(?:flat|apartment|floor|unit)\s+\w{1,4}|[\s,]+\w+\s+floor)?(?:,\s*[\p{L}'’ -]{2,30})?)\s*[.!]?\s*$`, "iu");

/** "The Red Lion on High Street, Leeds": a name and a street are enough for a crew, even without a number. */
const NAMED_EN = new RegExp(String.raw`^\s*${START_EN}((?:outside|opposite|behind|next to|in front of)?\s*(?:the\s+)?((?:[\p{L}\d'’&.-]+\s+){0,3}[\p{L}\d'’&.-]+)\s*(?:,|\s+on|\s+in|\s+at)\s+(?:the\s+)?((?:[\p{L}'’.-]+\s+){1,3})(?:${TYPE_EN})\b\.?(?:(?:,|\s+in)\s*[\p{L}'’ -]{2,30})?)\s*[.!]?\s*$`, "iu");
const NOT_A_SHOP = /\b(?:man|woman|boy|girl|baby|child|son|daughter|dad|mum|mom|father|mother|friend|accident|crash|somebody|someone|nobody|lying|sitting|hurt|bleeding|fell|fallen|collapsed|crashed|home|house|flat|yes|no|please|help|car|bike|bus|guy)\b/i;

const START_VI = String.raw`(?:(?:alo|alô|dạ|da|vâng|ừ|ở|tại|tôi|em|con|tụi em|chúng tôi|mình|nhà|địa chỉ|là)[\s,]+)*`;
const TOWN = VI_NAMES.replace(/\n/g, "").split("|").filter((n) => n.includes(" "));
const NOT_IN_A_NAME_VI = /(?:^|\s)(?:bị|người|xe|tuổi|phút|năm nay|giờ|gần|đang|không|chảy|máu|té|ngã|cứu|rồi|của|với|thấy|nằm|trước|sau|đối diện)(?=\s|$)/iu;
const VI = new RegExp(String.raw`^\s*${START_VI}((?:số\s+(?:nhà\s+)?)?\d{1,4}[a-z]?(?:\/\d{1,4}[a-z]?){0,4}[\s,]+(?:(?:đường|phố|hẻm|ngõ|ngách)\s+)?((?:[\p{L}\d]+[\s,]+){1,5}?)(quận\s+[\p{L}\d]+(?:\s+[\p{L}]+){0,2}|phường\s+[\p{L}\d]+(?:\s+[\p{L}]+){0,2}|(?:${TOWN.join("|")})))\s*[.!]?\s*$`, "iu");

export function wholeAddress(said: string, lang: Lang): Heard<"place"> | null {
  const named = lang === "en" ? NAMED_EN.exec(said.normalize("NFC")) : null;
  if (named && !NOT_IN_A_NAME.test(named[2]) && !NOT_IN_A_NAME.test(named[3]) && !NOT_A_SHOP.test(`${named[2]} ${named[3]}`)) {
    const says = named[1].trim();
    const from = said.normalize("NFC").indexOf(says);
    return { value: { says, enough: true, lacks: null }, quote: says, from, to: from + says.length };
  }
  const m = (lang === "vi" ? VI : EN).exec(said.normalize("NFC"));
  if (!m || (lang === "vi" ? NOT_IN_A_NAME_VI : NOT_IN_A_NAME).test(m[2])) return null;
  const says = m[1].trim();
  const from = said.normalize("NFC").indexOf(says);
  return { value: { says, enough: true, lacks: null }, quote: says, from, to: from + says.length };
}

/** What a place in Vietnam is called by, before its own name: a market, a hamlet, a tower, a roundabout. */
const HEAD_VI = "chung cư|toà nhà|tòa nhà|toà|tòa|khu chung cư|khu dân cư|khu công nghiệp|khu đô thị|khu phố|khu|ký túc xá|nhà trọ|phòng trọ|nhà hàng|nhà thuốc|nhà thờ|nhà văn hoá|nhà văn hóa|nhà sách|nhà ga|khách sạn|quán cà phê|quán|tiệm|siêu thị|cửa hàng|công ty|xưởng|xí nghiệp|cây xăng|trạm xăng|trạm xe buýt|trạm|bến xe|bến tàu|bến phà|bến|ga|sân bay|sân bóng đá|sân bóng|sân vận động|sân|bưu điện|bệnh viện|phòng khám|trường tiểu học|trường mầm non|trường thpt|trường thcs|trường|đại học|cao đẳng|chợ|công viên|hồ bơi|hồ|cầu vượt|cầu|chân cầu|chùa|đình|đền|miếu|ngã tư|ngã ba|ngã năm|ngã sáu|vòng xoay|bùng binh|cao tốc|quốc lộ|tỉnh lộ|km|bãi biển|bãi|xóm|thôn|ấp|tổ|đội|buôn|bản|làng|xã|phường|kiệt|hẻm|ngõ|ngách|lô|đảo|hầm|khu du lịch|cảng|đèo|núi|nhà nghỉ|phòng|big c|coopmart|lotte|vinhomes|landmark";
const BESIDE_VI = "ngay|gần|cạnh|bên cạnh|kế|kế bên|sát|trước|trước cổng|trước cửa|sau|phía sau|sau lưng|đối diện|chỗ|dưới chân|dưới|trên|trong|cổng";
const NO_NAME_VI = /(?:^|\s)(?:bị|ngất|xỉu|té|chảy|máu|thở|tỉnh|cứu|giúp|nhanh|không|chưa|rồi|đang|nằm|đau|tôi|tui|biết|nhớ|thấy|tới|đi|làm|chạy|của|nào|gì|đó|này|kia|lớn|nhỏ)(?=\s|$)/iu;
/** "Gần trường tiểu học": there are many of them, and none has a name here. */
const KIND_ONLY_VI = /^(?:tiểu học|mầm non|mẫu giáo|thpt|thcs|cấp \d|phố|chung cư|dân cư|công nghiệp|đô thị|cà phê|cafe|ăn|nhậu|nước|cơm|phở|net|tạp hoá|tạp hóa|thuốc|tiện lợi|mini|may|vượt|bóng|bóng đá|bay|xăng|xe|xe buýt|tàu|phà|biển|bơi|cá|cũ|mới|đêm|thể thao|vận động|đa khoa|tư|công|nhà|xóm|làng)$/iu;
const PLACE_VI = new RegExp(String.raw`^\s*${START_VI}(?:đang\s+ở\s+)?((?:(?:${BESIDE_VI})\s+){0,2}(?:${HEAD_VI})\s+(.{2,80}?))\s*[.!]?\s*$`, "iu");
const NUMBERED_VI = new RegExp(String.raw`^\s*${START_VI}((?:(?:${BESIDE_VI})\s+)?\d[\da-z/]*\s+(?:${HEAD_VI})\s+(.{2,80}?))\s*[.!]?\s*$`, "iu");

/**
 * The whole answer to "where are you?" when it is the name of a place from its first to its last word. The
 * rules for sentences stop at every word that could mean something else, and a hamlet may be called anything.
 */
export function namedPlace(said: string): Heard<"place"> | null {
  const text = said.normalize("NFC");
  const m = PLACE_VI.exec(text) ?? NUMBERED_VI.exec(text);
  // A commune has twenty villages. Without one of them, or a number, nobody finds the house.
  if (!m || NO_NAME_VI.test(m[2]) || KIND_ONLY_VI.test(m[2].trim()) || m[1].split(/\s+/).length > 14 || (/^(?:xã|phường|làng)\s/iu.test(m[1]) && !/\d/.test(m[1]))) return null;
  const from = text.indexOf(m[1]);
  return { value: { says: m[1], enough: true, lacks: null }, quote: m[1], from, to: from + m[1].length };
}
