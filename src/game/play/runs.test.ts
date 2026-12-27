import { beforeAll, describe, expect, it } from "vitest";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import { LookBack } from "./lookback";
import type { Run } from "./run";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";

/**
 * Every emergency is played from the first second to the look back, by somebody who knows what to do and by
 * somebody who only stands there. No picture is drawn, so it takes seconds and needs no graphics card.
 */
beforeAll(loadPeople, 60000);

const STEP = 1 / 15;
type Hands = (r: Run) => void;

function play(r: Run, seconds: number, hands: Hands = () => undefined) {
  for (let i = 0; i < seconds / STEP && !r.over; i++) {
    hands(r);
    r.update(STEP);
  }
}

const offer = (r: Run, ...ids: string[]) => {
  for (const id of ids) {
    const o = r.view.options.find((x) => x.id === id);
    if (o) return o;
  }
  return undefined;
};
/** Answers what is asked: what the chest does, or what the crew wants to know. */
const answers = (r: Run) => {
  const q = r.view.question;
  if (!q) return false;
  const her = q.answers.some((a) => /^Her /.test(a.label.en));
  const look = her || r.body.heart === "beats" ? /evenly$/ : r.body.breath === "gasping" ? /^One gasp/ : /does not move/;
  const tell = /did not breathe normally|choked on food .* lost consciousness|^Two people\. He has a deep cut/;
  (q.answers.find((a) => (q.tall ? tell : look).test(a.label.en)) ?? q.answers[0]).run();
  return true;
};
const every = (r: Run, seconds: number) => Math.floor(r.now / seconds) !== Math.floor((r.now - STEP) / seconds);
/** Turns to somebody and asks for something, once. */
const ask = (r: Run, who: string, what: string) => {
  if (r.log.some((e) => e.who === who) || r.selected) return;
  r.select(who);
  r.update(0);
  offer(r, what)?.run();
  r.select(null);
};

const knows: Record<"arrest" | "choking" | "accident", Hands> = {
  arrest: (r) => {
    if (r.pushes) r.press(Math.floor(r.now * 3.7) % 2 === 0);
    if (!every(r, 0.8) || answers(r)) return;
    if (r.log.some((e) => e.act === "shake-and-shout")) ask(r, "cook", "ask-call");
    if (r.hands.pushes.length > 20) ask(r, "driver", "ask-aed");
    const o = offer(r, "correct", "clear", "stop-it", "bare", "pads", "everybody", "shock") ?? r.view.options.find((x) => x.next && !["call", "keep"].includes(x.id)) ?? offer(r, "push");
    if (o && !(r.view.push && !r.view.push.other && o.id === "push")) o.run();
  },
  choking: (r) => {
    if (r.view.strike) r.press(Math.floor(r.now * 1.6) % 2 === 0);
    if (!every(r, 0.8) || answers(r)) return;
    if (r.phase === "down" && r.now > r.fallAt + 5) r.select("eater");
    offer(r, "ask", "switch", "doctor-after", ...(r.state() === "awake-cannot-cough" ? ["blows"] : ["cough"]))?.run();
  },
  accident: (r) => {
    if (r.view.strike) r.press(true);
    if (!every(r, 0.8) || answers(r)) return;
    const did = (act: string) => r.log.some((e) => e.act === act);
    if (did("press-wound") && r.now > r.fallAt + 14) ask(r, "mechanic", "ask-kit");
    if (did("check-safety")) ask(r, "driver", "ask-traffic");
    if (did("press-wound") && r.now > r.fallAt + 20) ask(r, "eater", "ask-call");
    offer(r, "look", "correct", "shake-her", "breath-her", "side-her", "back-to-him", "press", "band", "time", ...(did("tourniquet") ? ["go-her"] : []), "go")?.run();
  },
};

const make = { arrest: (s: Theatre) => new Arrest(s, "easy"), choking: (s: Theatre) => new Choking(s, "medium"), accident: (s: Theatre) => new Accident(s, "hard") };

for (const place of [saigon, lisbon])
  describe(place.id, () => {
    // One stage for all of them, as in the game: every run finds it as the one before has left it.
    let stage: Theatre;
    beforeAll(() => {
      stage = stageOf(place);
    });
    for (const name of ["arrest", "choking", "accident"] as const) {
      it(`${name}: whoever knows what to do brings him through`, () => {
        const r = make[name](stage);
        play(r, 420, knows[name]);
        const what = r.log.map((e) => `${e.at.toFixed(0)} ${e.act} ${e.verdict}`).join(", ");
        expect(r.over, `${r.phase} after ${r.now.toFixed(0)} s: ${what}`).toBe(true);
        expect(["beats", "cleared", "held"], what).toContain(r.result);
        const back = new LookBack(r);
        back.stopAt(r.log);
        for (let i = 0; i < 300; i++) back.update(1 / 15);
        expect(back.at).toBeGreaterThan(r.fallAt);
        const sum = r.account();
        for (const t of [sum.title, sum.line, sum.band, sum.opening]) expect(t.en && t.vi).toBeTruthy();
      }, 60000);
      // What people do by themselves is the same everywhere.
      if (place === saigon) it(`${name}: somebody who only stands there still reaches the end`, () => {
        const r = make[name](stage);
        play(r, 620);
        expect(r.over, `${r.phase} after ${r.now.toFixed(0)} s: ${r.log.map((e) => `${e.at.toFixed(0)} ${e.act} ${e.verdict}`).join(", ")}`).toBe(true);
      }, 60000);
    }
  });
