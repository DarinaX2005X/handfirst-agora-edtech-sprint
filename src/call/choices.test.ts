import { describe, expect, it, vi } from "vitest";
import { GENERAL, SITUATIONS, stateChoices, type Choice } from "./situations";
import type { FactId, Lang, Question } from "./types";
import { understand } from "./understand";

/**
 * The sentences on the buttons go the same way as spoken ones. What the page offers as a good answer has to
 * be understood as it is meant, and what tells no place must not be written down as an address.
 */
const LANGS: Lang[] = ["en", "vi"];
const offered = SITUATIONS.flatMap((s) => [
  ...(["place", null] as const).flatMap((asked) => (s.say.first ?? []).map((c) => ({ s, asked: asked as Question | null, c }))),
  ...Object.entries(s.say).flatMap(([fact, list]) => (fact === "first" ? [] : (list as Choice[]).map((c) => ({ s, asked: fact as Question, c })))),
  ...(["awake", "breathing"] as const).flatMap((f) => stateChoices(f, s.truth).map((c) => ({ s, asked: f as Question, c }))),
]);

describe("the sentences on the buttons", () => {
  // Hundreds of sentences: on a busy computer this takes longer than a usual test may.
  vi.setConfig({ testTimeout: 60000 });

  it.each(LANGS)("tell what is true when they are good (%s)", (lang) => {
    for (const { s, asked, c } of offered) {
      if (c.worth !== "good" || !asked || c.text[lang].includes("{")) continue;
      const { facts } = understand({ text: c.text[lang], lang, asked });
      const said = `${s.id} [${asked}] ${c.text[lang]}`;
      const { truth } = s;
      if (asked === "age") expect(facts.age?.value.years, said).toBe(truth.age.years);
      if (asked === "awake") expect(facts.awake?.value, said).toBe(truth.awake);
      if (asked === "breathing") expect(truth.breathing === "normal" || truth.breathing === "yes" ? ["normal", "yes"] : [truth.breathing], said).toContain(facts.breathing?.value);
      if (asked === "people") expect(facts.people?.value, said).toBe(truth.people);
      if (asked === "bleeding") expect(facts.bleeding?.value, said).toBe(truth.bleeding);
      if (asked === "happened") expect(facts.happened?.value.some((p) => (truth.happened as string[]).includes(p)), said).toBe(true);
      if (asked === "danger") expect(facts.danger?.value, said).toEqual(truth.danger);
    }
  });

  it.each(LANGS)("never make another person of the ill one (%s)", (lang) => {
    for (const { s, asked, c } of offered) {
      const age = understand({ text: c.text[lang], lang, asked }).facts.age?.value;
      if (!age) continue;
      const small = (g: string) => g === "baby" || g === "child";
      expect(small(age.group), `${s.id} [${asked}] ${c.text[lang]}`).toBe(small(s.truth.age.group));
    }
  });

  it.each(LANGS)("are no address when they tell of a person (%s)", (lang) => {
    const PLACE = lang === "en" ? /street|road|kitchen|crossing|shops|home/i : /đường|bếp|ngã tư|tiệm|nhà/i;
    const all = [...offered, ...Object.entries(GENERAL).flatMap(([f, list]) => (list as Choice[]).map((c) => ({ s: null, asked: (["doing", "wait", "confirm"].includes(f) ? null : (f as FactId)) as Question | null, c })))];
    for (const { asked, c } of all) {
      if (c.text[lang].includes("{")) continue;
      const place = understand({ text: c.text[lang], lang, asked }).facts.place?.value.says;
      if (place) expect(place, `[${asked}] ${c.text[lang]}`).toMatch(PLACE);
    }
  });

  it("know the father from the number three", () => {
    const age = (text: string) => understand({ text, lang: "vi", asked: "age" }).facts.age?.value;
    expect(age("Ba tôi 62 tuổi")).toEqual({ years: 62, group: "adult" });
    expect(age("Ba tôi cũng lớn tuổi rồi")?.group).toBe("old");
    expect(age("Ba tuổi")?.years).toBe(3);
    expect(age("ba mươi lăm")?.years).toBe(35);
    expect(age("con em ba tuổi")?.years).toBe(3);
    expect(understand({ text: "ba người", lang: "vi", asked: "people" }).facts.people?.value).toBe(3);
    expect(understand({ text: "One does not ask that", lang: "en", asked: "age" }).facts.age).toBeUndefined();
  });
});
