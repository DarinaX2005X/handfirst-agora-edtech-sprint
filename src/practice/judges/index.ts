import type { PracticeId, Recording, Way } from "../types";
import type { PracticeEvent, PracticeResult } from "../types";
import { BabyJudge } from "./baby";
import { BlowsJudge } from "./blows";
import { CompressionsJudge } from "./compressions";
import { DefibrillatorJudge } from "./defibrillator";
import type { Judge, JudgeSettings } from "./judge";
import { LedJudge } from "./led";
import { PhoneCompressionsJudge } from "./phone";
import { PressureJudge } from "./pressure";
import { ThrustsJudge } from "./thrusts";

export function judgeFor(id: PracticeId, way: Way, settings: JudgeSettings): Judge {
  if (way === "led") return new LedJudge(settings, id);
  switch (id) {
    case "compressions":
    case "child-compressions":
      return way === "phone" ? new PhoneCompressionsJudge(settings, id) : new CompressionsJudge(settings, id);
    case "back-blows":
      return new BlowsJudge(settings);
    case "abdominal-thrusts":
      return new ThrustsJudge(settings);
    case "baby-compressions":
      return new BabyJudge(settings);
    case "defibrillator-round":
      return new DefibrillatorJudge(settings);
    case "wound-pressure":
      return new PressureJudge(settings);
  }
  throw new Error(`Nothing can judge ${id} by ${way} yet`);
}

/** Judges a whole recording at once, for tests and for numbers about the method. */
export function judgeRecording(recording: Recording, settings: Partial<JudgeSettings> = {}): { events: PracticeEvent[]; result: PracticeResult } {
  const judge = judgeFor(recording.practice, recording.way, { aspect: recording.aspect, target: null, length: null, ...settings });
  const events: PracticeEvent[] = [];
  for (const look of recording.looks ?? []) {
    judge.look?.(look);
    events.push(...judge.takeEvents());
    if (judge.now.over) break;
  }
  for (const move of recording.moves ?? []) {
    judge.move?.(move);
    events.push(...judge.takeEvents());
    if (judge.now.over) break;
  }
  return { events, result: judge.finish() };
}
