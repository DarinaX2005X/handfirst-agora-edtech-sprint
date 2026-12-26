import { describe, expect, it, vi } from "vitest";
import { createCall } from "./call";
import type { Lang } from "./types";

/**
 * Sentences of three people who read the site with fresh eyes on 26 December and called in their own words.
 * Each of them had got an answer that was wrong, and most of these answers could have done harm.
 */
vi.setConfig({ testTimeout: 60000 });

type Say = { lines: string[]; text: string };
/** Every answer of the dispatcher, one for each sentence and one for picking up. */
async function call(lang: Lang, ...said: string[]): Promise<Say[]> {
  const all: Say[] = [];
  const c = createCall({ lang, situation: null, now: () => 0 });
  c.onEvent((e) => e.type === "dispatcher" && all.push({ text: e.utterance.text, lines: e.utterance.parts.flatMap((p) => ("id" in p ? [p.id as string] : [])) }));
  c.start();
  for (const s of said) await c.say(s);
  return all;
}
const last = (all: Say[]) => all[all.length - 1];
const has = (s: Say, re: RegExp) => s.lines.some((l) => re.test(l));
const EN = "44 park road";
const VI = "số 16 đường lê lợi quận 1";
const HEART = /^heart\./;
const BLOWS = /^choke\.(back|child|baby|chair)$/;

describe("choking", () => {
  it.each(["no she can't say anything", "she can't say a word", "no she can't answer me", "no she doesn't say anything", "no", "she can't speak"])("without a word means blows, not compressions: %s", async (words) => {
    const all = await call("en", "a woman is choking at the next table", EN, words);
    expect(all.some((s) => has(s, HEART))).toBe(false);
    const more = await call("en", "a woman is choking at the next table", EN, words, "ok", "about 30");
    expect(more.some((s) => has(s, BLOWS)), more.map((s) => s.text).join("\n")).toBe(true);
    expect(more.some((s) => has(s, HEART))).toBe(false);
  });
  it.each(["không nói được gì hết", "không trả lời được", "chị ấy không nói được tiếng nào"])("the same in Vietnamese: %s", async (words) => {
    const all = await call("vi", "có chị kia bị mắc nghẹn", VI, words, "rồi", "khoảng 30");
    expect(all.some((s) => has(s, BLOWS)), all.map((s) => s.text).join("\n")).toBe(true);
    expect(all.some((s) => has(s, HEART))).toBe(false);
  });

  const BUSY = { en: ["my husband is choking he can't speak", EN, "ok", "ok"], vi: ["chồng tôi bị mắc nghẹn không nói được", VI, "rồi", "rồi"] } as const;
  it.each([
    ["en", "it's out, he can breathe"], ["en", "it's out"], ["en", "the food is out"], ["en", "he can breathe now"], ["en", "it worked"], ["en", "it came out"], ["en", "he can speak again"],
    ["vi", "văng ra rồi, thở được rồi"], ["vi", "ra rồi"], ["vi", "nó ra rồi"], ["vi", "hết nghẹn rồi"], ["vi", "nói được rồi"],
  ] as const)("ends when it is out (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, ...BUSY[lang], words));
    expect(s.lines, s.text).toContain("choke.out");
    expect(has(s, /^choke\.(?!out)/)).toBe(false);
  });
  it.each([
    ["en", "he just collapsed on the floor"], ["en", "he's gone limp"], ["en", "he is floppy"], ["en", "his knees gave way he slid to the floor"], ["en", "he fell down"], ["en", "he slid down"],
    ["vi", "ông gục xuống rồi"], ["vi", "ngã xuống đất rồi"], ["vi", "ảnh khuỵu xuống rồi"], ["vi", "ảnh xỉu rồi"],
  ] as const)("becomes compressions when he goes down (%s: %s)", async (lang, words) => {
    const all = await call(lang, ...BUSY[lang], words, "ok");
    expect([...all[all.length - 2].lines, ...last(all).lines].some((l) => HEART.test(l)), all.slice(-2).map((s) => s.text).join("\n")).toBe(true);
  });
  it.each([["en", "my baby is choking she is 4 months old", "she's gone limp"], ["en", "my baby is choking she is 4 months old", "she went floppy"], ["vi", "bé nhà em 4 tháng bị mắc nghẹn", "bé mềm nhũn rồi"]] as const)("a baby that goes limp gets breaths and compressions (%s, %s)", async (lang, first, words) => {
    const all = (await call(lang, first, lang === "en" ? EN : VI, "ok", "ok", words, "ok", "ok")).flatMap((s) => s.lines);
    expect(all).toEqual(expect.arrayContaining(["heart.child.breaths", "heart.baby"]));
  });
  it.each([
    ["en", "my mum is choking, she's coughing but it's getting weaker", null], ["en", "my mum is choking she coughs loudly", "she went silent"], ["en", "my mum is choking she coughs loudly", "she's quiet now"],
    ["vi", "mẹ em bị mắc nghẹn còn ho to", "mẹ im rồi"], ["vi", "mẹ em bị mắc nghẹn mà ho yếu dần rồi", null],
  ] as const)("a cough that dies away starts the blows (%s: %s, %s)", async (lang, first, then) => {
    const all = await call(lang, first, lang === "en" ? EN : VI, ...(then ? [then] : []));
    expect(last(all).lines.some((l) => BLOWS.test(l)), last(all).text).toBe(true);
  });
});

describe("the breathing", () => {
  it.each(["I don't think he's breathing", "I can't see him breathing", "I can't hear him breathing", "he might not be breathing", "I'm not sure he's breathing", "I don't think so"])("a doubt counts as no: %s", async (words) => {
    const all = await call("en", "my father collapsed and doesn't answer", EN, "yes", words, "ok");
    expect(all.slice(-2).some((s) => has(s, HEART)), all.slice(-2).map((s) => s.text).join("\n")).toBe(true);
  });
  it.each([
    ["en", "his breathing got weird, big gaps"], ["en", "his breathing changed"], ["en", "I don't think he's breathing any more"], ["en", "his lips are blue"], ["en", "he's breathing differently now"],
    ["vi", "thở khác rồi"], ["vi", "môi tím rồi"], ["vi", "thở lạ lắm"],
  ] as const)("every change of it is looked at (%s: %s)", async (lang, words) => {
    const START = { en: ["my father fainted", EN, "yes", "no he doesn't answer", "yes he breathes normally", "ok"], vi: ["ba tôi bị ngất", VI, "đúng rồi", "không trả lời", "thở bình thường", "rồi"] } as const;
    const s = last(await call(lang, ...START[lang], words));
    expect(has(s, /^(ask\.breathing|heart\.|clear\.|change\.)/), s.text).toBe(true);
    expect(has(s, /^ask\.phone|^ask\.age/)).toBe(false);
  });
  it.each([["en", "she stopped breathing"], ["en", "her chest is not moving"], ["en", "she's not breathing any more"], ["vi", "chị ấy ngưng thở rồi"], ["vi", "ngực không nhúc nhích nữa"]] as const)("that stops is newer than an old awake (%s: %s)", async (lang, words) => {
    const START = { en: ["my colleague has strong pain in her chest", EN, "yes", "yes she is awake", "yes"], vi: ["chị đồng nghiệp đau ngực dữ lắm", VI, "đúng rồi", "còn tỉnh", "thở được"] } as const;
    const all = await call(lang, ...START[lang], words);
    expect(has(last(all), HEART) || last(all).lines.includes("change.stopped"), last(all).text).toBe(true);
    expect(last(all).lines).not.toContain("clear.talks");
  });
  it.each(["I've done five breaths", "done the breaths", "breaths done, pushing now", "five breaths done"])("a breath that was given is no news about the breathing: %s", async (words) => {
    const s = last(await call("en", "my son is not breathing he is 6 years old", EN, "ok", words));
    expect(has(s, /^clear\.|^ask\.breathing|^heart\.stop/), s.text).toBe(false);
    expect(has(s, HEART), s.text).toBe(true);
  });
});

describe("who it is about", () => {
  it.each(["my neighbour is here", "my neighbour is here now", "my sister has come to help"])("a helper never takes the place of the father: %s", async (words) => {
    const all = await call("en", "my dad collapsed", EN, "yes", "no", "no", "ok", words, "ok", "ok");
    for (const l of ["heart.child", "heart.child.breaths", "heart.baby"]) expect(all.flatMap((s) => s.lines), all.map((s) => s.text).join("\n")).not.toContain(l);
  });
  it.each(["I got stung by a wasp and my tongue is swelling up", "i was stung by a bee my throat is closing up"])("the caller is the ill one: %s", async (words) => {
    const all = await call("en", words, EN, "yes", "ok");
    expect(all.flatMap((s) => s.lines), all.map((s) => s.text).join("\n")).toContain("self.allergy");
    expect(all.map((s) => s.text).join(" ")).not.toMatch(/Shake|Are they awake/);
  });
  it("hears it also when it is said later", async () => {
    const s = last(await call("en", "somebody was stung by a wasp and the tongue is swelling", EN, "yes", "I'm awake, it's me"));
    expect(s.lines, s.text).toContain("self.allergy");
  });
});

describe("a baby and a small child", () => {
  it.each([["en", "my baby fell off the bed and hit her head she is four months old", EN, "I don't know, she's just staring"], ["vi", "bé nhà em 4 tháng té giường đập đầu", VI, "em không biết, bé cứ nhìn trân trân"]] as const)("is never shaken (%s)", async (lang, first, place, words) => {
    const all = await call(lang, first, place, lang === "en" ? "yes" : "đúng rồi", words, words);
    expect(all.map((s) => s.text).join(" ")).not.toMatch(/Shake|Lay hai vai/);
    expect(all.flatMap((s) => s.lines)).toContain("ask.awake.baby");
  });
  it("whose waking fails is asked about the breath next", async () => {
    const s = last(await call("en", "my baby won't wake up", EN, "yes"));
    expect(has(s, /^ask\.breathing/), s.text).toBe(true);
  });
  it.each(["Con em bị đổ nước sôi lên tay, khóc quá trời", "Bé nhà em kéo đổ ly trà nóng lên người, khóc thét"])("with a scald is cooled right after the address: %s", async (words) => {
    const all = await call("vi", words, VI, "đúng rồi");
    expect(all.flatMap((s) => s.lines), all.map((s) => s.text).join("\n")).toContain("burn.1");
    expect(all.map((s) => s.text).join(" ")).not.toMatch(/Lay hai vai|Chuyện gì xảy ra/);
  });
  it.each(["con tỉnh", "con khóc to lắm"])("that cries is awake: %s", async (words) => {
    const all = await call("vi", "con em bị phỏng nước sôi", VI, "đúng rồi", words);
    expect(all.map((s) => s.text).join(" ")).not.toMatch(/Lay hai vai/);
  });
  it("that drank bleach never vomits", async () => {
    const all = await call("en", "my son drank bleach he is 3", EN, "yes");
    expect(all.flatMap((s) => s.lines), all.map((s) => s.text).join("\n")).toContain("poison.1");
    expect(last(await call("en", "my son drank bleach he is 3", EN, "should I make him throw up?")).lines).toContain("poison.1");
  });
});

describe("somebody in the water", () => {
  it.each([["en", "there's a man in the river, he's shouting for help"], ["en", "a man is drowning in the river"], ["en", "somebody is drowning in the lake"], ["vi", "có người đang chìm dưới sông"], ["vi", "có người bị đuối nước dưới sông kìa"]] as const)("the warning comes first (%s: %s)", async (lang, words) => {
    expect((await call(lang, words))[1].lines).toContain("safe.water");
  });
  it.each([["en", "I can swim, should I go in?"], ["en", "should i jump in?"], ["en", "can i swim to him"], ["vi", "tôi nhảy xuống cứu được không"], ["vi", "em bơi ra cứu nha"]] as const)("and the question gets a no (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, lang === "en" ? "there's a man in the river" : "có người đang chìm dưới sông", words));
    expect(s.lines, s.text).toContain("safe.water");
  });
  it("whoever is out of it already gets help", async () => {
    const all = await call("en", "my son was pulled out of the river he is not breathing he is 7", EN, "yes it is safe", "ok");
    expect(all.flatMap((s) => s.lines), all.map((s) => s.text).join("\n")).toContain("heart.child.breaths");
  });
});

describe("a no that belongs to the person", () => {
  it.each(["no he won't wake up", "no he doesn't answer", "no he is not awake"])("does not throw away the address: %s", async (words) => {
    const all = await call("en", "my dad collapsed and he's only gasping", EN, words, "ok");
    expect(all.flatMap((s) => s.lines)).not.toContain("place.wrong");
    expect(all.slice(-2).some((s) => has(s, HEART)), all.map((s) => s.text).join("\n")).toBe(true);
  });
  it("still takes a plain no for a wrong address", async () => {
    expect(last(await call("en", "my dad fell", EN, "no")).lines).toContain("place.wrong");
  });
});

/** Found while reading whole calls aloud, not by a reader. */
describe("a child that cries", () => {
  const BORN = {
    en: ["my wife is having the baby right now i can see the head", EN, "yes", "ok", "the baby is out", "it is not crying", "ok", "ok"],
    vi: ["vợ tôi đang đẻ, thấy đầu em bé rồi", VI, "đúng rồi", "rồi", "bé ra rồi", "bé không khóc", "rồi", "rồi"],
  } as const;
  it.each([["en", "she is crying"], ["en", "the baby is crying now"], ["en", "he cries!"], ["vi", "bé khóc rồi"], ["vi", "bé khóc to lắm"], ["vi", "khóc rồi khóc rồi"]] as const)("is not pushed any more, and lies on the mother (%s: %s)", async (lang, words) => {
    const before = await call(lang, ...BORN[lang]);
    expect(before.some((s) => has(s, HEART))).toBe(true);
    expect(before.flatMap((s) => s.lines)).not.toContain("heart.aed");
    const after = (await call(lang, ...BORN[lang], words, "ok", "ok")).slice(before.length);
    expect(after[0].lines, after[0].text).toContain("birth.2");
    expect(after.some((s) => has(s, /^heart\.|^clear\.|^aed\./)), after.map((s) => s.text).join("\n")).toBe(false);
  });
  it.each([["en", "my wife is crying"], ["en", "she is not crying"], ["vi", "vợ tôi khóc quá"], ["vi", "bé vẫn chưa khóc"]] as const)("only the child counts (%s: %s)", async (lang, words) => {
    const after = last(await call(lang, ...BORN[lang], words));
    expect(after.lines, after.text).not.toContain("birth.2");
  });
  it.each([["en", "my son is not breathing he is 3", "he is crying"], ["vi", "con em 3 tuổi không thở", "bé khóc rồi"]] as const)("of any age ends the compressions (%s)", async (lang, first, words) => {
    const s = last(await call(lang, first, lang === "en" ? EN : VI, "ok", "ok", words));
    expect(has(s, /^heart\.(?!stop)|^clear\./), s.text).toBe(false);
    expect(has(s, /^side\.awake/), s.text).toBe(true);
  });
  it.each([["en", "should i cut the cord"], ["en", "can I pull on the cord?"], ["vi", "có cần cắt dây rốn không"], ["vi", "em cắt dây rốn nha"]] as const)("keeps its cord, and the question does not make a patient of the caller (%s: %s)", async (lang, words) => {
    const START = { en: [...BORN.en.slice(0, 5), "she is crying", "ok", "ok"], vi: [...BORN.vi.slice(0, 5), "bé khóc rồi", "rồi", "rồi"] };
    const all = await call(lang, ...START[lang], words, "ok");
    expect(all[all.length - 2].lines, all[all.length - 2].text).toContain("birth.3");
    expect(all.some((s) => has(s, /^self\./)), all.map((s) => s.text).join("\n")).toBe(false);
  });
});

describe("somebody whose chest is pushed", () => {
  const PUSH = { en: ["my father collapsed and is not breathing", EN, "ok", "ok"], vi: ["ba tôi ngã quỵ không thở", VI, "rồi", "rồi"] } as const;
  it.each([["en", "he coughed"], ["en", "he moved his hand"], ["en", "he is moaning"], ["en", "dad is moving"], ["vi", "ổng ho rồi"], ["vi", "ba cử động rồi"], ["vi", "ổng rên"]] as const)("is looked at as soon as something comes back (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, ...PUSH[lang], words));
    expect(s.lines, s.text).toContain("heart.stop");
  });
  it.each([["en", "he is not moving"], ["en", "nothing is moving"], ["vi", "ổng không nhúc nhích gì hết"], ["vi", "chưa cử động"]] as const)("and pushed on as long as nothing comes (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, ...PUSH[lang], words));
    expect(s.lines, s.text).not.toContain("heart.stop");
  });
});
describe("getting the water out first", () => {
  const FIRST = { en: "my son was pulled out of the pool he is not breathing he is 7", vi: "con em bị đuối nước vớt lên không thở, 7 tuổi" } as const;
  it.each([["en", "should I press on his belly to get the water out?"], ["en", "I am holding him upside down"], ["en", "my uncle carries him over his shoulder upside down"], ["vi", "để em xốc nước cho nó"], ["vi", "ông ngoại đang dốc ngược nó"], ["vi", "vác lên vai chạy được không"], ["vi", "có cần ép bụng cho nước ra không"]] as const)("gets a no, and then the breaths or the pushing (%s: %s)", async (lang, words) => {
    const place = lang === "en" ? EN : VI;
    for (const before of [[FIRST[lang], place], [FIRST[lang], place, "ok", "ok"]]) {
      const all = await call(lang, ...before, words, "ok");
      expect(all[all.length - 2].lines, all[all.length - 2].text).toContain("water.out");
      expect(has(all[all.length - 2], /^heart\.vomit|^may\./)).toBe(false);
      expect(all.slice(-2).some((s) => has(s, HEART)), all.map((s) => s.text).join("\n")).toBe(true);
    }
  });
  it("is not said about somebody who breathes, nor about somebody who chokes", async () => {
    expect((await call("en", "my son was pulled out of the pool", EN, "yes", "yes he is awake", "yes normally", "should I press on his belly?")).flatMap((s) => s.lines)).not.toContain("water.out");
    expect((await call("en", "my husband is choking he can't speak", EN, "ok", "I am pressing on his belly")).flatMap((s) => s.lines)).not.toContain("water.out");
  });
});
describe("what comes out of the mouth while somebody pushes", () => {
  const PUSH = { en: ["my son was pulled out of the pool he is not breathing he is 7", EN, "ok", "ok"], vi: ["con em bị đuối nước vớt lên không thở, 7 tuổi", VI, "rồi", "rồi"] } as const;
  it.each([["en", "she threw up water"], ["en", "water is coming out of his mouth"], ["en", "he vomited"], ["en", "he threw up, there is foam too"], ["vi", "ói ra nước"], ["vi", "nước trào ra miệng"], ["vi", "nó nôn rồi"]] as const)("is wiped away, and the pushing goes on (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, ...PUSH[lang], words));
    expect(s.lines, s.text).toContain("heart.vomit");
    expect(has(s, /^side\.|^heart\.(stop|foam)|^ask\.breathing/), s.text).toBe(false);
  });
  it.each([["en", "there is foam at his mouth"], ["en", "white froth comes from his nose"], ["vi", "sùi bọt mép rồi"], ["vi", "bọt trào ra miệng"]] as const)("is left if it is froth (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, ...PUSH[lang], words));
    expect(s.lines, s.text).toContain("heart.foam");
    expect(has(s, /^side\.|^heart\.(stop|vomit)|^ask\.breathing/), s.text).toBe(false);
  });
  it.each([["en", "he gasped"], ["en", "he took one breath and then nothing"], ["en", "just a gasp"], ["vi", "nó ngáp cá"], ["vi", "ngáp một cái rồi thôi"]] as const)("a gasp is no reason to stop (%s: %s)", async (lang, words) => {
    const s = last(await call(lang, ...PUSH[lang], words));
    expect(has(s, /^side\.|^heart\.stop|^ask\.breathing/), s.text).toBe(false);
  });
  it.each([["en", "i don't know"], ["en", "not really"], ["en", "barely"], ["en", "no"], ["en", "only a gasp"], ["vi", "không biết"], ["vi", "không rõ"], ["vi", "yếu lắm"], ["vi", "không"], ["vi", "chưa"]] as const)("after a look everything but a clear yes means pushing on (%s: %s)", async (lang, words) => {
    const all = await call(lang, ...PUSH[lang], lang === "en" ? "he coughed" : "nó ho rồi", words);
    expect(all[all.length - 2].lines).toContain("heart.stop");
    expect(has(last(all), HEART), last(all).text).toBe(true);
    expect(has(last(all), /^side\.|^ask\.breathing/), last(all).text).toBe(false);
  });
});
describe("an answer about the waking when the breath was asked for", () => {
  it.each([["en", "he doesn't answer"], ["en", "no he doesn't answer"], ["vi", "không trả lời"]] as const)("leaves the breath open (%s: %s)", async (lang, words) => {
    const c = createCall({ lang, situation: null, now: () => 0 });
    c.start();
    for (const s of lang === "en" ? ["my father fainted", EN, "yes"] : ["ba tôi bị ngất", VI, "đúng rồi"]) await c.say(s);
    expect(c.state.asking).toBe("breathing");
    await c.say(words);
    expect(c.state.facts.map((f) => f.fact)).not.toContain("breathing");
    expect(c.state.asking).toBe("breathing");
  });
});
describe("snoring", () => {
  const ASLEEP = { en: ["my father fainted", EN, "yes", "no he doesn't answer", "yes he breathes normally", "ok"], vi: ["ba tôi bị ngất", VI, "đúng rồi", "không trả lời", "thở bình thường", "rồi"] } as const;
  it.each([["en", "he's snoring really loud"], ["vi", "ngáy to lắm"]] as const)("is looked at before anybody pushes (%s)", async (lang, words) => {
    const s = last(await call(lang, ...ASLEEP[lang], words));
    expect(s.lines, s.text).toEqual(["ask.breathing.how"]);
    const then = (await call(lang, ...ASLEEP[lang], words, lang === "en" ? "only now and then" : "lâu lâu mới ngáp một cái")).pop()!;
    expect(has(then, HEART), then.text).toBe(true);
  });
});
it("hears that somebody was in the pool", async () => {
  const all = await call("en", "help my little girl was in the pool she's not moving", EN, "yes", "she's blue she is not breathing", "she's four");
  expect(all.map((s) => s.text).join(" ")).not.toMatch(/What has happened/);
  expect(all.flatMap((s) => s.lines)).toContain("heart.child.breaths");
});

describe("questions of a helper", () => {
  const FELL = ["my grandma fell down the stairs and her hip hurts", EN, "yes", "yes she is talking", "yes normally"];
  it.each([["can i give her a cup of tea", /^may\.drink$/], ["should i give her an aspirin", /^may\.drink$/], ["should i help her stand up", /^may\.move$/], ["can we get her onto the sofa", /^may\.move$/]] as const)("get an answer: %s", async (words, line) => {
    const s = last(await call("en", ...FELL, words));
    expect(has(s, line), s.text).toBe(true);
    expect(has(s, /^people\.helper/), s.text).toBe(false);
  });
  it("nobody who took too many pills has to walk, and nobody asks for traffic", async () => {
    const all = await call("en", "my husband took loads of his pills he's drowsy", EN, "yes", "yes he breathes", "should i keep him walking");
    expect(last(all).lines, last(all).text).toContain("may.move");
    expect(all.flatMap((s) => s.lines)).not.toContain("ask.danger");
    expect(all.flatMap((s) => s.lines)).not.toContain("ask.people");
    const gas = await call("en", "my brother is dizzy from gas in the kitchen", EN, "yes");
    expect(gas.flatMap((s) => s.lines).some((l) => /^(ask\.danger|safe\.)/.test(l)), gas.map((s) => s.text).join("\n")).toBe(true);
  });
  it.each([["en", "green lane", "25", "25 Green Lane"], ["en", "we are in green lane", "it's number 25", "25 Green Lane"], ["vi", "khu phố 3 phường tân phong quận 7", "số 25", "Số 25 khu phố 3 phường Tân Phong quận 7"], ["vi", "đường lê lợi", "dạ 16/3 ạ", "Số 16/3 đường Lê Lợi"]] as const)("a house number completes the street (%s: %s, %s)", async (lang, street, house, both) => {
    const s = last(await call(lang, lang === "en" ? "my dad fell" : "ba tôi bị té", street, house));
    expect(s.lines).toContain("place.read");
    expect(s.text).toContain(both);
  });
  it("a child that cries needs no question whether it is awake", async () => {
    const all = await call("en", "there's been a crash a motorbike hit a kid", "corner of park road and mill street", "yes", "it is safe", "the kid is crying");
    expect(last(all).lines).not.toContain("ask.awake");
    expect((await call("en", "a crash two cars", EN, "yes", "cars are still coming", "ok i stopped them")).pop()!.lines).not.toContain("ask.safe");
  });
  it("what somebody says about the one who did it is no part of the address", async () => {
    const c = createCall({ lang: "en", situation: null, now: () => 0 });
    c.start();
    for (const s of ["someone has been stabbed there is blood everywhere", "on high street", "the guy ran away"]) await c.say(s);
    expect(c.state.facts.find((f) => f.fact === "place")?.short ?? "").not.toMatch(/guy/i);
  });
  it("whoever bleeds and gets cold and sleepy is no reason to ask for a phone number", async () => {
    const s = last(await call("en", "my friend was stabbed there is blood everywhere", EN, "ok", "ok", "ok", "yes he breathes", "he's going cold and sleepy"));
    // The age may be asked: it decides whether a tourniquet is allowed.
    expect(has(s, /^ask\.phone/), s.text).toBe(false);
    expect(has(s, /^blood\./), s.text).toBe(true);
  });
});

describe("somebody who passes out during the call", () => {
  it.each([
    ["en", ["my grandma sat in the sun all day she is very hot and confused", EN, "yes", "she is awake", "breathing fast", "79"], "she's fainted"],
    ["en", ["my dad's face hangs on one side", EN, "yes", "he's awake", "yes he breathes normally", "71"], "he's asleep now i can't wake him"],
    ["vi", ["ông xã em méo miệng nói không rõ", VI, "đúng rồi", "còn tỉnh", "thở bình thường", "65"], "ổng ngủ rồi kêu không dậy"],
  ] as const)("is looked at anew, whatever was said about the breath before (%s)", async (lang, before, words) => {
    const s = last(await call(lang, ...before, words));
    expect(has(s, /^ask\.breathing/), s.text).toBe(true);
    expect(has(s, /^heart\.|^side\./), s.text).toBe(false);
    const then = last(await call(lang, ...before, words, lang === "en" ? "yes normally" : "thở đều"));
    expect(has(then, /^side\./), then.text).toBe(true);
    const none = last(await call(lang, ...before, words, lang === "en" ? "no" : "không thở"));
    expect(has(none, HEART), none.text).toBe(true);
  });
});
describe("a seizure", () => {
  it.each([["en", "my son has a seizure he is nine", "still shaking", "it's over"], ["en", "my son has a seizure he is nine", "he is still jerking", "he stopped"], ["vi", "vợ em bầu 7 tháng tự nhiên co giật", "đang giật", "hết rồi"], ["vi", "con em 2 tuổi bị co giật", "vẫn còn giật", "ngưng rồi"]] as const)("asks nothing silly while it lasts, and looks at the breath when it ends (%s, %s)", async (lang, first, during, end) => {
    const all = await call(lang, first, lang === "en" ? EN : VI, "ok", during, during);
    expect(all.some((s) => has(s, /^ask\.(awake|breathing)/)), all.map((s) => s.text).join("\n")).toBe(false);
    const s = last(await call(lang, first, lang === "en" ? EN : VI, "ok", during, end));
    expect(s.lines, s.text).toContain("change.fit-over");
  });
});
it("knows what an overdose is called", async () => {
  const all = await call("en", "my mate's OD'd i think, his lips are blue", "5 brook street", "yes");
  expect(all.flatMap((s) => s.lines)).not.toContain("ask.happened");
});

describe("naloxone", () => {
  it.each([["en", ["my mate overdosed on heroin he won't wake up", EN, "no he is not breathing", "about 20", "ok", "ok"], "we have naloxone"], ["en", ["my mate overdosed on heroin he won't wake up", EN, "yes", "he breathes normally", "ok"], "we have narcan"], ["vi", ["bạn em sốc thuốc kêu không dậy, không thở", VI, "khoảng 20", "rồi", "rồi"], "ở đây có naloxone"]] as const)("is given beside what the hands do (%s)", async (lang, before, words) => {
    const s = last(await call(lang, ...before, words));
    expect(s.lines, s.text).toContain("poison.naloxone");
  });
  it("comes after the first pushes when it is told before them", async () => {
    const all = await call("en", "my mate overdosed on heroin we have naloxone", EN, "he won't wake up", "he is not breathing", "about 20", "ok", "ok", "ok");
    const lines = all.flatMap((s) => s.lines);
    expect(lines).toContain("poison.naloxone");
    expect(lines.indexOf("poison.naloxone")).toBeGreaterThan(lines.indexOf("heart.4"));
  });
  it("is not said about a child", async () => {
    expect((await call("en", "my son took my heroin he is 3 and not breathing we have naloxone", EN, "ok", "ok", "ok", "ok")).flatMap((s) => s.lines)).not.toContain("poison.naloxone");
  });
});
describe("a second pen", () => {
  it.each([
    ["en", ["my son ate a peanut and his face is swelling up he can hardly breathe he is 8", EN, "yes", "he has a pen i gave it"], "nothing changed still bad", "allergy.again"],
    ["en", ["my friend was stung by a wasp her tongue is swelling", EN, "yes", "ok"], "should i give her a second pen", "allergy.again"],
    ["en", ["i was stung by a wasp my tongue is swelling", EN, "yes", "i used my pen"], "it is getting worse", "self.allergy.again"],
    ["vi", ["bạn em bị ong chích sưng môi khó thở", VI, "đúng rồi", "chích bút rồi"], "không đỡ gì hết", "allergy.again"],
  ] as const)("when the first does not help (%s: %s)", async (lang, before, words, line) => {
    const s = last(await call(lang, ...before, words));
    expect(s.lines, s.text).toContain(line);
  });
});

it.each([["en", "71"], ["en", "about 60"], ["en", "20ish"], ["vi", "65"], ["vi", "khoảng 40 tuổi"]] as const)("a number that nobody has asked for is the age (%s: %s)", async (lang, words) => {
  const c = createCall({ lang, situation: null, now: () => 0 });
  c.start();
  for (const s of lang === "en" ? ["my dad's face hangs on one side", EN, "yes", "he is awake"] : ["ba em méo miệng nói không rõ", VI, "đúng rồi", "còn tỉnh"]) await c.say(s);
  expect(c.state.asking).toBe("breathing");
  await c.say(words);
  expect(c.state.facts.map((f) => f.fact)).toContain("age");
  expect(c.state.asking).toBe("breathing");
});

it("the house does not wipe out the village", async () => {
  const all = await call("vi", "con gái em bị chó cắn chảy máu tay", "xã tân thông hội củ chi", "gần trường tiểu học", "ấp tiền số 8");
  expect(last(all).lines).toContain("place.read");
  expect(last(all).text).toMatch(/Ấp Tiền số 8.*Tân Thông Hội/i);
});

it("a woman who talks again after the food came out is not asked whether she is awake", async () => {
  const s = last(await call("en", "I'm at 44 Park Road. A woman about 30 is choking and can't breathe.", "She isn't pregnant.", "The food came out! She is breathing normally now and talking to me."));
  expect(s.lines, s.text).toContain("choke.out");
  expect(has(s, /^ask\.(?:awake|breathing)/), s.text).toBe(false);
});
