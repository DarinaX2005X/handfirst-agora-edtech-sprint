import { expect, it } from "vitest";
import { halves, wide } from "./links";
import { CODE } from "./server/groups";

it("knows how wide every letter of a code is, so that no code runs under the square beside it", () => {
  const letters = CODE.source.match(/\[(.+)\]/)![1];
  for (const letter of letters) expect(wide(letter.repeat(8)), letter).toBeLessThan(6.3);
  expect(wide("WWWWWWWW")).toBeGreaterThan(wide("BBBBBBBB"));
  expect(wide("BBBBBBBB")).toBeGreaterThan(wide("JJJJJJJJ"));
  expect(halves("BCDF2346")).toBe("BCDF 2346");
});
