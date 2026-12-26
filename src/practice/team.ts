import { TeamJudge } from "./judges/team";
import { Session } from "./session";
import type { Practice, PracticeOptions } from "./types";

/**
 * Several people around one cushion, one after another: one stream of pushes, whoever gives them,
 * with the side of the picture they came from. It never ends by itself, and it needs no model, so
 * nothing has to be loaded.
 */
export function createTeam(options: Pick<PracticeOptions, "video" | "replay" | "replaySpeed" | "record"> = {}): Practice {
  return new Session("compressions", { ...options, way: "camera", target: null, length: null }, { judge: (settings) => new TeamJudge(settings), models: false });
}
