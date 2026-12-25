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
};
