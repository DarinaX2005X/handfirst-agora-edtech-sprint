import { describe, expect, it } from "vitest";
import { SOURCES } from "@/data/sources";
import { MARKS, texts, words } from "../texts";
import * as rules from "./index";
import { ACTS, MATTERS, NEVER_RIGHT, RULES, SHOUTS, STATES, helpedMost, judge, type EmergencyId, type Facts } from "./index";

const EMERGENCIES = Object.keys(STATES) as EmergencyId[];

/** Two tests try every combination. That takes seconds, and longer when the computer is busy. */
const PATIENCE = 60_000;

/** Many combinations of what the simulation can know. */
const MANY: Facts[] = [];
for (const done of [[], ["shake-and-shout"], ["compress"], ["call-ambulance"], ["send-someone-to-call"], ["back-blows"], ["press-wound"], ["bare-chest"], ["bare-chest", "stand-clear"], ["check-safety"], ["check-breathing"]] as Facts["done"][])
  for (const aed of ["none", "here", "shock-advised", "analysing"] as const)
    for (const helpers of [0, 2])
      for (const pushing of ["nobody", "other"] as const)
        for (const who of ["adult", "pregnant", "child", "baby"] as const)
          for (const place of [{}, { limb: true }, { limb: false }, { object: true }, { fell: true }, { danger: true }, { crew: true }]) MANY.push({ done, aed, helpers, pushing, who, ...place });

const every = (visit: (e: EmergencyId, s: (typeof STATES)[EmergencyId][number], a: (typeof ACTS)[number]) => void) =>
  EMERGENCIES.forEach((e) => STATES[e].forEach((s) => ACTS.forEach((a) => visit(e, s, a))));

describe("the rules of the game", () => {
  it("have an answer for every act in every state", () => {
    every((e, s, a) => expect(judge(e, s, a).whyKey, `${e} ${s} ${a}`).not.toBe("nothing"));
  });

  it("need every rule", () => {
    const counts = (r: (typeof RULES)[number]) =>
      EMERGENCIES.some((e) => r.states.some((s) => STATES[e].includes(s) && r.acts.some((a) => MANY.some((f) => judge(e, s, a, f).why === r.why))));
    expect(RULES.filter((r) => !counts(r)).map((r) => r.key)).toEqual([]);
  }, PATIENCE);

  it("never call a harmful habit right", () => {
    const wrong = new Set<string>();
    for (const e of EMERGENCIES)
      for (const s of STATES[e])
        for (const a of NEVER_RIGHT)
          for (const f of MANY) {
            const { verdict } = judge(e, s, a, f);
            if (verdict === "right" || verdict === "too-late") wrong.add(`${e} ${s} ${a}`);
          }
    expect([...wrong]).toEqual([]);
  }, PATIENCE);

  it("know the way through a cardiac arrest", () => {
    const v = (s: Parameters<typeof judge>[1], a: Parameters<typeof judge>[2], f?: Facts) => judge("cardiac-arrest", s, a, f).verdict;
    expect(v("unresponsive-unchecked", "shake-and-shout")).toBe("right");
    expect(v("unresponsive-unchecked", "call-ambulance")).toBe("too-early");
    expect(v("unresponsive-unchecked", "call-ambulance", { done: ["shake-and-shout"] })).toBe("right");
    expect(v("unresponsive-gasping", "compress")).toBe("right");
    expect(v("unresponsive-gasping", "compress", { seconds: 200 })).toBe("too-late");
    expect(v("unresponsive-gasping", "recovery-position")).toBe("harmful");
    expect(v("unresponsive-gasping", "fetch-aed", { pushing: "nobody" })).toBe("harmful");
    expect(v("unresponsive-gasping", "fetch-aed", { pushing: "other" })).toBe("right");
    expect(v("unresponsive-gasping", "send-for-aed", { helpers: 0 })).toBe("useless");
    expect(v("unresponsive-gasping", "send-for-aed", { helpers: 2 })).toBe("right");
    expect(v("unresponsive-gasping", "place-pads", { aed: "here" })).toBe("useless");
    expect(v("unresponsive-gasping", "place-pads", { aed: "here", done: ["bare-chest"] })).toBe("right");
    expect(v("unresponsive-gasping", "shock", { aed: "shock-advised" })).toBe("harmful");
    expect(v("unresponsive-gasping", "shock", { aed: "shock-advised", done: ["stand-clear"] })).toBe("right");
    expect(v("unresponsive-gasping", "rescue-breaths")).toBe("too-early");
    expect(v("unresponsive-gasping", "rescue-breaths", { who: "child" })).toBe("right");
    expect(v("unresponsive-breathing", "recovery-position")).toBe("right");
    expect(v("unresponsive-breathing", "recovery-position", { fell: true })).toBe("useless");
  });

  it("never give a child the numbers and places of an adult", () => {
    const why = (a: Parameters<typeof judge>[2], f: Facts) => judge("cardiac-arrest", "unresponsive-not-breathing", a, f).why.en;
    expect(why("compress", {})).toContain("5 to 6 centimetres");
    for (const who of ["child", "baby"] as const) {
      expect(why("compress", { who })).toContain("a third of the chest");
      expect(why("compress", { who })).not.toContain("5 to 6");
      expect(why("place-pads", { who, aed: "here", done: ["bare-chest"] })).toContain("on the back");
    }
    expect(judge("choking", "awake-cannot-cough", "back-blows", { who: "baby" }).why.en).toContain("Face down");
  });

  it("keep the hands away while the machine looks and shocks", () => {
    const v = (aed: Facts["aed"]) => judge("cardiac-arrest", "unresponsive-gasping", "compress", { aed }).verdict;
    expect(v("analysing")).toBe("too-early");
    expect(v("shock-advised")).toBe("harmful");
    for (const aed of ["none", "here", "pads-on", "no-shock"] as const) expect(v(aed)).toBe("right");
  });

  it("never send somebody who breathes back onto the back, and never ask to push on him", () => {
    for (const e of EMERGENCIES) {
      expect(judge(e, "unresponsive-breathing", "lay-down").verdict, e).toBe("useless");
      expect(judge(e, "unresponsive-breathing", "fetch-aed").why.en, e).not.toContain("stay and push");
    }
    expect(judge("choking", "unresponsive-breathing", "back-blows").why.en).not.toContain("push on the chest");
  });

  it("know choking", () => {
    expect(judge("choking", "unresponsive-unchecked", "compress").verdict).toBe("right");
    expect(judge("choking", "unresponsive-unchecked", "call-ambulance").verdict).toBe("right");
    const v = (s: Parameters<typeof judge>[1], a: Parameters<typeof judge>[2], f?: Facts) => judge("choking", s, a, f).verdict;
    expect(v("awake-coughing", "encourage-cough")).toBe("right");
    expect(v("awake-coughing", "back-blows")).toBe("too-early");
    expect(v("awake-cannot-cough", "back-blows")).toBe("right");
    expect(v("awake-cannot-cough", "abdominal-thrusts")).toBe("too-early");
    expect(v("awake-cannot-cough", "abdominal-thrusts", { done: ["back-blows"] })).toBe("right");
    expect(v("awake-cannot-cough", "abdominal-thrusts", { done: ["back-blows"], who: "pregnant" })).toBe("harmful");
    expect(v("awake-cannot-cough", "chest-thrusts", { done: ["back-blows"], who: "pregnant" })).toBe("right");
    expect(v("awake-cannot-cough", "chest-thrusts", { done: ["back-blows"] })).toBe("right");
    expect(v("awake-cannot-cough", "blind-finger-sweep")).toBe("harmful");
    expect(v("unresponsive-not-breathing", "abdominal-thrusts")).toBe("useless");
    expect(v("unresponsive-not-breathing", "compress")).toBe("right");
    expect(v("choking-cleared", "back-blows")).toBe("harmful");
  });

  it("know heavy bleeding", () => {
    const v = (s: Parameters<typeof judge>[1], a: Parameters<typeof judge>[2], f?: Facts) => judge("bleeding", s, a, f).verdict;
    expect(v("awake-bleeding", "press-wound")).toBe("right");
    expect(v("awake-bleeding", "tourniquet", { limb: true })).toBe("too-early");
    expect(v("awake-bleeding-through", "tourniquet", { limb: true })).toBe("right");
    expect(v("awake-bleeding-through", "tourniquet", { limb: false })).toBe("harmful");
    expect(v("unresponsive-not-breathing", "tourniquet", { limb: false })).toBe("harmful");
    expect(v("awake-bleeding", "send-someone-to-call")).toBe("right");
    expect(v("awake-bleeding", "remove-object", { object: true })).toBe("harmful");
    expect(v("awake-bleeding", "dress-wound")).toBe("too-early");
    expect(v("bleeding-held", "dress-wound")).toBe("right");
    expect(v("bleeding-held", "loosen-tourniquet")).toBe("harmful");
  });

  it("judge the shouts of the crowd the same way", () => {
    for (const s of SHOUTS) {
      expect(s.states.length, s.id).toBeGreaterThan(0);
      if (!s.act) continue;
      for (const e of s.emergencies)
        for (const state of s.states) {
          if (!STATES[e].includes(state)) continue;
          const verdict = judge(e, state, s.act, { helpers: 2, done: s.good ? ["shake-and-shout", "compress"] : [], who: s.id.includes("pregnant") ? "pregnant" : s.id.includes("baby") ? "baby" : "adult" }).verdict;
          if (s.good) expect(verdict, `${s.id} in ${state}`).toBe("right");
          else expect(verdict, `${s.id} in ${state}`).not.toBe("right");
        }
    }
    expect(new Set(SHOUTS.map((s) => s.id)).size).toBe(SHOUTS.length);
  });

  it("name the one thing that would have helped most", () => {
    expect(helpedMost("cardiac-arrest", { acts: [] })?.id).toBe("push-soon");
    expect(helpedMost("cardiac-arrest", { acts: [{ act: "compress", at: 30 }] })?.id).toBe("call-soon");
    expect(helpedMost("cardiac-arrest", { acts: [{ act: "call-ambulance", at: 10 }, { act: "compress", at: 30 }], longestPause: 25 })?.id).toBe("short-pauses");
    const good = { acts: [{ act: "call-ambulance", at: 10 }, { act: "compress", at: 30 }, { act: "send-for-aed", at: 35 }, { act: "swap", at: 140 }, { act: "shock", at: 200 }] as const, longestPause: 6, rate: 110, aedHereAt: 170 };
    expect(helpedMost("cardiac-arrest", good)).toBeNull();
    expect(helpedMost("choking", { acts: [{ act: "call-ambulance", at: 5 }] })?.id).toBe("blows-soon");
    expect(helpedMost("bleeding", { acts: [{ act: "press-wound", at: 8 }, { act: "call-ambulance", at: 20 }], letGo: 2 })?.id).toBe("never-let-go");
  });

  it("carry both languages and a source everywhere", () => {
    const all = texts({ ...rules, RULES, MATTERS });
    expect(all.length).toBeGreaterThan(150);
    for (const { at, node } of all) {
      expect((node.en as string).trim(), at).toBeTruthy();
      expect((node.vi as string).trim(), at).toBeTruthy();
      if (words(node.vi as string) > 3) expect(node.vi, at).toMatch(MARKS);
      for (const s of [node.en, node.vi] as string[]) expect(at.endsWith(".shout") ? s.replaceAll("!", "") : s, at).not.toMatch(/[—–!]/);
      if ("sources" in node) {
        expect((node.sources as string[]).length, at).toBeGreaterThan(0);
        for (const s of node.sources as string[]) expect(SOURCES, `${at}: ${s}`).toHaveProperty(s);
      }
    }
  });
});
