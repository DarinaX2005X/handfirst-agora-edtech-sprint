import { describe, expect, it } from "vitest";
import { CHECKS } from "@/lessons/checks";
import { bytesIn, FITS, fitting, hashOf, joined, type Known, pack, sign, unpack } from "./carry";
import type { Mark } from "./learned";
import type { Run } from "./runs";

const at = new Date(2026, 11, 20, 9).getTime();
const steps = { compressions: ["found", "answer", "call", "breath"], "back-blows": ["ask", "cough"] };
const mark = (topic: Mark["topic"], minutes: number, how: Mark["how"] = "lesson", good = true, check?: string): Mark => ({ topic, how, good, at: at + minutes * 60_000, ...(check ? { check } : {}) });
const run = (minutes: number, values: Run["values"] = { rate: 112, count: 104, "in-rhythm": 0.87, "longest-pause": 1.4 }): Run => ({ practice: "compressions", way: "camera", good: true, at: at + minutes * 60_000, values });
const known: Known = {
  marks: [mark("compressions", 0), mark("call", 5, "call", false), mark("compressions", 9, "check", true, CHECKS[3].id)],
  runs: [run(3), { ...run(4, { "held-time": 60, lifted: null }), practice: "wound-pressure", way: "led" }],
  stays: { "back-blows": { step: "cough", done: ["ask"], at: at + 60_000 } },
};
const over = (k: Known) => unpack(bytesIn(hashOf(pack(k, steps)))!, steps);

describe("taking everything to another device", () => {
  it("brings all of it there unchanged, through an address", () => {
    expect(over(known)).toEqual(known);
    expect(over({ marks: [], runs: [], stays: {} })).toEqual({ marks: [], runs: [], stays: {} });
  });
  it("knows every check by a number of its own", () => {
    expect(new Set(CHECKS.map((c) => sign(c.id))).size).toBe(CHECKS.length);
  });
  it("refuses what is damaged, cut off or not ours", () => {
    const text = hashOf(pack(known, steps));
    expect(unpack(bytesIn(text.slice(0, -4))!, steps)).toBeNull();
    const other = text[12] === "A" ? "B" : "A";
    expect(unpack(bytesIn(text.slice(0, 12) + other + text.slice(13))!, steps)).toBeNull();
    expect(bytesIn("#take-<script>")).toBeNull();
    expect(bytesIn("#hands")).toBeUndefined();
  });
  it("joins two devices and loses nothing of either", () => {
    const phone: Known = { marks: [mark("back-blows", 30)], runs: [run(40, { rate: 101 })], stays: { "back-blows": { step: "ask", done: ["cough"], at: at } } };
    const both = joined(phone, over(known)!);
    expect(both.marks).toHaveLength(4);
    expect(both.runs).toHaveLength(3);
    expect(both.stays["back-blows"]).toEqual({ step: "cough", done: ["cough", "ask"], at: at + 60_000 });
    expect(both.came).toBe(6);
    // Brought a second time, also with the parts of a second the packet leaves out, nothing is doubled.
    const again = joined({ ...both, marks: both.marks.map((m) => ({ ...m, at: m.at + 431 })) }, over(known)!);
    expect(again.came).toBe(0);
    expect(again.marks).toHaveLength(4);
  });
  it("lets nothing come out of the future", () => {
    const early = over({ marks: [{ ...mark("call", 0, "call"), at: Date.now() + 1e10 }], runs: [], stays: {} })!;
    expect(early.marks[0].at).toBeLessThanOrEqual(Date.now());
  });
  it("fits a month of daily practice into a code, and the newest part of much more", () => {
    const month: Known = { ...known, runs: Array.from({ length: 30 }, (_, i) => run((i - 30) * 1440)), marks: Array.from({ length: 30 }, (_, i) => mark("compressions", (i - 30) * 1440, "check", true, CHECKS[i].id)) };
    expect(pack(month, steps).length).toBeLessThanOrEqual(FITS);
    const years: Known = { ...known, runs: Array.from({ length: 300 }, (_, i) => run((i - 300) * 1440)) };
    const part = fitting(years, steps);
    expect(part.length).toBeLessThanOrEqual(FITS);
    expect(unpack(part, steps)!.runs.at(-1)).toEqual(years.runs.at(-1));
    expect(over(years)!.runs).toHaveLength(300);
  });
});
