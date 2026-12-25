import type { Source } from "./source";

/** The motion sensor is being connected; until then a practice can only be replayed. */
export function phoneSource(): Source {
  return { stream: null, pause() {}, close() {}, start: async (tell) => tell({ type: "failed", failure: "not-loaded" }) };
}
