import { describe, expect, it } from "vitest";
import { Digits } from "./digits";

describe("the number keys", () => {
  it("a button keeps its number when others come and go", () => {
    const d = new Digits();
    d.update(["yes", "no", "cough", "hit"], null, 1);
    expect(["yes", "no", "cough", "hit"].map((x) => d.of(x))).toEqual([1, 2, 3, 4]);
    d.update(["cough", "hit"], null, 1.25);
    expect([d.of("cough"), d.of("hit")]).toEqual([3, 4]);
  });

  it("a number whose button has gone means nothing for a second, and never something else at once", () => {
    const d = new Digits();
    d.update(["yes", "no"], null, 1);
    d.update(["cough"], null, 1.25);
    expect(d.of("cough")).toBeNull();
    expect(d.id(2, 1.3)).toBe("no");
    expect(d.id(2, 1.6)).toBeNull();
    for (let t = 1.5; t < 2.4; t += 0.25) d.update(["cough"], null, t);
    d.update(["cough"], null, 2.5);
    expect(d.of("cough")).toBe(1);
    expect(d.id(1, 2.5)).toBe("cough");
  });

  it("a key that comes too late goes neither into the next question nor into what stands behind it", () => {
    const d = new Digits();
    d.update(["push"], null, 1);
    d.update(["push"], 2, 2);
    expect(d.id(1, 2.1)).toBeNull();
    expect(d.ready(2.1)).toBe(false);
    expect(d.ready(2.7)).toBe(true);
    d.update(["push"], null, 5);
    expect(d.id(1, 5.2)).toBeNull();
    d.update(["push"], null, 5.7);
    expect(d.id(1, 5.7)).toBe("push");
  });
});
