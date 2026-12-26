import { describe, expect, it } from "vitest";
import { type Cue, Drill, type Push } from "./drill";

/** Plays a team: who pushes when, at which speed, and what is pressed when. Seconds. */
function play(drill: Drill, stretches: [from: number, to: number, rate: number, side: "left" | "right"][], presses: [number, Cue][], until: number) {
  const events: [number, () => void][] = [];
  for (const [from, to, rate, side] of stretches) for (let t = from * 1000; t <= to * 1000; t += 60_000 / rate) events.push([t, () => drill.push({ at: t, side } satisfies Push)]);
  for (const [t, cue] of presses) events.push([t * 1000, () => drill.press(cue, t * 1000)]);
  for (let t = 0; t <= until * 1000; t += 250) events.push([t + 1, () => drill.tick(t + 1)]);
  const seen: ReturnType<Drill["look"]>[] = [];
  for (const [, act] of events.sort((a, b) => a[0] - b[0])) {
    act();
    seen.push(drill.look());
  }
  return seen;
}
const SAID: [number, Cue][] = [
  [8, "said"],
  [12, "said"],
  [16, "said"],
  [20, "said"],
];

describe("four people", () => {
  const team = ["Lan", "Minh", "Hà", "Nam"];
  const run = () => {
    const drill = new Drill(team, { turn: 30_000 });
    const seen = play(
      drill,
      [
        [5, 32, 110, "left"],
        [34.4, 58, 96, "right"],
        [66, 98, 108, "left"],
        [104, 136, 112, "right"],
      ],
      [[0, "begin"], ...SAID, [40, "back"], [57, "on"], [58, "shock"], [62, "shock"]],
      140,
    );
    return { drill, seen };
  };

  it("ends a stopped round with the last push, and says that it was not a whole one", () => {
    expect(run().drill.outcome().whole).toBe(true);
    const drill = new Drill(team, { turn: 30_000 });
    play(drill, [[3, 21, 110, "left"]], [[0, "begin"]], 29);
    drill.stop();
    const o = drill.outcome();
    expect(o.whole).toBe(false);
    expect(o.lasted).toBeGreaterThan(20);
    expect(o.lasted).toBeLessThan(21.5);
    expect(o.still).toBe(3);
  });

  it("gives everybody one task at each moment", () => {
    const { seen } = run();
    for (const now of seen) {
      expect(Object.keys(now.jobs)).toHaveLength(4);
      expect(Object.values(now.jobs).filter((j) => j === "push")).toHaveLength(1);
      expect(now.buttons.length).toBeLessThanOrEqual(2);
    }
    const at = (s: number) => seen.findLast((n) => n.clock <= s * 1000)!;
    expect(at(2)).toMatchObject({ phase: "first", jobs: { Lan: "push", Hà: "call", Nam: "fetch" } });
    expect(at(25)).toMatchObject({ phase: "run", jobs: { Lan: "push", Minh: "next", Hà: "door" }, question: null });
    expect(at(45)).toMatchObject({ pusher: "Minh", fetch: "laying", buttons: [{ by: "Nam", cue: "on" }] });
    expect(at(59)).toMatchObject({ phase: "away" });
    expect(at(80)).toMatchObject({ phase: "run", pusher: "Hà", fetch: "done", buttons: [] });
    expect(seen.at(-1)!.phase).toBe("over");
  });

  it("lets nobody lose a task beside the cushion to somebody else", () => {
    const { seen } = run();
    for (let i = 1; i < seen.length; i++)
      for (const who of team) {
        const [a, b] = [seen[i - 1].jobs[who], seen[i].jobs[who]];
        if (["watch", "door", "room"].includes(a) && ["watch", "door", "room"].includes(b)) expect(b).toBe(a);
      }
  });

  it("keeps the one ready who pushes after the shock", () => {
    const { seen } = run();
    const away = seen.filter((n) => n.phase === "away");
    const after = seen.find((n) => n.clock > away.at(-1)!.clock)!;
    expect(after.pusher).not.toBe(away[0].pusher);
    expect(away.at(-1)!.jobs[after.pusher]).toBe("next");
  });

  it("measures how long nobody pushed, and why", () => {
    const { drill } = run();
    const o = drill.outcome();
    expect(o.gaps.map((g) => [g.why, g.by])).toEqual([
      ["first", "Lan"],
      ["change", "Minh"],
      ["shock", "Hà"],
      ["change", "Nam"],
    ]);
    const [first, change, shock, late] = o.gaps;
    expect(first.length).toBeCloseTo(5, 0);
    expect(change.length).toBeGreaterThan(2);
    expect(change.length).toBeLessThan(3.1);
    expect(shock.length).toBeGreaterThan(8);
    expect(late.length).toBeGreaterThan(5.8);
    expect(o.still).toBeCloseTo(o.gaps.reduce((s, g) => s + g.length, 0), 0);
    expect(o.each.map((e) => e.rate)).toEqual([110, 96, 108, 112]);
    expect(o.lasted).toBeGreaterThan(130);
  });

  it("refuses a shock while the machine is still looking", () => {
    const { seen } = run();
    // The pads are on at 57, so the press at 58 comes too early: three seconds have to pass.
    expect(seen.findLast((n) => n.clock <= 59_000)!).toMatchObject({ phase: "away", buttons: [] });
    expect(seen.findLast((n) => n.clock <= 61_000)!.buttons).toEqual([{ by: "Nam", cue: "shock" }]);
  });
});

describe("a change without a gap", () => {
  it("is seen by the side, and counts as nearly nothing", () => {
    const drill = new Drill(["A", "B", "C"], { turn: 30_000 });
    play(drill, [[1, 31.5, 110, "left"], [32.3, 60, 104, "right"]], [[0, "begin"], ...SAID], 60);
    const change = drill.outcome().gaps.find((g) => g.why === "change")!;
    expect(change.length).toBeLessThan(1.5);
    expect(drill.outcome().still).toBeLessThan(1.5);
    expect(drill.look().pusher).toBe("B");
  });

  it("goes on without sides too", () => {
    const drill = new Drill(["A", "B", "C"], { turn: 30_000 });
    const pushes: number[] = [];
    for (let t = 1000; t < 60_000; t += 545) pushes.push(t);
    drill.begin(0);
    SAID.forEach(([t, cue]) => drill.press(cue, t * 1000));
    for (const at of pushes) {
      drill.push({ at });
      drill.tick(at);
    }
    expect(drill.look().pusher).toBe("B");
  });
});

it("keeps short turns apart, also when changes follow each other closely", () => {
  const drill = new Drill(["A", "B", "C", "D"], { turn: 17_000 });
  play(
    drill,
    [
      [2.4, 17.5, 109, "left"],
      [21.7, 33.2, 97, "right"],
      [40.1, 57.4, 112, "left"],
      [58.4, 76.4, 106, "right"],
    ],
    [[0, "begin"], [4, "said"], [7, "said"], [10, "said"], [13, "said"], [22.5, "back"], [30, "on"], [36.6, "shock"]],
    78,
  );
  const o = drill.outcome();
  expect(o.gaps.map((g) => [g.why, g.from, g.by])).toEqual([
    ["first", undefined, "A"],
    ["change", "A", "B"],
    ["shock", "B", "C"],
    ["change", "C", "D"],
  ]);
  expect(o.each.every((e) => e.pushes > 15 && e.rate)).toBe(true);
});

describe("two people", () => {
  it("lets one push on until the other is back", () => {
    const drill = new Drill(["A", "B"], { turn: 20_000 });
    const seen = play(drill, [[2, 70, 110, "left"]], [[0, "begin"], ...SAID, [50, "back"], [58, "on"]], 57);
    expect(seen.every((n) => n.pusher === "A")).toBe(true);
    const jobs = (s: number) => seen.findLast((n) => n.clock <= s * 1000)!.jobs.B;
    expect([jobs(5), jobs(30)]).toEqual(["call", "fetch"]);
    expect(seen.findLast((n) => n.clock <= 30_000)!).toMatchObject({ change: null, wait: "B" });
    // Never two buttons for the same person.
    for (const n of seen) expect(new Set(n.buttons.map((b) => b.by)).size).toBe(n.buttons.length);
  });
});

it("tells the truth when nobody pushes at all", () => {
  const drill = new Drill(["A", "B", "C"]);
  play(drill, [], [[0, "begin"], ...SAID], 30);
  drill.end(30_000);
  const o = drill.outcome();
  expect(o.gaps).toHaveLength(1);
  expect(o.still).toBe(30);
  expect(o.each.every((e) => e.pushes === 0 && e.rate === null)).toBe(true);
});

it("wants two to six people", () => {
  expect(() => new Drill(["A"])).toThrow();
  expect(() => new Drill(["1", "2", "3", "4", "5", "6", "7"])).toThrow();
});
