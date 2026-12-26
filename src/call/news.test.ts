import { describe, expect, it, vi } from "vitest";
import type { Topic } from "./answers";
import { createCall, type Call } from "./call";
import { ARRIVAL, SITUATIONS, type Choice, type Situation, type SituationChange } from "./situations";
import type { FactId, Lang } from "./types";

/**
 * Something happens while the dispatcher asks for something else. Whatever it is and whenever it comes, the
 * answers on the screen belong to the question on the screen, and the news has a button of its own.
 */
vi.setConfig({ testTimeout: 120000 });
const LANGS: Lang[] = ["en", "vi"];
const ALL: readonly Situation[] = SITUATIONS;
const CHANGES: SituationChange[] = [...ALL.flatMap((s) => s.changes), ARRIVAL];

/** Which answers a line of the dispatcher asks for. Written by hand, apart from the engine. */
const PLACE: Topic[] = ["street", "number", "near"];
const ASKS: [RegExp, Topic[]][] = [
  [/^place\.number$/, ["number", "near"]], [/^place\.(?:street|lost)$/, ["street"]], [/^place\.right$/, ["confirm"]],
  [/^(?:hello|place\.(?:again|first|around|ask-somebody|wrong|two|name|home)|calm\.[123]|why\.place)$/, PLACE],
  [/^(?:clear\.(?:breathing|talks|unsure)|heart\.stop|change\.fit-over|birth\.breath)$/, ["breathing"]], [/^(?:clear\.awake|change\.worse)$/, ["awake"]],
  [/^ask\.(awake|breathing|bleeding|people|age|phone|happened|cough|pregnant|power|safe|danger)(?:\.|$)/, []],
  [/^stroke\.1$/, ["face"]], [/^ask\.last-well$/, ["since"]], [/^ask\.illness$/, ["illness"]], [/^ask\.changed$/, ["now"]], [/^heart\.aed$/, ["aed"]], [/^still\.there/, ["now"]],
  // "Not out yet?" asks nothing, it goes on with what the hands do.
  [/^choke\.pull/, ["doing"]],
];
const asksFor = (id: string): Topic[] | null => {
  const row = ASKS.find(([re]) => re.test(id));
  return row ? (row[1].length ? row[1] : [row[0].exec(id)![1] as Topic]) : null;
};
/** The question that stands on the screen: the last one of the last utterance, or the order that waits for a report. */
function onScreen(call: Call): { asks: Topic[]; line: string } {
  const parts = call.state.now!.parts.flatMap((p) => ("id" in p ? [p] : []));
  const asking = parts.filter((p) => p.text.includes("?")).at(-1);
  if (asking) return { asks: asksFor(asking.id) ?? [`no topic for ${asking.id}` as Topic], line: asking.id };
  const last = parts.at(-1)!.id;
  if (/^safe\./.test(last)) return { asks: ["safe", "power"], line: last };
  return { asks: asksFor(last) ?? ["doing", "wait"], line: last };
}
const inner = (call: Call) => call as unknown as { offered: Choice[] };
const YET = /^(?:I do not know yet|I look at the sign)/;
/** The true answer to the question, never the news. */
function answer(call: Call): string {
  const list = inner(call).offered.map((c, i) => ({ c, id: call.state.choices[i].id, news: call.state.choices[i].news }));
  const four = list.filter((x) => !x.news);
  const find = (re: (t: string) => boolean) => four.find((x) => x.c.worth === "good" && re(x.c.text.en));
  return (find((t) => /doing it|Nothing has changed/.test(t)) ?? find((t) => !YET.test(t)) ?? find(() => true) ?? four[0]).id;
}
function fits(call: Call, log: string[], where: string) {
  const s = onScreen(call);
  const said = `${where}\n${log.slice(-8).join("\n")}\n[${call.state.asks}] ${call.state.choices.map((c) => c.text).join(" | ")}`;
  expect(s.asks, said).toContain(call.state.asks);
  const news = call.state.choices.filter((c) => c.news);
  expect(news.length, said).toBeLessThanOrEqual(1);
  if (news.length) expect(call.state.choices[0].news, said).toBe(true);
  expect(call.state.choices.filter((c) => !c.news), said).toHaveLength(4);
}
function begin(s: Situation, lang: Lang, seed: number) {
  let r = (seed * 7919 * 104729) % 2147483647;
  const call = createCall({ lang, situation: { ...s, changes: [] }, now: () => 0, random: () => (r = (r * 16807) % 2147483647) / 2147483647 });
  const log: string[] = [];
  call.onEvent((e) => {
    if (e.type === "dispatcher") log.push(`  D ${e.utterance.text}`);
    if (e.type === "scene") log.push(`  * ${e.text}`);
  });
  call.start();
  return { call, log };
}
const press = (call: Call, log: string[], id: string) => {
  log.push(`  L ${call.state.choices.find((c) => c.id === id)!.text}`);
  void call.choose(id);
};
/** How many answers a whole call takes, so that every moment of it is tried. */
function length(s: Situation, lang: Lang) {
  const { call, log } = begin(s, lang, 3);
  let n = 0;
  for (; n < 40 && !call.state.mayHangUp && !call.state.choices.some((c) => c.news); n++) press(call, log, answer(call));
  return n;
}

describe.each(LANGS)("news in the middle of a call (%s)", (lang) => {
  const rows = ALL.flatMap((s) => CHANGES.map((c) => [s.id, c.id, s, c] as const));
  it.each(rows)("%s: %s at every moment, told at once", (_, id, s, change) => {
    const all = length(s, lang);
    let moments = 0;
    for (let at = 0; at <= all; at++) {
      const { call, log } = begin(s, lang, at + 1);
      for (let i = 0; i < at; i++) press(call, log, answer(call));
      if (call.state.mayHangUp || call.state.choices.some((c) => c.news)) continue;
      moments++;
      const asked = call.state.asks;
      call.change(change);
      const where = `${s.id}, ${id} after ${at} answers`;
      // The question stays, and so do its answers.
      expect(call.state.asks, where).toBe(asked);
      expect(call.state.choices[0].news, where).toBe(true);
      expect(call.state.choices[0].text, where).toBe(change.news!.text[lang]);
      fits(call, log, where);
      press(call, log, call.state.choices[0].id);
      expect(call.state.choices.some((c) => c.news && c.text === change.news!.text[lang]), `${where}: the news is told\n${log.slice(-5).join("\n")}`).toBe(false);
      if (change === ARRIVAL) {
        expect(call.state.mayHangUp, where).toBe(true);
        continue;
      }
      for (let i = 0; i < 45 && !call.state.mayHangUp; i++) {
        fits(call, log, where);
        const news = call.state.choices.find((c) => c.news);
        press(call, log, news?.id ?? answer(call));
      }
      expect(call.state.mayHangUp, `${where}: the call comes to an end\n${log.slice(-12).join("\n")}`).toBe(true);
      expect(call.state.facts.some((f) => f.was), where).toBe(false);
    }
    // From the first question to the last one before the crew comes.
    expect(moments).toBeGreaterThan(8);
  });
  it.each(rows)("%s: %s at every moment, and nobody tells it", (_, id, s, change) => {
    const all = length(s, lang);
    for (let at = 0; at <= all; at++) {
      const { call, log } = begin(s, lang, at + 40);
      for (let i = 0; i < at; i++) press(call, log, answer(call));
      if (call.state.mayHangUp || call.state.choices.some((c) => c.news)) continue;
      const where = `${s.id}, ${id} after ${at} answers, ignored`;
      call.change(change);
      for (let i = 0; i < 4 && !call.state.mayHangUp; i++) {
        fits(call, log, where);
        if (i === 2) call.quiet();
        else press(call, log, answer(call));
      }
      if (!call.state.mayHangUp) {
        fits(call, log, where);
        expect(call.hangUp()).toBe("stay");
        fits(call, log, `${where}, hangs up`);
      }
    }
  });
});

describe("what the ambulance knows", () => {
  /** Answers truly until the question for `asks` stands there. */
  const until = (call: Call, log: string[], asks: Topic) => {
    for (let i = 0; i < 30 && call.state.asks !== asks; i++) press(call, log, answer(call));
    expect(call.state.asks, log.join("\n")).toBe(asks);
  };
  const of = (id: string) => ALL.find((s) => s.id === id)!;
  const fact = (call: Call, f: FactId) => call.state.facts.find((x) => x.fact === f);

  it.each(LANGS)("is marked as past when it is not so any more, until somebody tells it (%s)", (lang) => {
    const s = of("colleague");
    const { call, log } = begin(s, lang, 5);
    until(call, log, "phone");
    expect(fact(call, "awake")).toMatchObject({ was: false });
    call.change(s.changes[0]);
    expect(fact(call, "awake"), log.join("\n")).toMatchObject({ was: true });
    expect(fact(call, "breathing")).toMatchObject({ was: true });
    expect(fact(call, "age")).toMatchObject({ was: false });
    // He asks for a number, and gets four numbers to choose from, not four stories.
    expect(call.state.asks).toBe("phone");
    press(call, log, call.state.choices[0].id);
    expect(fact(call, "awake")).toMatchObject({ was: false });
    expect(fact(call, "breathing")).toBeUndefined();
    expect(call.state.asks, "he drops the number and asks for the breath").toBe("breathing");
    press(call, log, answer(call));
    expect(call.state.now!.parts.some((p) => "id" in p && p.id.startsWith("heart.")), log.join("\n")).toBe(true);
    // The number is still open, and he comes back to it.
    for (let i = 0; i < 12 && call.state.asks !== "phone"; i++) press(call, log, answer(call));
    expect(call.state.asks, log.join("\n")).toBe("phone");
  });

  it.each([["en", "I don't know. She just fell to the floor. She won't wake up and is not breathing."], ["vi", "chị ấy ngã xuống rồi, gọi không dậy, không thở nữa"]] as const)("is put right by free words as well (%s)", async (lang, words) => {
    const s = of("restaurant");
    const { call, log } = begin(s, lang, 2);
    until(call, log, "phone");
    call.change(s.changes[0]);
    await call.say(words);
    expect(call.state.choices.some((c) => c.news)).toBe(false);
    expect(call.state.facts.some((f) => f.was)).toBe(false);
    expect(call.state.now!.parts.some((p) => "id" in p && p.id.startsWith("heart.")), log.join("\n")).toBe(true);
  });

  it.each([["en", "Which number can I call if we are cut off?"], ["vi", "Nếu bị ngắt máy thì tôi gọi lại số nào?"]] as const)("misses nothing for which there was no time (%s)", (lang, question) => {
    const { call, log } = begin(of("father"), lang, 7);
    until(call, log, "phone");
    call.change(ARRIVAL);
    fits(call, log, "the crew comes while he asks for the number");
    press(call, log, call.state.choices[0].id);
    expect(call.state.mayHangUp).toBe(true);
    call.hangUp();
    const r = call.state.review!;
    expect(r.facts.filter((f) => f.when === "never")).toEqual([]);
    expect(r.facts.find((f) => f.fact === "phone")!.when).toBe("no-time");
    expect(r.stillAsked).toBe(question);
  });
  it("still misses what was asked and passed over", async () => {
    const { call, log } = begin(of("father"), "en", 7);
    until(call, log, "phone");
    await call.say("the weather is nice today");
    await call.say("I had noodles for lunch");
    call.change(ARRIVAL);
    press(call, log, call.state.choices[0].id);
    call.hangUp();
    expect(call.state.review!.facts.find((f) => f.fact === "phone")!.when).toBe("never");
  });

  it("offers the latest of two news first, and then the other one", () => {
    const s = of("street");
    const { call, log } = begin(s, "en", 9);
    until(call, log, "breathing");
    call.change(of("father").changes[0]);
    call.change(s.changes[0]);
    expect(call.state.choices[0].text).toBe(s.changes[0].news!.text.en);
    press(call, log, call.state.choices[0].id);
    expect(call.state.choices[0]).toMatchObject({ news: true, text: of("father").changes[0].news!.text.en });
    fits(call, log, "two news");
  });
  it("takes the words for the news from the first finding when a scene brings none", () => {
    const { call } = begin(of("street"), "en", 1);
    call.change({ id: "faints", after: 0, see: { en: "He falls.", vi: "Anh ngã." }, truth: { awake: "no" }, tells: ["passed-out"], say: [{ text: { en: "He has passed out", vi: "Ảnh ngất rồi" }, worth: "good", why: { en: "", vi: "" }, means: { acts: ["passed-out"] } }] });
    expect(call.state.choices[0]).toMatchObject({ news: true, text: "Wait, he has passed out!" });
  });
});
