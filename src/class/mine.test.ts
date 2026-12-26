import { beforeEach, expect, it, vi } from "vitest";
import { amendJoined, amendTaught, belong, belongNoMore, mine, teach, teachNoMore } from "./mine";

const kept = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
vi.stubGlobal("dispatchEvent", () => true);
vi.stubGlobal("addEventListener", () => undefined);

const soon = Date.now() + 1e9;
const taught = { pass: "TRAINERS-KEY", id: "abc", name: "Tuesday", day: "2027-01-05", ends: soon };
const joined = { pass: "place.LEARNERS-KEY", place: "place", door: "x", kind: "class" as const, name: "Tuesday", lead: "Hạnh", me: "Tuấn", ends: soon };
beforeEach(() => kept.clear());

it("never brings a key back with an answer that comes late", () => {
  teach(taught);
  teachNoMore(taught.pass);
  amendTaught(taught.pass, { name: "Wednesday" });
  belong(joined);
  belongNoMore("place");
  amendJoined(joined.pass, { shown: ["compressions 1"] });
  expect(mine()).toEqual({ taught: [], joined: [] });
  expect([...kept.values()].join()).not.toContain("KEY");
});

it("lets an answer correct what is there, and only for its own key", () => {
  teach({ ...taught, safe: true });
  amendTaught(taught.pass, { name: "Wednesday" });
  amendTaught("ANOTHER-KEY", { name: "Foreign" });
  expect(mine().taught).toEqual([{ ...taught, safe: true, name: "Wednesday" }]);
  belong(joined);
  amendJoined("place.ANOTHER-KEY", { me: "Foreign" });
  expect(mine().joined[0].me).toBe("Tuấn");
});

it("hears what another tab has let go of, and forgets a class that is over", () => {
  teach(taught);
  kept.set("handfirst.classes.2", JSON.stringify({ taught: [], joined: [{ ...joined, ends: Date.now() - 1 }] }));
  expect(mine()).toEqual({ taught: [], joined: [] });
});
