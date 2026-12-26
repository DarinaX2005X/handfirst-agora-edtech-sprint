import * as THREE from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { fullAddress, houseAt, leadsTo, plateOf } from "../places/address";
import { lisbon } from "../places/lisbon";
import { saigon } from "../places/saigon";
import { Accident } from "./accident";
import { Arrest } from "./arrest";
import { Choking } from "./choking";
import type { Run } from "./run";
import { TIMES } from "./lines";
import { callAt } from "./situations";
import { loadPeople, stageOf } from "./stage.testing";
import type { Theatre } from "./theatre";

/**
 * "Where exactly are you?" can only be answered by looking around. So all answers have to be of one kind, the
 * true one has to hang in the street, and one has to be able to read it from where one stands.
 */
const make = { arrest: (s: Theatre) => new Arrest(s, "easy"), choking: (s: Theatre) => new Choking(s, "medium"), accident: (s: Theatre) => new Accident(s, "hard") };
const LANGS = ["en", "vi"] as const;

for (const place of [saigon, lisbon])
  describe(`the address in ${place.id}`, () => {
    const a = place.address;

    it.each([["cardiac-arrest", 2.6], ["choking", 1.05], ["bleeding", 1.7]] as const)("has four answers of one kind (%s)", (emergency, x) => {
      const s = callAt(a, emergency, x), house = houseAt(a, x);
      for (const lang of LANGS) {
        const texts = (topic: "street" | "number" | "near") => s.asks![topic]!.map((l) => l.text[lang]);
        for (const topic of ["street", "number", "near"] as const) {
          expect(texts(topic).length, topic).toBeGreaterThanOrEqual(4);
          expect(new Set(texts(topic)).size, topic).toBe(texts(topic).length);
        }
        // The first one is the true one, and no other leads the crew to him as well.
        expect(texts("number")[0]).toContain(house.number);
        for (const n of texts("number")) expect(n).toMatch(/^(Number|Số) \d+$/);
        texts("number").forEach((n, i) => expect(leadsTo(a, x, n), n).toBe(i === 0));
        texts("near").forEach((n, i) => expect(leadsTo(a, x, n), n).toBe(i === 0));
        texts("street").slice(1).forEach((n) => expect(leadsTo(a, x, `${house.number} ${n}`), n).toBe(false));
        expect(leadsTo(a, x, fullAddress(a, house)[lang])).toBe(true);
      }
    });

    it("gives nothing away by its length", () => {
      for (const [emergency, x] of [["cardiac-arrest", 2.6], ["choking", 1.05], ["bleeding", 1.7]] as const)
        for (const [topic, list] of Object.entries(callAt(a, emergency, x).asks!))
          for (const lang of LANGS) {
            const long = list!.map((l) => l.text[lang].length), [right, ...wrong] = long;
            expect(right, `${emergency} ${topic} ${lang}`).toBeLessThanOrEqual(Math.max(...wrong) * 1.35 + 3);
            expect(right, `${emergency} ${topic} ${lang}`).toBeGreaterThanOrEqual(Math.min(...wrong) * 0.65 - 3);
          }
    });
  });

it("packs the time of each place for the tourniquet", () => {
  expect(TIMES).toEqual([saigon.time, lisbon.time]);
});

describe("the plates can be read", () => {
  const stages = new Map<string, Theatre>();
  beforeAll(async () => {
    await loadPeople();
    for (const p of [saigon, lisbon]) stages.set(p.id, stageOf(p));
  }, 60000);
  /** Points of the screen that a letter has to be high at least. */
  const HIGH = 11;
  const screens = [["1024x640", 1024, 640, 58], ["390x844", 390, 844, 70]] as const;

  for (const place of [saigon, lisbon])
    for (const name of ["arrest", "choking", "accident"] as const)
      it.each(screens)(`${place.id}, ${name}: within a few steps on %s`, (_, w, h, fov) => {
        const r: Run = make[name](stages.get(place.id)!);
        const x = (r as unknown as { whereX: number }).whereX, house = houseAt(place.address, x);
        const free = r.stage.ways;
        for (const what of ["street", "number"] as const) {
          const plate = new THREE.Vector3(...plateOf(place.address, house, what));
          // How high the letters are in the world: a number fills half its plate, the street stands small below the name of the shop.
          const letter = what === "number" ? 0.17 : place.address.board ? 0.15 : 0.13;
          let best = Infinity;
          // From everywhere around him where one can stand.
          for (let px = x - 5; px <= x + 5; px += 0.25)
            for (let pz = 0.8; pz < 4.4; pz += 0.25) {
              if (!free.free(px, pz)) continue;
              const eye = new THREE.Vector3(px, 1.58, pz), to = plate.clone().sub(eye), far = to.length();
              // Boards hang flat on the wall: from the side their letters are squeezed together.
              const turned = place.address.plate === (plate as unknown) ? 1 : Math.abs(to.z) / far;
              const high = (letter / far) * (h / (2 * Math.tan((fov * Math.PI) / 360)));
              if (high < HIGH || turned < 0.45) continue;
              best = Math.min(best, Math.hypot(px - x, pz - r.stage.me.root.z));
            }
          void w;
          expect(best, `${what} at ${plate.toArray().map((v) => v.toFixed(1)).join(" ")}`).toBeLessThan(3.5);
        }
      });
});
