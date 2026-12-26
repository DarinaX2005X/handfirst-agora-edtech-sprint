"use client";

import type { CSSProperties } from "react";
import type { Standing } from "@/lib/standing";
import { useWords } from "@/words";
import { agree } from "@/words/count";
import styles from "./Facts.module.css";

/** Three true things about where somebody stands. Whoever is new reads here what he needs. */
export function Facts({ state, first, day }: { state: Standing | null; first: number; day: (days: number) => string }) {
  const words = useWords();
  const t = words.shelf;
  // What is due is being asked right above, so here stands the one after it.
  const next = state?.asked.find((a) => !state.fresh[a.topic].due);
  const facts: [value: string, line: string][] =
    !state || !state.days
      ? [
          [t.needTime.replace("{n}", `${first}`), t.needTimeLine],
          [t.needThing, t.needThingLine],
          [t.needNothing, t.needNothingLine],
        ]
      : [
          [agree(t.days.replace("{n}", `${state.days}`)), t.daysLine],
          ...(state.pace !== null ? [[`${Math.round(state.pace)}`, t.paceLine] as [string, string]] : []),
          ...(next ? [[day(next.next), t.askedLine.replace("{name}", words.progress.names[next.topic])] as [string, string]] : []),
        ];
  return (
    <dl className={styles.facts} aria-label={t.facts} style={{ "--many": facts.length } as CSSProperties}>
      {facts.map(([value, line]) => (
        <div key={line}>
          <dt>{line}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
