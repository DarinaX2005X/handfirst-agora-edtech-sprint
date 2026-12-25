import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { judgeRecording } from "./judges";
import type { Look, PracticeId } from "./types";

/** One uncut stretch of a film: points of the body, and the compressions a person has marked in it. */
interface Stretch {
  aspect: number;
  marks: number[];
  /** Moments at a cut of the film, where a compression may be seen or not. */
  either: number[];
  looks: Look[];
}

const folder = new URL("./films/", import.meta.url);

/** The learner is seen for a moment before beginning; a film begins in the middle of things. */
function withStart(looks: Look[]): Look[] {
  const before = Array.from({ length: 30 }, (_, i) => ({ ...looks[0], t: -(30 - i) * 33 }));
  return [...before, ...looks];
}

function compare(practice: PracticeId, { aspect, marks, either, looks }: Stretch): { real: number; missed: number; extra: number; off: number[] } {
  const { result } = judgeRecording({ format: 1, practice, way: "camera", from: "film", aspect, looks: withStart(looks) });
  const free = result.reps.map((r) => r.at);
  const off: number[] = [];
  let missed = 0;
  for (const mark of marks) {
    const near = free.reduce((best, at, i) => (Math.abs(at - mark) < Math.abs((free[best] ?? Infinity) - mark) ? i : best), -1);
    if (near >= 0 && Math.abs(free[near] - mark) < 250) off.push(free.splice(near, 1)[0] - mark);
    else missed++;
  }
  const extra = free.filter((at) => !either.some((e) => Math.abs(e - at) < 300)).length;
  return { real: marks.length, missed, extra, off };
}

describe("compressions in films of real people", () => {
  const total = { real: 0, missed: 0, extra: 0, seconds: 0 };
  for (const name of readdirSync(folder).filter((f) => f.endsWith(".json"))) {
    const stretches = JSON.parse(readFileSync(new URL(name, folder), "utf8")) as Stretch[];
    it(name.replace(".json", ""), () => {
      for (const stretch of stretches) {
        const { real, missed, extra, off } = compare("compressions", stretch);
        total.real += real;
        total.missed += missed;
        total.extra += extra;
        total.seconds += stretch.looks[stretch.looks.length - 1].t / 1000;
        // In "front" a man lowers himself with both hands on the chest after his last compression.
        expect(extra).toBeLessThanOrEqual(name === "front.json" ? 1 : 0);
        expect(missed).toBeLessThanOrEqual(1);
        for (const o of off) expect(Math.abs(o)).toBeLessThan(150);
      }
    });
  }

  it("misses at most four in a hundred and invents one", () => {
    expect(total.real).toBeGreaterThan(100);
    expect(total.missed / total.real).toBeLessThan(0.04);
    expect(total.extra).toBeLessThanOrEqual(1);
    console.info(`${total.real} compressions in ${Math.round(total.seconds)} seconds of film: ${total.missed} missed, ${total.extra} invented`);
  });
});
