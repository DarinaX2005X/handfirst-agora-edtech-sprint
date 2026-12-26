import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FILE, notices } from "../../scripts/notices";
import pkg from "../../package.json";
import { FILMS, PRODUCT, VOICES } from "./licences";

const ROOT = path.resolve(import.meta.dirname, "../..");
const text = (file: string) => readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");

describe("what is not ours", () => {
  it("is written down as the list says: run npx tsx scripts/notices.ts after a change", () => {
    expect(text(path.relative(ROOT, FILE))).toBe(notices());
  });

  it("names every package that reaches a visitor", () => {
    const all = PRODUCT.map((w) => w.where).join(", ").split(", ");
    for (const name of Object.keys(pkg.dependencies)) expect(all, name).toContain(name);
  });

  it("has a text for every licence, and no text without a work", () => {
    const named = [...PRODUCT, ...FILMS].flatMap((w) => w.texts);
    for (const w of [...PRODUCT, ...FILMS]) expect(w.texts.length, w.name).toBeGreaterThan(0);
    expect([...new Set(named)].sort()).toEqual(readdirSync(path.join(ROOT, "public/licences")).sort());
  });

  it("keeps the texts of the packages as the packages bring them", () => {
    const FROM: Record<string, string> = {
      "phudu.txt": "@fontsource-variable/phudu/LICENSE",
      "signika.txt": "@fontsource-variable/signika/LICENSE",
      "next.txt": "next/license.md",
      "react.txt": "react/LICENSE",
      "three.txt": "three/LICENSE",
    };
    for (const [file, origin] of Object.entries(FROM)) expect(text(`public/licences/${file}`).trimEnd(), file).toBe(text(`node_modules/${origin}`).trimEnd());
  });

  it("lays the licence of MediaPipe beside its files", () => {
    const folder = PRODUCT[0].where.split(", ")[0];
    expect(text(`${folder}/LICENSE.txt`)).toBe(text("public/licences/mediapipe.txt"));
  });

  it("points to files that exist", () => {
    for (const w of FILMS) expect(existsSync(path.join(ROOT, w.where)), w.where).toBe(true);
    for (const w of [...PRODUCT, ...VOICES]) expect(w.use.vi).not.toBe(w.use.en);
  });
});
