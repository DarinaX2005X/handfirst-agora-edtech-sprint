import { beforeAll, describe, expect, it } from "vitest";
import { LAYER } from "../engine/layers";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";

/** What one has before the eyes: he is in the picture whenever it is about him, and nobody stands on him. */
const STEP = 1 / 15;
const offer = (r: Run, id: string) => r.view.options.find((o) => o.id === id);
function pass(r: Run, seconds: number, hands: (r: Run) => void = () => undefined, until: () => boolean = () => false) {
  for (let i = 0; i < seconds / STEP && !r.over && !until(); i++) {
    hands(r);
    r.update(STEP);
  }
}
const take = (r: Run, id: string) => {
  pass(r, 30, (x) => {
    offer(x, "stop-it")?.run();
    x.view.question?.answers.find((a) => /^One gasp/.test(a.label.en))?.run();
  }, () => !!offer(r, id));
  expect(offer(r, id), `${id} among ${r.view.options.map((o) => o.id).join(" ")}`).toBeTruthy();
  offer(r, id)!.run();
  pass(r, 0.4);
};
const push = (r: Run) => r.press(Math.floor(r.now * 3.7) % 2 === 0);

for (const place of [saigon, lisbon])
  describe(place.id, () => {
    let stage: Theatre;
    beforeAll(async () => {
      await loadPeople();
      stage = stageOf(place);
    }, 60000);
    const make = { easy: () => new Arrest(stage, "easy"), medium: () => new Choking(stage, "medium"), hard: () => new Accident(stage, "hard") };

    /** How far the eyes look past his chest, in degrees. */
    const past = (r: Run) => {
      const { ahead, camera } = stage.eyes, { x, z } = r.frame;
      const d = [x - camera.position.x, 0.2 - camera.position.y, z - camera.position.z];
      return (Math.acos((d[0] * ahead.x + d[1] * ahead.y + d[2] * ahead.z) / Math.hypot(...d)) * 180) / Math.PI;
    };

    it("the crew gets a glance of a second, and then the eyes are on him again", () => {
      const r = make.easy();
      for (const id of ["look", "go", "shake"]) take(r, id);
      pass(r, 4);
      r.select("cook");
      take(r, "ask-call");
      for (const id of ["correct", "breath", "push"]) take(r, id);
      pass(r, 260, push, () => r.phase === "crew");
      expect(r.phase).toBe("crew");
      let away = 0;
      pass(r, 12, (x) => {
        push(x);
        if (past(x) > 35) away += STEP;
      });
      expect(away, "seconds").toBeLessThan(1.6);
      expect(past(r)).toBeLessThan(35);
      r.end();
    }, 60000);

    it("nobody praises the pushing once they have asked to stand clear", () => {
      const r = make.easy();
      for (const id of ["look", "go", "shake"]) take(r, id);
      pass(r, 4);
      r.select("cook");
      take(r, "ask-call");
      for (const id of ["correct", "breath", "push"]) take(r, id);
      pass(r, 280, push, () => !!offer(r, "clear"));
      expect(offer(r, "clear")).toBeTruthy();
      pass(r, 0.3, push);
      expect(r.view.push).toBeNull();
      // Whoever does not hear it is led away, and it goes on.
      pass(r, 90, (x) => {
        push(x);
        x.view.question?.answers[0].run();
      });
      expect(r.over || r.view.push?.other, r.phase).toBeTruthy();
      r.end();
    }, 60000);

    it.each(["easy", "medium", "hard"] as const)("nobody stands or walks where somebody lies (%s)", (level) => {
      for (let n = 0; n < 3; n++) {
        const r = make[level]();
        pass(r, 70, () => undefined, () => r.phase === "down");
        let lain = 0;
        pass(r, level === "medium" ? 120 : 45, () => {
          if (!stage.ways.lies(r.frame.x, r.frame.z)) return;
          lain += STEP;
          if (lain < 1.6) return;
          for (const part of stage.cast) {
            const a = stage.actors.get(part.id)!;
            // Whoever belongs to him kneels at his head.
            if (!a.visible || a === r.him || !a.upright || ["daughter", "friend"].includes(part.id)) continue;
            // The body itself, without the margin that is kept around it.
            const dx = a.root.x - r.frame.x, dz = a.root.z - r.frame.z, c = Math.cos(r.frame.yaw), s = Math.sin(r.frame.yaw);
            const u = c * dx - s * dz, v = s * dx + c * dz;
            expect(u > -0.75 && u < 1.0 && Math.abs(v) < 0.24, `${part.id} at ${u.toFixed(2)} ${v.toFixed(2)}, ${lain.toFixed(1)} s after the fall`).toBe(false);
          }
        });
        expect(lain, "somebody lies there").toBeGreaterThan(5);
        r.end();
      }
    }, 120000);

    it("whoever is held is seen, however near he is to the eyes", () => {
      const r = make.medium();
      pass(r, 70, () => undefined, () => r.phase === "down");
      for (const id of ["go", "blows"]) take(r, id);
      const drawn = new Set<number>(), show = stage.crowd.show.bind(stage.crowd);
      stage.crowd.show = (row, figure, fineness, layer) => {
        if (layer === LAYER.eye) drawn.add(row);
        show(row, figure, fineness, layer);
      };
      pass(r, 1);
      expect(r.view.strike).toBeTruthy();
      expect(drawn.has(r.him.row)).toBe(true);
      stage.crowd.show = show;
      r.end();
    }, 60000);

    it("with both hands on him nobody dials: somebody else is asked to call", () => {
      for (const level of ["medium", "hard"] as const) {
        const r = make[level]();
        pass(r, 70, () => undefined, () => r.phase === "down");
        for (const id of level === "hard" ? ["go", "press"] : ["go", "blows"]) take(r, id);
        pass(r, 1);
        expect(r.view.strike, "the hands are busy").toBeTruthy();
        expect(offer(r, "call")).toBeUndefined();
        offer(r, "send-call")!.run();
        pass(r, 1);
        expect(r.view.strike, "and stay where they are").toBeTruthy();
        expect(r.log.some((e) => e.act === "send-someone-to-call" && e.who)).toBe(true);
        r.end();
      }
    }, 60000);
  });
