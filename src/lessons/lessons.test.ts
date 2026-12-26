import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOURCES } from "@/data/sources";
import { ADVICE } from "./advice";
import { DIFFERENCES } from "./differences";
import { MARKS, texts, words } from "./texts";
import type { Lesson } from "./types";

/** Files of this folder that hold a lesson: each exports exactly one thing with steps. */
const files = readdirSync(import.meta.dirname).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
const lessons: Lesson[] = [];
for (const file of files) {
  const exported = (await import(/* @vite-ignore */ path.join(import.meta.dirname, file))) as Record<string, unknown>;
  for (const value of Object.values(exported)) if (value && typeof value === "object" && "steps" in value && "slug" in value) lessons.push(value as Lesson);
}

describe.each(lessons.map((l) => [l.slug, l] as const))("%s", (_, lesson) => {
  const all = texts(lesson);

  it("says everything in both languages", () => {
    for (const { at, node } of all) {
      expect(typeof node.en === "string" && (node.en as string).trim(), `${at} in English`).toBeTruthy();
      expect(typeof node.vi === "string" && (node.vi as string).trim(), `${at} in Vietnamese`).toBeTruthy();
      expect(node.vi, at).not.toBe(node.en);
      if (words(node.vi as string) > 3) expect(node.vi, `${at} has no Vietnamese letters`).toMatch(MARKS);
    }
  });

  it("gives a known source for every medical sentence", () => {
    for (const { at, node } of all) {
      if (!("sources" in node)) continue;
      const sources = node.sources as string[];
      expect(sources.length, `${at} has no source`).toBeGreaterThan(0);
      for (const s of sources) expect(SOURCES, `${at}: ${s}`).toHaveProperty(s);
    }
  });

  it("has a source on every step", () => {
    for (const step of lesson.steps) expect(step.line.sources.length, step.id).toBeGreaterThan(0);
  });

  it("stays short enough to be read from the floor", () => {
    for (const step of lesson.steps) {
      expect(words(step.say.en), `${step.id}: ${step.say.en}`).toBeLessThanOrEqual(12);
      expect(words(step.say.vi), `${step.id}: ${step.say.vi}`).toBeLessThanOrEqual(16);
      expect(words(step.title.en), `${step.id}: ${step.title.en}`).toBeLessThanOrEqual(5);
      expect(step.line.en.split(/[.?!](?:\s|$)/).filter(Boolean).length, `${step.id}: ${step.line.en}`).toBeLessThanOrEqual(3);
    }
  });

  it("keeps to the rules for words", () => {
    for (const { at, node } of all)
      for (const s of [node.en, node.vi] as string[]) {
        // Only frightened people shout.
        expect(at.endsWith(".shout") ? s.replaceAll("!", "") : s, at).not.toMatch(/[—–!]/);
        expect(s, at).not.toMatch(/\s{2,}|\s[.,?]/);
      }
    for (const step of lesson.steps) for (const s of [step.title.en, step.title.vi]) expect(s).not.toMatch(/\.$/);
  });

  it("has steps with their own names and tasks that can be done", () => {
    expect(lesson.steps.length).toBeGreaterThanOrEqual(6);
    expect(new Set(lesson.steps.map((s) => s.id)).size).toBe(lesson.steps.length);
    expect(lesson.signs.length).toBeGreaterThanOrEqual(2);
    expect(lesson.stop.length).toBeGreaterThanOrEqual(1);
    for (const { id, task } of lesson.steps) {
      if (task.kind === "choose") {
        expect(task.options.some((o) => o.right), id).toBe(true);
        expect(task.options.some((o) => !o.right), id).toBe(true);
      }
      if (task.kind === "tell") expect(new Set(task.rounds.map((r) => r.is)).size, id).toBe(2);
      if (task.kind === "order") expect(task.items.length, id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("what must not be missed", () => {
  const step = (slug: string, id: string) => lessons.find((l) => l.slug === slug)!.steps.find((s) => s.id === id)!;
  /** What everybody sees without opening anything: the line, the warning, and the pieces of the task. */
  const open = (slug: string, id: string) => {
    const { line, must, task } = step(slug, id);
    return [line.en, must?.en, ...(task.kind === "order" ? task.items.map((i) => i.en) : [])].join(" ");
  };

  it.each([
    ["bleeding", "which", /where you kneel/],
    ["bleeding", "band", /5 to 7 cm from the wound, on the side towards the body, not on the elbow/],
    ["bleeding", "band", /somebody keeps pressing/],
    ["child-compressions", "answer", /Look around/],
    ["child-compressions", "breath", /do not wait/],
    ["child-compressions", "five-breaths", /does not rise/],
    ["baby-compressions", "answer", /Look around/],
    ["baby-compressions", "head", /something firm/],
    ["baby-compressions", "five-breaths", /does not rise/],
    ["choking-baby", "silent", /gets weak, help at once/],
    ["choking-baby", "face-down", /throat/],
    ["choking-baby", "pushes", /Never press on the belly/],
    ["back-blows", "next", /goes limp/],
    ["cardiac-arrest", "breath", /cannot tell/],
    ["cardiac-arrest", "depth", /Only for an adult/],
    ["defibrillator", "pads", /backing/],
  ])("stands in the open: %s, %s", (slug, id, words) => expect(open(slug, id)).toMatch(words));

  it("has the look at the breathing in every row that ends with pushing", () => {
    for (const slug of ["child-compressions", "baby-compressions"]) {
      const { task } = step(slug, "order");
      const items = task.kind === "order" ? task.items.map((i) => i.en) : [];
      const at = (w: RegExp) => items.findIndex((i) => w.test(i));
      expect(at(/ambulance/)).toBeLessThan(at(/look for breathing/));
      expect(at(/look for breathing/)).toBeLessThan(at(/^Five/));
      expect(at(/^Five/)).toBeLessThan(at(/^Thirty/));
    }
  });

  it("has the call in the round for a choking baby", () => {
    const { task } = step("choking-baby", "order");
    expect(task.kind === "order" && task.items.some((i) => /call now/.test(i.en))).toBe(true);
  });

  it("stays short", () => {
    for (const l of lessons) for (const s of l.steps) if (s.must) expect(words(s.must.en), `${l.slug} ${s.id}`).toBeLessThanOrEqual(36);
  });
});

it("finds the lessons", () => {
  expect(lessons.length).toBeGreaterThanOrEqual(1);
  expect(new Set(lessons.map((l) => l.slug)).size).toBe(lessons.length);
});

it("says openly where sources differ, with a source on both sides", () => {
  const known = new Set<string>(lessons.map((l) => l.id));
  for (const d of DIFFERENCES) {
    for (const l of d.lessons) expect(known, d.id).toContain(l);
    expect(d.taken.sources.some((s) => !d.other.sources.includes(s)), d.id).toBe(true);
  }
});

it("has both languages and known sources in everything beside the lessons", () => {
  for (const { at, node } of texts({ ADVICE, DIFFERENCES })) {
    expect((node.en as string).trim() && (node.vi as string).trim(), at).toBeTruthy();
    if (words(node.vi as string) > 3) expect(node.vi, at).toMatch(MARKS);
    if ("sources" in node) {
      expect((node.sources as string[]).length, at).toBeGreaterThan(0);
      for (const s of node.sources as string[]) expect(SOURCES, `${at}: ${s}`).toHaveProperty(s);
    }
  }
});
