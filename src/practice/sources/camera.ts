import type { PracticeId } from "../types";
import type { Source } from "./source";

/** The camera is being connected; until then a practice can only be replayed. */
export function cameraSource(_practice: PracticeId, _video: HTMLVideoElement | null): Source {
  return { stream: null, pause() {}, close() {}, start: async (tell) => tell({ type: "failed", failure: "not-loaded" }) };
}
