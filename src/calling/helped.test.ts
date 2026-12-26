import { describe, expect, it } from "vitest";
import type { Review } from "@/call/review";
import { helped } from "./helped";

const told = (facts: Partial<Review["facts"][number]>[], placeAfter: number | null = 4000): Review => ({
  facts: facts.map((f) => ({ fact: "place", when: "at-once", said: "x", right: true, ...f }) as Review["facts"][number]),
  better: "",
  weakest: null,
  placeAfter,
  hungUpEarly: false, place: null, cost: null, stillAsked: null,
  changes: [],
});

describe("whether a call has helped", () => {
  it("needs the place, waking and breathing", () => {
    expect(helped(told([{}, { fact: "awake" }, { fact: "breathing", when: "asked" }]))).toBe(true);
    expect(helped(told([{}, { fact: "awake" }, { fact: "breathing" }], null))).toBe(false);
    expect(helped(told([{}, { fact: "awake", when: "never", right: null }, { fact: "breathing" }]))).toBe(false);
  });
  it("is spoilt by something wrong, and not by a small thing left out", () => {
    expect(helped(told([{}, { fact: "awake" }, { fact: "breathing", right: false }]))).toBe(false);
    expect(helped(told([{}, { fact: "awake" }, { fact: "breathing" }, { fact: "age", when: "never", right: null }]))).toBe(true);
  });
  it("does not ask for breathing where nobody is ill", () => {
    expect(helped(told([{}, { fact: "happened" }]))).toBe(true);
  });
});
