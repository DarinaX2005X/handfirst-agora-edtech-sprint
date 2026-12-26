import { describe, expect, it, vi } from "vitest";
import { createCall } from "./call";
import { SITUATIONS, type Choice, type Situation, type Truth } from "./situations";
import type { Lang } from "./types";

/** "One good way to say it all" has to fit what stands on the notes at the end of the call. */
vi.setConfig({ testTimeout: 60000 });
const LANGS: Lang[] = ["en", "vi"];
const ALL: readonly Situation[] = SITUATIONS;

/** Chooses only true answers until the crew has come, and hangs up. */
async function through(lang: Lang, id: string) {
  let now = 0;
  let seed = 5;
  const call = createCall({ lang, situation: id, now: () => (now += 1000), random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 });
  call.start();
  for (let i = 0; i < 50 && !call.state.mayHangUp; i++) {
    const { offered } = call as unknown as { offered: Choice[] };
    const doing = offered.findIndex((c) => /doing it|Nothing has changed/.test(c.text.en));
    const true_ = offered.findIndex((c) => c.worth === "good" && !/do not know yet|sign once more/.test(c.text.en));
    const news = call.state.choices.find((c) => c.news);
    await call.choose(news ? news.id : call.state.choices[Math.max(0, doing >= 0 ? doing : true_ >= 0 ? true_ : offered.findIndex((c) => c.worth === "good"))].id);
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
  it("never offer an empty place, and always four things of one kind", async () => {
    const call = createCall({ lang: "en", situation: null, now: () => 0 });
    call.start();
    expect(call.state.choices.map((c) => c.text)).toEqual(expect.arrayContaining(["At home", "At work", "Out in the street", "In a shop"]));
    await call.choose(call.state.choices.find((c) => c.text === "At home")!.id);
    // Only the caller knows the address, so the buttons tell how one finds it out.
    expect(call.state.asks).toBe("find-out");
    expect(call.state.choices.map((c) => c.text)).toContain("I look for a sign");
    for (const s of ["44 park road my son is choking"]) await call.say(s);
    expect(call.state.asking).toBe("age");
    expect(call.state.choices.map((c) => c.text).sort()).toEqual(["A baby", "A child", "A grown-up", "An old person"]);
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
