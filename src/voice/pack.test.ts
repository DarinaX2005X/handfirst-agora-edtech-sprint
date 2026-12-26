import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { LISTS } from "./lists";
import { knownFrom, pack, unpack, type Manifest } from "./pack";

vi.setConfig({ testTimeout: 60000 });
const LANGS = ["en", "vi"] as const;
const known = Object.fromEntries(LANGS.map((l) => [l, knownFrom(JSON.parse(readFileSync(`public/voice/${l}.json`, "utf8")) as Manifest)]));
const read = (lang: string) => (id: string) => new Uint8Array(readFileSync(`public/voice/${lang}/${id}.mp3`));

describe("a pack of recordings", () => {
  it.each(Object.keys(LISTS).flatMap((name) => LANGS.map((lang) => [name, lang] as const)))("%s (%s) holds every line of its list, byte for byte", (name, lang) => {
    const wanted = LISTS[name](lang);
    expect(wanted.length).toBeGreaterThan(5);
    const { body, ids } = pack(wanted, known[lang], lang, read(lang));
    const inside = unpack(body.buffer);
    expect([...inside.keys()].sort()).toEqual([...ids].sort());
    for (const id of ids.slice(0, 5)) expect(new Uint8Array(inside.get(id)!)).toEqual(read(lang)(id));
    // One request must not become a long one.
    expect(body.length).toBeLessThan(4_200_000);
  });
  it("gives what has arrived when it was cut off, and nothing when it is something else", () => {
    const { body, ids } = pack(LISTS["lesson-compressions"]?.("en") ?? LISTS.practice("en"), known.en, "en", read("en"));
    const half = unpack(body.slice(0, body.length >> 1).buffer);
    expect(half.size).toBeGreaterThan(0);
    expect(half.size).toBeLessThan(ids.length);
    for (const junk of ["", "<!DOCTYPE html><html></html>", "\u0004\u0000\u0000\u0000{no}"]) expect(unpack(new TextEncoder().encode(junk).buffer as ArrayBuffer).size).toBe(0);
  });
  it("needs only files that exist", () => {
    for (const lang of LANGS) for (const [id] of known[lang].byKey.values()) expect(existsSync(`public/voice/${lang}/${id}.mp3`), `${lang}/${id}`).toBe(true);
  });
});
