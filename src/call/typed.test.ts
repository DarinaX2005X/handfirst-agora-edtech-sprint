import { describe, expect, it, vi } from "vitest";
import { besideOf, leadsTo } from "./address";
import type { Topic } from "./answers";
import { createCall, type Call, type CallEvent } from "./call";
import { SITUATIONS, type Situation } from "./situations";
import type { Lang } from "./types";

/**
 * Whole calls in typed words, as somebody writes them who does not think about a computer: without marks,
 * without signs, half sentences. By the topic of the question; `news` is what has just happened.
 */
vi.setConfig({ testTimeout: 60000 });
type Typed = Partial<Record<Topic, string>> & { news?: string[]; after?: Partial<Record<Topic, string>> };
const TYPED: Record<Lang, Record<string, Typed>> = {
  en: {
    any: { confirm: "yes thats it", phone: "just call me back on this one", doing: "ok im on it", wait: "ok i stay here", people: "just one", danger: "no nothing its safe", bleeding: "no blood", illness: "not that i know", now: "no still the same", aed: "no idea, i dont see one", since: "just now", happened: "i told you" },
    father: { street: "84 Ly Chinh Thang street, my dad just collapsed in the kitchen", awake: "no he doesnt react at all", breathing: "he only gasps every ten seconds", age: "hes 62", news: ["my neighbour just came in, he can help"] },
    street: { street: "I'm at 88 Nguyen Trai street, a man grabbed his chest and fell", awake: "i shook him, nothing", breathing: "his chest isnt moving", age: "about 50 i guess", news: ["a guy just brought a defibrillator"] },
    restaurant: { street: "Hu Tieu Co Ba on Le Van Sy street, a woman is choking she cant breathe", pregnant: "no shes slim i can reach around", cough: "no nothing comes out", awake: "no she doesnt answer any more", breathing: "no", age: "around 30", news: ["she just went down on the floor, shes not reacting"] },
    crash: { street: "crossing of Dien Bien Phu and Nguyen Binh Khiem, two motorbikes crashed", happened: "two motorbikes crashed into each other", danger: "yes cars are driving right past us", safe: "yes they all stopped now", people: "two", awake: "yes hes talking to me", breathing: "yes normal", bleeding: "yes a lot, from his thigh", age: "maybe 25", news: ["the blood is coming through the shirt and hes getting really pale"] },
    grandmother: { street: "25 alley 118 Tran Quang Khai street, my grandma talks funny and her mouth hangs down", awake: "yes shes awake", breathing: "yes she breathes fine", age: "78", face: "the left side hangs and the left arm drops", since: "half an hour ago", news: [] },
    boy: { street: "Hoa Binh primary school, class 4A, a boy is having a seizure", awake: "no he doesnt hear me", breathing: "yes now hes breathing evenly", age: "hes nine", doing: "ok we moved the chairs away", news: ["the shaking stopped"] },
    colleague: { street: "27 Cong Hoa street, my colleague has bad chest pain", awake: "yes shes talking", breathing: "fast, shes out of breath", age: "54", news: ["she just slumped over, she doesnt answer me any more"], after: { awake: "no", breathing: "no her chest isnt moving" } },
  },
  vi: {
    any: { confirm: "dạ đúng", phone: "số này luôn", doing: "dạ em đang làm", wait: "dạ em chờ", people: "một người thôi", danger: "không có gì hết", bleeding: "không chảy máu", illness: "em không biết", now: "vẫn vậy", aed: "ở đây không thấy", since: "mới nãy", happened: "em nói rồi mà" },
    father: { street: "84 lý chính thắng, ba em ngã quỵ trong bếp", awake: "kêu không trả lời", breathing: "lâu lâu mới hớp một hơi", age: "62 tuổi", news: ["có anh hàng xóm qua phụ rồi"] },
    street: { street: "88 nguyễn trãi, có anh ôm ngực té xuống", awake: "lay không thấy gì hết", breathing: "ngực không nhúc nhích", age: "chừng 50", news: ["có người đem máy sốc tim tới rồi"] },
    restaurant: { street: "quán hủ tiếu cô ba đường lê văn sỹ, có chị bị mắc nghẹn không thở được", pregnant: "không, chị ấy ốm lắm", cough: "không ra tiếng", awake: "không trả lời nữa", breathing: "không thở", age: "khoảng 30", news: ["chị ấy té xuống sàn rồi, gọi không trả lời"] },
    crash: { street: "ngã tư điện biên phủ nguyễn bỉnh khiêm, hai xe máy tông nhau", happened: "hai xe máy tông nhau", danger: "có, xe chạy sát bên", safe: "dạ xe dừng hết rồi", people: "hai người", awake: "còn, ảnh nói chuyện được", breathing: "thở bình thường", bleeding: "nhiều lắm, ở đùi", age: "tầm 25", news: ["máu thấm qua áo rồi, mặt ảnh tái mét"] },
    grandmother: { street: "hẻm 118 số nhà 25 trần quang khải, bà ngoại em méo miệng nói không rõ", awake: "bà còn tỉnh", breathing: "thở đều", age: "78 tuổi", face: "miệng méo bên trái, tay trái giơ không lên", since: "nửa tiếng trước", news: [] },
    boy: { street: "trường tiểu học hoà bình lớp 4a, có em bị co giật", awake: "gọi không nghe", breathing: "thở đều rồi", age: "9 tuổi", doing: "dạ em dẹp ghế rồi", news: ["hết giật rồi"] },
    colleague: { street: "27 cộng hoà, chị đồng nghiệp đau ngực dữ lắm", awake: "còn nói chuyện", breathing: "thở gấp", age: "54 tuổi", news: ["chị ấy gục xuống rồi, gọi không trả lời"], after: { awake: "không", breathing: "không thấy ngực nhúc nhích" } },
  },
};
const ALL: readonly Situation[] = SITUATIONS;
const lines = (call: Call) => call.state.now!.parts.flatMap((p) => ("id" in p ? [p.id as string] : []));

async function write(id: string, lang: Lang) {
  let r = 829327351;
  const call = createCall({ lang, situation: id, now: () => 0, random: () => (r = (r * 16807) % 2147483647) / 2147483647 });
  const words: Typed = { ...TYPED[lang].any, ...TYPED[lang][id] };
  const log: string[] = [];
  const asked = new Map<string, number>();
  call.onEvent((e) => e.type === "dispatcher" && log.push(`  D ${e.utterance.text}`));
  call.start();
  let changed = false;
  for (let i = 0; i < 40 && !call.state.mayHangUp; i++) {
    const topic = call.state.asks!;
    const news = call.state.choices.find((c) => c.news);
    const crew = news && /crew is here|xe cấp cứu tới/.test(news.text);
    const text = crew ? (lang === "en" ? "the ambulance is here" : "xe cấp cứu tới rồi") : news ? words.news![0] : ((changed && words.after?.[topic]) || words[topic] || words.street!);
    log.push(`  L ${text}`);
    const question = lines(call).at(-1)!;
    if (!news) asked.set(question, (asked.get(question) ?? 0) + 1);
    await call.say(text, "typed");
    if (news) {
      changed ||= !crew;
      expect(call.state.choices.some((c) => c.news && c.text === news.text), `not understood as news: ${text}\n${log.slice(-6).join("\n")}`).toBe(false);
    }
  }
  call.hangUp();
  return { call, log, asked, review: call.state.review! };
}

describe.each(["en", "vi"] as const)("a call in typed words (%s)", (lang) => {
  it.each(ALL.map((s) => s.id))("%s: he hears the address, the state and the news", async (id) => {
    const { call, log, asked, review } = await write(id, lang);
    const all = log.join("\n");
    expect(call.state.mayHangUp, all).toBe(true);
    expect(review.place?.right, all).toBe(true);
    expect(review.cost, all).toBeNull();
    expect(review.facts.filter((f) => f.right === false), all).toEqual([]);
    expect(review.changes.every((c) => c.told), all).toBe(true);
    // He asks nothing three times, and never speaks to the caller as if he was the ill one.
    for (const [line, n] of asked) if (/^(?:ask|place|clear|hello)/.test(line)) expect(n, `${line}\n${all}`).toBeLessThan(3);
    expect(all).not.toMatch(/How old are you|Bạn bao nhiêu tuổi/);
  });
});

describe("somebody runs for the defibrillator", () => {
  const until = (call: Call, topic: Topic) => {
    for (let i = 0; i < 25 && call.state.asks !== topic && !call.state.choices.some((c) => c.news); i++) {
      const { offered } = call as unknown as { offered: { worth: string; text: { en: string } }[] };
      const at = (re: RegExp) => offered.findIndex((c) => c.worth === "good" && re.test(c.text.en));
      void call.choose(call.state.choices[[at(/doing it/), at(/^(?!I do not know|I look)/), 0].find((k) => k >= 0)!].id);
    }
  };
  const begin = (lang: Lang) => {
    let r = 77777;
    const events: CallEvent[] = [];
    const call = createCall({ lang, situation: { ...ALL.find((s) => s.id === "father")!, changes: [] }, now: () => 0, random: () => (r = (r * 16807) % 2147483647) / 2147483647 });
    call.onEvent((e) => events.push(e));
    call.start();
    return { call, events, said: () => call.state.log.flatMap((e) => (e.by === "dispatcher" ? e.utterance.parts.flatMap((p) => ("id" in p ? [p.id as string] : [])) : [])) };
  };
  it("he does not ask for one that is on its way already", () => {
    const { call, events, said } = begin("en");
    call.fetching();
    call.fetching();
    until(call, "phone");
    expect(said()).toContain("heart.on");
    expect(said()).not.toContain("heart.aed");
    expect(events.some((e) => e.type === "act")).toBe(false);
    call.change({ id: "machine", after: 0, see: { en: "It comes.", vi: "Máy tới." }, truth: {}, tells: ["aed-here"], news: { text: { en: "Wait, here it is!", vi: "Khoan, máy tới nè!" }, means: { acts: ["aed-here"] } } });
    void call.choose(call.state.choices[0].id);
    expect(lines(call)).toContain("aed.on");
  });
  it("his open question is answered by it", () => {
    const { call, events } = begin("en");
    until(call, "aed");
    expect(call.state.asks).toBe("aed");
    call.fetching();
    expect(call.state.asks).not.toBe("aed");
    expect(lines(call)).not.toContain("heart.aed");
    expect(events.some((e) => e.type === "act")).toBe(false);
  });
  it.each([["en", null], ["en", "i have sent somebody for the defibrillator"], ["en", "my neighbour is running to get the machine"], ["vi", null], ["vi", "có người chạy đi lấy máy rồi"], ["vi", "em nhờ bảo vệ đi kiếm máy sốc tim"]] as const)("the scene hears it when the caller tells it (%s: %s)", async (lang, words) => {
    const { call, events } = begin(lang);
    until(call, "aed");
    if (words) await call.say(words);
    else await call.choose(call.state.choices.find((c) => /look for one|đi kiếm/.test(c.text))!.id);
    expect(events.filter((e) => e.type === "act")).toEqual([{ type: "act", act: "aed-coming" }]);
    expect(call.state.asks).not.toBe("aed");
  });
});

it("asks after some rounds of blows how it goes, and hears it then", () => {
  let r = 4242;
  const s = ALL.find((x) => x.id === "restaurant")!;
  const call = createCall({ lang: "en", situation: s, now: () => 0, random: () => (r = (r * 16807) % 2147483647) / 2147483647 });
  call.start();
  const seen: string[] = [];
  for (let i = 0; i < 40 && call.state.asks !== "now"; i++) {
    const { offered } = call as unknown as { offered: { worth: string; text: { en: string }; means?: object }[] };
    const four = offered.map((c, k) => ({ c, k })).filter(({ k }) => !call.state.choices[k].news);
    const pick = four.find(({ c }) => /doing it/.test(c.text.en)) ?? four.find(({ c }) => c.worth === "good" && !/^I do not know|^I look/.test(c.text.en)) ?? four[0];
    seen.push(`${call.state.asks}: ${pick.c.text.en}`);
    void call.choose(call.state.choices[pick.k].id);
  }
  expect(call.state.asks, seen.join("\n")).toBe("now");
  expect(seen.length).toBeLessThan(20);
  // She has fallen down, and nobody has said it: "nothing has changed" is not true.
  const { offered } = call as unknown as { offered: { worth: string; text: { en: string } }[] };
  expect(offered.find((c) => c.text.en.startsWith("Nothing has changed"))!.worth).toBe("bad");
  expect(offered.find((c) => /worse than before/.test(c.text.en))!.worth).toBe("good");
});

/** Somebody in a panic says the same sentence again and again. The call goes on nevertheless, and to the right place. */
describe.each([
  ["vi", "có thở rồi", "side"], ["vi", "thở lại rồi", "side"], ["vi", "thở đều rồi", "side"], ["vi", "chưa thở đều lại", "heart"], ["vi", "thở khác rồi", "heart"], ["vi", "không thở", "heart"],
  ["en", "he breathes now", "side"], ["en", "yes he is breathing", "side"], ["en", "his breathing changed", "heart"], ["en", "i dont know", "heart"], ["en", "he is not breathing", "heart"],
] as const)("the same words eight times (%s: %s)", (lang, again, plan) => {
  it.each(["father", "boy", "crash", "colleague"])("%s", async (id) => {
    const s = ALL.find((x) => x.id === id)!;
    const call = createCall({ lang, situation: { ...s, changes: [] }, now: () => 0, random: () => 0.3 });
    call.start();
    const door = s.address!.number ?? s.address!.near!;
    const began: string[] = [];
    const times = new Map<string, number>();
    const told = lang === "vi" ? "em nói rồi mà" : "i told you";
    for (const text of [`${door[lang]} ${s.address!.street[lang]}`, lang === "vi" ? "đúng" : "yes", told, told, told, lang === "vi" ? "gọi không nghe" : "he doesnt answer", ...Array<string>(8).fill(again)]) {
      await call.say(text, "typed");
      for (const line of lines(call)) {
        times.set(line, (times.get(line) ?? 0) + 1);
        const p = /^(heart|side|clear\.unsure)/.exec(line)?.[1].replace("clear.unsure", "heart");
        if (p && began.at(-1) !== p) began.push(p);
      }
    }
    const all = call.state.log.map((e) => (e.by === "dispatcher" ? `D ${e.utterance.text}` : `  L ${e.text}`)).join("\n");
    expect(began, all).toEqual([plan]);
    expect(times.get("ask.breathing.how") ?? 0, all).toBeLessThan(3);
  });
});

describe("the shaking has stopped, and nobody has said it", () => {
  const boy = (lang: Lang) => {
    let r = 5150;
    const call = createCall({ lang, situation: "boy", now: () => 0, random: () => (r = (r * 16807) % 2147483647) / 2147483647 });
    const inside = call as unknown as { offered: { worth: string; text: { en: string } }[] };
    call.start();
    for (let i = 0; i < 25 && call.state.asks !== "now"; i++) {
      const four = inside.offered.map((c, k) => ({ c, k })).filter(({ k }) => !call.state.choices[k].news);
      const pick = four.find(({ c }) => /doing it/.test(c.text.en)) ?? four.find(({ c }) => c.worth === "good" && !/^I do not know|^I look/.test(c.text.en)) ?? four[0];
      void call.choose(call.state.choices[pick.k].id);
    }
    expect(call.state.asks).toBe("now");
    return { call, press: (re: RegExp) => void call.choose(call.state.choices[inside.offered.findIndex((c) => re.test(c.text.en))].id), worth: (re: RegExp) => inside.offered.find((c) => re.test(c.text.en))!.worth };
  };
  it.each(["en", "vi"] as const)("he is better, and that tells it (%s)", (lang) => {
    const { call, press, worth } = boy(lang);
    expect(worth(/^Nothing has changed/)).toBe("bad");
    expect(worth(/better than before/)).toBe("good");
    press(/better than before/);
    expect(lines(call)).toContain("change.fit-over");
    expect(call.state.choices.some((c) => c.news && /shaking|hết giật/.test(c.text))).toBe(false);
  });
  it("whoever does not react is looked at, also when he may still shake", () => {
    const { call, press } = boy("en");
    press(/worse than before/);
    expect(lines(call)).toContain("change.worse");
    press(/does not react/);
    expect(call.state.asks).toBe("breathing");
  });
});

/** Nobody sees a number, so the caller tells what stands there. The street he has told before stays. */
describe("what stands beside the caller", () => {
  it.each([
    ["en", "in front of the motorbike repair shop", "in front of the motorbike repair shop"],
    ["en", "It is in front of the Bakery, hurry", "in front of the Bakery"],
    ["en", "next to the pharmacy and he is not breathing", "next to the pharmacy"],
    ["en", "i am beside him", null],
    ["en", "he lies next to the table", null],
    ["vi", "kế bên tiệm thuốc tây, ảnh không thở", "kế bên tiệm thuốc tây"],
    ["vi", "truoc tiem sua xe", "truoc tiem sua xe"],
    ["vi", "em ở cạnh ảnh", null],
    ["vi", "trước đó ảnh kêu đau", null],
  ] as const)("%s: %s", (lang, text, beside) => expect(besideOf(text, lang)).toBe(beside));

  it.each([
    ["en", ["nguyen trai street", "in front of the motorbike repair shop"], "Nguyen Trai Street, in front of the motorbike repair shop"],
    ["en", ["nguyen trai street, in front of the motorbike repair shop"], "Nguyen Trai Street, in front of the motorbike repair shop"],
    ["en", ["Station Road", "It is in front of the bakery", "no, next to the pharmacy"], "Station Road, next to the pharmacy"],
    ["vi", ["đường nguyễn trãi", "đối diện ngân hàng"], "Đường Nguyễn Trãi, đối diện ngân hàng"],
  ] as const)("the street stays (%s: %j)", async (lang, texts, place) => {
    const call = createCall({ lang, situation: null, now: () => 0, random: () => 0.3 });
    call.start();
    for (const text of texts) await call.say(text, "typed");
    expect(call.state.now!.text).toContain(place);
    expect(call.state.asks).toBe("confirm");
  });

  const workshop = { street: { en: "Nguyễn Trãi Street", vi: "đường Nguyễn Trãi" }, number: { en: "86", vi: "86" }, near: { en: "in front of the motorbike workshop", vi: "trước tiệm sửa xe" } };
  it.each([
    ["Nguyễn Trãi Street, in front of the motorbike repair shop", true],
    ["Nguyen Trai street, next to the workshop", true],
    ["Nguyễn Trãi Street, in front of the hotel", false],
    ["Trần Hưng Đạo Street, in front of the workshop", false],
    ["Nguyễn Trãi Street", false],
  ] as const)("the crew finds it: %s", (says, found) => expect(leadsTo(workshop, says, "en")).toBe(found));
});
