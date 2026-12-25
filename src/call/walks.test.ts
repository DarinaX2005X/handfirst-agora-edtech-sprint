import { describe, expect, it } from "vitest";
import { judge, type ActId } from "@/lessons/rules";
import { LINES, type LineId } from "./lines";
import { ACT_OF, EMERGENCIES, HANDS, PEOPLE_WALKED, walk, type Emergency, type Person, type Step } from "./walks";

/** Lines that must never be said about this kind of person. Written by hand, apart from the rules. */
const NEVER: Record<string, LineId[]> = {
  baby: ["choke.back", "choke.child", "choke.pull", "choke.pull.child", "choke.pull.chest", "choke.on", "choke.chair", "heart.2", "heart.3", "heart.4", "heart.child", "side.1", "side.pregnant", "chest.2"],
  child: ["choke.back", "choke.pull", "choke.baby.chest", "heart.3", "heart.baby", "side.baby", "chest.2"],
  pregnant: ["choke.pull", "choke.pull.child"],
  "pregnant, said at once": ["choke.pull", "choke.pull.child", "side.1", "heart.baby", "choke.baby"],
  large: ["choke.pull", "choke.pull.child"],
  wheelchair: ["choke.pull", "choke.pull.child"],
  teen: ["chest.2", "heart.baby", "heart.child"],
};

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
      if (NEVER[person.id]?.includes(l)) out.push(`forbidden for ${person.id}: ${l}`);
      for (const act of ACT_OF[l] ?? []) {
        const { verdict, whyKey } = judge(e.rules, s.state, act, { ...e.facts, who: person.who, done });
        // The breastbone is right for everybody whom the arms do not reach, and safe while something is unknown.
        const breastbone = act === "chest-thrusts" && verdict === "useless";
        if (verdict !== "right" && verdict !== "too-late" && !breastbone) out.push(`${verdict}: ${l} (${act}, ${s.state}, ${whyKey})`);
        done.push(act);
      }
    }
  }
  const all = said(steps);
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
  it("knows only lines that exist", () => {
    for (const id of Object.keys(ACT_OF)) expect(LINES).toHaveProperty([id]);
  });
});
