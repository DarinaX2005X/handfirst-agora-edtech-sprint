import { describe, expect, it, vi } from "vitest";
import { judge, type ActId } from "@/lessons/rules";
import { createCall } from "./call";
import { LINES, type Line, type LineId } from "./lines";
import { FOR_EVERYBODY, PREGNANCY_MATTERS, SPEAKS_OF } from "./lines/whom";
import { ACT_OF, CALLERS, EMERGENCIES, HANDS, HIS_OWN, PEOPLE_WALKED, walk, type Emergency, type Person, type Step } from "./walks";

vi.setConfig({ testTimeout: 60000 });

/** Lines that must never be said about this kind of person. Written by hand, apart from the rules. */
const PULLS_ON_THE_BELLY: LineId[] = ["choke.pull", "choke.pull.child"];
const ASPIRIN: LineId[] = ["chest.2", "chest.2.woman"];
const NEVER: Record<Person["id"], LineId[]> = {
  man: [],
  // Nobody has said it, so the lines have to ask or to name both ways.
  woman: ["side.1", "blood.lie", "allergy.2", "chest.2"],
  baby: [
    ...PULLS_ON_THE_BELLY, ...ASPIRIN, "choke.back", "choke.child", "choke.pull.chest", "choke.on", "choke.chair", "heart.2", "heart.3", "heart.4", "heart.child", "heart.ribs",
    "side.1", "side.pregnant", "side.awake", "chest.1", "blood.through", "sugar.1", "stroke.1", "air.1", "air.2", "allergy.2", "crash.1", "rest.1",
  ],
  child: ["choke.back", "choke.pull", "choke.baby.chest", "heart.3", "heart.baby", "side.baby", "chest.1", ...ASPIRIN],
  toddler: ["choke.back", "choke.pull", "choke.baby.chest", "heart.3", "heart.baby", "side.baby", "chest.1", ...ASPIRIN, "blood.through"],
  // She may be four weeks old, or thirty years and pregnant.
  "nobody says how old": [...PULLS_ON_THE_BELLY, ...ASPIRIN, "heart.3", "heart.baby", "choke.baby.chest", "side.1", "chest.1", "blood.press", "blood.through", "blood.lie", "allergy.2", "sugar.1"],
  pregnant: [...PULLS_ON_THE_BELLY, "side.1", "blood.lie", "allergy.2", "chest.2"],
  "pregnant, said at once": [...PULLS_ON_THE_BELLY, ...ASPIRIN, "side.1", "blood.lie", "blood.lie.woman", "allergy.2", "allergy.2.woman", "heart.baby", "choke.baby"],
  large: PULLS_ON_THE_BELLY,
  wheelchair: PULLS_ON_THE_BELLY,
  teen: [...ASPIRIN, "heart.baby", "heart.child"],
  grandmother: ["chest.2.woman", "blood.lie.woman", "allergy.2.woman"],
};

/** Whom a source has to speak of before this person may hear an instruction. */
const WHOM: Partial<Record<Person["id"], (keyof typeof SPEAKS_OF)[]>> = {
  baby: ["baby"], child: ["child"], toddler: ["child"], "nobody says how old": ["child"], pregnant: ["pregnant"], "pregnant, said at once": ["pregnant"],
};

/** The instruction rests on sources, and none of them speaks of this person. */
function onlyForOthers(person: Person, l: LineId): boolean {
  if (!HANDS.test(l) || FOR_EVERYBODY.includes(l)) return false;
  const sources: readonly string[] = (LINES[l] as Line).sources ?? [];
  return (WHOM[person.id] ?? []).some((w) => (w !== "pregnant" || PREGNANCY_MATTERS.test(l)) && !sources.some((s) => (SPEAKS_OF[w] as readonly string[]).includes(s)));
}

const said = (steps: Step[]) => steps.filter((s) => s.by === "D").flatMap((s) => s.lines);

function problems(person: Person, e: Emergency, steps: Step[]): string[] {
  const out: string[] = [];
  const done: ActId[] = [];
  let last = "";
  for (const s of steps) {
    if (s.by === "L") continue;
    if (s.text === last) out.push(`says the same twice: ${s.text}`);
    last = s.text;
    if (s.unsafe) for (const l of s.lines) if (HANDS.test(l)) out.push(`hands while it is dangerous: ${l}`);
    for (const l of s.lines) {
      if (NEVER[person.id].includes(l)) out.push(`forbidden for ${person.id}: ${l}`);
      if (onlyForOthers(person, l)) out.push(`no source speaks of ${person.id}: ${l}`);
      for (const act of ACT_OF[l] ?? []) {
        const { verdict, whyKey } = judge(e.rules, s.state, act, { ...e.facts, who: person.who, done });
        if (verdict !== "right" && verdict !== "too-late") out.push(`${verdict}: ${l} (${act}, ${s.state}, ${whyKey})`);
        done.push(act);
      }
    }
  }
  const all = said(steps);
  if (all.filter((l) => ASPIRIN.includes(l)).length > 1) out.push("offers the aspirin twice");
  for (const list of e.needs) if (!list.some((l) => all.includes(l))) out.push(`never said: ${list.join(" or ")}`);
  return out;
}

describe.each(["en", "vi"] as const)("walks in %s", (lang) => {
  describe.each(EMERGENCIES.map((e) => [e.id, e] as const))("%s", (_, e) => {
    it.each(PEOPLE_WALKED.map((p) => [p.id, p] as const))("%s", async (_, p) => {
      const steps = await walk(p, e, lang);
      expect(problems(p, e, steps), steps.map((s) => `${s.by}  ${s.text}`).join("\n")).toEqual([]);
    });
  });
});

/** What nobody can do to himself, and what is said about somebody else. */
const FOR_A_SECOND_PERSON = /^(heart\.|side\.|still\.|choke\.|blood\.|chest\.|air\.|allergy\.|crash\.|injury\.|poison\.|sugar\.|rest\.|watch\.|stroke\.|birth\.|may\.|people\.door|end\.wait|ask\.(awake|breathing|bleeding$|illness|changed|age))/;
describe.each(["en", "vi"] as const)("the caller is the one who is hurt (%s)", (lang) => {
  describe.each(HIS_OWN.map((e) => [e.id, e] as const))("%s", (_, e) => {
    it.each(CALLERS.map((p) => [p.id, p] as const))("%s", async (id, p) => {
      const steps = await walk(p, e, lang);
      const all = said(steps);
      const out = all.filter((l) => FOR_A_SECOND_PERSON.test(l)).map((l) => `said about somebody else: ${l}`);
      for (const l of all) if (HANDS.test(l) && onlyForOthers(p, l)) out.push(`no source speaks of ${id}: ${l}`);
      // The line names every condition itself. What has been told before is no longer asked.
      const pill = steps.findIndex((s) => s.lines.includes("self.aspirin"));
      const told = steps.slice(0, Math.max(0, pill)).filter((s) => s.by === "L").map((s) => s.text).join(" ");
      if (pill >= 0 && (e.id !== "pain in the chest" || /pregnant|có bầu|i am 14|tôi 14/.test(told))) out.push("aspirin");
      for (const list of e.needs) if (!list.some((l) => all.includes(l))) out.push(`never said: ${list.join(" or ")}`);
      if (lang === "en") for (const s of steps) if (s.by === "D" && /\b(?:him|her|them|himself|the baby)\b/i.test(s.text)) out.push(`speaks about him: ${s.text}`);
      expect(out, steps.map((s) => `${s.by}  ${s.text}`).join("\n")).toEqual([]);
    });
  });
});

describe("what is learned in the middle of the call", () => {
  const person = (id: Person["id"]) => PEOPLE_WALKED.find((p) => p.id === id)!;
  const man = person("man");
  const find = (id: string) => EMERGENCIES.find((e) => e.id === id)!;
  it.each(["en", "vi"] as const)("she is pregnant, said only after the pulls (%s)", async (lang) => {
    const steps = await walk(person("woman"), { ...find("choking"), changes: [{ at: 7, say: { en: "she is pregnant by the way five months", vi: "à chị ấy có bầu năm tháng" } }] }, lang);
    const at = steps.findIndex((s) => /pregnant by the way|à chị ấy có bầu/.test(s.text));
    expect(said(steps.slice(0, at))).toContain("choke.pull");
    expect(said(steps.slice(at))).toContain("choke.pull.chest");
    expect(said(steps.slice(at))).not.toContain("choke.pull");
  });
  it("nobody answers how old the son is", async () => {
    const son: Person = { ...person("child"), age: { en: "please hurry", vi: "nhanh lên" } };
    const all = said(await walk(son, find("choking"), "en"));
    for (const l of ["choke.pull", "choke.pull.child", "choke.baby"] as const) expect(all).not.toContain(l);
    expect(all).toContain("choke.pull.chest");
    const pushed = said(await walk(son, find("arrest"), "en"));
    expect(pushed).toContain("heart.child");
    expect(pushed).not.toContain("heart.3");
  });
  it("a no after the fire never sends anybody back", async () => {
    const steps = await walk(man, { ...find("fire"), changes: [] }, "en");
    expect(said(steps).filter((l) => HANDS.test(l))).toEqual([]);
    expect(said(steps)).toContain("safe.stay");
  });
  it.each(["okay", "i don't know where the switch is", "no", "please hurry"])("without a yes that the power is off nobody touches anybody: %s", async (answer) => {
    const steps = await walk(man, { ...find("electric shock"), changes: [], answers: { ...find("electric shock").answers, power: { en: answer, vi: answer } } }, "en");
    expect(said(steps).filter((l) => HANDS.test(l))).toEqual([]);
  });
  it.each([
    ["man", "en", ["chest.2"]], ["woman", "en", ["chest.2.woman"]], ["woman", "vi", ["chest.2.woman"]], ["grandmother", "vi", ["chest.2"]],
    ["pregnant, said at once", "en", []], ["pregnant, said at once", "vi", []], ["teen", "en", []], ["child", "vi", []], ["baby", "en", []], ["nobody says how old", "en", []],
  ] as const)("aspirin for %s (%s): %s", async (id, lang, lines) => {
    const all = said(await walk(person(id), find("chest pain, then an arrest"), lang));
    expect(all.filter((l) => ASPIRIN.includes(l))).toEqual(lines);
    if (!lines.length) expect(all).toContain("watch.1");
  });
  it.each(["she is not pregnant", "yes she is pregnant"])("the aspirin is not offered a second time: %s", async (words) => {
    const all = said(await walk(person("woman"), { ...find("chest pain, then an arrest"), changes: [{ at: 7, say: { en: words, vi: "" } }] }, "en"));
    expect(all.filter((l) => ASPIRIN.includes(l))).toEqual(["chest.2.woman"]);
  });
  it.each([["toddler", "blood.through.small"], ["baby", "blood.through.small"], ["child", "blood.through"], ["man", "blood.through"]] as const)("when the blood comes through the cloth of the %s: %s", async (id, line) => {
    expect(said(await walk(person(id), find("bleeding"), "en"))).toContain(line);
  });
  it.each([
    ["baby", true], ["toddler", true], ["child", true], ["nobody says how old", false], ["teen", false], ["man", false], ["pregnant", false],
  ] as const)("the pads of the %s lie in front and behind: %s", async (id, both) => {
    for (const lang of ["en", "vi"] as const) {
      const steps = await walk(person(id), find("arrest, with a machine"), lang);
      const all = said(steps);
      expect(all.includes("aed.child"), lang).toBe(both);
      // The machine has spoken twice. Only the first time there is a button to press.
      const last = steps.findIndex((x) => x.lines.includes("aed.no-shock"));
      expect(steps[last].lines).not.toContain("aed.shock");
    }
  });
  it("sugar only for whom a guideline names it", async () => {
    for (const id of ["baby", "nobody says how old"] as const) expect(said(await walk(person(id), find("low sugar"), "vi")), id).toEqual(expect.arrayContaining(["sugar.plan", "watch.1"]));
    for (const id of ["child", "toddler", "pregnant", "man"] as const) expect(said(await walk(person(id), find("low sugar"), "vi")), id).toContain("sugar.1");
  });
  it("knows only lines that exist", () => {
    for (const id of Object.keys(ACT_OF)) expect(LINES).toHaveProperty([id]);
  });
});

describe("everybody is out of the fire", () => {
  const talk = async (lang: "en" | "vi", ...words: string[]) => {
    const call = createCall({ lang, situation: null, now: () => 0 });
    const lines: LineId[] = [];
    call.onEvent((x) => {
      if (x.type === "dispatcher") for (const p of x.utterance.parts) if ("id" in p) lines.push(p.id);
    });
    call.start();
    for (const w of words) await call.say(w);
    return lines;
  };
  it.each([
    ["en", ["16 Maple Avenue our house is on fire", "we are all out now"]],
    ["vi", ["số 16 đường Lê Lợi nhà tôi đang cháy", "tụi tôi ra ngoài hết rồi"]],
  ] as const)("asks who is hurt, and never what has happened (%s)", async (lang, words) => {
    const lines = await talk(lang, ...words);
    expect(lines).toContain("ask.hurt");
    expect(lines).not.toContain("ask.happened");
  });
  it.each([["en", "no", "this number"], ["vi", "không", "số này"]] as const)("nobody is hurt, so nobody is looked after (%s)", async (lang, no, number) => {
    const first = lang === "en" ? ["16 Maple Avenue our house is on fire", "we are all out now"] : ["số 16 đường Lê Lợi nhà tôi đang cháy", "tụi tôi ra ngoài hết rồi"];
    const lines = await talk(lang, ...first, no, number, "ok", "ok");
    expect(lines).toContain("end.unhurt");
    for (const l of ["ask.awake", "ask.breathing", "ask.age", "ask.changed", "ask.illness", "end.wait"] as const) expect(lines).not.toContain(l);
  });
  it.each([["en", "yes"], ["vi", "dạ có"]] as const)("somebody is hurt, although nobody says who (%s)", async (lang, yes) => {
    const first = lang === "en" ? ["16 Maple Avenue our house is on fire", "we are all out now"] : ["số 16 đường Lê Lợi nhà tôi đang cháy", "tụi tôi ra ngoài hết rồi"];
    expect(await talk(lang, ...first, yes)).toContain("ask.awake");
  });
  it("goes on with the one who was named", async () => {
    const lines = await talk("en", "16 Maple Avenue the house is on fire and my wife does not wake up", "we are all out now");
    expect(lines).toContain("ask.breathing");
    expect(lines.filter((l) => l === "ask.happened" || l === "ask.hurt")).toEqual([]);
  });
});
