import { beforeAll, describe, expect, it } from "vitest";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { CHANGES } from "./situations";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";

/** The player calls with his own phone, and the dispatcher asks. Where he is he has to read in the street. */
const STEP = 1 / 15;
const pass = async (r: Run, seconds: number) => {
  for (let i = 0; i < seconds / STEP && !r.over; i++) {
    r.update(STEP);
    // The dispatcher thinks beside the run.
    await Promise.resolve();
  }
};
const right: Record<string, Record<string, RegExp>> = {
  saigon: { street: /Nguyễn Trãi/, arrest: /\b86\b/, choking: /\b88\b/, accident: /\b86\b/ },
  lisbon: { street: /Rua da Graça/, arrest: /\b96\b/, choking: /\b98\b/, accident: /\b96\b/ },
};
const make = { arrest: (s: Theatre) => new Arrest(s, "easy"), choking: (s: Theatre) => new Choking(s, "medium"), accident: (s: Theatre) => new Accident(s, "hard") };

async function callUp(r: Run) {
  for (let i = 0; i < 60 / STEP && r.phase === "before"; i++) r.update(STEP);
  await pass(r, 5);
  r.select?.("eater");
  await pass(r, 4);
  r.view.options.find((o) => o.id === "call")!.run();
  for (const d of r.number) r.call!.press(d);
  r.call!.dial();
  await pass(r, 3);
}
/** What stands on the buttons, and presses one of them. */
const answers = (r: Run) => r.call!.answers.filter((a) => !a.news).map((a) => a.label.en);
const news = (r: Run) => r.call!.answers.find((a) => a.news);
async function press(r: Run, which: RegExp) {
  const a = r.call!.answers.find((x) => which.test(x.label.en));
  if (!a) throw new Error(`nothing like ${which} among ${answers(r).join(" | ")} (${r.call!.asks})`);
  a.run();
  await pass(r, 1);
}

for (const place of [saigon, lisbon])
  describe(`a call from ${place.id}`, () => {
    let stage: Theatre;
    beforeAll(async () => {
      await loadPeople();
      stage = stageOf(place);
    }, 60000);

    it.each(["arrest", "choking", "accident"] as const)("asks for street and number, four of one kind each (%s)", async (name) => {
      const r = make[name](stage), know = right[place.id];
      await callUp(r);
      expect(r.call!.asks).toBe("street");
      expect(answers(r)).toHaveLength(4);
      await press(r, know.street);
      expect(r.call!.asks).toBe("number");
      expect(answers(r)).toHaveLength(4);
      for (const a of answers(r)) expect(a).toMatch(/\d/);
      await press(r, know[name]);
      expect(r.call!.line!.en, "is read back").toMatch(know[name]);
      expect(r.call!.asks).toBe("confirm");
      await press(r, /^Yes/);
      expect(r.log.some((e) => e.verdict === "missed" && /another address/.test(e.label?.en ?? ""))).toBe(false);
      r.end();
    }, 120000);

    it("lets a wrong number be put right, and loses only a moment", async () => {
      const r = make.arrest(stage), know = right[place.id];
      await callUp(r);
      await press(r, know.street);
      const wrong = r.call!.answers.find((a) => !know.arrest.test(a.label.en))!;
      wrong.run();
      await pass(r, 1);
      await press(r, /number is another/);
      expect(r.call!.asks).toBe("number");
      await press(r, know.arrest);
      await press(r, /^Yes/);
      expect(r.view.phone?.eta ?? 0, "the ambulance is on its way").toBeGreaterThan(60);
      expect(r.view.phone!.eta!).toBeLessThan(165);
      r.end();
    }, 120000);

    it("keeps to addresses as long as the address is asked for, whatever happens meanwhile", async () => {
      const r = make.choking(stage), know = right[place.id];
      await callUp(r);
      r.call!.happens(CHANGES.out);
      await pass(r, 1);
      expect(r.call!.asks).toBe("street");
      expect(answers(r)).toHaveLength(4);
      for (const a of answers(r)) expect(a, "a street").not.toMatch(/^He |^It |^Wait/);
      // The news has a button of its own. Whoever presses it is heard, and is asked for the street again.
      expect(news(r)!.label.en).toMatch(/^Wait, it has come out/);
      news(r)!.run();
      await pass(r, 1);
      expect(news(r)).toBeUndefined();
      expect(r.call!.asks).toBe("street");
      await press(r, know.street);
      await press(r, know.choking);
      await press(r, /^Yes/);
      r.end();
    }, 120000);

    it("sends the crew to the wrong door when nobody puts it right, and says what it has cost", async () => {
      const r = make.arrest(stage), know = right[place.id];
      await callUp(r);
      await press(r, know.street);
      r.call!.answers.find((a) => !know.arrest.test(a.label.en))!.run();
      await pass(r, 1);
      await press(r, /^Yes/);
      r.call!.setSpeaker();
      await pass(r, 260);
      const cost = r.log.find((e) => /another address/.test(e.label?.en ?? ""));
      expect(cost, r.log.map((e) => e.act).join(", ")).toBeTruthy();
      expect(Number(/\d+/.exec(cost!.label!.en)![0])).toBeGreaterThan(30);
      // It was his own call, so nobody tells him to listen to somebody else's.
      expect(cost!.why!.en).toMatch(/^The address you gave/);
      r.end();
    }, 120000);
  });
