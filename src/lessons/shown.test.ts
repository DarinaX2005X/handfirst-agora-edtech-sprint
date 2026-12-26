import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { judgeRecording } from "@/practice/judges";
import type { PracticeId } from "@/practice/types";
import { shown } from "./shown";

const example = (id: PracticeId) => judgeRecording(JSON.parse(readFileSync(`public/practice/examples/${id}.json`, "utf8"))).result;

/** The examples have mistakes in them on purpose. Who only reads "well done" has been told something wrong. */
it.each([
  ["compressions", ["She pushed 64 times, with straight arms.", "For a while she was too fast. Once she rested for 5.2 seconds."]],
  ["child-compressions", ["She kept 112 pushes a minute with one hand.", "Once she rested for 4 seconds."]],
  ["defibrillator-round", ["The shock came 18 seconds after her last push. 3.3 seconds later she pushed again.", "Her hands were still on the cushion when the shock was due."]],
  ["wound-pressure", ["She pressed with both hands for 65 seconds.", "Once her hands left the place."]],
  ["back-blows", ["She gave 5 blows, each one by itself.", "One of them was only a pat."]],
] as const)("tells what was done in the example: %s", (id, lines) => {
  const told = shown(example(id));
  expect(told.map((t) => t.en)).toEqual(lines);
  for (const { en, vi } of told) {
    expect(en).not.toMatch(/\byou\b|[{}!]/i);
    expect(vi).not.toMatch(/\bbạn\b|[{}!]|\d\.\d/i);
  }
});

it("praises a run without a mistake for what it was, and one that was stopped early for no more than that", () => {
  const good = example("child-compressions");
  const clean = { ...good, findings: good.findings.map((f) => (f.id === "longest-pause" ? { ...f, verdict: "good" as const, value: 0 } : f)) };
  expect(shown(clean).map((t) => t.en)).toEqual(["She kept 112 pushes a minute with one hand.", "She did not stop once."]);
  const round = example("defibrillator-round");
  const early = { ...round, findings: round.findings.filter((f) => ["count", "rate", "straight-arms"].includes(f.id)) };
  expect(shown(early).map((t) => t.en)).toEqual(["She kept 108 pushes a minute, with straight arms."]);
});
