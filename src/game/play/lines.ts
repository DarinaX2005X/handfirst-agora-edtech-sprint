import { lineText, LINES as DISPATCHER, type LineId } from "@/call";
import { SHOUTS } from "@/lessons/rules";
import { LISBON } from "../places/lisbon.words";
import type { Text } from "./types";
import { A, C, CALL, fill, W } from "./words";

/**
 * Everything that can be heard in the game, as plain data: the tool that packs the recordings reads it, too.
 * Two packs, because they are needed at different times.
 */

/** Who shouts what, and after how many seconds. Some of it is right. */
export const ADVICE_BY = {
  choking: [["drink-it-down", "friend", 6], ["swallow-rice", "granny", 26], ["finger-in-mouth", "cook", 40]],
  bleeding: [["tobacco-on-wound", "cook", 24], ["take-my-motorbike", "driver", 40], ["press-harder", "nurse", 12], ["let-me-see", "eater", 56], ["loosen-tourniquet", "filmer", 90]],
} as const satisfies Record<string, readonly (readonly [id: string, who: string, at: number])[]>;
/** Shouted by the mechanic when somebody holds the phone in one hand. */
export const ON_SPEAKER = "phone-on-speaker";

export const shout = (id: string) => SHOUTS.find((s) => s.id === id)!;
const shouted = [...ADVICE_BY.choking, ...ADVICE_BY.bleeding].map(([id]) => id as string).concat(ON_SPEAKER);

/** What the clock says in the two places, for the time that is written on a tourniquet. */
export const TIMES = ["18:47", "09:24"] as const;

/** The people in the street, in both places. Whoever is quick hears any of them within half a minute, so the opening waits for them. */
export const STREET: Text[] = [W, C, A, CALL, LISBON.W, LISBON.A].flatMap((group) => Object.values(group) as Text[]).concat(shouted.flatMap((id) => [shout(id).shout, shout(id).reply]), TIMES.map((time) => fill(A.meTime, { time })));

/** The dispatcher speaks about a man, for he is one in every emergency here. Nobody reaches him in the first ten seconds, so he comes in the background. */
export const DISPATCH: Text[] = (Object.keys(DISPATCHER) as LineId[]).map((id) => ({ en: lineText(id, "en", "m"), vi: lineText(id, "vi", "m") }));

/** The packs by their names, as the tool builds them and as the game asks for them. */
export const PACKS = { "game-street": STREET, "game-dispatcher": DISPATCH } as const;
