import { beforeAll, describe, expect, it } from "vitest";
import { houseAt, plateOf } from "../places/address";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";

/** What the people in the street do for the player, and what they leave to him: to look where he is. */
const STEP = 1 / 15;
const pass = async (r: Run, seconds: number, hands: (r: Run) => void = () => undefined) => {
  for (let i = 0; i < seconds / STEP && !r.over; i++) {
    hands(r);
    r.update(STEP);
    await Promise.resolve();
  }
};
const offer = (r: Run, id: string) => r.view.options.find((o) => o.id === id);
const push = (r: Run) => r.press(Math.floor(r.now * 3.7) % 2 === 0);
/** When the ambulance comes. It drives only when it knows where to. */
const coming = (r: Run) => (r as unknown as { crewAt: number | null }).crewAt;
/** Writes down what is said in the street; the phone and the player himself are not the street. */
function listen(r: Run) {
  const said: string[] = [], speak = r.speak.bind(r);
  r.speak = (who, text, ...rest) => {
    if (who !== "phone" && who !== "me") said.push(text.en, text.vi);
    speak(who, text, ...rest);
  };
  return said;
}
async function down(r: Run) {
  for (let i = 0; i < 60 / STEP && r.phase === "before"; i++) r.update(STEP);
  await pass(r, 4);
}
/** Waits until something can be done, and does it. */
async function take(r: Run, id: string) {
  for (let i = 0; i < 80 && !offer(r, id); i++) {
    if (id !== "stop-it") offer(r, "stop-it")?.run();
    r.view.question?.answers.find((a) => /gasp/.test(a.label.en))?.run();
    await pass(r, 0.25);
  }
  const o = offer(r, id);
  if (!o) throw new Error(`no ${id} among ${r.view.options.map((x) => x.id).join(" ")} (${r.phase}, ${r.now.toFixed(0)} s)`);
  o.run();
  await pass(r, 1);
}
async function send(r: Run, who: string, what: string) {
  for (let i = 0; i < 40 && !offer(r, what); i++) {
    r.select(who);
    await pass(r, 0.25);
  }
  const o = offer(r, what);
  if (!o) throw new Error(`cannot ask ${who} for ${what}: ${r.view.options.map((x) => x.id).join(" ")} (${r.phase}, ${r.now.toFixed(0)} s)`);
  o.run();
  r.select(null);
}
/** Kneels down, shakes him, lets somebody call, listens for his breath and begins to push. */
async function toTheChest(r: Run) {
  for (const id of ["look", "go", "shake"]) await take(r, id);
  await send(r, "cook", "ask-call");
  for (const id of ["correct", "breath", "push"]) await take(r, id);
}

for (const place of [saigon, lisbon])
  describe(place.id, () => {
    let stage: Theatre;
    beforeAll(async () => {
      await loadPeople();
      stage = stageOf(place);
    }, 60000);
    const make = { easy: () => new Arrest(stage, "easy"), medium: () => new Choking(stage, "medium"), hard: () => new Accident(stage, "hard") };
    const names = [place.address.here, ...place.address.houses.map((h) => h.number)];
    const tells = (said: string[]) => said.filter((s) => names.some((n) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(s)));

    it.each(["easy", "medium"] as const)("nobody in the crowd says where one is, whoever calls has to ask (%s)", async (level) => {
      const r = make[level](), said = listen(r);
      await down(r);
      // On medium one has to look at him first, before anybody can be sent.
      if (level === "medium") await take(r, "go");
      await send(r, "mechanic", "ask-call");
      await pass(r, 7);
      expect(said.join(" ")).toMatch(/Look above the door/);
      expect(coming(r)).toBeNull();
      // Four numbers, and nothing but the plate tells which.
      const numbers = r.view.options.filter((o) => o.id.startsWith("correct"));
      expect(r.view.options.some((o) => o.next), "nothing else calls for attention").toBe(false);
      expect(numbers).toHaveLength(4);
      for (const o of numbers) expect(o.label.en).toMatch(/^Number \d+!$/);
      offer(r, "correct")!.run();
      await pass(r, 2);
      expect(coming(r)).not.toBeNull();
      expect(r.view.options.some((o) => o.id.startsWith("correct"))).toBe(false);
      expect(tells(said)).toEqual([]);
      r.end();
    }, 120000);

    it("on hard one of them says a wrong number, and nobody says the right one", async () => {
      const r = make.hard(), said = listen(r);
      await down(r);
      await send(r, "eater", "ask-call");
      await pass(r, 90);
      expect(tells(said).every((s) => !place.address.houses.some((h) => s.includes(h.number)))).toBe(true);
      expect(said.join(" ")).toMatch(/run.* over to read the number/);
      r.end();
    }, 120000);

    it("a caller without a number finds the place in the end, and the look back tells what it has cost", async () => {
      const r = make.easy(), said = listen(r);
      await down(r);
      await send(r, "eater", "ask-call");
      await pass(r, 62);
      expect(coming(r)).not.toBeNull();
      expect(r.log.find((e) => /did not get the right house number/.test(e.why?.en ?? ""))?.verdict).toBe("missed");
      expect(tells(said)).toEqual([]);
      r.end();
    }, 120000);

    it("the plate can be read from the knees", async () => {
      const r = make.easy();
      await down(r);
      for (const id of ["look", "go"]) await take(r, id);
      await pass(r, 4);
      expect(offer(r, "stand"), "kneels").toBeTruthy();
      const x = (r as unknown as { whereX: number }).whereX;
      const [px, py, pz] = plateOf(place.address, houseAt(place.address, x), "number"), eye = stage.eyes.camera.position;
      const far = Math.hypot(px - eye.x, py - eye.y, pz - eye.z);
      expect((0.17 / far) * (640 / (2 * Math.tan((58 * Math.PI) / 360))), `${far.toFixed(1)} m away`).toBeGreaterThan(11);
      expect(Math.abs(pz - eye.z) / far).toBeGreaterThan(0.45);
      r.end();
    }, 120000);

    it.each(["driver", "eater"])("whoever is sent for the defibrillator brings it, and nobody is asked for it again (%s)", async (who) => {
      const r = make.easy();
      await down(r);
      await toTheChest(r);
      await pass(r, 12, push);
      expect(r.view.guide!.en).toMatch(/Send somebody for a defibrillator/);
      expect(offer(r, "send-aed")?.next).toBe(true);
      await send(r, who, "ask-aed");
      for (let s = 0; s < 130 && !stage.aed; s++) {
        await pass(r, 1, push);
        expect(r.view.guide?.en ?? "", `${s} s later`).not.toMatch(/Send somebody for a defibrillator/);
        expect(offer(r, "send-aed")).toBeUndefined();
      }
      expect(stage.aed, "it is there").toBeTruthy();
      expect(r.log.filter((e) => e.act === "send-for-aed").map((e) => e.verdict)).toEqual(["right"]);
      r.end();
    }, 120000);

    it("one press sends somebody while both hands are on the chest", async () => {
      const r = make.easy();
      await down(r);
      await toTheChest(r);
      await pass(r, 12, push);
      offer(r, "send-aed")!.run();
      await pass(r, 1, push);
      expect(r.view.push, "the hands stay on the chest").toBeTruthy();
      expect(r.log.some((e) => e.act === "send-for-aed" && e.who)).toBe(true);
      r.end();
    }, 120000);

    it("the head goes back to him as soon as the address stands", async () => {
      const r = make.easy();
      await down(r);
      for (const id of ["look", "go", "shake", "call"]) await take(r, id);
      for (const d of r.number) r.call!.press(d);
      r.call!.dial();
      await pass(r, 3);
      const x = (r as unknown as { whereX: number }).whereX, number = houseAt(place.address, x).number;
      const press = async (which: RegExp) => {
        r.call!.answers.find((a) => which.test(a.label.en))!.run();
        await pass(r, 0.6);
      };
      // Gets up, goes to the door and looks up at the plate.
      r.walkTo(x + 1.2, 1.4);
      await pass(r, 3);
      stage.eyes.attend([...plateOf(place.address, houseAt(place.address, x), "number")], 1.5, 1);
      await pass(r, 1.5);
      const away = () => {
        const { ahead, camera } = stage.eyes, [hx, , hz] = r.inNeed().map((p) => [p.x, 0.3, p.z])[0];
        const dx = hx - camera.position.x, dz = hz - camera.position.z;
        return (Math.acos((dx * ahead.x + dz * ahead.z) / (Math.hypot(dx, dz) * Math.hypot(ahead.x, ahead.z))) * 180) / Math.PI;
      };
      expect(away()).toBeGreaterThan(60);
      await press(new RegExp(place.address.here));
      await press(new RegExp(`^${number}$`));
      await press(/^Yes/);
      await pass(r, 2.5);
      expect(away()).toBeLessThan(20);
      expect(offer(r, "go")?.next, r.view.options.map((o) => `${o.id}${o.next ? "*" : ""}`).join(" ")).toBe(true);
      r.end();
    }, 120000);

    it("the head goes back to him after the motorbike has torn past", async () => {
      const r = make.easy();
      await down(r);
      for (let i = 0; i < 80 && !offer(r, "go"); i++) await pass(r, 0.25);
      offer(r, "go")!.run();
      // Nobody has looked around, and nobody stops the rider.
      for (let i = 0; i < 120 && !r.log.some((e) => e.act === "check-safety"); i++) await pass(r, 0.25);
      expect(r.log.some((e) => e.verdict === "missed")).toBe(true);
      await pass(r, 5);
      const { ahead, camera } = stage.eyes, [he] = r.inNeed();
      const dx = he.x - camera.position.x, dz = he.z - camera.position.z;
      expect((dx * ahead.x + dz * ahead.z) / (Math.hypot(dx, dz) * Math.hypot(ahead.x, ahead.z))).toBeGreaterThan(0.8);
      expect(ahead.y).toBeLessThan(-0.4);
      r.end();
    }, 120000);

    it("somebody runs when the player tells the dispatcher so", async () => {
      const r = make.easy();
      await down(r);
      for (const id of ["look", "go", "shake", "breath"]) await take(r, id);
      for (let i = 0; i < 60 && !r.log.some((e) => e.act === "check-breathing"); i++) {
        r.view.question?.answers.find((a) => /gasp/.test(a.label.en))?.run();
        await pass(r, 0.25);
      }
      await take(r, "call");
      for (const d of r.number) r.call!.press(d);
      r.call!.dial();
      await pass(r, 3);
      const number = houseAt(place.address, (r as unknown as { whereX: number }).whereX).number;
      // He has shaken him and listened before he called, so he can tell both.
      const steps = [new RegExp(place.address.here), new RegExp(`^${number}$`), /^Yes/, /collapsed/, /does not react/, /gasps once/, /About 60/, /doing it right now/];
      const talk: string[] = [];
      for (let i = 0; i < 40 && r.call!.asks !== "aed"; i++) {
        const a = r.call!.answers.find((x) => steps.some((s) => s.test(x.label.en)));
        talk.push(`${r.call!.asks}: ${a?.label.en ?? r.call!.answers.map((x) => x.label.en).join(" / ")}`);
        if (["awake", "breathing"].includes(r.call!.asks ?? "")) expect(a, talk.at(-1)).toBeTruthy();
        a?.run();
        await pass(r, 1);
      }
      expect(r.call!.asks, talk.join(" | ")).toBe("aed");
      r.call!.answers.find((a) => /^Somebody runs/.test(a.label.en))!.run();
      await pass(r, 1);
      expect(r.log.some((e) => e.act === "send-for-aed" && e.who)).toBe(true);
      expect(r.call!.asks).not.toBe("aed");
      r.end();
    }, 120000);
  });
