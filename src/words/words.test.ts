import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EVERY } from "@/lessons/after";
import { MARKS } from "@/lessons/texts";
import { at, langOf, plain } from "./address";
import { en } from "./en";
import { vi } from "./vi";

/** Every single text with the way to it. */
function leaves(node: unknown, at = ""): [string, string][] {
  if (typeof node === "string") return [[at, node]];
  return Object.entries(node as object).flatMap(([k, v]) => leaves(v, at ? `${at}.${k}` : k));
}
const words = (s: string) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;

/** Names, units and words that are the same in both languages. */
/** A class code, as an example. */
const CODE = /^[A-Z0-9]{4} [A-Z0-9]{4}$/;
const SAME = /^(Handfirst|Menu|MB|cm|[\d ]+cm|Indonesia|Pakistan|Nigeria|Brazil|Bangladesh|Mexico)$/;

describe("the words of the site in two languages", () => {
  const english = new Map(leaves(en));
  it.each(leaves(vi))("%s", (key, text) => {
    const from = english.get(key);
    expect(from, "stands only in vi.ts").toBeDefined();
    expect(text.trim(), "is empty").not.toBe("");
    if (!SAME.test(text)) expect(text, "is still English").not.toBe(from);
    if (words(text) > 3) expect(text, "has no Vietnamese marks").toMatch(MARKS);
    expect(text.normalize("NFC"), "letters and marks are written apart").toBe(text);
    // What is filled in later must be there in both.
    expect(text.match(/\{\w+\}/g) ?? []).toEqual(from!.match(/\{\w+\}/g) ?? []);
    expect(`${from}${text}`, "a dash or an exclamation mark").not.toMatch(/[—–!]/);
  });
  it("nothing is missing in Vietnamese", () => {
    expect(leaves(vi).map(([k]) => k).sort()).toEqual(leaves(en).map(([k]) => k).sort());
  });
});

describe("the address decides the language", () => {
  it.each([
    ["/", "/vi"],
    ["/#call", "/vi#call"],
    ["/call", "/vi/call"],
    ["/class/me#me-1", "/vi/class/me#me-1"],
    ["/?a=1", "/vi?a=1"],
    ["/video", "/vi/video"],
  ])("%s", (english, vietnamese) => {
    expect(at("vi", english)).toBe(vietnamese);
    expect(at("en", vietnamese)).toBe(english);
    expect(at("vi", vietnamese)).toBe(vietnamese);
    expect(langOf(vietnamese)).toBe("vi");
    expect(langOf(english)).toBe("en");
  });
  it("knows the addresses inside the build", () => {
    expect(plain("/en")).toBe("/");
    expect(plain("/en/call")).toBe("/call");
    expect(langOf("/en/call")).toBe("en");
    expect(at("vi", "https://www.sja.org.uk")).toBe("https://www.sja.org.uk");
  });
});

/** Files that are not part of the finished site. */
const WORKSHOP = /[\\/](practice-lab|lab)[\\/]/;
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path.join(dir, f.name)) : [path.join(dir, f.name)]));

describe("no screen carries words of its own", () => {
  const root = path.resolve(import.meta.dirname, "..");
  it.each(files(root).filter((f) => f.endsWith(".tsx") && !WORKSHOP.test(f)).map((f) => [path.relative(root, f), f]))("%s", (name, file) => {
    const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    const found = [
      // <p>Some words</p>
      ...[...code.matchAll(/>([^<>{}=;()|&]*\p{L}{2,}[^<>{}=;()|&]*)<\//gu)].map((m) => m[1].trim()),
      // aria-label="Some words"
      ...[...code.matchAll(/\b(?:aria-label|aria-description|title|placeholder|alt)="([^"]*\p{L}{2,}[^"]*)"/gu)].map((m) => m[1]),
    ].filter((s) => !SAME.test(s) && !CODE.test(s));
    expect(found).toEqual([]);
    // The pages themselves stand on the server and name both languages for the tab and for search.
    if (!/^app[\\/]/.test(name)) expect(code, "takes the English words without asking for the language").not.toMatch(/from "@\/words\/(en|vi)"/);
    // Way gives a link the language of the page. The pages of the classes build their addresses with at(lang, …).
    if (!/way\.tsx$/.test(name) && !/\bat\(lang|(Path|homeOf)\(lang/.test(code)) expect(code, "a link that leaves the language: use Way").not.toMatch(/from "next\/link"/);
  });
});

/** The counting misses some pushes, and nobody has measured the phone under a cushion: see src/practice/README.md. */
it("promises no more than the camera and the phone can do", () => {
  const said = JSON.stringify([en, vi]);
  expect(said).not.toMatch(/(counts|feels|sees|knows|catches) (every|each|all)|every (push|pause|blow)\b/i);
  expect(said).not.toMatch(/từng lần (ép|ngưng|vỗ)|đếm từng|cảm nhận (được )?từng/i);
  expect(said).not.toMatch(/\b(exactly|perfectly|precisely|100 ?%|guaranteed|never wrong)\b|chính xác tuyệt đối/i);
});

it("says what the site does and what the learner watches, and never talks its own work down", () => {
  const said = JSON.stringify([en, vi, EVERY]);
  expect(said).not.toMatch(/nothing (here can|is measured)|not (measured|verified|tested)|untried|way is new|nobody (can see here|has tried)|is not known|(can|could) not be (seen|measured)|missed \d/i);
  expect(said).not.toMatch(/không đo (gì|được)|còn mới, nên|đếm sót|thì không biết được/i);
});
