import { describe, expect, it } from "vitest";
import { understand } from "./understand";

/** Streets and districts have names that mean something: Gò Vấp stumbles, and Burnside does not burn. */
const VI = [
  "12/5 phan văn trị gò vấp", "số 8 cô giang quận 1", "15 cô bắc quận 1", "số 5 hai bà trưng quận 1", "40 bà huyện thanh quan quận 3", "18 bà triệu hà nội", "22 ông ích khiêm quận 11",
  "7 cầu ông lãnh quận 1", "33 lê thị riêng quận 1", "9 nguyễn thị minh khai quận 3", "60 bến vân đồn quận 4", "số 3 đường số 8 thủ đức", "101 xô viết nghệ tĩnh bình thạnh", "25 lý thường kiệt quận 10",
  "4 nguyễn thị thập quận 7", "số 9 đường 3 tháng 2 quận 10", "88 cách mạng tháng 8 quận 3", "17 điện biên phủ quận 3", "56 hồ tùng mậu quận 1", "14 hồ xuân hương quận 3", "30 biển bạch tân bình", "11 sông đà tân bình",
  "6 trần xuân soạn quận 7", "71 hàng bún hà nội", "29 hàng thịt hà nội", "2 hàng dầu hà nội", "5 hàng thuốc bắc hà nội", "10 ngõ huế hà nội", "47 cao thắng quận 3", "13 bùi viện quận 1", "20 nguyễn tri phương quận 5", "số 1 đường con chim non quận 12",
  "27 lò đúc hà nội", "3 lò sũ hà nội", "19 hoả lò hà nội", "8 cầu giấy hà nội", "4 yên phụ tây hồ", "66 mẹ thứ đà nẵng", "31 bạch đằng tân bình", "52 út tịch tân bình", "24 em ái quận 2", "90 lê văn khương quận 12",
];
const EN = [
  "16 burnside avenue", "5 fallbrook road", "9 kings cross road", "3 cutler street", "12 baker street", "7 pool lane", "44 river road", "21 fire station road", "8 old mill lane", "10 brook street", "2 waterloo road",
  "18 lake view drive", "6 heath street", "55 church road", "14 ambulance lane", "31 hospital road", "27 shaker avenue", "4 bleecker street", "19 choke cherry lane", "63 stung river road", "1 grandview terrace", "72 childs hill",
  "11 mothers walk", "30 fathers lane", "8 baby street", "23 elder street", "17 electric avenue", "9 power road", "5 gas street", "40 ladywell road", "13 blackout lane", "26 seaside parade", "35 queen street flat 2", "48 one tree hill", "50 seven sisters road",
];
const strip = (u: ReturnType<typeof understand>) => ({ facts: Object.keys(u.facts).filter((f) => f !== "place"), acts: u.acts.filter((a) => a !== "yes" && a !== "no"), who: u.who?.says ?? null, self: u.self === true });
const NOTHING = { facts: [], acts: [], who: null, self: false };

describe("an address is only an address", () => {
  it.each(VI)("%s", (a) => {
    for (const said of [a, `tôi ở ${a}`]) {
      const u = understand({ text: said, others: [], lang: "vi", asked: "place", self: null });
      expect(u.facts.place?.value.enough, said).toBe(true);
      expect(strip(u), said).toEqual(NOTHING);
    }
  });
  it.each(EN)("%s", (a) => {
    for (const said of [a, `we are at ${a}`]) {
      const u = understand({ text: said, others: [], lang: "en", asked: "place", self: null });
      expect(u.facts.place?.value.enough, said).toBe(true);
      expect(strip(u), said).toEqual(NOTHING);
    }
  });
  it("and what is told beside it stays", () => {
    const u = understand({ text: "thằng nhỏ bị co giật ở 12/5 phan văn trị gò vấp", others: [], lang: "vi", asked: null, self: null });
    expect(u.facts.happened?.value).toEqual(["seizure"]);
    expect(u.facts.place?.value.says).toBe("12/5 phan văn trị gò vấp");
    const e = understand({ text: "my baby is choking we are at 16 burnside avenue", others: [], lang: "en", asked: "place", self: null });
    expect(e.facts.happened?.value).toEqual(["choking"]);
    expect(e.facts.age?.value.group).toBe("baby");
    expect(e.facts.place?.value.enough).toBe(true);
  });
  it.each([["en", "2 people are lying on the road"], ["en", "3 cars crashed on king street"], ["en", "2 men on the street"], ["vi", "2 người nằm ở quận 1"], ["vi", "3 chiếc xe tông nhau ở gò vấp"]] as const)("a number and a street alone are none (%s: %s)", (lang, text) => {
    expect(understand({ text, others: [], lang, asked: "place", self: null }).facts.place?.value.enough ?? false).toBe(false);
  });
  it.each(["the red lion on high street, leeds", "outside the red lion on high street", "costa on king street"])("a name and a street are enough: %s", (text) => {
    expect(understand({ text, others: [], lang: "en", asked: "place", self: null }).facts.place?.value).toMatchObject({ says: text, enough: true });
  });
  it.each(["gần trường tiểu học", "trong quán cà phê", "ở ngoài chợ", "xã tân thông hội củ chi", "trước cổng trường", "ở sân bóng", "khu phố", "ngay ngã ba"])("a kind of place without a name is not enough: %s", (text) => {
    expect(understand({ text, others: [], lang: "vi", asked: "place", self: null }).facts.place?.value.enough ?? false).toBe(false);
  });
  it.each(["trước cổng trường tiểu học kim đồng", "xóm 4 thôn đông xã vân hà", "sân bóng đá hoa lư", "ga hà nội sảnh chính", "ngõ chợ khâm thiên nhà số 33"])("a named one is, from its first to its last word: %s", (text) => {
    expect(understand({ text: `dạ ở ${text}`, others: [], lang: "vi", asked: "place", self: null }).facts.place?.value).toMatchObject({ says: text, enough: true });
  });
});
