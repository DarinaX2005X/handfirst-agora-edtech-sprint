import { describe, expect, it } from "vitest";
import { TURNS, computedTeam } from "./computed/team";
import { TeamJudge } from "./judges/team";
import { createTeam } from "./team";
import type { PracticeEvent, Recording } from "./types";

function run(recording: Recording) {
  const judge = new TeamJudge({ aspect: recording.aspect, target: null, length: null }, true);
  const events: PracticeEvent[] = [];
  for (const look of recording.looks!) {
    judge.look(look);
    events.push(...judge.takeEvents());
  }
  return { events, result: judge.finish() };
}

describe("several people around one cushion, calculated movements", () => {
  it("counts whoever pushes, and says from which side", () => {
    const recording = computedTeam();
    const { result } = run(recording);
    expect(Math.abs(result.reps.length - recording.marks!.reps!.length)).toBeLessThanOrEqual(2);
    const turns = result.reps.reduce<string[]>((all, r) => (all.at(-1) === r.side ? all : [...all, String(r.side)]), []);
    expect(turns).toEqual(["left", "right", "left"]);
  });

  it("measures how long nobody pushes at a change, back to the first push", () => {
    for (let seed = 1; seed < 6; seed++) {
      const recording = computedTeam(TURNS, [], { seed });
      const real = recording.marks!.pauses!.map(([from, to]) => to - from);
      const { result } = run(recording);
      expect(result.pauses).toHaveLength(real.length);
      result.pauses.forEach((p, i) => expect(Math.abs(p.length - real[i])).toBeLessThan(200));
    }
  });

  it("does not count somebody who walks past, lays down paper or leans over", () => {
    const others = [
      { at: 5, what: "walks-past" },
      { at: 12, what: "lays-paper" },
      { at: 18, what: "leans-over" },
      { at: 24, what: "walks-past" },
    ] as const;
    for (let seed = 1; seed < 6; seed++) expect(run(computedTeam([{ nobody: 30 }, { side: "left", seconds: 6, rate: 110 }], [...others], { seed })).result.reps.filter((r) => r.at < 32000)).toHaveLength(0);
  });

  it("waits until somebody has been seen pushing, when it does not know that somebody is there", () => {
    const recording = computedTeam();
    const judge = new TeamJudge({ aspect: recording.aspect, target: null, length: null });
    for (const look of recording.looks!) judge.look(look);
    expect(judge.now).toMatchObject({ began: null, rest: false });
    expect(judge.finish().reps).toHaveLength(0);
  });

  it("runs as a practice that nobody has to end", async () => {
    const practice = createTeam({ replay: computedTeam([{ side: "left", seconds: 12, rate: 110 }]), replaySpeed: 40 });
    const stages = new Set<string>();
    practice.onState((s) => stages.add(s.stage));
    const over = new Promise<void>((done) => practice.onEvent((e) => e.type === "finished" && done()));
    await practice.start();
    await over;
    expect(stages.has("failed")).toBe(false);
    expect(practice.state.result!.reps.length).toBeGreaterThan(18);
    practice.close();
  });
});
