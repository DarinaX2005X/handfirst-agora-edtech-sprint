import type { PracticeId, PracticeInfo, ThingCode } from "./types";

/**
 * The practices that exist and can be opened. A skill is added here only when its practice works.
 * The first way is the usual one.
 */
export const PRACTICES: Partial<Record<PracticeId, PracticeInfo>> = {
  compressions: practice("compressions", ["cushion", "floor"], { ways: ["camera", "phone"], length: 60000, tried: "films" }),
  "child-compressions": practice("child-compressions", ["small-cushion", "floor"], { ways: ["camera", "phone"], length: 60000, tried: "close" }),
  "baby-compressions": practice("baby-compressions", ["small-cushion"], { length: 60000, loads: 19, tried: "close" }),
  "defibrillator-round": practice("defibrillator-round", ["cushion", "two-sheets", "floor"], { tried: "close" }),
  "wound-pressure": practice("wound-pressure", ["towel", "cushion"], { length: 60000, tried: "calculated" }),
  "back-blows": practice("back-blows", ["cushion", "chair"], { ways: ["camera", "led"], target: 5, tried: "close" }),
  "abdominal-thrusts": practice("abdominal-thrusts", ["cushion"], { ways: ["led"], target: 5, loads: 0, tried: "nothing" }),
};

function practice(id: PracticeId, things: ThingCode[], rest: Partial<PracticeInfo> & Pick<PracticeInfo, "tried">): PracticeInfo {
  return { id, things, ways: ["camera"], target: null, length: null, loads: 17, ...rest };
}
