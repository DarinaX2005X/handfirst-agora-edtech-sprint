"use client";

import { useSyncExternalStore } from "react";
import { pageOf, SHELF } from "@/data/shelf";
import type { LessonId } from "@/lessons/types";
import { listen, snapshot } from "@/lib/learned";
import { Action, ActionLink } from "@/ui/Action";
import { useWords } from "@/words";
import { agree } from "@/words/count";
import styles from "./Onward.module.css";

const NONE: never[] = [];

/**
 * At the end of a lesson stands the next one that has not been done, with its picture, and the way to all of them. As
 * long as tasks of this lesson are open, they come first.
 */
export function Onward({ from, open, back }: { from: LessonId; open: string[]; back: () => void }) {
  const words = useWords();
  const t = words.shelf;
  const all = useSyncExternalStore(listen, snapshot, () => NONE);
  const i = SHELF.indexOf(from);
  const next = [...SHELF.slice(i + 1), ...SHELF.slice(0, i)].find((id) => !all.some((m) => m.topic === id)) ?? null;
  if (open.length && !all.some((m) => m.topic === from && m.how === "lesson"))
    return (
      <section className={styles.onward} aria-labelledby="onward-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/shelf/${from}.webp`} alt="" width={640} height={560} loading="lazy" />
        <div>
          <h2 id="onward-title">{agree(t.states.left.replace("{n}", `${open.length}`))}</h2>
          <p>{open.join(", ")}</p>
          <div className={styles.outs}>
            <Action onClick={back}>{t.doOpen}</Action>
            <ActionLink href="/lessons" tone="wall">
              {t.toAll}
            </ActionLink>
          </div>
        </div>
      </section>
    );
  return (
    <section className={styles.onward} aria-labelledby="onward-title">
      {next && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/shelf/${next}.webp`} alt="" width={640} height={560} loading="lazy" />
      )}
      <div>
        <h2 id="onward-title">{next ? t.when[next] : t.allDone}</h2>
        {next && <p>{t.nextUp.replace("{name}", words.progress.names[next])}</p>}
        <div className={styles.outs}>
          {next && <ActionLink href={pageOf(next)}>{words.progress.openLesson}</ActionLink>}
          <ActionLink href="/lessons" tone={next ? "wall" : "shirt"}>
            {t.toAll}
          </ActionLink>
        </div>
      </div>
    </section>
  );
}
