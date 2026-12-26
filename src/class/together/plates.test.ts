import { describe, expect, it } from "vitest";
import { apart, type Plate } from "./plates";

const plate = (id: string, job: string, x: number, y: number, w = 110, h = 52): Plate => ({ id, job, x, y, w, h });
const covered = (all: Plate[]) =>
  all.some((a, i) => all.slice(i + 1).some((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y < b.y + b.h && b.y < a.y + a.h));

describe("the plates with names", () => {
  it("leaves plates alone that do not touch", () => {
    const all = [plate("a", "push", 200, 500), plate("b", "next", 400, 500)];
    expect(apart(all, { w: 1440, top: 400, bottom: 760 })).toEqual(all.map((p) => ({ ...p, clear: true })));
  });

  it("keeps the one who pushes in place and moves the others apart", () => {
    const all = [plate("d", "watch", 520, 640), plate("c", "fetch", 610, 670, 150, 70), plate("a", "push", 560, 660), plate("b", "next", 580, 650)];
    const out = apart(all, { w: 1440, top: 560, bottom: 790 });
    expect(out.find((p) => p.id === "a")).toEqual({ ...all[2], clear: true });
    expect(covered(out)).toBe(false);
  });

  it("finds a place for six on a phone, and none leaves the picture", () => {
    const jobs = ["push", "next", "fetch", "call", "watch", "door"];
    const all = jobs.map((job, i) => plate(String(i), job, 150 + i * 22, 560 + (i % 3) * 12, 104, 46));
    const out = apart(all, { w: 390, top: 520, bottom: 724 });
    expect(covered(out)).toBe(false);
    for (const p of out) {
      expect(p.x - p.w / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w / 2).toBeLessThanOrEqual(390);
      expect(p.y + p.h).toBeLessThanOrEqual(724);
    }
  });

  it("never lies on a button", () => {
    const panel = { x: 195, y: 100, w: 362, h: 400 };
    const all = ["push", "next", "fetch", "call", "watch", "room"].map((job, i) => plate(String(i), job, 120 + i * 30, 440 + (i % 2) * 40, 112, 44));
    const out = apart(all, { w: 390, top: 420, bottom: 694 }, [panel]);
    expect(out).toHaveLength(6);
    for (const p of out) expect(p.y).toBeGreaterThanOrEqual(500);
    expect(covered(out)).toBe(false);
  });

  it("rather leaves a name out than lays it over another one", () => {
    const all = ["push", "door", "watch", "room"].map((job, i) => plate(String(i), job, 100, 480 + i, 150, 60));
    const out = apart(all, { w: 200, top: 480, bottom: 620 });
    expect(out.map((p) => p.clear)).toEqual([true, true, false, false]);
    expect(covered(out.filter((p) => p.clear))).toBe(false);
  });

  it("shows somebody who has left the room at the edge", () => {
    expect(apart([plate("a", "fetch", 1700, 500)], { w: 1440, top: 400, bottom: 760 })[0].x).toBe(1440 - 55 - 8);
  });

  it("goes a long way round a face, but rather hides one than another name", () => {
    const face = { x: 200, y: 480, w: 40, h: 60 };
    const [one] = apart([plate("a", "watch", 200, 490)], { w: 390, top: 300, bottom: 760 }, [], [face]);
    expect(one.y + one.h <= 480 || one.y >= 540 || Math.abs(one.x - 200) >= 75).toBe(true);
    const tight = apart([plate("a", "push", 60, 490, 100), plate("b", "watch", 200, 490, 100)], { w: 260, top: 480, bottom: 545 }, [], [face]);
    expect(tight.map((p) => p.clear)).toEqual([true, true]);
    expect(covered(tight)).toBe(false);
  });
});
