import { describe, expect, it } from "vitest";
import { Pace } from "./pace";

/** Plays a machine: how long a picture takes depends on its size, plus what has nothing to do with it. */
function run(cost: (share: number, light: number) => number, seconds: number, pace = new Pace(), from = 0) {
  let now = from;
  while (now < from + seconds * 1000) {
    // The browser shows pictures only every sixtieth of a second.
    const gap = Math.max(1, Math.ceil(cost(pace.share, pace.light) / 16.7)) * 16.7;
    now += gap;
    pace.step(gap, now);
  }
  return { pace, now };
}

describe("the pace of the game", () => {
  it("leaves the whole picture on a quick machine", () => {
    expect(run(() => 9, 30).pace.share).toBe(1);
  });
  it("finds the largest picture that is fluent", () => {
    const { pace } = run((share) => 3 + 20 * share, 20);
    expect(pace.share).toBeLessThan(0.7);
    expect(pace.share).toBeGreaterThan(0.4);
    expect(pace.mean).toBeLessThan(19);
  });
  it("is quick about it when a picture takes a third of a second", () => {
    const { pace } = run((share, light) => (light === 2 ? 12 : light ? 60 : 320 * share), 6);
    expect(pace.light).toBe(2);
  });
  it("takes the clear picture back when a smaller one does not help", () => {
    const { pace } = run(() => 28, 12);
    expect(pace.share).toBeGreaterThan(0.7);
  });
  it("comes to rest within a few pictures when every one takes seconds", () => {
    const pace = new Pace();
    let now = 0, n = 0;
    for (; pace.light < 3 && n < 50; n++) {
      now += 3000;
      pace.step(3000, now);
    }
    expect(n).toBeLessThan(4);
  });
  it("does not lose size over a single long pause", () => {
    const { pace, now } = run(() => 9, 10);
    pace.step(4000, now + 4000);
    expect(run(() => 9, 5, pace, now + 4000).pace.share).toBe(1);
  });
  it("starts small and says why without a graphics card", () => {
    const pace = new Pace(true);
    expect(pace.light).toBe(3);
    expect(pace.strained).toBe(true);
  });
  it("grows again when the machine has time again", () => {
    const { pace, now } = run((share) => 4 + 60 * share, 15);
    expect(pace.share).toBeLessThan(0.4);
    run(() => 8, 90, pace, now);
    expect(pace.share).toBe(1);
  });
  it("says so when nothing helps any more, and only then", () => {
    expect(run(() => 200, 20).pace.strained).toBe(true);
    expect(run(() => 30, 60).pace.strained).toBe(false);
  });
});
