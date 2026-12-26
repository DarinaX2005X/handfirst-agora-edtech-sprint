import { describe, expect, it } from "vitest";
import { understand } from "./understand";

/** What the buttons mean is tested in answers.test.ts. These are short answers to the question about the age. */
describe("an age in few words", () => {
  it("know the father from the number three", () => {
    const age = (text: string) => understand({ text, lang: "vi", asked: "age" }).facts.age?.value;
    expect(age("Ba tôi 62 tuổi")).toEqual({ years: 62, group: "adult" });
    expect(age("Ba tôi cũng lớn tuổi rồi")?.group).toBe("old");
    expect(age("Ba tuổi")?.years).toBe(3);
    expect(age("ba mươi lăm")?.years).toBe(35);
    expect(age("con em ba tuổi")?.years).toBe(3);
    expect(understand({ text: "ba người", lang: "vi", asked: "people" }).facts.people?.value).toBe(3);
    expect(understand({ text: "One does not ask that", lang: "en", asked: "age" }).facts.age).toBeUndefined();
  });
});
