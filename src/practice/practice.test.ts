import { describe, expect, it } from "vitest";
import { computedCompressions } from "./computed/compressions";
import { computedBlows, computedHold, computedRound } from "./computed/round";
import { judgeFor, judgeRecording } from "./judges";
import { LedJudge } from "./judges/led";
import { FLOW } from "./body";
import { Session } from "./session";
import { shift } from "./sources/shift";
import type { SourceNews } from "./sources/source";
import type { PracticeEvent, PracticeResult, Recording } from "./types";

const value = (r: PracticeResult, id: string) => r.findings.find((f) => f.id === id)!;

describe("compressions, calculated movements", () => {
  it.each([80, 100, 110, 120, 140])("counts thirty at %i a minute", (rate) => {
    const run = computedCompressions([{ reps: 30, rate }]);
    const { result } = judgeRecording(run);
    const reps = run.marks!.reps!;
    const real = (60000 * 29) / (reps[29] - reps[0]);
    // Hands that are laid down in time with the first push can be taken for one more.
    expect(result.reps.length - 30).toBeLessThanOrEqual(1);
    expect(Math.abs(value(result, "rate").value! - real)).toBeLessThan(2.5);
    result.reps.slice(-30).forEach((r, i) => expect(Math.abs(r.at - reps[i])).toBeLessThan(50));
  });

  it("measures a pause from the last compression to the next one", () => {
    const run = computedCompressions([{ reps: 12, rate: 110 }, { rest: 5000 }, { reps: 12, rate: 110 }]);
    const { result, events } = judgeRecording(run);
    expect(result.pauses).toHaveLength(1);
    const [from, to] = run.marks!.pauses![0];
    expect(Math.abs(result.pauses[0].length - (to - from))).toBeLessThan(150);
    expect(events.filter((e) => e.type === "pause").map((e) => e.type === "pause" && e.over)).toEqual([false, true]);
  });

  it("forgives a hand that slips, and not a rest of five seconds", () => {
    const rest = (ms: number) => value(judgeRecording(computedCompressions([{ reps: 12, rate: 110 }, { rest: ms }, { reps: 12, rate: 110 }])).result, "longest-pause").verdict;
    expect(rest(1000)).toBe("good");
    expect(rest(5000)).toBe("not-yet");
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

describe("compressions on a child, calculated movements", () => {
  it("counts with one hand and says that it was one", () => {
    const run = { ...computedCompressions([{ reps: 30, rate: 112 }], { oneHand: true }), practice: "child-compressions" as const };
    const { result } = judgeRecording(run);
    expect(result.reps).toHaveLength(30);
    expect(value(result, "hands").value).toBe(1);
  });

  it("does not take one hand for an adult", () => {
    const { result } = judgeRecording(computedCompressions([{ reps: 30, rate: 112 }], { oneHand: true }));
    expect(result.reps).toHaveLength(0);
  });
});

describe("a round with a defibrillator, calculated movements", () => {
  const steps = (run: Recording) =>
    judgeRecording(run)
      .events.filter((e) => e.type === "step" && e.done)
      .map((e) => e.type === "step" && e.step);

  it("follows the whole round in order", () => {
    const run = computedRound();
    expect(steps(run)).toEqual(["compress", "pad-one", "pad-two", "clear", "shock", "compress"]);
    const { result } = judgeRecording(run);
    expect(result.findings.map((f) => [f.id, f.verdict])).toEqual([
      ["count", "good"],
      ["rate", "good"],
      ["straight-arms", "good"],
      ["pad-places", "good"],
      ["time-to-shock", "good"],
      ["hands-off", "good"],
      ["restart", "good"],
    ]);
  });

  it("does not go on when the first pad lies in the wrong place", () => {
    expect(steps(computedRound({ miss: -0.2 }))).toEqual(["compress"]);
  });

  it("notices a hand on the cushion before the shock", () => {
    expect(value(judgeRecording(computedRound({ touch: true })).result, "hands-off").verdict).toBe("not-yet");
  });

  it("notices a late restart", () => {
    expect(value(judgeRecording(computedRound({ late: 13000 })).result, "restart").verdict).toBe("not-yet");
  });

  it("does not call half a minute without a push good, nor a slow restart", () => {
    const slow = judgeRecording(computedRound({ late: 6000 })).result;
    expect(value(slow, "restart")).toMatchObject({ verdict: "not-yet", goal: { max: 5 } });
    const run = computedRound();
    // Somebody who looks for the second sheet for a long time: everything after the first pad comes later.
    const from = steps(run) && judgeRecording(run).events.find((e) => e.type === "step" && e.step === "pad-two" && !e.done)!.at;
    const [before, after] = [run.looks!.filter((l) => l.t <= from), run.looks!.filter((l) => l.t > from)];
    const still = Array.from({ length: 900 }, (_, i) => ({ ...before[before.length - 1], t: from + (i + 1) * 33 }));
    const late = judgeRecording({ ...run, looks: [...before, ...still, ...after.map((l) => ({ ...l, t: l.t + 900 * 33 }))] }).result;
    expect(value(late, "time-to-shock").value).toBeGreaterThan(30);
    expect(value(late, "time-to-shock")).toMatchObject({ verdict: "not-yet", goal: { max: 30 } });
  });

  it("keeps the clock running from the last push to the next one, and announces the shock", () => {
    const run = computedRound();
    const judge = judgeFor("defibrillator-round", "camera", { aspect: run.aspect, target: null, length: null });
    const hints: string[] = [];
    let running = false;
    let clock = 0;
    for (const look of run.looks!) {
      judge.look!(look);
      const { now } = judge;
      running ||= now.began !== null;
      if (running) expect(now.began).not.toBeNull();
      if (now.hint && now.hint !== hints[hints.length - 1]) hints.push(now.hint);
      const first = now.readings[0];
      if (now.step === "pad-one" || now.step === "pad-two") expect(first.id).toBe("pause");
      if (hints[hints.length - 1] === "shock-given" && first.id === "pause") {
        expect(first.value!).toBeGreaterThan(clock);
        clock = first.value!;
      }
    }
    expect(clock).toBeGreaterThan(5);
    expect(hints.indexOf("machine-looks")).toBeGreaterThan(-1);
    expect(hints.indexOf("shock-given")).toBe(hints.indexOf("machine-looks") + 1);
  });

  it("says it is not sure when the paper cannot be told from the cushion", () => {
    expect(value(judgeRecording(computedRound({ sameColour: true })).result, "pad-places").verdict).toBe("unsure");
  });
});

describe("held pressure, calculated movements", () => {
  it("measures a minute without letting go", () => {
    const { result } = judgeRecording(computedHold(), { length: 60000 });
    expect(value(result, "held-time").verdict).toBe("good");
    expect(value(result, "lifted").value).toBe(0);
  });

  it("says that a hand was missing, and not that it could not be seen", () => {
    const { result } = judgeRecording(computedHold({ seconds: 20, oneHand: true }), { length: 60000 });
    expect(value(result, "hands")).toMatchObject({ verdict: "not-yet", value: 1 });
  });

  it("notices every time the hands let go", () => {
    const { result } = judgeRecording(computedHold({ seconds: 80, lifts: [[15, 1.2], [32, 2.5], [50, 0.8]] }), { length: 60000 });
    expect(value(result, "lifted").value).toBe(3);
  });
});

describe("back blows, calculated movements", () => {
  it.each([15, 20, 30])("counts five separate blows at %i pictures a second", (fps) => {
    for (let seed = 1; seed < 20; seed++) {
      const { result } = judgeRecording(computedBlows({ fps, seed }));
      expect(result.reps).toHaveLength(5);
      expect(value(result, "swung").value).toBe(5);
    }
  });

  it("counts blows from which the hand springs back at once", () => {
    for (let seed = 1; seed < 20; seed++) expect(judgeRecording(computedBlows({ seed, stay: 20 })).result.reps).toHaveLength(5);
  });

  it("counts nothing before a hand has shown where the cushion is", () => {
    // Whoever strikes at once shows the place when the hand rests there after a blow.
    for (let seed = 1; seed < 20; seed++) expect(judgeRecording(computedBlows({ seed, atOnce: true })).result.reps.length).toBeLessThan(5);
  });

  it("tells a pat from a blow", () => {
    const { result } = judgeRecording(computedBlows({ blows: ["swing", "pat", "swing", "pat", "swing"] }));
    expect(result.reps.map((r) => r.quality)).toEqual(["good", "weak", "good", "weak", "good"]);
    expect(value(result, "swung").verdict).toBe("not-yet");
  });
});

describe("a practice that only leads", () => {
  it("gives five signals, counts nothing and asks the learner", () => {
    const judge = new LedJudge({ aspect: 1, target: null, length: null }, "abdominal-thrusts");
    const events: PracticeEvent[] = [];
    let t = 0;
    for (; !judge.now.over; t += 50) {
      judge.look({ t, pose: null, hands: [] });
      events.push(...judge.takeEvents());
      expect(t).toBeLessThan(60000);
    }
    expect(events.flatMap((e) => (e.type === "cue" ? [e.n] : []))).toEqual([1, 2, 3, 4, 5]);
    expect(events.some((e) => e.type === "rep")).toBe(false);
    const result = judge.finish();
    expect(result).toMatchObject({ way: "led", findings: [], reps: [], ask: "pulled-up" });
    expect(result.lasted).toBeGreaterThan(0);
  });

  it("asks nothing of somebody who stopped before the first signal", () => {
    const judge = new LedJudge({ aspect: 1, target: null, length: null }, "back-blows");
    judge.look({ t: 1000, pose: null, hands: [] });
    expect(judge.finish()).toMatchObject({ lasted: 0, ask: null });
  });
});

describe("somebody who only waves, evenly and as fast as compressions", () => {
  /** Shoulder, elbow and wrist of each side: which of the kept points they are. */
  const [LEFT, RIGHT] = [
    [3, 5, 7],
    [4, 6, 8],
  ];
  const waving = (hands: number[][], below: number, looks: number): Recording => {
    const { aspect, looks: all } = computedCompressions([{ reps: 5, rate: 110 }]);
    const still = all![Math.floor(all!.length / 20)].pose!;
    const height = (still[LEFT[0] * 4 + 1] + still[RIGHT[0] * 4 + 1]) / 2 + below;
    let before = height;
    let due = -Infinity;
    const run = Array.from({ length: 600 }, (_, i) => {
      const t = i * 33;
      const now = height + (t > 1500 ? 0.06 * Math.sin((t / 545) * 2 * Math.PI) : 0);
      const pose = [...still];
      for (const [shoulder, elbow, wrist] of hands) {
        pose[wrist * 4] = pose[shoulder * 4];
        pose[wrist * 4 + 1] = now;
        pose[wrist * 4 + 3] = 0.95;
        pose[elbow * 4 + 1] = (height - below + now) / 2 + 0.05;
      }
      // The picture moves around the hand, and nowhere else.
      const flow = Array.from({ length: FLOW.columns * FLOW.rows * 2 }, (_, k) => {
        const at = k >> 1;
        const near = Math.abs((at % FLOW.columns) - Math.floor(pose[hands[0][2] * 4] * FLOW.columns)) < 2 && Math.abs(Math.floor(at / FLOW.columns) - Math.floor(now * FLOW.rows)) < 2;
        return k % 2 ? 60 + (near ? 140 : 0) : near ? Math.round((now - before) * 1e5) : 0;
      });
      before = now;
      if (t < due) return { t, pose: null, hands: [], looked: false as const, flow };
      due = t + 1000 / looks;
      return { t, pose, hands: [], flow };
    });
    return { format: 1, practice: "compressions", way: "camera", from: "computed", aspect, looks: run };
  };

  it.each([
    ["one hand above the head", [LEFT], -0.12],
    ["both hands above the head", [LEFT, RIGHT], -0.12],
    ["both hands before the chest", [LEFT, RIGHT], 0.05],
    ["one hand on the thigh", [LEFT], 0.42],
  ] as const)("counts nothing for %s, however often the model looks", (_, hands, below) => {
    for (const looks of [30, 10, 5, 3]) expect(judgeRecording(waving(hands as unknown as number[][], below, looks)).result.reps).toHaveLength(0);
  });
});

describe("a device on which the model looks only a few times a second", () => {
  const seldom = (run: Recording, looks: number): Recording => {
    let due = -Infinity;
    return { ...run, looks: run.looks!.filter((l) => l.t >= due && ((due = l.t + 1000 / looks - 1), true)) };
  };

  it.each([7, 5, 3])("tells hands that stay from hands that lift with %i looks a second", (looks) => {
    const { result } = judgeRecording(seldom(computedHold({ lifts: [[20, 1.5], [40, 2]] }), looks));
    expect(value(result, "lifted").value).toBe(2);
    expect(value(result, "held-time").value).toBeGreaterThan(54);
  });

  it("says that it is too busy for a blow, instead of waiting for one in silence", () => {
    const { events } = judgeRecording(seldom(computedBlows(), 5));
    expect(events.some((e) => e.type === "sight" && e.trouble.includes("busy"))).toBe(true);
    expect(judgeRecording(computedBlows()).events.some((e) => e.type === "sight" && e.trouble.includes("busy"))).toBe(false);
  });

  it.each([5, 3])("sees both pads and gives the shock with %i looks a second", (looks) => {
    const run = computedRound();
    const judge = judgeFor("defibrillator-round", "camera", { aspect: run.aspect, target: null, length: null });
    let sent = -Infinity;
    for (const look of run.looks!) {
      const laying = judge.now.step !== "compress";
      if (laying && look.t - sent < 1000 / looks) judge.look!({ ...look, pose: null, hands: [], looked: false });
      else {
        judge.look!(look);
        if (laying) sent = look.t;
      }
    }
    const result = judge.finish();
    expect(value(result, "pad-places").value).toBe(2);
    expect(value(result, "time-to-shock").value).not.toBeNull();
  });
});

describe("a start that hangs", () => {
  async function started() {
    let tell: (news: SourceNews) => void = () => undefined;
    const session = new Session("compressions", { way: "camera" }, { source: { stream: null, start: async (t) => void (tell = t), pause: () => undefined, close: () => undefined } });
    await session.start();
    tell({ type: "loading", part: 0.5 });
    tell({ type: "open", aspect: 16 / 9 });
    /** Pictures that no model has looked at. */
    const pictures = (from: number, to: number, every: number) => {
      for (let t = from; t < to; t += every) tell({ type: "look", look: { t, pose: null, hands: [], looked: false } });
    };
    return { session, tell, pictures };
  }

  it("goes on waiting while the files are on their way and the pictures come", async () => {
    const { session, pictures } = await started();
    pictures(0, 20000, 33);
    expect(session.state).toMatchObject({ stage: "loading", trouble: [] });
  });

  it("says that the device is too busy instead of one moment for ever", async () => {
    const { session, tell, pictures } = await started();
    pictures(0, 4000, 200);
    expect(session.state.stage).toBe("loading");
    pictures(4000, 6000, 200);
    expect(session.state).toMatchObject({ stage: "placing", trouble: ["busy"] });
    // The rest of the files does not lay the cover over it again.
    tell({ type: "loading", part: 1 });
    expect(session.state.stage).toBe("placing");
  });

  it("says so as well when pictures come and the models never look", async () => {
    const { session, tell, pictures } = await started();
    tell({ type: "loading", part: 1 });
    pictures(0, 3900, 33);
    expect(session.state).toMatchObject({ stage: "loading", trouble: [] });
    pictures(3900, 5000, 33);
    expect(session.state).toMatchObject({ stage: "placing", trouble: ["busy"] });
  });

  it("does not call two seconds without a picture trouble at the start, but four", async () => {
    const { session, tell } = await started();
    tell({ type: "silent", lasts: 2300, why: "no-picture" });
    expect(session.state.stage).toBe("loading");
    expect(session.state.trouble).not.toContain("no-picture");
    tell({ type: "silent", lasts: 4100, why: "no-picture" });
    expect(session.state).toMatchObject({ stage: "placing", trouble: ["no-picture"] });
  });
});

describe("the movement between two pictures", () => {
  const [w, h] = [FLOW.width, 81];
  /** Soft spots, moved down by so many points. */
  const picture = (down: number) => Float32Array.from({ length: w * h }, (_, i) => 128 + 50 * Math.sin((i % w) / 4) * Math.cos((Math.floor(i / w) - down) / 4) + 30 * Math.sin((i % w) / 7 + (Math.floor(i / w) - down) / 6));
  const moved = (down: number, seldom: boolean) => {
    const steps = shift(picture(0), picture(down), w, h, seldom).filter((_, i) => i % 2 === 0).map((v) => (v / 1e5) * h);
    return steps.sort((a, b) => a - b)[steps.length >> 1];
  };

  it("is nothing when nothing moves", () => {
    expect(moved(0, false)).toBeCloseTo(0, 6);
    expect(moved(0, true)).toBeCloseTo(0, 6);
  });

  it("is right for a small step", () => {
    expect(Math.abs(moved(0.6, false) - 0.6)).toBeLessThan(0.1);
  });

  it("finds a large step too when the pictures come seldom", () => {
    expect(Math.abs(moved(3.4, true) - 3.4)).toBeLessThan(0.3);
    expect(Math.abs(moved(-3.4, true) + 3.4)).toBeLessThan(0.3);
  });
});
