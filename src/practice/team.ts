import { TeamJudge } from "./judges/team";
import { Session } from "./session";
import type { Practice, PracticeOptions } from "./types";

/**
 * Several people around one cushion, one after another: one stream of pushes, whoever gives them,
 * with the side of the picture they came from. It never ends by itself. The models are asked until the
 * first of them has been seen pushing; after that only the movement of the picture counts, whoever makes it.
 */
export function createTeam(options: Pick<PracticeOptions, "video" | "replay" | "replaySpeed" | "record"> = {}): Practice {
  return new Session("compressions", { ...options, way: "camera", target: null, length: null }, { judge: (settings) => new TeamJudge(settings, options.replay?.from === "computed") });
}
