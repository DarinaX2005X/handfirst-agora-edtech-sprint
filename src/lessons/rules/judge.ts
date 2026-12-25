import { said } from "../say";
import { RULES } from "./acts";
import type { ActId, EmergencyId, Facts, Judgement, Rule, StateId } from "./types";

/** The states each emergency can pass through. Choking and bleeding can end in a cardiac arrest. */
export const STATES: Record<EmergencyId, readonly StateId[]> = {
  "cardiac-arrest": ["awake-unwell", "unresponsive-unchecked", "unresponsive-gasping", "unresponsive-not-breathing", "unresponsive-breathing", "answers-again"],
  choking: ["awake-coughing", "awake-cannot-cough", "choking-cleared", "unresponsive-unchecked", "unresponsive-gasping", "unresponsive-not-breathing", "unresponsive-breathing", "answers-again"],
  bleeding: ["awake-bleeding", "awake-bleeding-through", "awake-pale-confused", "bleeding-held", "unresponsive-unchecked", "unresponsive-gasping", "unresponsive-not-breathing", "unresponsive-breathing", "answers-again"],
};

function fits(rule: Rule, emergency: EmergencyId, state: StateId, act: ActId, facts: Facts): boolean {
  const done = facts.done ?? [];
  // A rule for another person or place needs that fact. Without it the ordinary case counts.
  const isTrue = (wanted: boolean | undefined, known: boolean | undefined) => wanted === undefined || known === wanted;
  return (
    rule.acts.includes(act) &&
    rule.states.includes(state) &&
    (!rule.emergency || rule.emergency.includes(emergency)) &&
    (!rule.after || rule.after.every((a) => done.includes(a))) &&
    (!rule.without || !rule.without.some((a) => done.includes(a))) &&
    (!rule.aed || rule.aed.includes(facts.aed ?? "none")) &&
    (!rule.helpers || (facts.helpers !== undefined && (rule.helpers === "some") === facts.helpers > 0)) &&
    (!rule.pushing || rule.pushing.includes(facts.pushing ?? "nobody")) &&
    (!rule.who || rule.who.includes(facts.who ?? "adult")) &&
    isTrue(rule.limb, facts.limb) &&
    isTrue(rule.object, facts.object) &&
    isTrue(rule.fell, facts.fell) &&
    isTrue(rule.danger, facts.danger) &&
    isTrue(rule.crew, facts.crew)
  );
}

const NOTHING = said("This changes nothing for him now.", "Việc này lúc này không giúp gì cho người bệnh.", "rcuk-first-aid");

/**
 * Is this act right in this state? The same question always gets the same answer.
 * "too-late" means: it was the right thing, and it came later than it should.
 */
export function judge(emergency: EmergencyId, state: StateId, act: ActId, facts: Facts = {}): Judgement {
  const rule = RULES.find((r) => fits(r, emergency, state, act, facts));
  if (!rule) return { verdict: "useless", why: NOTHING, whyKey: "nothing", skill: "compressions" };
  const late = rule.verdict === "right" && rule.within !== undefined && facts.seconds !== undefined && facts.seconds > rule.within.seconds;
  return { verdict: late ? "too-late" : rule.verdict, why: rule.why, whyKey: rule.key, skill: rule.skill };
}
