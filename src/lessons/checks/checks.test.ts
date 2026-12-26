import { describe, expect, it } from "vitest";
import { SOURCES } from "@/data/sources";
import { PRACTICES } from "@/practice/info";
import { MARKS, texts, words } from "../texts";
import { CHECKS, checksFor, nextCheck, type Topic } from "./index";

const TOPICS: Topic[] = ["compressions", "defibrillator-round", "child-compressions", "baby-compressions", "wound-pressure", "back-blows", "abdominal-thrusts", "baby-choking", "recovery-position", "call"];

describe("the short checks", () => {
  it("are enough for every topic to be different five times", () => {
    for (const topic of TOPICS) expect(checksFor(topic).length, topic).toBeGreaterThanOrEqual(5);
    expect(new Set(CHECKS.map((c) => c.id)).size).toBe(CHECKS.length);
  });

  it("have exactly one right answer, and explain all of them", () => {
    for (const c of CHECKS) {
      expect(c.answers.filter((a) => a.right).length, c.id).toBe(1);
      expect(c.answers.length, c.id).toBe(3);
      expect(new Set(c.answers.map((a) => a.text.en)).size, c.id).toBe(3);
    }
  });

  it("do not give the answer away by its place or its length", () => {
    const places = [0, 1, 2].map((i) => CHECKS.filter((c) => c.answers[i].right).length);
    for (const n of places) expect(n).toBeGreaterThan(CHECKS.length * 0.15);
    const longest = CHECKS.filter((c) => c.answers.every((a) => a.right || a.text.en.length < c.answers.find((x) => x.right)!.text.en.length));
    expect(longest.length / CHECKS.length).toBeLessThan(0.75);
  });

  it("end with something for the hands or the voice", () => {
    for (const c of CHECKS) {
      const { do: act } = c.then;
      if (act.with === "doll" || act.with === "person" || act.with === "voice" || act.with === "cushion") continue;
      expect(PRACTICES, c.id).toHaveProperty(act.with);
    }
  });

  it("are short, in both languages, with known sources", () => {
    for (const { at, node } of texts(CHECKS)) {
      expect((node.en as string).trim() && (node.vi as string).trim(), at).toBeTruthy();
      if (words(node.vi as string) > 3) expect(node.vi, at).toMatch(MARKS);
      expect(`${node.en}${node.vi}`, at).not.toMatch(/[—–!]/);
      if ("sources" in node) {
        expect((node.sources as string[]).length, at).toBeGreaterThan(0);
        for (const s of node.sources as string[]) expect(SOURCES, `${at}: ${s}`).toHaveProperty(s);
      }
    }
    for (const c of CHECKS) expect(words(c.story.en), c.id).toBeLessThanOrEqual(45);
  });

  it("bring what the learner has not met, and then what is longest ago", () => {
    const met: string[] = [];
    const topic: Topic = "compressions";
    const all = checksFor(topic).length;
    for (let i = 0; i < all; i++) met.push(nextCheck(topic, met).id);
    expect(new Set(met).size).toBe(all);
    expect(nextCheck(topic, met).id).toBe(met[0]);
    expect(nextCheck(topic, [...met, met[0]]).id).toBe(met[1]);
  });

  it("shuffle the answers and keep them all", () => {
    const orders = new Set(Array.from({ length: 60 }, () => nextCheck("call", []).answers.map((a) => a.text.en).join("|")));
    expect(orders.size).toBeGreaterThan(5);
    expect(nextCheck("call", [], () => 0).answers).toHaveLength(3);
  });
});
