import { describe, expect, it, vi } from "vitest";
import { leadsTo, whole } from "./address";
import { answersTo, type Topic } from "./answers";
import { createCall, type Call } from "./call";
import { SITUATIONS, type Choice, type Situation, type Truth } from "./situations";
import type { FactId, Lang } from "./types";
import { understand } from "./understand";

vi.setConfig({ testTimeout: 60000 });
const LANGS: Lang[] = ["en", "vi"];
const ALL: readonly Situation[] = SITUATIONS;

/** Always the same row of chances, so that a failure can be seen again. */
const chance = (n = 1) => {
  let seed = (n * 7919 * 104729) % 2147483647;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};
const at = (s: Situation, changes = 0): Truth => s.changes.slice(0, changes).reduce<Truth>((t, c) => ({ ...t, ...c.truth }), s.truth);
const four = (s: Situation, topic: Topic, truth: Truth, hidden = false, seed = 1) => answersTo({ topic, situation: s, truth, form: s.form, amiss: null, hidden, random: chance(seed) });
const STATES: Topic[] = ["awake", "breathing", "bleeding", "danger", "people", "age", "happened", "phone", "cough", "pregnant", "safe", "power"];
const topicsOf = (s: Situation): Topic[] => ["street", s.address!.number ? "number" : "near", "confirm", ...STATES];
const rows = ALL.flatMap((s) => topicsOf(s).map((topic) => [s.id, topic, s] as const));
const YET = { en: "I do not know yet", vi: "Tôi chưa biết" };

describe("the answers to a question", () => {
  it.each(rows)("are four different ones, and one of them is true (%s, %s)", (_, topic, s) => {
    for (let seed = 1; seed < 40; seed++) {
      const list = four(s, topic, s.truth, false, seed);
      for (const lang of LANGS) expect(new Set(list.map((c) => c.text[lang])).size, list.map((c) => c.text[lang]).join(" | ")).toBe(4);
      const right = list.filter((c) => c.worth === "good" && c.text.en !== YET.en && !c.text.en.startsWith("I look at the sign"));
      if (topic !== "confirm") expect(right.length, list.map((c) => `${c.worth} ${c.text.en}`).join(" | ")).toBe(1);
      expect(list.every((c) => c.means)).toBe(true);
    }
  });
  it.each(rows)("are of one kind and of one length (%s, %s)", (_, topic, s) => {
    const list = four(s, topic, s.truth, false, 5).filter((c) => c.text.en !== YET.en);
    for (const lang of LANGS) {
      const texts = list.map((c) => c.text[lang]);
      const long = texts.map((x) => x.length);
      expect(Math.max(...long) / Math.min(...long), texts.join(" | ")).toBeLessThan(topic === "confirm" ? 2.6 : 2.1);
      if (topic === "number" || topic === "age") expect(texts.every((x) => /\d/.test(x)), texts.join(" | ")).toBe(true);
      if (topic === "street") expect(texts.some((x) => /\d/.test(x)), texts.join(" | ")).toBe(false);
      expect(texts.join(" ")).not.toMatch(/[{}]/);
    }
  });
  it("come in another order every time, and the true one stands everywhere", () => {
    const s = ALL[0];
    const places = new Set<number>();
    for (let seed = 1; seed < 400; seed++) places.add(four(s, "street", s.truth, false, seed).findIndex((c) => c.worth === "good"));
    expect(places).toEqual(new Set([0, 1, 2, 3]));
  });
  it("say 'I do not know yet' where nobody can know, and sometimes where one could", () => {
    const s = ALL.find((x) => x.id === "street")!;
    for (let seed = 1; seed < 30; seed++) {
      expect(four(s, "awake", s.truth, true, seed).some((c) => c.text.en === YET.en)).toBe(true);
      // Where one stands can be read: all four are streets, and all four are numbers.
      for (const topic of ["street", "number", "confirm"] as const) expect(four(s, topic, s.truth, false, seed).some((c) => c.text.en === YET.en)).toBe(false);
    }
    const seen = Array.from({ length: 100 }, (_, i) => four(s, "age", s.truth, false, i + 1).some((c) => c.text.en === YET.en)).filter(Boolean).length;
    expect(seen).toBeGreaterThan(10);
    expect(seen).toBeLessThan(60);
  });
  it.each(ALL.map((s) => [s.id, s] as const))("the scene of %s holds every answer that is not hidden", (_, s) => {
    const text = (lang: Lang) => [s.see[lang], ...Object.values(s.hidden ?? {}).map((x) => x[lang])].join(" ").toLowerCase();
    for (const lang of LANGS) {
      const names = [s.address!.street, s.address!.number, s.address!.near].flatMap((x) => (x ? x[lang].toLowerCase().replace(/^(?:the |đường |quán |trường )/, "").replace(/ street$/, "").split(/, | with | với /) : []));
      for (const n of names) expect(text(lang), n).toContain(n.replace(/^crossing$/, "cross").replace(/^class /, "class ").replace(/^ngã tư$/, "ngã tư"));
    }
  });
});

describe("a sentence on a button", () => {
  /** Whoever speaks the words of the button instead of pressing it has to be understood in the same way. */
  const check = (lang: Lang, asked: FactId | null, c: Choice, where: string) => {
    const u = understand({ text: c.text[lang], lang, asked });
    for (const [f, value] of Object.entries(c.means?.facts ?? {})) {
      const heard = u.facts[f as FactId]?.value as unknown;
      const said = `${where} ${c.text[lang]}: ${JSON.stringify(u.facts)}`;
      if (f === "breathing") expect(["normal", "yes"].includes(value as string) ? ["normal", "yes"] : ["none", "odd"].includes(value as string) ? ["none", "odd"] : ["hard"], said).toContain(heard);
      else if (f === "awake") expect((heard === "no") === (value === "no"), said).toBe(true);
      else if (f === "age") expect((heard as { years: number }).years, said).toBe((value as { years: number }).years);
      else if (f === "happened") expect((heard as string[]).some((p) => (value as string[]).includes(p)), said).toBe(true);
      else if (f === "danger") expect(((heard as string[]) ?? []).length > 0, said).toBe((value as string[]).length > 0);
      else expect(heard, said).toEqual(value);
    }
  };
  it.each(LANGS)("means the same when it is spoken (%s)", (lang) => {
    for (const s of ALL) for (const topic of ["awake", "breathing", "bleeding", "danger", "people", "age", "happened", "phone"] as const) for (const seed of [1, 7, 23]) for (const c of four(s, topic, s.truth, false, seed)) if (c.text.en !== YET.en) check(lang, topic, c, `${s.id} [${topic}]`);
  });
});

/** Answers with the first good one, or with the one that `pick` names. */
async function press(call: Call, find: RegExp) {
  const c = call.state.choices.find((x) => find.test(x.text));
  expect(c, `${find} in ${call.state.choices.map((x) => x.text).join(" | ")}`).toBeTruthy();
  await call.choose(c!.id);
}
const begin = (lang: Lang, id: string, seed = 3) => {
  let now = 0;
  const call = createCall({ lang, situation: id, now: () => (now += 1000), random: chance(seed) });
  call.start();
  return call;
};
const says = (call: Call) => call.state.now!.text;
const lines = (call: Call) => call.state.now!.parts.flatMap((p) => ("id" in p ? [p.id as string] : []));

describe("the address in two halves", () => {
  it.each([["en", /^Nguyễn Trãi/, /88/, "88 Nguyễn Trãi Street"], ["vi", /Nguyễn Trãi/, /88/, "Số 88 đường Nguyễn Trãi"]] as const)("first the street, then the number, then it is read back (%s)", async (lang, street, number, both) => {
    const call = begin(lang, "street");
    expect(call.state.asks).toBe("street");
    await press(call, street);
    expect(lines(call)).toContain("place.number");
    expect(call.state.asks).toBe("number");
    expect(call.state.choices.every((c) => /\d/.test(c.text))).toBe(true);
    await press(call, number);
    expect(says(call)).toContain(both);
    expect(call.state.asks).toBe("confirm");
  });
  it.each([
    ["en", /^Nguyễn Trãi/, /68/, /number is another/, /88/, "88 Nguyễn Trãi Street"],
    ["vi", /Nguyễn Trãi/, /68/, /số nhà khác/, /88/, "Số 88 đường Nguyễn Trãi"],
  ] as const)("only the wrong half is asked for again (%s)", async (lang, street, wrong, no, right, both) => {
    const call = begin(lang, "street");
    const heard: [unknown, boolean | null][] = [];
    call.onEvent((e) => e.type === "fact" && e.fact === "place" && heard.push([(e.value as { says: string }).says, e.right]));
    await press(call, street);
    for (let i = 0; i < 20 && !call.state.choices.some((c) => wrong.test(c.text)); i++) call.again();
    await press(call, wrong);
    expect(says(call)).toMatch(/68/);
    await press(call, no);
    expect(lines(call)).toEqual(["place.number"]);
    for (let i = 0; i < 20 && !call.state.choices.some((c) => right.test(c.text)); i++) call.again();
    await press(call, right);
    expect(says(call)).toContain(both);
    expect(heard.map((h) => h[1])).toEqual([false, true]);
    await press(call, lang === "en" ? /Yes, that/ : /Đúng rồi/);
    expect(lines(call)).toContain("place.sent");
  });
  it.each([["en", "On Nguyễn Trãi Street", "Number 84", "84 Nguyễn Trãi Street", "No, number 86", "86 Nguyễn Trãi Street", "No, the street is another one", "Nguyễn Tri Phương Street", "86 Nguyễn Tri Phương Street"], ["vi", "đường Nguyễn Trãi", "số 84", "Số 84 đường Nguyễn Trãi", "không, số 86", "Số 86 đường Nguyễn Trãi", "không, tên đường khác", "đường Nguyễn Tri Phương", "Số 86 đường Nguyễn Tri Phương"]] as const)("works the same when it is typed (%s)", async (lang, a, b, one, c, two, d, e, three) => {
    const call = createCall({ lang, situation: null, now: () => 0 });
    call.start();
    await call.say(lang === "en" ? "my dad fell" : "ba tôi bị té");
    await call.say(a);
    await call.say(b);
    expect(says(call)).toContain(one);
    await call.say(c);
    expect(says(call)).toContain(two);
    expect(call.state.asks).toBe("confirm");
    await call.say(d);
    expect(lines(call)).toEqual(["place.street"]);
    await call.say(e);
    expect(says(call)).toContain(three);
  });
  it("knows which words lead to the door", () => {
    const a = ALL.find((s) => s.id === "street")!.address!;
    expect(leadsTo(a, whole(a).en, "en")).toBe(true);
    expect(leadsTo(a, whole(a).vi, "vi")).toBe(true);
    expect(leadsTo(a, "88 nguyen trai", "en")).toBe(true);
    for (const wrong of ["68 Nguyễn Trãi Street", "88 Nguyễn Tri Phương Street", "Nguyễn Trãi Street"]) expect(leadsTo(a, wrong, "en"), wrong).toBe(false);
  });
});

/** Plays to the end with true answers, except where `wrong` says otherwise. */
async function through(lang: Lang, id: string, wrong: (topic: Topic, n: number) => boolean = () => false, seed = 11) {
  const call = begin(lang, id, seed);
  const s = ALL.find((x) => x.id === id)!;
  const asked = new Map<Topic, number>();
  const seen: string[] = [];
  for (let i = 0; i < 60 && !call.state.mayHangUp; i++) {
    const topic = call.state.asks!;
    const n = (asked.get(topic) ?? 0) + 1;
    asked.set(topic, n);
    const inside = call as unknown as { offered: Choice[] };
    const want = wrong(topic, n) ? "bad" : "good";
    const list = inside.offered;
    // Whoever does not look says yes to whatever is read back.
    let k = topic === "confirm" && want === "bad" ? list.findIndex((c) => c.means?.acts?.includes("yes")) : list.findIndex((c) => c.worth === want && c.text.en !== YET.en);
    if (k < 0) k = list.findIndex((c) => c.text.en === YET.en);
    if (k < 0) k = 0;
    // While he pushes he says that he does it, and does not ask for a repetition.
    if (topic === "doing" || topic === "wait") k = Math.max(0, list.findIndex((c) => /doing it|Nothing has changed/.test(c.text.en)));
    seen.push(`${topic}: ${call.state.choices[k].text}`);
    await call.choose(call.state.choices[k].id);
    seen.push(`   D ${says(call)}`);
  }
  if (call.hangUp() === "stay") call.hangUp();
  return { call, review: call.state.review!, seen, s, asked };
}

describe.each(LANGS)("a whole call with the buttons alone (%s)", (lang) => {
  it.each(ALL.map((s) => s.id))("%s ends with the crew at the right door", async (id) => {
    for (let seed = 1; seed <= 16; seed++) {
      const { call, review, seen, s } = await through(lang, id, undefined, seed);
      expect(call.state.mayHangUp, seen.join("\n")).toBe(true);
      expect(review.place?.right, seen.join("\n")).toBe(true);
      expect(review.cost).toBeNull();
      expect(review.weakest).toBeNull();
      expect(review.changes.filter((c) => c.id !== "crew").map((c) => [c.id, c.told]), seen.join("\n")).toEqual(s.changes.map((c) => [c.id, true]));
      expect(review.facts.filter((f) => f.right === false), seen.join("\n")).toEqual([]);
      expect(review.facts.filter((f) => f.when === "never" && f.fact !== "phone" && f.fact !== "age").map((f) => f.fact), seen.join("\n")).toEqual([]);
    }
  });
  it.each(ALL.map((s) => s.id))("%s: a wrong address costs time, and the end says it in one sentence", async (id) => {
    const once = await through(lang, id, (topic, n) => (topic === "street" && n === 1) || topic === "confirm");
    expect(once.seen.join("\n")).toMatch(lang === "en" ? /does not find you/ : /không thấy bạn/);
    expect(once.review.place?.right, once.seen.join("\n")).toBe(true);
    // Nobody knew where to go before the right address was told.
    const wrongUntil = once.call.state.log.find((e) => e.by === "dispatcher" && /does not find you|không thấy bạn/.test(e.utterance.text))!.at;
    expect(once.review.placeAfter).toBeGreaterThan(wrongUntil);
    expect(once.review.cost).not.toMatch(/ (?:Alley|Class|Hẻm|Số|Lớp|Đường) /);
    expect(once.review.cost).toMatch(lang === "en" ? /^The ambulance went to .* first, and only then to you\.$/ : /^Xe chạy tới .* trước, rồi mới quay qua chỗ bạn\.$/);
    const always = await through(lang, id, (topic) => topic === "street" || topic === "confirm");
    expect(always.review.placeAfter).toBeNull();
    expect(always.review.cost, always.seen.join("\n")).toMatch(lang === "en" ? /had to search for you\.$/ : /phải đi kiếm bạn\.$/);
  });
  it.each(ALL.filter((s) => s.changes.length).map((s) => s.id))("%s: what is told wrong can still be told right", async (id) => {
    const { review, seen, s } = await through(lang, id, (topic, n) => topic === "change" && n === 1);
    expect(review.changes[0], seen.join("\n")).toMatchObject({ id: s.changes[0].id, told: true });
  });
});

it.each([["en", "I do not know yet"], ["vi", "Tôi chưa biết"]] as const)("whoever does not know yet hears how to find out, without a loss (%s)", async (lang, yet) => {
  const call = createCall({ lang, situation: { ...ALL.find((s) => s.id === "street")!, changes: [] }, now: () => 0, random: chance(4) });
  call.start();
  await press(call, /Nguyễn Trãi/);
  await press(call, /88/);
  await press(call, lang === "en" ? /Yes, that/ : /Đúng rồi/);
  for (let i = 0; i < 6 && call.state.asks !== "awake"; i++) await call.choose(call.state.choices[(call as unknown as { offered: Choice[] }).offered.findIndex((c) => c.worth === "good")].id);
  expect(call.state.asks).toBe("awake");
  await press(call, new RegExp(yet));
  expect(lines(call).some((l) => l.startsWith("ask.awake"))).toBe(true);
  expect(call.state.scene).toMatch(lang === "en" ? /shake his shoulders/ : /lay vai/);
  await press(call, lang === "en" ? /does not react/ : /nằm im/);
  expect(call.state.asks).toBe("breathing");
  await press(call, new RegExp(yet));
  expect(lines(call)).toContain("ask.breathing.look");
  await press(call, lang === "en" ? /does not move/ : /không nhúc nhích/);
  expect(lines(call).some((l) => l.startsWith("heart."))).toBe(true);
  call.hangUp();
  call.hangUp();
  expect(call.state.review!.weakest).toBeNull();
});

it("in a scene that one walks through only looking opens what is hidden", async () => {
  const call = createCall({ lang: "en", situation: ALL.find((s) => s.id === "street")!, now: () => 0, random: chance(9), looks: "told" });
  const scenes: string[] = [];
  call.onEvent((e) => e.type === "scene" && scenes.push(e.id));
  call.start();
  await press(call, /Nguyễn Trãi/);
  await press(call, /88/);
  // Whoever looks at the sign once more is still asked whether it is right.
  await press(call, /look at the sign/);
  expect(call.state.asks).toBe("confirm");
  await press(call, /Yes, that/);
  await press(call, /suddenly collapsed/);
  for (let i = 0; i < 2; i++) {
    expect(call.state.asks).toBe("awake");
    expect(call.state.choices.map((c) => c.text)).toContain("I do not know yet");
    await press(call, /I do not know yet/);
    expect(lines(call).some((l) => l.startsWith("ask.awake"))).toBe(true);
  }
  expect(scenes).toEqual([]);
  call.look("awake");
  expect(call.state.asks).toBe("awake");
  for (let i = 0; i < 20 && call.state.choices.some((c) => c.text === "I do not know yet"); i++) call.again();
  await press(call, /does not react/);
  expect(call.state.asks).toBe("breathing");
  expect(call.state.review).toBeNull();
});
