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
