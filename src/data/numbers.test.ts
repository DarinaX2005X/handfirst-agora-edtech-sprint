import { describe, expect, it } from "vitest";
import { MARKS } from "@/lessons/texts";
import { DIALLED, NUMBERS, placeOf, placesOf } from "./numbers";
import { SOURCES } from "./sources";

describe("numbers for an ambulance", () => {
  it("stand there with a source each, and a second number with a sentence of its own", () => {
    for (const { id } of NUMBERS) {
      const { source, also } = placeOf(id);
      expect(SOURCES, id).toHaveProperty(source);
      if (!also) continue;
      expect(also.sources.length, id).toBeGreaterThan(0);
      for (const s of also.sources) expect(SOURCES, id).toHaveProperty(s);
      expect(also.note.en).toContain(also.number);
      expect(also.note.vi).toContain(also.number);
      expect(also.note.vi).toMatch(MARKS);
    }
  });

  it("keep 115 first in Vietnam and never call 113 a mistake", () => {
    expect(placeOf("vn").number).toBe("115");
    for (const n of ["115", "113"]) {
      expect(placesOf(n).map((p) => p.id)).toEqual(["vn"]);
      expect(DIALLED).toContain(n);
    }
    expect(placesOf("114")).toEqual([]);
  });

  it("know that several places share a number", () => {
    expect(placesOf("112").map((p) => p.id)).toEqual(["in", "eu", "ng", "ru"]);
  });
});
