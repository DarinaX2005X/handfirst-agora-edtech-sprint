import { describe, expect, it, vi } from "vitest";
import { createCall } from "./call";
import { fill, GENERAL, SITUATIONS, type Situation, type Truth } from "./situations";
import type { Lang } from "./types";

/** "One good way to say it all" has to fit what stands on the notes at the end of the call. */
vi.setConfig({ testTimeout: 60000 });
const LANGS: Lang[] = ["en", "vi"];
const ALL: readonly Situation[] = SITUATIONS;

/** Chooses only good answers until the crew has come, and hangs up. */
async function through(lang: Lang, id: string) {
  let now = 0;
  const call = createCall({ lang, situation: id, now: () => (now += 1000) });
  call.start();
  const s = ALL.find((x) => x.id === id)!;
  const good = new Set([...Object.values(s.say).flat(), ...s.changes.flatMap((c) => c.say), ...Object.values(GENERAL).flat()].filter((c) => c!.worth === "good").map((c) => fill(c!.text[lang], lang, s.truth.place, null)));
  for (let i = 0; i < 40 && !call.state.mayHangUp; i++) {
    const { choices } = call.state;
    const c = choices.find((x) => good.has(x.text)) ?? choices.find((x) => /^(yes, that is right|đúng rồi)/i.test(x.text));
    if (c) await call.choose(c.id);
    else if (choices.length) await call.choose(choices[0].id);
    else call.quiet();
  }
  if (call.hangUp() === "stay") call.hangUp();
  return call.state.review!;
}
const NOT_AWAKE = { en: /does not (?:answer|react|wake)|passed out/, vi: /không (?:phản ứng|trả lời|nghe)|chưa tỉnh|ngất/ };
const AWAKE = { en: /\bis awake\b/, vi: /[Cc]òn tỉnh/ };
const NO_BREATH = { en: /does not breathe|only gasps/, vi: /không thở|ngáp/ };

describe.each(LANGS)("the example at the end (%s)", (lang) => {
  it.each(ALL.map((s) => [s.id, s] as const))("tells the last state of %s", async (id, s) => {
    const r = await through(lang, id);
    const shown = r.changes.map((c) => c.id);
    for (const c of s.changes) expect(shown, "the change has to come in this walk").toContain(c.id);
    const end = s.changes.reduce<Truth>((t, c) => ({ ...t, ...c.truth }), s.truth);
    if (end.awake === "no") {
      expect(r.better).toMatch(NOT_AWAKE[lang]);
      expect(r.better).not.toMatch(AWAKE[lang]);
    } else if (end.awake === "yes") expect(r.better).not.toMatch(NOT_AWAKE[lang]);
    else expect(r.better).not.toMatch(AWAKE[lang]);
    if (end.breathing === "none" || end.breathing === "odd") expect(r.better).toMatch(NO_BREATH[lang]);
    else expect(r.better).not.toMatch(NO_BREATH[lang]);
    expect(r.better).not.toContain("{");
  });
});

describe("the example of a free call", () => {
  const end = async (lang: Lang, ...said: string[]) => {
    const call = createCall({ lang, situation: null, now: () => 0 });
    call.start();
    for (const s of said) await call.say(s);
    if (call.hangUp() === "stay") call.hangUp();
    return call.state.review!.better;
  };
  it("takes the last state and not the first", async () => {
    const en = await end("en", "my husband is choking he can't speak", "44 park road", "ok", "ok", "he's gone limp");
    expect(en).toMatch(/My husband was choking and has passed out/);
    expect(en).not.toMatch(/is awake|breathes/);
    const vi = await end("vi", "ông em bị mắc nghẹn không nói được", "số 16 đường lê lợi quận 1", "rồi", "rồi", "ông gục xuống rồi");
    expect(vi).toMatch(/ngất rồi/);
    expect(vi).not.toMatch(/còn tỉnh|còn thở/i);
  });
  it("says nothing that nobody has said", async () => {
    const text = await end("en", "my father fell from the roof", "44 park road", "yes");
    expect(text).not.toMatch(/awake|breathe/);
    expect(await end("en", "my father collapsed and doesn't answer", "44 park road", "yes", "I don't think he's breathing")).toMatch(/does not answer and does not breathe/);
  });
});

describe("the buttons of a free call", () => {
  it("never offer an empty place, and three things for the age", async () => {
    const call = createCall({ lang: "en", situation: null, now: () => 0 });
    call.start();
    expect(call.state.choices.map((c) => c.text)).toEqual(expect.arrayContaining(["At home", "Please hurry"]));
    expect(call.state.choices.map((c) => c.text)).not.toContain("home");
    for (const s of ["my son is choking", "44 park road"]) await call.say(s);
    expect(call.state.asking).toBe("age");
    expect(call.state.choices).toHaveLength(3);
  });
  it("write down only what is a place", async () => {
    for (const words of ["I can swim, should I go in?", "the cars have stopped", "pushing", "please help me"]) {
      const call = createCall({ lang: "en", situation: null, now: () => 0 });
      call.start();
      await call.say(words);
      expect(call.state.facts.map((f) => f.fact), words).not.toContain("place");
    }
  });
});
