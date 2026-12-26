import { describe, expect, it } from "vitest";
import { freshness, type Mark } from "./learned";

const DAY = 86_400_000;
const on = (...days: [day: number, good?: boolean][]): Mark[] => days.map(([d, good = true]) => ({ topic: "compressions", at: d * DAY + 1000, how: "practice", good }));

describe("how fresh a skill is", () => {
  it("knows nothing of what was never done", () => {
    expect(freshness([], "compressions", 5 * DAY)).toEqual({ last: null, full: 0, due: false });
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
});
