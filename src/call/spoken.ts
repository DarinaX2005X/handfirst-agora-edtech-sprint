import { createCall } from "./call";
import { lineText, voiceKey, type LineId } from "./lines";
import { DISPATCHER } from "./lines/dispatcher";
import { situation, SITUATIONS } from "./situations";
import type { Lang } from "./types";

/**
 * What the dispatcher says in an emergency, found out by calling: many calls with true and with wrong
 * answers. What somebody brings about by free words beyond that is loaded when it is needed.
 */
export function spokenIn(id: string, lang: Lang): { text: string; key: string }[] {
  const out = new Map<string, string>();
  const s = situation(id);
  for (let n = 1; n <= 80; n++) {
    let seed = (n * 7919 * 104729) % 2147483647;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const call = createCall({ lang, situation: s, now: () => 0, random });
    call.onEvent((e) => {
      if (e.type === "dispatcher") for (const p of e.utterance.parts) if ("voice" in p) out.set(p.voice, p.text);
    });
    call.start();
    for (let i = 0; i < 45 && !call.state.mayHangUp && call.state.choices.length; i++) {
      const now = (call as unknown as { offered: { worth: string }[] }).offered;
      const good = now.findIndex((c) => c.worth === "good");
      const k = good >= 0 && random() < 0.75 ? good : Math.floor(random() * now.length);
      if (random() < 0.05) call.quiet();
      else void call.choose(call.state.choices[k].id);
    }
    call.hangUp();
  }
  return [...out].map(([key, text]) => ({ key, text }));
}
/** A call of the learner's own can go anywhere. */
export const spokenAnywhere = (lang: Lang) => (Object.keys(DISPATCHER) as LineId[]).map((id) => ({ text: lineText(id, lang, "n"), key: voiceKey(id, lang, "n") }));
/** In the street of the game a grown man lies on the ground, chokes or bleeds. Nobody gives birth there or burns himself. */
const NOT_THERE = /^(?:birth|burn|self|heat|sugar|poison|stroke|fit|water|chest|air|allergy|cold|watch|rest)\.|^heart\.(?:baby|child|pregnant|chair|drowned|breaths)|^choke\.(?:baby|chair|child|pull\.child)|^side\.(?:baby|pregnant|awake\.baby)|\.baby|\.child|\.woman$|\.pregnant$|^change\.fit|^ask\.last-well|^safe\.(?:water|violence|gas)|^may\.drink\.yes/;
export const spokenToAMan = (lang: Lang) => (Object.keys(DISPATCHER) as LineId[]).filter((id) => !NOT_THERE.test(id)).map((id) => ({ text: lineText(id, lang, "m"), key: voiceKey(id, lang, "m") }));
export const CALLS = SITUATIONS.map((s) => s.id);
