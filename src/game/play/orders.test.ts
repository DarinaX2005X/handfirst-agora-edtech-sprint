import { beforeAll, describe, expect, it } from "vitest";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";
import { W } from "./words";

/**
 * Whoever answers wrongly, or does things in the wrong order, must find the right way open again: what the
 * hint asks for can always be pressed, and whoever does the right thing from there on brings him through.
 */
const STEP = 1 / 15;
const ids = (r: Run) => r.view.options.map((o) => o.id);
const offer = (r: Run, ...want: string[]) => want.map((id) => r.view.options.find((o) => o.id === id)).find(Boolean);

/** What has to be on the screen when the hint says this. An empty list: there is nothing to press for it. */
const NAMED = new Map([
  [W.gLook, ["look"]], [W.gStop, ["stop-it"]], [W.gGo, ["go"]], [W.gShake, ["shake"]], [W.gHelp, ["call", "send-call"]],
  [W.gBreath, ["breath"]], [W.gAgain, ["breath"]], [W.gOnceMore, ["breath"]], [W.gSide, ["side"]], [W.gPush, ["push"]],
  [W.gAed, ["send-aed"]], [W.gAedNow, ["send-aed"]], [W.gSwap, ["send-swap", "swap"]], [W.gMachine, ["bare", "pads", "push", "send-swap", "swap"]],
]);
function hintHolds(r: Run) {
  const g = r.view.guide;
  if (!g) return;
  if (g === W.gPlace) return expect(r.view.options.some((o) => o.id.startsWith("correct")) || r.call?.wantsPlace, "somebody waits for the number").toBeTruthy();
  const named = NAMED.get(g);
  if (named) expect(offer(r, ...named), `"${g.en}" and only: ${ids(r).join(" ")} (${r.now.toFixed(0)} s)`).toBeTruthy();
}

type Hands = (r: Run) => void;
function pass(r: Run, seconds: number, hands: Hands, until: () => boolean = () => false) {
  for (let i = 0; i < seconds / STEP && !r.over && !until(); i++) {
    hands(r);
    r.update(STEP);
    hintHolds(r);
  }
}
const every = (r: Run, seconds: number) => Math.floor(r.now / seconds) !== Math.floor((r.now - STEP) / seconds);

const truth = (r: Run) => (r.body.heart === "beats" ? /rises and falls evenly/ : r.body.breath === "gasping" ? /^One gasp/ : /does not move/);
/** Answers rightly what is asked about him, about her, and by the crew. */
function answers(r: Run) {
  const q = r.view.question;
  if (!q) return false;
  const her = q.answers.some((a) => /^Her /.test(a.label.en));
  const all = q.answers.map((a) => a.label.en);
  const best = q.answers.find((a) => (her ? /evenly$/ : truth(r)).test(a.label.en)) ?? q.answers[0];
  expect(all.length).toBeGreaterThan(1);
  best.run();
  return true;
}
/** Somebody who knows what to do, whatever has been done before. */
const knows: Record<"easy" | "medium" | "hard", Hands> = {
  easy: (r) => {
    if (r.pushes) r.press(Math.floor(r.now * 3.7) % 2 === 0);
    if (!every(r, 0.7) || answers(r)) return;
    const well = r.body.heart === "beats";
    (offer(r, "correct", "clear", "stop-it", "bare", "pads", "everybody", "shock", "send-aed") ?? r.view.options.find((o) => o.next && o.id !== "call") ?? (well ? offer(r, "breath", "side", "stop") : offer(r, "send-call", "push", "go", "look")))?.run();
    if (!r.log.some((e) => e.act === "send-someone-to-call" || e.act === "call-ambulance")) {
      r.select("cook");
      r.update(0);
      offer(r, "ask-call")?.run();
      r.select(null);
    }
  },
  medium: (r) => {
    if (r.view.strike) r.press(Math.floor(r.now * 1.6) % 2 === 0);
    else if (r.pushes) r.press(Math.floor(r.now * 3.7) % 2 === 0);
    if (!every(r, 0.7) || answers(r)) return;
    if (r.phase === "down" && !r.selected && r.view.options.length < 2) r.select("eater");
    const well = r.body.heart === "beats" && r.body.plug <= 0;
    if (r.body.awake) offer(r, "correct", "ask", "switch", "doctor-after", ...(r.body.breath === "choking" ? ["blows", "thrusts", "send-call"] : ["cough"]), "go")?.run();
    else offer(r, "correct", "clear", "send-call", "bare", "pads", "everybody", "shock", ...(well ? ["side", "breath", "stop"] : ["send-aed", "push"]), "go")?.run();
  },
  hard: (r) => {
    if (r.view.strike) r.press(true);
    if (!every(r, 0.7) || answers(r)) return;
    const did = (act: string) => r.log.some((e) => e.act === act);
    const ask = (who: string, what: string) => {
      r.select(who);
      r.update(0);
      offer(r, what)?.run();
      r.select(null);
    };
    if (did("press-wound")) {
      ask("mechanic", "ask-kit");
      ask("driver", "ask-traffic");
    }
    offer(r, "correct", "look", "send-call", "back-to-him", "press", "band", "time", ...(did("tourniquet") ? ["go-her", "shake-her", "breath-her", "side-her"] : []), "go")?.run();
  },
};
const GOOD = ["beats", "cleared", "held"];
const story = (r: Run) => `${r.result} after ${r.now.toFixed(0)} s, ${r.phase}: ${r.log.map((e) => `${e.at.toFixed(0)} ${e.act} ${e.verdict}`).join(", ")}`;

/** All orders of so many of these things. */
const orders = <T,>(things: T[], n: number): T[][] => (n === 0 ? [[]] : orders(things, n - 1).flatMap((o) => things.map((t) => [...o, t])));

for (const place of [saigon, lisbon])
  describe(place.id, () => {
    let stage: Theatre;
    beforeAll(async () => {
      await loadPeople();
      stage = stageOf(place);
    }, 60000);
    const make = { easy: () => new Arrest(stage, "easy"), medium: () => new Choking(stage, "medium"), hard: () => new Accident(stage, "hard") };

    /** Does this as soon as it can be done, and what the hint names has to be there all the while. */
    const take = (r: Run, id: string, seconds = 20) => {
      pass(r, seconds, (x) => offer(x, "stop-it")?.run(), () => !!offer(r, id));
      const o = offer(r, id);
      o?.run();
      pass(r, 0.4, () => undefined);
      return !!o;
    };
    const say = (r: Run, what: RegExp) => {
      pass(r, 14, () => undefined, () => !!r.view.question);
      r.view.question?.answers.find((a) => what.test(a.label.en))?.run();
      pass(r, 0.4, () => undefined);
    };

    const LOOKS = [/rises and falls evenly/, /^One gasp/, /does not move/];
    it.each(orders([0, 1, 2], 2).flatMap((o) => [[o, "side"], [o, "stand"], [o, "push"]] as const))("easy: he is taken for %s, then one goes for %s", (looks, then) => {
      const r = make.easy();
      for (const id of ["look", "go", "shake"]) expect(take(r, id, 40), id).toBe(true);
      for (const l of looks) {
        for (const id of ["stop", "go"]) if (offer(r, id)) take(r, id);
        pass(r, 4, () => undefined, () => !!offer(r, "stand"));
        // A look that cannot be repeated was the right one: then the way to the chest is open.
        if (take(r, "breath", 4)) say(r, LOOKS[l]);
        else expect(offer(r, "push"), ids(r).join(" ")).toBeTruthy();
        take(r, then, 1.5);
        pass(r, 4, () => undefined);
      }
      pass(r, 420, knows.easy);
      expect(r.over, story(r)).toBe(true);
      expect(GOOD, story(r)).toContain(r.result);
    }, 60000);

    it.each(orders([0, 1, 2], 2))("easy: he lives again and is taken for %s, then %s", (a, b) => {
      const r = make.easy();
      pass(r, 260, knows.easy, () => r.body.heart === "beats" && !!offer(r, "breath"));
      if (r.phase === "down" && offer(r, "breath"))
        for (const l of [a, b]) {
          if (!take(r, "breath", 3)) break;
          say(r, LOOKS[l]);
          pass(r, 3, () => undefined);
        }
      pass(r, 420, knows.easy);
      expect(GOOD, story(r)).toContain(r.result);
    }, 60000);

    // Whatever somebody presses in the first half minute, in whatever order.
    it.each(["easy", "medium", "hard"] as const)("%s: after half a minute of anything at all the right way is open", (level) => {
      for (let seed = 1; seed <= 12; seed++) {
        let dice = seed * 7919;
        const chance = () => (dice = (dice * 48271) % 2147483647) / 2147483647;
        const r = make[level]();
        pass(r, 60, () => undefined, () => r.phase === "down");
        const began = r.now;
        pass(r, 34, (x) => {
          if (x.pushes) x.press(chance() > 0.5);
          if (!every(x, 1.1)) return;
          if (chance() < 0.2) x.select(["eater", "driver", "mechanic", "cook", "friend"][Math.floor(chance() * 5)]);
          const o = x.view.options, q = x.view.question;
          if (q) q.answers[Math.floor(chance() * q.answers.length)].run();
          else if (o.length) o[Math.floor(chance() * o.length)].run();
        }, () => r.phase !== "down" || r.now > began + 32);
        r.select(null);
        if (r.call?.stage === "dial") r.putPhoneAway();
        pass(r, 420, knows[level]);
        expect(r.over, `seed ${seed}, ${story(r)}; there: ${ids(r).join(" ")}`).toBe(true);
        expect(GOOD, `seed ${seed}, ${story(r)}`).toContain(r.result);
      }
    }, 170000);
  });
