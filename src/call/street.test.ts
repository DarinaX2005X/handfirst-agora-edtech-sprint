import { describe, expect, it } from "vitest";
import { hearReport, hearStreet, type StreetAct } from "./street";

const en = (text: string) => hearStreet({ text, lang: "en" });
const vi = (text: string) => hearStreet({ text, lang: "vi" });

describe("speaking to people around", () => {
  it.each<[string, StreetAct]>([
    ["is there a doctor here", "ask-doctor"],
    ["is anybody here a nurse or a doctor", "ask-doctor"],
    ["does anyone know first aid", "ask-doctor"],
    ["what happened did you see it", "ask-seen"],
    ["you in the red shirt call an ambulance", "send-call"],
    ["please bring me a defibrillator", "send-aed"],
    ["get the aed from the station", "send-aed"],
    ["everybody step back please", "make-room"],
    ["give him some air", "make-room"],
    ["can you take over when i count to three", "take-over"],
    ["run to the corner and wave to the ambulance", "send-corner"],
    ["don't give him water", "stop"],
    ["stand clear nobody touch him", "stand-clear"],
    ["sir can you hear me open your eyes", "wake"],
    ["stay with me help is coming", "soothe"],
    ["does he have any illness", "ask-illness"],
    ["press here on the wound", "press"],
  ])("%s", (text, act) => expect(en(text).acts).toContain(act));

  it.each<[string, StreetAct]>([
    ["ở đây có ai là bác sĩ hay điều dưỡng không ạ", "ask-doctor"],
    ["co ai biet so cuu khong", "ask-doctor"],
    ["chuyện gì vậy có ai thấy không", "ask-seen"],
    ["anh áo vàng gọi cấp cứu giùm em", "send-call"],
    ["chạy đi lấy máy sốc tim giùm em", "send-aed"],
    ["mọi người lùi ra giùm em", "make-room"],
    ["anh thay em ép tim được không", "take-over"],
    ["chị ra đầu hẻm đón xe cấp cứu giùm em", "send-corner"],
    ["đừng cho ảnh uống nước", "stop"],
    ["bỏ tay ra hết mọi người ơi không ai đụng vào", "stand-clear"],
    ["anh ơi anh có nghe em nói không", "wake"],
    ["em ở đây với anh xe đang tới rồi", "soothe"],
    ["ảnh có bệnh gì không có uống thuốc gì không", "ask-illness"],
  ])("%s", (text, act) => expect(vi(text).acts).toContain(act));

  it("tells one person from everybody", () => {
    expect(en("you in the red shirt call an ambulance")).toMatchObject({ to: "one", whom: "red shirt" });
    expect(en("somebody call an ambulance")).toMatchObject({ to: "all", whom: null });
    expect(vi("anh áo vàng gọi cấp cứu giùm em")).toMatchObject({ to: "one", whom: "áo vàng" });
    expect(vi("có ai gọi cấp cứu chưa").to).toBe("all");
  });

  it("knows what a report still lacks", () => {
    expect(hearReport(["a man about sixty collapsed ten minutes ago he did not answer and only gasped", "we did compressions and the machine shocked twice"], "en").missing).toEqual(["history"]);
    expect(hearReport(["bác trai khoảng sáu mươi tuổi ngã quỵ gọi không trả lời chỉ ngáp cá"], "vi").missing).toEqual(["when", "done", "history"]);
  });
});

/** Since November 2026 medical calls to 113 are passed on in Vietnam (circular 42/2026/TT-BYT), so it is no mistake. */
it.each([["vi", "gọi 113 giùm em"], ["vi", "gọi 115 giùm em"], ["en", "call 113 please"], ["en", "call 115 please"]] as const)("both numbers send somebody to call the ambulance (%s: %s)", (lang, text) => {
  expect(hearStreet({ text, lang }).acts).toContain("send-call");
});
