import { beforeAll, describe, expect, it } from "vitest";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";
import { NEVER, W } from "./words";

/** The look back is what one learns from. Every sentence and every number in it has to be so. */
const STEP = 1 / 15;
const offer = (r: Run, id: string) => r.view.options.find((o) => o.id === id);
function pass(r: Run, seconds: number, hands: (r: Run) => void = () => undefined, until: () => boolean = () => false) {
  for (let i = 0; i < seconds / STEP && !r.over && !until(); i++) {
    hands(r);
    r.update(STEP);
  }
}
const take = (r: Run, id: string, seconds = 40) => {
  pass(r, seconds, (x) => {
    offer(x, "stop-it")?.run();
    x.view.question?.answers.find((a) => /^One gasp/.test(a.label.en))?.run();
  }, () => !!offer(r, id));
  expect(offer(r, id), `${id} among ${r.view.options.map((o) => o.id).join(" ")}`).toBeTruthy();
  offer(r, id)!.run();
  pass(r, 0.4);
};
const push = (r: Run) => r.press(Math.floor(r.now * 3.7) % 2 === 0);
const figure = (r: Run, label: { en: string }) => r.account().figures.find((f) => f.label.en === label.en)!.value;
const told = (r: Run) => r.log.map((e) => `${e.at.toFixed(0)} ${e.label?.en ?? e.act}: ${e.verdict}`).join(", ");
/** The two questions of the crew, each with what is answered to it. */
function crew(r: Run, answer: (label: string, n: number) => boolean, hands: (r: Run) => void = () => undefined) {
  const asked: string[][] = [];
  let last = -1;
  pass(r, 400, (x) => {
    hands(x);
    const q = x.phase === "crew" ? x.view.question : null;
    if (!q || q.since === last) return;
    last = q.since;
    asked.push(q.answers.map((a) => a.label.en));
    q.answers.find((a) => answer(a.label.en, asked.length))?.run();
  });
  expect(r.over, told(r)).toBe(true);
  return asked;
}

for (const place of [saigon, lisbon])
  describe(place.id, () => {
    let stage: Theatre;
    beforeAll(async () => {
      await loadPeople();
      stage = stageOf(place);
    }, 60000);
    const easy = () => new Arrest(stage, "easy");

    it("looking for danger is right, also after the motorbike has torn past", () => {
      const r = easy();
      // First he goes to him, the motorbike misses his legs, and only then he looks around.
      pass(r, 60, () => undefined, () => r.log.some((e) => e.act === "check-safety"));
      take(r, "look");
      crew(r, () => true);
      const looks = r.log.filter((e) => e.act === "check-safety");
      expect(looks.filter((e) => e.verdict === "useless"), told(r)).toEqual([]);
      // Nobody did it, and did it: one of the two is not so.
      const names = looks.map((e) => e.label?.en ?? e.act);
      expect(new Set(names).size, told(r)).toBe(names.length);
    }, 60000);

    it("a gasp taken for breathing is told, and what the red button asked for is never no help", () => {
      const r = easy();
      for (const id of ["look", "go", "breath"]) take(r, id);
      pass(r, 12, () => undefined, () => !!r.view.question);
      r.view.question!.answers.find((a) => /rises and falls evenly/.test(a.label.en))!.run();
      pass(r, 1);
      const look = r.log.find((e) => e.act === "check-breathing")!;
      expect(look.verdict).toBe("useless");
      expect(look.label!.en).toBe(W.tookForBreath.en);
      // He has listened before he shook him, and the screen asks for the shaking all the same.
      expect(offer(r, "shake")!.next).toBe(true);
      take(r, "shake");
      expect(r.log.find((e) => e.act === "shake-and-shout")!.verdict).toBe("right");
      r.end();
    }, 60000);

    it("a machine that stood there unused is what would have helped most", () => {
      const r = easy();
      for (const id of ["look", "go", "shake"]) take(r, id);
      pass(r, 4);
      r.select("cook");
      take(r, "ask-call");
      for (const id of ["correct", "breath", "push"]) take(r, id);
      pass(r, 14, push);
      take(r, "send-aed");
      const asked = crew(r, (a) => /did not breathe normally|nobody has switched it on/.test(a), (x) => {
        push(x);
        offer(x, "clear")?.run();
      });
      // It was there, so nobody says that there was none.
      expect(asked.at(-1)!.join(" ")).toMatch(/The defibrillator is here, but nobody has switched it on/);
      expect(asked.at(-1)!.join(" ")).not.toMatch(/had no defibrillator/);
      expect(r.machineAt).toBeDefined();
      expect(r.account().most!.what.en, told(r)).toBe(W.useMachine.en);
    }, 60000);

    it("calling at once is right", () => {
      for (const begin of [easy, () => new Choking(stage, "medium"), () => new Accident(stage, "hard")]) {
        const r = begin();
        pass(r, 60, () => undefined, () => r.phase === "down");
        if (r.level === "medium") take(r, "go");
        take(r, "call");
        for (const d of r.number) r.call!.press(d);
        r.call!.dial();
        pass(r, 3);
        const e = r.log.find((x) => x.act === "call-ambulance")!;
        expect(e.verdict, r.level).toBe("right");
        expect(e.why?.en, r.level).toMatch(/^The call went out at once/);
        r.end();
      }
    }, 60000);

    it("whoever never pushed is credited with no push, and says so to the crew", () => {
      const r = easy();
      take(r, "look");
      const asked = crew(r, (a) => /did not breathe normally|stayed with him/.test(a));
      expect(asked.flat().join(" ")).toContain(W.toldWatched.en);
      expect(r.log.filter((e) => e.act === "hand-over").map((e) => e.verdict)).toEqual(["right", "right"]);
      expect(figure(r, W.fPushes)).toBe("0");
      expect(figure(r, W.fFirstPush)).toBe("–");
      expect(r.log.some((e) => e.act === "compress")).toBe(false);
      expect(r.account().most!.missed.en).toBe(NEVER["push-soon"].why.en);
    }, 60000);

    it("no defibrillator is no defibrillator, though the crew has its own", () => {
      const r = easy();
      for (const id of ["look", "go", "shake", "breath", "push"]) take(r, id);
      const first = r.now;
      const when = () => Math.max(10, Math.round((r.hands.own[0].at - r.fallAt) / 10) * 10);
      const asked = crew(r, (a) => /did not breathe normally/.test(a) || a === `We began to push after ${when()} seconds. We had no defibrillator.`, (x) => {
        push(x);
        offer(x, "clear")?.run();
      });
      expect(r.log.filter((e) => e.act === "hand-over").map((e) => e.verdict), `${asked.join(" | ")}, ${told(r)}`).toEqual(["right", "right"]);
      // The dot on the line of time, the number and the graph name the same moment.
      const e = r.log.find((x) => x.act === "compress")!, [m, s] = figure(r, W.fFirstPush).split(":").map(Number);
      expect(Math.abs(e.at - (m * 60 + s))).toBeLessThan(1.1);
      expect(e.at + r.fallAt).toBeGreaterThan(first - 1);
      expect(Number(figure(r, W.fPushes))).toBe(r.hands.own.length);
      const longest = Math.max(0, ...r.hands.pauses.map((x) => x.seconds));
      expect(figure(r, W.fPause)).toBe(`${Math.round(longest)} s`);
    }, 60000);

    it("the crew waits half a minute, asks once more, and nobody answers for the player", () => {
      const r = easy();
      const said: string[] = [], speak = r.speak.bind(r);
      r.speak = (who, text, ...rest) => {
        if (who === "me" && r.phase === "crew") said.push(text.en);
        speak(who, text, ...rest);
      };
      pass(r, 400, () => undefined, () => r.phase === "crew" && !!r.view.question);
      const since = r.now;
      expect(r.view.doing?.seconds, "one sees how long they wait").toBe(30);
      pass(r, 40, () => undefined, () => !r.view.question);
      expect(r.now - since).toBeGreaterThan(29);
      expect(said).toEqual([]);
      // To the second question a wrong answer, and then the right one.
      const right = crew(r, (a, n) => (n === 1 ? /We began to push/.test(a) : a === W.toldWatched.en));
      expect(right.map((a) => a.length)).toEqual([3, 2]);
      expect(r.log.filter((e) => e.act === "hand-over").map((e) => e.verdict)).toEqual(["missed", "useless", "right"]);
    }, 60000);

    it("a blow that was never given did not come late", () => {
      const r = new Choking(stage, "medium");
      take(r, "go");
      crew(r, () => true);
      const m = r.account().most!;
      expect(figure(r, r.account().figures[1].label)).toBe("0");
      expect(m.missed.en).toBe(NEVER["blows-soon"].why.en);
    }, 60000);

    it("whoever has been with the silent woman is not told that nobody was", () => {
      const r = new Accident(stage, "hard");
      for (const id of ["look", "go", "press"]) take(r, id);
      pass(r, 200, (x) => {
        if (x.view.strike) x.press(true);
        if (Math.floor(x.now * 2) !== Math.floor((x.now - STEP) * 2)) for (const [who, what] of [["mechanic", "ask-kit"]] as const) {
          x.select(who);
          x.update(0);
          offer(x, what)?.run();
          x.select(null);
        }
        (offer(x, "band") ?? offer(x, "time"))?.run();
      }, () => !!offer(r, "go-her"));
      for (const id of ["go-her", "shake-her", "back-to-him"]) take(r, id);
      crew(r, () => true);
      const missed = r.log.filter((e) => e.verdict === "missed").map((e) => e.label?.en);
      expect(missed, told(r)).not.toContain("Look again at whoever falls silent");
    }, 60000);
  });
