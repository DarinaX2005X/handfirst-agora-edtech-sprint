import { describe, expect, it } from "vitest";
import { agree, unit } from "./count";
import { en } from "./en";
import { vi } from "./vi";

describe("words after a number", () => {
  it("follow one", () => {
    expect(agree("1 pushes were counted.")).toBe("1 push was counted.");
    expect(agree("After 1 seconds the ambulance knew where to go.")).toBe("After 1 second the ambulance knew where to go.");
    expect(agree("Your hands left the place 1 times.")).toBe("Your hands left the place once.");
  });
  it("leave every other number alone", () => {
    for (const s of ["0 seconds", "11 pushes were counted.", "2.1 seconds", "1.0 seconds", "101 pushes"]) expect(agree(s)).toBe(s);
  });
  it("hold for the numbers on the screens, in both languages", () => {
    expect(unit(1, en.practice.untilFirst)).toBe("second until the first one");
    expect(unit(2, en.practice.untilFirst)).toBe("seconds until the first one");
    expect(unit(1, en.lesson.seconds)).toBe("second held");
    expect(unit(1, en.again.left)).toBe("push left");
    for (const [id, words] of Object.entries(en.board.counted)) expect(unit(1, words), id).not.toBe(words);
    for (const words of [vi.practice.untilFirst, vi.lesson.seconds, vi.again.left, ...Object.values(vi.board.counted)]) expect(unit(1, words)).toBe(words);
  });
});
