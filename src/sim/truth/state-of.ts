import type { Outside } from "@/body/types";
import type { StateId, StateRule, Truth } from "./schema";

const has = <T>(list: readonly T[] | undefined, value: T): boolean => list === undefined || list.includes(value);

const fits = (rule: StateRule, o: Outside): boolean => {
  const signs = o.signs.map((s) => s.id);
  return (
    has(rule.consciousness, o.consciousness) &&
    (rule.normalBreathing === undefined || rule.normalBreathing === o.breathing.normal) &&
    has(rule.breathing, o.breathing.kind) &&
    has(rule.speech, o.speech) &&
    (rule.anySign === undefined || rule.anySign.some((s) => signs.includes(s))) &&
    (rule.noSign === undefined || !rule.noSign.some((s) => signs.includes(s)))
  );
};

/** Reads the state off what can be seen from outside. The first rule that fits wins. */
export const stateOf = (truth: Truth, outside: Outside): StateId | undefined =>
  truth.rules.find((rule) => fits(rule, outside))?.state;
