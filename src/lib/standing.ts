import { SHELF, TOPICS, type Card } from "@/data/shelf";
import type { Topic } from "@/lessons/checks/types";
import type { LessonId } from "@/lessons/types";
import { type Fresh, freshness, type Mark } from "./learned";
import type { Run } from "./runs";
import type { Stay, Stays } from "./steps";

/** The one thing to do now. */
export type Now =
  | { kind: "new" }
  | { kind: "due"; topic: Topic }
  /** `at` is the first task that is not done. `left` is told when tasks were skipped on the way. */
  | { kind: "middle"; card: Card; stay: Stay; at: number; left: number | null }
  | { kind: "next"; card: Card }
  | { kind: "rest" };

export interface Standing {
  /** Nothing has been done here yet. */
  blank: boolean;
  fresh: Record<string, Fresh>;
  /** Lessons in which every task was done. The practice on the cushion is a thing of its own. */
  learned: ReadonlySet<LessonId>;
  now: Now;
  /** What will be asked, the soonest first. */
  asked: { topic: Topic; next: number }[];
  /** The speed of the last practice in which one was measured. */
  pace: number | null;
  /** On how many days something was done. */
  days: number;
}

/** What somebody has learned, what he is about to forget and what comes next. All of it follows from what he has really done. */
export function standing(all: readonly Mark[], runs: readonly Run[], stays: Stays, cards: readonly Card[], now: number): Standing {
  const fresh = Object.fromEntries(TOPICS.map((t) => [t, freshness(all, t, now)]));
  const learned = new Set(SHELF.filter((id) => all.some((m) => m.topic === id && m.how === "lesson")));
  const asked = TOPICS.filter((t) => fresh[t].last !== null)
    .map((topic) => ({ topic, next: fresh[topic].next, full: fresh[topic].full }))
    .sort((a, b) => a.next - b.next || a.full - b.full);
  const begun = Object.entries(stays) as [LessonId, Stay][];
  const middle = begun.filter(([id]) => !learned.has(id)).sort((a, b) => b[1].at - a[1].at)[0];
  const card = middle && cards.find((c) => c.id === middle[0]);
  const where = card ? place(card, middle[1]) : null;
  // What was only practised counts as met: the next lesson is one that has not been touched at all.
  const next = cards.find((c) => fresh[c.id].last === null) ?? cards.find((c) => !learned.has(c.id));
  const blank = !all.length && !card;
  return {
    blank,
    fresh,
    learned,
    asked,
    now: asked.some((a) => fresh[a.topic].due)
      ? { kind: "due", topic: asked.find((a) => fresh[a.topic].due)!.topic }
      : card && where
        ? { kind: "middle", card, stay: middle[1], ...where }
        : blank
          ? { kind: "new" }
          : next
            ? { kind: "next", card: next }
            : { kind: "rest" },
    pace: [...runs].reverse().find((r) => typeof r.values.rate === "number")?.values.rate ?? null,
    days: new Set(all.map((m) => new Date(m.at).toDateString())).size,
  };
}

/** Where a lesson that was begun goes on: at the first task that is not done. */
function place({ steps }: Pick<Card, "steps">, stay: Stay): { at: number; left: number | null } | null {
  const reached = steps.findIndex((s) => s.id === stay.step);
  const at = steps.findIndex((s) => !stay.done.includes(s.id));
  if (reached < 0 || at < 0) return null;
  const last = Math.max(reached, ...steps.map((s, i) => (stay.done.includes(s.id) ? i : -1)));
  return { at, left: at < last ? steps.filter((s) => !stay.done.includes(s.id)).length : null };
}

/** How a lesson stands, in one of four plain states. `parts` says of each task whether it is done. */
export type State = { kind: "new" } | { kind: "step"; at: number; left: number | null; parts: boolean[] } | { kind: "done"; ago: number } | { kind: "repeat" };

export function stateOf(card: Pick<Card, "id" | "steps"> | "call", state: Standing, stays: Stays): State {
  const id = card === "call" ? "call" : card.id;
  const f = state.fresh[id];
  if (card === "call") return f.due ? { kind: "repeat" } : f.last !== null ? { kind: "done", ago: f.ago } : { kind: "new" };
  if (state.learned.has(card.id)) return f.due ? { kind: "repeat" } : { kind: "done", ago: f.ago };
  const stay = stays[card.id];
  const where = stay && place(card, stay);
  return where ? { kind: "step", at: where.at + 1, left: where.left, parts: card.steps.map((s) => stay.done.includes(s.id)) } : { kind: "new" };
}

/** One thing that was done, for the list of the last ones. */
export interface Past {
  topic: Topic;
  at: number;
  what: "lesson" | "right" | "wrong" | "callGood" | "callOff" | "practice";
  /** What was measured, when it was a practice. */
  run?: Run;
}

/** What was done last, the newest first. */
export function recent(all: readonly Mark[], runs: readonly Run[], most = 5): Past[] {
  return [...all]
    .sort((a, b) => b.at - a.at)
    .slice(0, most)
    .map(({ topic, at, how, good }) => ({
      topic,
      at,
      what: how === "lesson" ? "lesson" : how === "check" ? (good ? "right" : "wrong") : how === "call" ? (good ? "callGood" : "callOff") : "practice",
      run: how === "practice" ? runs.find((r) => r.at === at && r.practice === topic) : undefined,
    }));
}
