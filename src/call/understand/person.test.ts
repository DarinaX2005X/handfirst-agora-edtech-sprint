import { describe, expect, it, vi } from "vitest";
import { understand } from ".";
import type { Lang, Question } from "../types";

// The first sentence compiles all rules, and other work may slow this computer down.
vi.setConfig({ testTimeout: 30000 });

const body = (text: string, lang: Lang, asked: Question | null = null) => understand({ text, lang, asked }).body;

describe("pregnant", () => {
  it.each([
    "my wife is choking she is pregnant", "she's eight months pregnant", "she is 8 months gone", "a pregnant woman has something in her throat",
    "she's expecting", "she's having a baby in june", "the lady is heavily pregnant", "she has baby in the belly", "her waters broke", "she's in labour",
    "she is pregnent 7 month", "she's thirty weeks pregnant with twins", "my sister is six months along", "i think she is in her fifth month", "she is in the eighth month",
  ])("hears: %s", (t) => expect(body(t, "en").pregnant).toBe(true));
  it.each([
    "vợ tôi có bầu 7 tháng bị nghẹn", "chị ấy đang mang thai", "bà bầu bị mắc nghẹn", "vo toi co bau", "chi ay dang mang thai 8 thang", "em gái em bầu tám tháng",
    "cô ấy có thai", "có chửa bảy tháng rồi", "chị ấy sắp sinh", "vk e bau 6 thang", "thai phụ ngất xỉu", "vỡ ối rồi", "vợ em sắp đẻ", "mẹ em đang có em bé", "chị ấy đang tháng thứ năm",
  ])("hears: %s", (t) => expect(body(t, "vi").pregnant).toBe(true));
  it.each([["she is not pregnant", "en"], ["no she's not pregnant", "en"], ["không có bầu", "vi"], ["chị ấy đâu có bầu", "vi"], ["ko co bau", "vi"]] as const)("hears a no: %s", (t, l) => expect(body(t, l).pregnant).toBe(false));
  it.each([["my wife is choking", "en"], ["she has a baby who is crying", "en"], ["my baby is choking", "en"], ["i am pregnant myself i can't lift him", "en"], ["bầu trời tối quá", "vi"], ["vợ tôi bị nghẹn", "vi"], ["em bé bị hóc", "vi"]] as const)("does not invent it: %s", (t, l) => expect(body(t, l).pregnant).toBeNull());
  it.each([["yes", "en", true], ["yes she is", "en", true], ["seven months", "en", true], ["no", "en", false], ["i don't think so", "en", false], ["i don't know", "en", null], ["dạ có", "vi", true], ["có", "vi", true], ["không", "vi", false], ["dạ không", "vi", false], ["em không biết", "vi", null], ["8 tháng rồi", "vi", true]] as const)("reads the answer %s (%s)", (t, l, want) => expect(body(t, l, "pregnant").pregnant).toBe(want));
});

describe("large, in a wheelchair", () => {
  it.each([["he's very fat i can't get my arms around him", "en"], ["she is obese", "en"], ["he's a really big man", "en"], ["ảnh mập lắm em ôm không hết", "vi"], ["ông ấy béo phì", "vi"]] as const)("large: %s", (t, l) => expect(body(t, l).large).toBe(true));
  it.each([["there is a huge fire", "en"], ["he had a massive heart attack", "en"], ["it was a really big crash", "en"], ["a very big piece of meat", "en"], ["ba tôi ngã", "vi"]] as const)("not large: %s", (t, l) => expect(body(t, l).large).toBeNull());
  it.each([["my dad is in a wheelchair and he's choking", "en"], ["bà ngồi xe lăn bị nghẹn", "vi"]] as const)("wheelchair: %s", (t, l) => expect(body(t, l).wheelchair).toBe(true));
  it.each([["he fell out of his wheelchair", "en"], ["bà té khỏi xe lăn", "vi"]] as const)("no longer in it: %s", (t, l) => expect(body(t, l).wheelchair).toBe(false));
});

describe("grown up", () => {
  const grown = (t: string, lang: Lang) => understand({ text: t, lang }).who?.grown;
  it.each([["my father is choking", "en", true], ["my son is choking", "en", null], ["my daughter can't breathe", "en", null], ["my baby is choking", "en", false], ["a little boy fell", "en", false], ["she is choking", "en", null], ["ba tôi bị nghẹn", "vi", true], ["con tôi bị hóc", "vi", null], ["cháu tôi bị nghẹn", "vi", null], ["em bé bị sặc", "vi", false], ["chị ấy bị nghẹn", "vi", true]] as const)("%s (%s)", (t, l, want) => expect(grown(t, l)).toBe(want));
});

describe("the answer whether everybody is safe", () => {
  const danger = (text: string, lang: Lang, asked: Question) => understand({ text, lang, asked });
  it.each([["yes", "en"], ["we are all outside now", "en"], ["the cars have stopped", "en"], ["ra ngoài hết rồi", "vi"], ["rồi", "vi"], ["có người chặn xe rồi", "vi"], ["ra roi", "vi"]] as const)("safe: %s", (t, l) => expect(danger(t, l, "safe").facts.danger?.value).toEqual([]));
  it.each([["i can't get her out", "en"], ["my mum is still inside", "en"], ["no", "en"], ["not yet", "en"], ["i am going back in", "en"], ["chưa", "vi"], ["chưa ra được", "vi"], ["còn kẹt trong đó", "vi"], ["em chạy vô lại", "vi"], ["chua ra", "vi"]] as const)("not safe: %s", (t, l) => {
    const u = danger(t, l, "safe");
    expect(u.facts.danger?.value ?? null).not.toEqual([]);
    expect(u.acts).toContain("no");
  });
  it.each([["okay", "en"], ["please hurry", "en"], ["what do you mean", "en"], ["dạ", "vi"], ["ok", "vi"], ["nhanh lên", "vi"]] as const)("no answer: %s", (t, l) => expect(danger(t, l, "safe").facts.danger).toBeUndefined());
  it.each([["yes it's off", "en"], ["i switched it off", "en"], ["the power is off", "en"], ["cúp rồi", "vi"], ["cúp cầu dao rồi", "vi"], ["rồi", "vi"], ["cup dien roi", "vi"]] as const)("power off: %s", (t, l) => expect(danger(t, l, "power").facts.danger?.value).toEqual([]));
  it.each([["no", "en"], ["not yet", "en"], ["i can't find the switch", "en"], ["okay", "en"], ["it is still on", "en"], ["chưa", "vi"], ["em không biết cầu dao ở đâu", "vi"], ["dạ", "vi"], ["chưa cúp được", "vi"]] as const)("power not off: %s", (t, l) => expect(danger(t, l, "power").facts.danger?.value ?? null).not.toEqual([]));
});

describe("the cough", () => {
  const cough = (text: string, lang: Lang, asked: Question | null = "cough") => understand({ text, lang, asked }).body.cough;
  it.each([["yes", "en"], ["yes she coughs loudly", "en"], ["she can speak", "en"], ["còn", "vi"], ["được", "vi"], ["còn ho to", "vi"], ["nói được", "vi"]] as const)("strong: %s", (t, l) => expect(cough(t, l)).toBe("strong"));
  it.each([["no", "en"], ["not a sound", "en"], ["only a little", "en"], ["very weakly", "en"], ["she can't cough", "en"], ["no she can't speak", "en"], ["không", "vi"], ["ho yếu lắm", "vi"], ["ho không ra tiếng", "vi"], ["hết nổi rồi", "vi"], ["không được", "vi"], ["chút xíu", "vi"]] as const)("needs help: %s", (t, l) => expect(["none", "weak"]).toContain(cough(t, l)));
  it.each([["she is coughing blood", "en"], ["tôi ho mấy bữa nay", "vi"]] as const)("not about this: %s", (t, l) => void cough(t, l, null));
});

describe("who it is, with words around", () => {
  it("does not lose the person beside a word about the body", () => {
    const who = (text: string, lang: "en" | "vi" = "en") => understand({ text, lang }).who;
    expect(who("a very fat man is choking")).toMatchObject({ sex: "male", grown: true });
    expect(who("a fat woman is choking")).toMatchObject({ sex: "female", grown: true });
    expect(who("a really old lady has fallen")).toMatchObject({ sex: "female", grown: true });
    expect(who("a pregnant woman is choking")).toMatchObject({ sex: "female", grown: true });
    expect(who("có ông mập lắm bị nghẹn", "vi")).toMatchObject({ sex: "male", grown: true });
    expect(who("bà bầu bị nghẹn", "vi")).toMatchObject({ sex: "female", grown: true });
  });
  it("does not make a child of somebody old", () => {
    const years = (text: string) => understand({ text, lang: "vi", asked: "age" }).facts.age?.value.years;
    expect(years("tám hai tuổi")).toBe(82);
    expect(years("chac tam 40")).toBe(40);
    expect(years("tám tuổi")).toBe(8);
  });
});
