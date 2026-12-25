import type { PracticeId, PracticeInfo } from "./types";

/** The practices that exist and can be opened. A skill is added here only when its practice works. */
export const PRACTICES: Partial<Record<PracticeId, PracticeInfo>> = {
  compressions: {
    id: "compressions",
    ways: ["camera", "phone"],
    things: ["cushion", "floor"],
    target: null,
    length: 60000,
    loads: 17,
  },
  "child-compressions": {
    id: "child-compressions",
    ways: ["camera", "phone"],
    things: ["small-cushion", "floor"],
    target: null,
    length: 60000,
    loads: 17,
  },
  "defibrillator-round": {
    id: "defibrillator-round",
    ways: ["camera"],
    things: ["cushion", "two-sheets", "floor"],
    target: null,
    length: null,
    loads: 17,
  },
  "back-blows": {
    id: "back-blows",
    ways: ["camera"],
    things: ["cushion", "chair"],
    target: 5,
    length: null,
    loads: 17,
  },
  "wound-pressure": {
    id: "wound-pressure",
    ways: ["camera"],
    things: ["towel", "cushion"],
    target: null,
    length: 60000,
    loads: 17,
  },
};
