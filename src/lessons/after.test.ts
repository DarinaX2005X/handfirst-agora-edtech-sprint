import { describe, expect, it } from "vitest";
import { SOURCES } from "@/data/sources";
import { computedCompressions, type Stretch } from "@/practice/computed/compressions";
import { computedBlows, computedHold, computedRound } from "@/practice/computed/round";
import { judgeRecording } from "@/practice/judges";
import { LONGEST_PAUSE } from "@/practice/judges/rhythm";
import type { Finding, FindingId, NotMeasured, PracticeId, PracticeResult, ReadingId, Recording } from "@/practice/types";
import { EVERY, after, answered, live, notMeasured, tell } from "./after";
import { MARKS, texts, words } from "./texts";

const PRACTICES: PracticeId[] = ["compressions", "child-compressions", "baby-compressions", "defibrillator-round", "wound-pressure", "back-blows", "abdominal-thrusts"];
const FINDINGS: Record<Exclude<FindingId, "sharp">, Pick<Finding, "unit" | "goal">> = {
  count: { unit: "times", goal: { min: 5 } },
  rate: { unit: "per-minute", goal: { min: 100, max: 120 } },
  "in-rhythm": { unit: "share", goal: { min: 0.75 } },
  "longest-pause": { unit: "seconds", goal: LONGEST_PAUSE },
  "straight-arms": { unit: "degrees", goal: { min: 150 } },
  hands: { unit: "times" },
  swung: { unit: "times", goal: { min: 4 } },
  "held-time": { unit: "seconds", goal: { min: 60 } },
  lifted: { unit: "times", goal: { max: 0 } },
  "pad-places": { unit: "times", goal: { min: 2 } },
  "time-to-shock": { unit: "seconds", goal: { max: 30 } },
  "hands-off": { unit: "times", goal: { max: 0 } },
  restart: { unit: "seconds", goal: { max: 5 } },
};

const run = (...stretches: Stretch[]) => after(judgeRecording(computedCompressions(stretches)).result);

describe("what a practice says afterwards", () => {
  it("has a whole sentence for every finding, verdict and number", () => {
    for (const practice of PRACTICES)
      for (const [id, rest] of Object.entries(FINDINGS) as [FindingId, Pick<Finding, "unit" | "goal">][])
        for (const verdict of ["good", "not-yet", "unsure"] as const)
          for (const value of [null, 0, 1, 2, 8, 95.4, 140])
            for (const way of ["camera", "phone"] as const) {
              const { text } = tell({ id, verdict, value, ...rest }, practice, way);
              for (const s of [text.en, text.vi]) {
                expect(s, `${practice} ${id} ${verdict} ${value}`).toMatch(/\.$/);
                expect(s, `${practice} ${id} ${verdict} ${value}`).not.toMatch(/[{}]|undefined|null|NaN/);
              }
            }
  });

  it("carries both languages, known sources and no loud words", () => {
    for (const { at, node } of texts(EVERY)) {
      expect((node.en as string).trim() && (node.vi as string).trim(), at).toBeTruthy();
      if (words(node.vi as string) > 3) expect(node.vi, at).toMatch(MARKS);
      expect(`${node.en}${node.vi}`, at).not.toMatch(/[—–!]/);
      if ("sources" in node) for (const s of node.sources as string[]) expect(SOURCES, `${at}: ${s}`).toHaveProperty(s);
    }
  });

  it("knows a line for every live number and everything that cannot be measured", () => {
    for (const id of ["count", "rate", "pause", "arms", "swing", "held", "left"] as ReadingId[])
      for (const stands of ["below", "inside", "above", "unknown"] as const) expect(live({ id, value: 1, unit: "times", stands }).vi).toBeTruthy();
    for (const id of ["depth", "force", "release", "place-on-chest", "breaths", "place-on-back", "place-on-belly", "arms", "hand-part", "bleeding", "real-person"] as NotMeasured[])
      for (const p of PRACTICES) expect(notMeasured(id, p).en).toMatch(/\.$/);
  });

  it("tells a slow run to go faster, with the measured number", () => {
    const { first } = run({ reps: 30, rate: 80 });
    expect(first.id).toBe("rate");
    expect(first.mood).toBe("change");
    expect(first.text.en).toMatch(/^(79|80|81) pushes a minute is too slow/);
  });

  it("tells a fast run to slow down", () => {
    expect(run({ reps: 30, rate: 140 }).first.text.en).toContain("too fast");
  });

  it("speaks of a long pause before anything else", () => {
    const { first } = run({ reps: 20, rate: 80 }, { rest: 14000 }, { reps: 20, rate: 80 });
    expect(first.id).toBe("longest-pause");
    expect(first.text.en).toContain("rested");
  });

  it("never calls a rest of five seconds all right", () => {
    const { first, all } = run({ reps: 20, rate: 110 }, { rest: 5000 }, { reps: 20, rate: 110 });
    expect(first).toMatchObject({ id: "longest-pause", mood: "change" });
    expect(first.text.en).toMatch(/^Your hands rested for \d/);
    expect(all.some((t) => t.id === "longest-pause" && t.mood === "good")).toBe(false);
  });

  it("claims nothing after a practice that only leads, and answers the learner", () => {
    const led: PracticeResult = { practice: "abdominal-thrusts", way: "led", lasted: 12500, findings: [], notMeasured: [], reps: [], pauses: [], seen: 0, next: null, ask: "pulled-up" };
    const { first, all, guess } = after(led);
    expect(first).toMatchObject({ id: null, mood: "unknown" });
    expect(first.text.en).toContain("you can say best yourself");
    expect(all).toEqual([]);
    expect(guess).toBeNull();
    for (const q of ["pulled-up", "swung-through", "leaned"] as const) {
      expect(answered(q, "yes").mood).toBe("good");
      for (const a of ["partly", "no"] as const) expect(answered(q, a).mood).toBe("change");
    }
  });

  it("never says that somebody pressed, only that the hands stayed", () => {
    const { first } = after(judgeRecording(computedHold(), { length: 60000 }).result);
    expect(first.text.en).toMatch(/^Both hands stayed/);
  });

  it("puts a wrong speed before one short rest", () => {
    const { first, all } = run({ reps: 20, rate: 80 }, { rest: 3000 }, { reps: 20, rate: 80 });
    expect(first.id).toBe("rate");
    expect(all.find((t) => t.id === "longest-pause")).toMatchObject({ mood: "change" });
  });

  it("praises a good run as a whole", () => {
    const { first, all, guess } = run({ reps: 60, rate: 110 });
    expect(first).toMatchObject({ id: null, mood: "good" });
    expect(all.every((t) => t.mood === "good")).toBe(true);
    expect(guess).toBeNull();
    // And says at once what the learner watches himself.
    expect(first.text.en).toMatch(/watch the depth yourself: on an adult it has to be 5 to 6/);
  });

  it("asks somebody who practised on a baby for the thumbs and not for the heel of the hand", () => {
    expect(notMeasured("hand-part", "baby-compressions").en).toContain("both thumbs");
    expect(notMeasured("hand-part", "back-blows").en).toContain("heel");
  });

  it("names the right thing in the other practices", () => {
    const say = (recording: Parameters<typeof judgeRecording>[0], length: number | null = null) => after(judgeRecording(recording, { length }).result);
    expect(say(computedHold({ lifts: [[20, 1.2]] }), 60000).first.id).toBe("lifted");
    expect(say(computedHold(), 60000).first.mood).toBe("good");
    expect(say(computedHold({ seconds: 70, oneHand: true }), 60000).all.find((t) => t.id === "hands")).toMatchObject({ mood: "change" });
    expect(say(computedBlows()).first.mood).toBe("good");
    expect(say(computedRound({ touch: true })).all.map((t) => t.id)).toContain("hands-off");
    expect(say(computedRound()).first.mood).toBe("good");
  });

  describe("a result never contradicts itself", () => {
    /** The first seconds of a run, as when somebody ends it early. */
    const until = (recording: Recording, seconds: number): Recording => ({ ...recording, looks: recording.looks!.filter((l) => l.t - recording.looks![0].t <= seconds * 1000) });
    const pushes = (...stretches: Stretch[]) => computedCompressions(stretches);
    const RUNS: [string, Recording, number | null][] = [
      ...[0, 1, 3, 10].flatMap((reps) =>
        (["compressions", "child-compressions", "baby-compressions", "defibrillator-round"] as const).map((practice): [string, Recording, null] => [`${practice}, ended after ${reps}`, { ...pushes(...(reps ? [{ reps, rate: 110 }] : [{ rest: 4000 }])), practice }, null]),
      ),
      ["compressions, all good", pushes({ reps: 60, rate: 110 }), null],
      ["compressions, too slow", pushes({ reps: 60, rate: 80 }), null],
      ["compressions, one part too fast", pushes({ reps: 30, rate: 110 }, { reps: 14, rate: 150 }), null],
      ["compressions, one rest", pushes({ reps: 30, rate: 110 }, { rest: 5000 }, { reps: 30, rate: 110 }), null],
      ...[1, 6].map((s): [string, Recording, null] => [`blows, ended after ${s} s`, until(computedBlows(), s), null]),
      ["blows, all good", computedBlows(), null],
      ["blows, one pat", computedBlows({ blows: ["swing", "swing", "pat", "swing", "swing"] }), null],
      ...[2, 9, 22, 27].map((s): [string, Recording, null] => [`defibrillator, ended after ${s} s`, until(computedRound(), s), null]),
      ["defibrillator, all good", computedRound(), null],
      ["defibrillator, a hand on the chest", computedRound({ touch: true }), null],
      ...[3, 30].map((s): [string, Recording, number] => [`wound, ended after ${s} s`, until(computedHold(), s), 60000]),
      ["wound, all good", computedHold(), 60000],
      ["wound, one look", computedHold({ seconds: 70, lifts: [[20, 1.2]] }), 60000],
    ];
    /** Two findings about one and the same thing. */
    const SPEED: FindingId[] = ["rate", "in-rhythm"];

    it.each(RUNS)("%s", (name, recording, length) => {
      const { result } = judgeRecording(recording, { length });
      const { first, all } = after(result);
      const loud = JSON.stringify(all.map((t) => [t.mood, t.id, t.text.en]));
      for (const lang of ["en", "vi"] as const) expect(new Set(all.map((t) => t.text[lang])).size, loud).toBe(all.length);
      expect(new Set(all.map((t) => t.id)).size, loud).toBe(all.length);
      expect(new Set(all.filter((t) => SPEED.includes(t.id)).map((t) => t.mood)).size, loud).toBeLessThanOrEqual(1);
      if (/ended/.test(name)) {
        expect(first.mood, first.text.en).not.toBe("good");
        // What was not reached is not corrected either: at most what was begun and is not enough.
        expect(all.filter((t) => t.mood === "change").every((t) => ["count", "held-time"].includes(t.id)), loud).toBe(true);
      }
      if (/all good/.test(name)) expect(first).toMatchObject({ id: null, mood: "good" });
      else expect(first.id === null && first.mood === "good", first.text.en).toBe(false);
      for (const { en } of [first.text, ...all.map((t) => t.text)]) expect(en).not.toMatch(/(?<![\d.])1 (seconds|pushes|blows|times)/);
    });

    it("does not praise five blows when one was a pat, and names that one", () => {
      const four: PracticeResult = {
        practice: "back-blows", way: "camera", lasted: 6000, notMeasured: [], reps: [], pauses: [], seen: 1, next: null, ask: null,
        findings: [{ id: "count", verdict: "good", value: 5, unit: "times", goal: { min: 5, max: 5 } }, { id: "swung", verdict: "good", value: 4, unit: "times", goal: { min: 4 } }],
      };
      const { first } = after(four);
      expect(first).toMatchObject({ id: "swung", mood: "change" });
      expect(first.text.en).toMatch(/^4 blows had a real swing, and one was only a pat/);
      expect(after({ ...four, findings: [four.findings[0], { ...four.findings[1], value: 5 }] }).first).toMatchObject({ id: null, mood: "good" });
    });

    it("calls the seconds a sum when the hands have left the wound", () => {
      const { result } = judgeRecording(computedHold({ seconds: 70, lifts: [[20, 1.2]] }), { length: 60000 });
      const { all } = after(result);
      expect(all.find((t) => t.id === "held-time")!.text.en).toMatch(/^In all/);
      expect(all.map((t) => t.text.en).join(" ")).not.toMatch(/stayed|would have/);
    });
  });

  it("knows one second", () => {
    const { text } = tell({ id: "restart", verdict: "good", value: 1.02, unit: "seconds", goal: { max: 5 } }, "defibrillator-round");
    expect(text.en).toMatch(/^1 second after/);
  });

  it("does not praise what it has not seen", () => {
    const blind: PracticeResult = { practice: "compressions", way: "camera", lasted: 0, findings: [{ id: "count", verdict: "unsure", value: 0, unit: "times" }, { id: "rate", verdict: "unsure", value: null, unit: "per-minute" }], notMeasured: ["depth"], reps: [], pauses: [], seen: 0, next: null, ask: null };
    expect(after(blind).first.mood).toBe("unknown");
    const half: PracticeResult = { ...blind, findings: [{ id: "rate", verdict: "good", value: 110, unit: "per-minute", goal: { min: 100, max: 120 } }, { id: "straight-arms", verdict: "unsure", value: null, unit: "degrees" }], seen: 0.5 };
    expect(after(half).first.text.en).toContain("110 pushes a minute");
    expect(after(half).guess?.en).toContain("50 percent");
  });
});
