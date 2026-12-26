import { describe, expect, it } from "vitest";
import type { Card } from "@/data/shelf";
import { SHELF } from "@/data/shelf";
import type { Mark } from "./learned";
import { standing, stateOf } from "./standing";

const DAY = 86_400_000;
const now = new Date(2026, 11, 26, 15).getTime();
const cards: Card[] = SHELF.map((id) => ({ id, href: `/lessons/${id}`, minutes: 5, steps: ["a", "b", "c"].map((s) => ({ id: s, name: { en: s, vi: s }, picture: s })) }));
const did = (topic: Mark["topic"], ago: number, how: Mark["how"] = "lesson", good = true): Mark => ({ topic, how, good, at: now - ago * DAY });

describe("the one thing for now", () => {
  it("is the first lesson for somebody new", () => {
    const s = standing([], [], {}, cards, now);
    expect(s.now.kind).toBe("new");
    expect(s.blank).toBe(true);
    expect(s.asked).toEqual([]);
    expect(s.pace).toBeNull();
  });
  it("is the lesson that was left in the middle, the one touched last", () => {
    const s = standing([], [], { compressions: { step: "b", done: ["a"], at: 1 }, "back-blows": { step: "c", done: ["a", "b"], at: 2 } }, cards, now);
    expect(s.now).toMatchObject({ kind: "middle", at: 2, left: null, card: { id: "back-blows" } });
    expect(s.blank).toBe(false);
  });
  it("leads to the first task that is missing, and tells how many are left, when some were skipped", () => {
    const of = (step: string, done: string[]) => standing([], [], { compressions: { step, done, at: 1 } }, cards, now).now;
    expect(of("c", ["a", "c"])).toMatchObject({ kind: "middle", at: 1, left: 1 });
    expect(of("c", [])).toMatchObject({ kind: "middle", at: 0, left: 3 });
    expect(of("b", ["a"])).toMatchObject({ kind: "middle", at: 1, left: null });
    expect(of("a", ["a"])).toMatchObject({ kind: "middle", at: 1, left: null });
  });
  it("is the question that is due, before everything else", () => {
    const s = standing([did("compressions", 4)], [], { "back-blows": { step: "b", done: ["a"], at: 2 } }, cards, now);
    expect(s.now).toEqual({ kind: "due", topic: "compressions" });
  });
  it("does not go back into a lesson that has been done to its end before", () => {
    const s = standing([did("compressions", 1)], [], { compressions: { step: "b", done: ["a"], at: 2 } }, cards, now);
    expect(s.now).toMatchObject({ kind: "next", card: { id: "defibrillator-round" } });
  });
  it("forgets a step that a lesson no longer has", () => {
    expect(standing([], [], { compressions: { step: "gone", done: [], at: 2 } }, cards, now).now.kind).not.toBe("middle");
  });
  it("is rest when everything is learned and fresh", () => {
    expect(standing(SHELF.map((id) => did(id, 0)), [], {}, cards, now).now.kind).toBe("rest");
  });
  it("takes the speed of the last practice that had one, and does not take a practice for a lesson", () => {
    const run = (rate: number | null, ago: number) => ({ practice: "compressions" as const, at: now - ago, way: "camera" as const, good: true, values: { rate } });
    const s = standing([did("compressions", 1, "practice")], [run(98, 3), run(112, 2), run(null, 1)], {}, cards, now);
    expect(s.pace).toBe(112);
    expect([...s.learned]).toEqual([]);
    expect(stateOf(cards[0], s, {})).toEqual({ kind: "new" });
    expect(s.fresh.compressions.last).not.toBeNull();
    expect(s.days).toBe(1);
  });
  it("gives every lesson one of four plain states", () => {
    const stays = { "back-blows": { step: "b", done: ["a"], at: 1 } };
    const s = standing([did("compressions", 4), did("wound-pressure", 1)], [], stays, cards, now);
    const of = (id: string) => stateOf(cards.find((c) => c.id === id)!, s, stays);
    expect(of("compressions")).toEqual({ kind: "repeat" });
    expect(of("wound-pressure")).toEqual({ kind: "done", ago: 1 });
    expect(of("back-blows")).toEqual({ kind: "step", at: 2, left: null, parts: [true, false, false] });
    expect(of("baby-choking")).toEqual({ kind: "new" });
    expect(stateOf("call", s, stays)).toEqual({ kind: "new" });
  });
});

it("cuts the pictures of the cards out of the sheet in the order in which the script lays them there", async () => {
  const { readFileSync } = await import("node:fs");
  const { SHEET } = await import("@/data/shelf");
  const names = /const NAMES = (\[[^\]]+\])/.exec(readFileSync("scripts/stills.mjs", "utf8"))![1];
  expect(JSON.parse(names)).toEqual([...SHEET]);
});
