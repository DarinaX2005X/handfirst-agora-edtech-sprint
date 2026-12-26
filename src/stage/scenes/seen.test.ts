import { beforeAll, describe, expect, it } from "vitest";
import { bring, roomOf, SIZES, stand, through, withoutBrowser } from "./looking";
import { MUST } from "./must-see";

beforeAll(withoutBrowser);

/** A step whose point is hidden behind somebody, or cut off by the edge, teaches nothing. */
describe.each(Object.keys(MUST))("in the pictures of %s one sees what the step is about", (id) => {
  it.each(MUST[id].map((l) => [[l.picture, ...(l.after ?? []).map((a) => a.join(" "))].join(", "), l] as const))("%s", async (_, look) => {
    const room = await roomOf(id);
    bring(room, look);
    const all = stand(room);
    const hidden = (Object.keys(SIZES) as (keyof typeof SIZES)[]).flatMap((size) =>
      through(room, look, all, size)
        .filter((s) => !s.seen)
        .map((s) => `${size}: ${s.name} behind ${s.by}`),
    );
    expect(hidden).toEqual([]);
  });
});
