import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOURCES } from "@/data/sources";
import type { Lesson } from "./types";

/** Files of this folder that hold a lesson: each exports exactly one thing with steps. */
const files = readdirSync(import.meta.dirname).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
const lessons: Lesson[] = [];
for (const file of files) {
  const exported = (await import(/* @vite-ignore */ path.join(import.meta.dirname, file))) as Record<string, unknown>;
  for (const value of Object.values(exported)) if (value && typeof value === "object" && "steps" in value && "slug" in value) lessons.push(value as Lesson);
}

type Found = { at: string; node: Record<string, unknown> };

/** Every { en, vi } inside a lesson, with the way to it. */
export function texts(value: unknown, at = ""): Found[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => texts(v, `${at}[${i}]`));
  if (!value || typeof value !== "object") return [];
  const node = value as Record<string, unknown>;
  const here = "en" in node || "vi" in node ? [{ at, node }] : [];
  return here.concat(Object.entries(node).flatMap(([k, v]) => texts(v, `${at}.${k}`)));
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const MARKS = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;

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

it("finds the lessons", () => {
  expect(lessons.length).toBeGreaterThanOrEqual(1);
  expect(new Set(lessons.map((l) => l.slug)).size).toBe(lessons.length);
});
