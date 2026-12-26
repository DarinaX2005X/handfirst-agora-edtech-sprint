"use client";

import { pageOf, TOPICS } from "@/data/shelf";
import type { Topic } from "@/lessons/checks/types";
import type { Standing } from "@/lib/standing";
import type { Stays } from "@/lib/steps";
import { Action } from "@/ui/Action";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import styles from "./Cushions.module.css";
import { Pillow } from "./Pillow";

/** One cushion for each skill. It sinks from day to day, and below them stands who is asked next, and when. */
export function Cushions({ state, stays, here, at, pick, day }: { state: Standing; stays: Stays; here: boolean; at: Topic | null; pick: (topic: Topic) => void; day: (days: number) => string }) {
  const words = useWords();
  const t = words.progress;
  const says = (topic: Topic) => {
    const f = state.fresh[topic];
    // The card of a begun lesson says at which step. Here it is enough that it has begun.
    if (here && f.last === null && topic !== "call" && stays[topic]) return words.shelf.states.begun;
    return !here || f.last === null ? words.shelf.states.new : f.due ? words.shelf.states.repeat : day(-f.ago);
  };
  const next = here ? state.asked.slice(0, 3) : [];
  return (
    <section className={styles.cushions} aria-labelledby="shelf-cushions">
      <h2 id="shelf-cushions">{words.shelf.fresh}</h2>
      <p>{words.shelf.freshLine}</p>
      <ul className={styles.pile}>
        {TOPICS.map((topic) => {
          const f = state.fresh[topic];
          const never = !here || f.last === null;
          const inside = (
            <>
              {/* A cushion that nobody has filled yet waits in its full size, but dark. */}
              <Pillow full={never ? 1 : f.full} never={never} />
              <strong>{t.names[topic]}</strong>
              <span>{says(topic)}</span>
            </>
          );
          return (
            <li key={topic} data-topic={topic} data-due={(here && f.due) || undefined}>
              {never ? (
                <Way href={pageOf(topic)}>{inside}</Way>
              ) : (
                <button type="button" aria-pressed={topic === at} onClick={() => pick(topic)}>
                  {inside}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {next.length > 0 && (
        <div className={styles.next}>
          <h3>{words.shelf.asked}</h3>
          <dl>
            {next.map(({ topic, next: days }) => (
              <div key={topic}>
                <dt>{t.names[topic]}</dt>
                <dd>{day(days)}</dd>
              </div>
            ))}
          </dl>
          {!state.fresh[next[0].topic].due && (
            <Action tone="floor" small wide onClick={() => pick(next[0].topic)}>
              {t.askNow}
            </Action>
          )}
        </div>
      )}
    </section>
  );
}
