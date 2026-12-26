import { describe, expect, it } from "vitest";
import { createCall, LINES, SITUATIONS, type Call, type Lang } from ".";
import { inForm } from "./lines";
import type { LineId } from "./lines";

async function talk(lang: Lang, situation: string | null, ...lines: string[]): Promise<Call> {
  let t = 0;
  const call = createCall({ lang, situation, now: () => (t += 1000) });
  call.start();
  for (const l of lines) {
    if (l === ".") call.quiet();
    else await call.say(l);
  }
  return call;
}
const ids = (call: Call): (LineId | "slot")[] => call.state.now!.parts.map((p) => ("slot" in p ? "slot" : p.id));
const all = (call: Call) => call.state.log.flatMap((e) => (e.by === "dispatcher" ? e.utterance.parts.map((p) => ("slot" in p ? "slot" : p.id)) : []));

describe("the dispatcher", () => {
  it("asks for the place first and calms who only shouts", async () => {
    const call = await talk("en", null, "come quickly please come quickly");
    expect(ids(call)).toEqual(["calm.1"]);
    expect(call.state.asking).toBe("place");
  });

  it("does not ask for what was already said", async () => {
    const call = await talk("en", null, "14 Cheetham Hill Road my wife has chest pain she is awake and she is 45", "yes");
    const said = all(call);
    for (const id of ["ask.happened", "ask.awake", "ask.age"]) expect(said).not.toContain(id);
    expect(ids(call)).toContain("ask.breathing");
  });

  it("reads the place back and corrects it", async () => {
    const call = await talk("en", null, "we are at 12 Orchard Street", "no it is 21 Orchard Street");
    expect(call.state.facts.find((f) => f.fact === "place")?.short).toBe("21 Orchard Street");
    expect(all(call).filter((x) => x === "slot")).toHaveLength(2);
  });

  it("wants the place even when somebody is dying, and then loses no time", async () => {
    const call = await talk("en", null, "my father is not breathing he does not wake up");
    expect(ids(call)).toEqual(["place.first"]);
    await call.say("16 Maple Avenue");
    expect(ids(call)).toEqual(expect.arrayContaining(["place.read", "slot", "place.sent", "heart.1", "heart.2"]));
  });

  it("takes gasps for a cardiac arrest", async () => {
    const call = await talk("en", null, "16 Maple Avenue my father collapsed", "yes", "no he does not", "he only gasps now and then");
    expect(ids(call)).toContain("clear.gasps");
    expect(call.state.helping).toBe(true);
  });

  it("asks how somebody breathes who does not wake up", async () => {
    const call = await talk("en", null, "16 Maple Avenue my father collapsed", "yes", "no", "yes he is breathing");
    expect(ids(call)).toContain("ask.breathing.how");
    await call.say("normally");
    expect(ids(call)).toContain("side.1");
  });

  it("changes everything when the breathing stops in the middle of the call", async () => {
    const call = await talk("en", "colleague", "the Hoa Lan building 27 Cộng Hoà Street my colleague has chest pain she is 54", "yes", "yes she is awake", "she breathes fast");
    expect(all(call)).toContain("chest.1");
    await call.say("she has stopped breathing she does not answer any more");
    expect(ids(call)).toEqual(expect.arrayContaining(["change.stopped", "heart.2"]));
  });

  it("asks again when two answers do not fit", async () => {
    const call = await talk("en", null, "16 Maple Avenue he collapsed he is awake", "yes", "he is not breathing");
    expect(ids(call)).toContain("clear.talks");
  });

  it("answers what the caller asks and never hangs up first", async () => {
    const call = await talk("en", "grandmother", "alley 118 number 25 Trần Quang Khải Street my grandmother's mouth hangs on one side", "yes", "how long will it take");
    expect(ids(call)[0]).toBe("why.questions");
    await call.say("bye");
    expect(ids(call)[0]).toBe("stay");
    expect(call.hangUp()).toBe("stay");
    expect(call.state.stage).toBe("talking");
    expect(call.hangUp()).toBe("ended");
    expect(call.state.review?.hungUpEarly).toBe(true);
  });

  it("repeats what was not understood", async () => {
    const call = await talk("en", null, "sorry what did you say");
    expect(ids(call)).toEqual(["again.short", "hello"]);
  });

  it("treats a caller who is ill himself as one who is awake", async () => {
    const call = await talk("en", null, "I have chest pain I am alone at 7 Strand View Kilkee", "yes");
    expect(all(call)).not.toContain("ask.awake");
    expect(all(call)).not.toContain("ask.breathing");
  });

  it("speaks Vietnamese in the same way", async () => {
    const call = await talk("vi", null, "số 45 đường Lê Văn Sỹ phường 13 ba tôi ngất xỉu rồi không thở nữa");
    expect(ids(call)).toEqual(expect.arrayContaining(["place.read", "place.sent", "heart.1", "heart.2"]));
  });

  it("goes on by itself while the hands are busy", async () => {
    const call = await talk("en", null, "16 Maple Avenue he is not breathing he does not wake up", ".", ".", ".");
    expect(all(call)).toEqual(expect.arrayContaining(["heart.3", "heart.4", "heart.count"]));
  });
});

describe("situations", () => {
  it.each(SITUATIONS.flatMap((s) => (["en", "vi"] as const).map((lang) => [s.id, lang] as const)))("%s can be finished in %s with the good choices alone", async (id, lang) => {
    const s = SITUATIONS.find((x) => x.id === id)!;
    const call = createCall({ lang, situation: id, now: () => 0 });
    call.start();
    const place = s.truth.place[lang];
    for (let i = 0; i < 30 && !call.state.mayHangUp; i++) {
      const offered = (call as unknown as { offered: { worth: string }[] }).offered;
      const n = Math.max(0, offered.findIndex((c) => c.worth === "good"));
      if (!call.state.choices[n]) break;
      await call.choose(call.state.choices[n].id);
    }
    expect(call.state.mayHangUp).toBe(true);
    call.hangUp();
    const r = call.state.review!;
    expect(r.hungUpEarly).toBe(false);
    expect(r.changes.every((c) => c.told)).toBe(true);
    const never = r.facts.filter((f) => f.when === "never").map((f) => f.fact);
    expect(never.filter((f) => f !== "phone" && f !== "age")).toEqual([]);
    expect(r.facts.filter((f) => f.right === false).map((f) => f.fact)).toEqual([]);
    expect(r.better).toContain(place);
  });

  it("offers three things and does not tell which are good", async () => {
    const call = createCall({ lang: "en", situation: "father", now: () => 0 });
    call.start();
    expect(call.state.choices).toHaveLength(3);
    expect(Object.keys(call.state.choices[0])).toEqual(["id", "text"]);
  });
});

describe("after a fire", () => {
  it("does not send them out again because somebody coughs from the smoke", async () => {
    for (const [lang, ...said] of [
      ["en", "there is a fire in our kitchen 16 maple avenue", "we are all out now but he coughs from the smoke", "he coughs from the smoke"],
      ["vi", "cháy nhà rồi số 16 đường lê lợi quận 1", "ra ngoài hết rồi", "ảnh ho sặc sụa vì khói"],
    ] as const) {
      const call = await talk(lang, null, ...said);
      const spoken = call.state.log.flatMap((e) => (e.by === "dispatcher" ? [e.utterance.text] : []));
      const out = lang === "en" ? /Get out now/ : /Ra ngoài ngay/;
      expect(spoken.filter((t) => out.test(t)), lang).toHaveLength(1);
    }
  });
  it("still sends them out when smoke is all it has heard", async () => {
    const call = await talk("en", null, "he coughs from the smoke we are at 16 maple avenue");
    expect(call.state.log.some((e) => e.by === "dispatcher" && /Get out now/.test(e.utterance.text))).toBe(true);
  });
});

describe("a cough that ends", () => {
  it.each([
    ["en", "now he can't breathe"], ["en", "he's going blue"], ["en", "he cannot cough any more"], ["en", "he gets no air"], ["en", "he stopped breathing but he is awake"],
    ["vi", "giờ nó không thở được"], ["vi", "nó tím tái rồi"], ["vi", "nó hết ho nổi rồi"], ["vi", "nó thở không nổi nữa"],
  ] as const)("brings the blows at once (%s: %s)", async (lang, said) => {
    const START = {
      en: ["my son swallowed a coin", "14 oak lane", "he is 4", "yes he is coughing loudly"],
      vi: ["con trai tôi nuốt đồng xu", "số 16 đường lê lợi quận 1", "đúng rồi", "4 tuổi", "còn ho to"],
    } as const;
    const call = await talk(lang, null, ...START[lang]);
    expect(call.state.now!.text).toMatch(lang === "en" ? /let him cough/ : /cứ để ho/);
    await call.say(said);
    expect(call.state.now!.text).toMatch(lang === "en" ? /between the shoulder blades/ : /giữa hai bả vai/);
  });
});

describe("when it does not work", () => {
  it.each([["en", "it's not working"], ["en", "nothing is happening"], ["vi", "không ăn thua gì hết"]] as const)("the blows go on, and nobody says that it is good (%s: %s)", async (lang, said) => {
    const START = {
      en: ["my husband is choking he can't speak", "14 oak lane", "ok", "ok", "ok", "ok"],
      vi: ["chồng tôi bị mắc nghẹn không nói được", "số 16 đường lê lợi quận 1", "đúng rồi", "rồi", "rồi", "rồi"],
    } as const;
    const { text } = (await talk(lang, null, ...START[lang], said)).state.now!;
    expect(text).toMatch(lang === "en" ? /Five blows|pull|Hit/ : /vỗ|giật/i);
    expect(text).not.toMatch(lang === "en" ? /Good\./ : /Tốt\./);
  });
  it("more cloth goes on a wound that does not stop", async () => {
    const { text } = (await talk("en", null, "my father cut his arm the blood is pouring out", "14 oak lane", "yes", "ok", "it's not helping")).state.now!;
    expect(text).toMatch(/more cloth/);
  });
});

describe("while somebody pushes", () => {
  const START = {
    en: ["my father has collapsed 16 maple avenue", "yes", "he does not wake up", "he does not breathe", "ok", "ok"],
    vi: ["ba tôi ngất rồi số 16 đường lê lợi quận 1", "đúng rồi", "không tỉnh", "không thở", "rồi", "rồi"],
  } as const;
  const last = async (lang: Lang, ...said: string[]) => (await talk(lang, null, ...START[lang], ...said)).state.now!.text;

  it.each([
    ["en", "it says shock advised", /Press the button/, /does not|no shock/],
    ["en", "no shock advised", /Then push on at once/, /button/],
    ["en", "now the machine says no shock advised continue cpr", /Then push on at once/, /button/],
    ["en", "it says stand clear analysing", /nobody touches him/, /button/],
    ["vi", "máy kêu bấm nút", /Bấm nút/, /Vậy ép tiếp liền/],
    ["vi", "máy nói không cần sốc", /Vậy ép tiếp liền/, /Bấm nút/],
    ["vi", "máy kêu đừng chạm vào người bệnh", /đừng ai chạm/, /Bấm nút/],
    ["en", "nothing is happening", /still it helps/, /What has happened/],
    ["vi", "vẫn không thấy gì thay đổi", /vẫn có ích/, /Chuyện gì xảy ra/],
  ] as const)("answers what the machine and the hands tell (%s: %s)", async (lang, said, right, wrong) => {
    const text = await last(lang, said);
    expect(text).toMatch(right);
    expect(text).not.toMatch(wrong);
  });
  it("does not ask for the number of a phone that goes out", async () => {
    const text = await last("en", "my phone is dying i have 2 percent");
    expect(text).toMatch(/call again from another one/);
    expect(text).not.toMatch(/Which number/);
  });
});

describe("the look back", () => {
  it("tells what came at once, what after a question and what never", async () => {
    const call = await talk("en", "father", "my father has collapsed", "84 Lý Chính Thắng Street second floor", "yes", "no", "yes he is breathing", "he breathes fine");
    call.hangUp();
    call.hangUp();
    const r = call.state.review!;
    const by = Object.fromEntries(r.facts.map((f) => [f.fact, f]));
    expect(by.happened.when).toBe("at-once");
    expect(by.awake.when).toBe("asked");
    expect(by.phone.when).toBe("never");
    // The scene shows gasps every ten seconds.
    expect(by.breathing.right).toBe(false);
    expect(r.better).toContain("84 Lý Chính Thắng Street");
  });
});

describe("lines", () => {
  it("have both languages, and every form fills completely", () => {
    for (const [id, l] of Object.entries(LINES)) {
      expect(l.vi.length, id).toBeGreaterThan(2);
      for (const f of ["m", "f", "n"] as const) expect(inForm(l.en, f), id).not.toMatch(/[{}]/);
      expect(l.vi, id).not.toMatch(/[{}]/);
    }
  });
});
