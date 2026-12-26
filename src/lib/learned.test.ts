import { describe, expect, it } from "vitest";
import { freshness, type Mark } from "./learned";

const DAY = 86_400_000;
const on = (...days: [day: number, good?: boolean][]): Mark[] => days.map(([d, good = true]) => ({ topic: "compressions", at: d * DAY + 1000, how: "practice", good }));

describe("how fresh a skill is", () => {
  it("knows nothing of what was never done", () => {
    expect(freshness([], "compressions", 5 * DAY)).toMatchObject({ last: null, full: 0, due: false });
    expect(freshness(on([1]), "back-blows", 5 * DAY).last).toBeNull();
  });
  it("is full at once and asks again after three days", () => {
    expect(freshness(on([1]), "compressions", DAY + 1000).full).toBe(1);
    expect(freshness(on([1]), "compressions", 3 * DAY).due).toBe(false);
    expect(freshness(on([1]), "compressions", 4 * DAY + 1000).due).toBe(true);
  });
  it("waits longer after every day of return, but not for two runs on one day", () => {
    expect(freshness(on([1], [1]), "compressions", 4 * DAY + 1000).due).toBe(true);
    expect(freshness(on([1], [4]), "compressions", 13 * DAY).due).toBe(false);
    expect(freshness(on([1], [4]), "compressions", 14 * DAY + 1000).due).toBe(true);
  });
  it("comes back the next day when it did not work", () => {
    expect(freshness(on([1], [4, false]), "compressions", 5 * DAY + 1000).due).toBe(true);
  });
  it("says today for what has just been done, also when the clock of the page is a moment behind", () => {
    const at = new Date(2026, 11, 26, 13, 12).getTime();
    const mark: Mark = { topic: "abdominal-thrusts", at, how: "check", good: true };
    expect(freshness([mark], "abdominal-thrusts", at - 40_000)).toMatchObject({ ago: 0, next: 3, due: false });
    expect(freshness([{ ...mark, good: false }], "abdominal-thrusts", at)).toMatchObject({ ago: 0, next: 1, due: false });
  });
  it("counts the days of the calendar and not pieces of 24 hours", () => {
    const evening: Mark = { topic: "compressions", at: new Date(2026, 11, 26, 23, 30).getTime(), how: "practice", good: true };
    expect(freshness([evening], "compressions", new Date(2026, 11, 27, 7, 0).getTime())).toMatchObject({ ago: 1, next: 2 });
    expect(freshness([evening], "compressions", new Date(2026, 11, 29, 6, 0).getTime())).toMatchObject({ ago: 3, next: 0, due: true, full: 0 });
    // Two practices of one morning, on both sides of midnight in Greenwich, are one day here.
    const early = [6, 8].map((h): Mark => ({ ...evening, at: new Date(2026, 11, 26, h).getTime() }));
    expect(freshness(early, "compressions", new Date(2026, 11, 29, 9).getTime()).due).toBe(true);
  });
});
