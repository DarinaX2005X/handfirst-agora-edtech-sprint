import { describe, expect, it } from "vitest";
import { computedCompressions } from "./computed/compressions";
import { judgeRecording } from "./judges";
import type { PracticeResult, Recording } from "./types";

const value = (r: PracticeResult, id: string) => r.findings.find((f) => f.id === id)!;

describe("compressions, calculated movements", () => {
  it.each([80, 100, 110, 120, 140])("counts thirty at %i a minute", (rate) => {
    const run = computedCompressions([{ reps: 30, rate }]);
    const { result } = judgeRecording(run);
    const reps = run.marks!.reps!;
    const real = (60000 * 29) / (reps[29] - reps[0]);
    expect(result.reps).toHaveLength(30);
    expect(Math.abs(value(result, "rate").value! - real)).toBeLessThan(2.5);
    result.reps.forEach((r, i) => expect(Math.abs(r.at - reps[i])).toBeLessThan(50));
  });

  it("measures a pause from the last compression to the next one", () => {
    const run = computedCompressions([{ reps: 12, rate: 110 }, { rest: 5000 }, { reps: 12, rate: 110 }]);
    const { result, events } = judgeRecording(run);
    expect(result.pauses).toHaveLength(1);
    const [from, to] = run.marks!.pauses![0];
    expect(Math.abs(result.pauses[0].length - (to - from))).toBeLessThan(150);
    expect(events.filter((e) => e.type === "pause").map((e) => e.type === "pause" && e.over)).toEqual([false, true]);
  });

  it("does not call a time out of sight a pause", () => {
    const run = computedCompressions([{ reps: 40, rate: 110 }]);
    const looks = run.looks!.map((l) => (l.t > 9000 && l.t < 13000 ? { ...l, pose: null, hands: [] } : l));
    const { result } = judgeRecording({ ...run, looks } as Recording);
    expect(result.pauses).toHaveLength(0);
    expect(result.seen).toBeLessThan(0.9);
  });

  it("tells bent arms from straight ones", () => {
    const straight = judgeRecording(computedCompressions([{ reps: 20, rate: 110, bend: 172 }])).result;
    const bent = judgeRecording(computedCompressions([{ reps: 20, rate: 110, bend: 130 }])).result;
    expect(value(straight, "straight-arms").verdict).toBe("good");
    expect(value(bent, "straight-arms").verdict).toBe("not-yet");
  });

  it("counts nothing when nobody moves", () => {
    const { result } = judgeRecording(computedCompressions([{ rest: 20000 }]));
    expect(result.reps).toHaveLength(0);
    expect(value(result, "count").verdict).toBe("unsure");
  });
});
