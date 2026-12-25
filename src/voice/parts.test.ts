import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Beat, paceOf } from "./beat";
import { curveAt, toCurve } from "./curve";
import { seamless } from "./loop";
import { ROOMS, echo } from "./room";
import { dullness } from "./sound";

const RATE = 8000;
const level = (samples: Float32Array, from: number, to: number) =>
  Math.sqrt(samples.subarray(from, to).reduce((sum, v) => sum + v * v, 0) / (to - from));

describe("a recording that repeats", () => {
  // Noise with the silence that an MP3 decoder puts around it.
  const noise = new Float32Array(RATE * 6);
  let seed = 1;
  for (let i = 300; i < noise.length - 400; i++) {
    seed = (seed * 16807) % 2147483647;
    noise[i] = (seed / 2147483647) * 0.6 - 0.3;
  }
  const [round] = seamless([noise], RATE, 1) as [Float32Array];

  it("loses the silence and the blended second", () => {
    expect(round.length).toBeGreaterThan(RATE * 4.8);
    expect(round.length).toBeLessThanOrEqual(RATE * 5);
  });

  it("goes on after the last sample exactly where the recording went on", () => {
    // The first sample is nearly the one that followed the last one in the recording.
    const last = noise.indexOf(round[round.length - 1]!);
    expect(last).toBeGreaterThan(0);
    expect(Math.abs(round[0]! - noise[last + 1]!)).toBeLessThan(0.01);
  });

  it("is as loud in the blend as anywhere else", () => {
    const blend = level(round, 0, RATE);
    const rest = level(round, RATE * 2, RATE * 4);
    expect(Math.abs(20 * Math.log10(blend / rest))).toBeLessThan(0.7);
  });

  it("does not fail on nothing", () => {
    expect(seamless([new Float32Array(0)], RATE)[0]).toHaveLength(0);
    expect(seamless([], RATE)).toEqual([]);
  });
});

describe("the loudness curve", () => {
  it("goes there and back", () => {
    const curve = toCurve([0, 0.5, 1, 0.25]);
    expect(curve).toHaveLength(4);
    expect(curveAt(curve, 0)).toBe(0);
    expect(curveAt(curve, 2 / 30)).toBeCloseTo(1, 5);
    expect(curveAt(curve, 1.5 / 30)).toBeCloseTo(0.757, 2);
  });
  it("is closed before and after the line", () => {
    expect(curveAt("zzz", -1)).toBe(0);
    expect(curveAt("zzz", 5)).toBe(0);
    expect(curveAt("", 0)).toBe(0);
  });
});

describe("the echo of a place", () => {
  it("is the same every time and dies away", () => {
    const [a] = echo(ROOMS.metro, RATE);
    const [b] = echo(ROOMS.metro, RATE);
    expect(a).toEqual(b);
    expect(level(a, a.length - 800, a.length)).toBeLessThan(level(a, 400, 1200) / 100);
  });
  it("gives back the same strength for every place", () => {
    for (const room of [ROOMS.saigon, ROOMS.metro, ROOMS.road]) {
      const power = echo(room, RATE).reduce((sum, side) => sum + side.reduce((s, v) => s + v * v, 0), 0) / 2;
      expect(power).toBeCloseTo(1, 3);
    }
  });
  it("lasts longer under the ground than in the street", () => {
    expect(ROOMS.metro.decay).toBeGreaterThan(ROOMS.saigon.decay * 3);
  });
});

it("makes far sounds dull", () => {
  expect(dullness(0)).toBe(20000);
  expect(dullness(16)).toBe(10000);
  expect(dullness(90)).toBeLessThan(2200);
});

describe("the beat", () => {
  let now = 0;
  const ticks: number[] = [];
  const notice: number[] = [];
  const beat = new Beat({ now: () => now, tick: (at) => { ticks.push(at); notice.push(at - now); } });
  const pass = (seconds: number, step = 0.05) => {
    for (let t = 0; t < seconds - 1e-9; t += step) {
      now += step;
      vi.advanceTimersByTime(step * 1000);
    }
  };

  beforeEach(() => {
    vi.useFakeTimers();
    now = 10;
    ticks.length = notice.length = 0;
  });
  afterEach(() => {
    beat.stop();
    vi.useRealTimers();
  });

  it("is even and always planned ahead", () => {
    beat.start(110);
    pass(10);
    expect(ticks.length).toBeGreaterThanOrEqual(18);
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]! - ticks[i - 1]!).toBeCloseTo(60 / 110, 6);
    // Every beat is handed over well before it sounds.
    expect(Math.min(...notice.slice(1))).toBeGreaterThan(0.2);
  });

  it("stays between 100 and 120", () => {
    beat.start(90);
    expect(beat.rate).toBeCloseTo(100);
    beat.start(200);
    expect(beat.rate).toBeCloseTo(120);
  });

  it("does not make up for beats that were missed while the page slept", () => {
    beat.start(120);
    pass(1);
    const before = ticks.length;
    now += 30;
    vi.advanceTimersByTime(100);
    expect(ticks.length - before).toBeLessThanOrEqual(2);
    expect(ticks.at(-1)!).toBeGreaterThanOrEqual(now - 0.001);
    // Still on the same grid.
    expect(((ticks.at(-1)! - ticks[0]!) / 0.5) % 1).toBeCloseTo(0, 6);
  });

  it("tells how early or late a push was", () => {
    const first = beat.start(120);
    expect(beat.offset(first + 0.55)).toBeCloseTo(0.05);
    expect(beat.offset(first + 0.95)).toBeCloseTo(-0.05);
    expect(beat.offset(first - 0.1)).toBeCloseTo(-0.1);
    expect(beat.phase(first + 0.25)).toBeCloseTo(0.5);
    expect(beat.next(first + 0.6)).toEqual({ count: 2, at: first + 1 });
  });

  it("stops at once", () => {
    beat.start(110);
    pass(2);
    beat.stop();
    const { length } = ticks;
    pass(2);
    expect(ticks).toHaveLength(length);
    expect(beat.running).toBe(false);
  });
});

describe("the pace of pushes", () => {
  it("needs three pushes", () => {
    expect(paceOf([1, 1.5])).toBeNull();
    expect(paceOf([1, 1.5, 2])).toBeCloseTo(120);
  });
  it("forgets a single pause", () => {
    expect(paceOf([0, 0.55, 1.1, 1.65, 4.65, 5.2, 5.75])).toBeCloseTo(60 / 0.55, 0);
  });
});
