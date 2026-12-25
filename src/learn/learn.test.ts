import { describe, expect, it } from "vitest";
import { SKILLS, SOURCES, WRONG_ADVICE } from "./index";
import { citeProblems, problems, standsOnOthers } from "./check";
import { ADVICE_IDS } from "./wrong-advice/ids";
import type { Skill, Step } from "./schema";

const long = (s: string, words: number) => s.split(/\s+/).length > words;

describe("sources", () => {
  it.each(Object.entries(SOURCES))("%s can be opened and is recent enough", (id, s) => {
    if (id === "ours") return;
    expect(s.url).toMatch(/^https?:\/\/\S+$/);
    expect(s.read).toMatch(/^2026-12-/);
    expect(s.year).toBeGreaterThan(2005);
  });
});

describe("the check itself", () => {
  it("refuses a sentence without a source, without a translation, with an unknown source", () => {
    expect(citeProblems("x", [])).toHaveLength(1);
    expect(citeProblems("x", ["nobody@1"])).toHaveLength(1);
    expect(citeProblems("x", ["ours"])).toHaveLength(1);
    expect(problems({ a: { en: "Push hard", vi: "" } })).toHaveLength(1);
    expect(problems({ a: { en: "Push hard", vi: "Ép mạnh", by: ["rcuk-bls"] } })).toEqual([]);
  });
});

describe.each(SKILLS.map((s) => [s.id, s] as const))("%s", (_id, skill: Skill) => {
  it("has every sentence in both languages, with sources that exist", () => {
    expect(problems(skill)).toEqual([]);
  });

  it("has steps that rest on somebody other than us", () => {
    for (const step of skill.steps) {
      expect(step.moves.some((m) => standsOnOthers(m.by)), step.id).toBe(true);
      expect(Boolean(step.act) !== Boolean(step.say), `${step.id}: either act or say`).toBe(true);
    }
  });

  it("does not use an id twice", () => {
    for (const list of [skill.steps, skill.signs] as readonly (readonly { id: string }[])[]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("can be spoken aloud: short movements, short cues", () => {
    const spoken = (step: Step) => [step.cue.en, ...step.moves.map((m) => m.en)];
    for (const step of skill.steps) {
      for (const s of spoken(step)) expect(long(s, 32), `${step.id}: ${s}`).toBe(false);
      expect(long(step.cue.en, 14), step.cue.en).toBe(false);
    }
  });

  it("says why it is not taught deeper", () => {
    if (skill.depth !== "practice") expect(skill.limit).toBeDefined();
  });

  it("names headings without a full stop", () => {
    for (const s of [skill.name, ...skill.steps.map((x) => x.name), ...skill.signs.map((x) => x.name)]) {
      expect(s.en).not.toMatch(/\.$/);
      expect(s.vi).not.toMatch(/\.$/);
    }
  });
});

describe("wrong advice", () => {
  it.each(ADVICE_IDS)("%s has words, truth and a source that is not us", (id) => {
    const a = WRONG_ADVICE[id];
    expect(problems(a)).toEqual([]);
    expect(standsOnOthers(a.truth.by)).toBe(true);
  });
});
