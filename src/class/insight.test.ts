import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createPractice, PRACTICES, type PracticeId, type PracticeResult, type Recording } from "@/practice";
import { dayOf, daysTo, due, MAIN, notYet, RULES, standings, year } from "./insight";
import type { Person, Shown } from "./types";

const DAY = 86_400_000;
const NOW = Date.parse("2027-03-20T10:00:00");
const shown = (at: number, v: Shown["v"], p: PracticeId = "compressions"): Shown => ({ p, at, way: "camera", v });
const person = (name: string, ...all: Shown[]): Person => ({ id: name, name, since: 0, shown: all });

const play = (id: PracticeId) =>
  new Promise<PracticeResult>((done) => {
    const file = path.resolve(import.meta.dirname, `../../public/practice/examples/${id}.json`);
    const practice = createPractice(id, { replay: JSON.parse(readFileSync(file, "utf8")) as Recording, replaySpeed: 400 });
    practice.onEvent((e) => e.type === "finished" && done(e.result));
    void practice.start();
  });

describe("what is not right yet", () => {
  it("is judged by the same limits as in the practices", async () => {
    let seen = 0;
    for (const id of Object.keys(PRACTICES) as PracticeId[]) {
      if (id === "baby-compressions" || !PRACTICES[id]!.ways.includes("camera")) continue;
      const result = await play(id);
      const v = Object.fromEntries(result.findings.filter((f) => f.value !== null).map((f) => [f.id, f.value!]));
      const mine = notYet({ p: id, v });
      for (const f of result.findings) {
        if (f.verdict === "unsure" || !RULES[id].some((r) => r.id === f.id)) continue;
        expect([id, f.id, mine.includes(f.id)]).toEqual([id, f.id, f.verdict === "not-yet"]);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(10);
  }, 60_000);

  it("finds the thing with which a class should begin", () => {
    const people = [
      person("A", shown(NOW - 3 * DAY, { rate: 110, "longest-pause": 0 }), shown(NOW - DAY, { rate: 88, "longest-pause": 0.5 })),
      person("B", shown(NOW - DAY, { rate: 92, "longest-pause": 4 })),
      person("C", shown(NOW - DAY, { rate: 108, "longest-pause": 0 })),
      person("D"),
    ];
    const [first, second] = standings(people, "compressions");
    expect(first).toMatchObject({ id: "rate", yet: 2 });
    // The last practice of each counts, and who has not practised is not counted as wrong.
    expect(first.who.map((w) => w.value)).toEqual([88, 92, 108]);
    expect(second).toMatchObject({ id: "longest-pause", yet: 1 });
    expect(standings([person("D")], "compressions")).toEqual([]);
  });

  it("has a main number for every practice that is judged, and none for the others", () => {
    for (const id of Object.keys(PRACTICES) as PracticeId[]) expect(!!MAIN[id]).toBe(RULES[id].length > 0);
  });
});

describe("after the class", () => {
  it("knows how far a day is", () => {
    expect(daysTo(dayOf(NOW), NOW)).toBe(0);
    expect(daysTo("2027-03-25", NOW)).toBe(5);
    expect(daysTo("2027-03-19", NOW)).toBe(-1);
  });

  it("invites whoever has done nothing for more than a month, the longest away first", () => {
    const day = "2027-01-20";
    const people = [
      person("lately", shown(NOW - 10 * DAY, {})),
      person("never at home"),
      person("in February", shown(Date.parse("2027-02-01T10:00:00"), {})),
      person("only before", shown(Date.parse("2027-01-10T10:00:00"), {})),
    ];
    expect(due(people, day, NOW).map((d) => [d.person.name, d.days])).toEqual([["never at home", 58], ["only before", 58], ["in February", 47]]);
    expect(due(people, "2027-03-20", NOW)).toEqual([]);
    expect(year(people[2], day)[0]).toBe(1);
    expect(year(people[3], day).reduce((a, b) => a + b)).toBe(0);
  });
});
