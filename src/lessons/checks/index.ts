import { CALL } from "./call";
import { CHILDREN } from "./children";
import { CHOKING } from "./choking";
import { HEART } from "./heart";
import type { Check, Topic } from "./types";
import { WOUNDS } from "./wounds";

export type { Check, Do, Topic } from "./types";

export const CHECKS: readonly Check[] = [...HEART, ...CHILDREN, ...WOUNDS, ...CHOKING, ...CALL];

export const checksFor = (topic: Topic) => CHECKS.filter((c) => c.topic === topic);

/**
 * The next check for a topic. One that the learner has not met comes first; when all are known, the one
 * that lies furthest back. `met` holds the ids in the order in which they were done. The answers come
 * shuffled, so that nobody remembers a place instead of a reason.
 */
export function nextCheck(topic: Topic, met: readonly string[], random: () => number = Math.random): Check {
  const all = checksFor(topic);
  const fresh = all.filter((c) => !met.includes(c.id));
  const check = fresh.length ? fresh[Math.floor(random() * fresh.length)] : all.reduce((a, b) => (met.lastIndexOf(a.id) <= met.lastIndexOf(b.id) ? a : b));
  const answers = [...check.answers];
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return { ...check, answers };
}
