import { expect, it } from "vitest";
import { LESSONS } from "./all";
import { minutes } from "./minutes";

it("says of the first lesson what its own first sentence says, about five minutes", () => {
  const heart = LESSONS.find((l) => l.id === "compressions")!;
  expect(heart.steps[0].line.en).toContain("about five minutes");
  expect(minutes(heart)).toBeGreaterThanOrEqual(5);
  expect(minutes(heart)).toBeLessThanOrEqual(6);
});

it("finds a believable length for every lesson", () => {
  for (const l of LESSONS) expect([l.id, minutes(l) >= 2 && minutes(l) <= 9]).toEqual([l.id, true]);
});
