"use client";

import { useSyncExternalStore } from "react";
import { pageOf, SHELF } from "@/data/shelf";
import type { LessonId } from "@/lessons/types";
import { listen, snapshot } from "@/lib/learned";
import { ActionLink } from "@/ui/Action";
import { useWords } from "@/words";
import styles from "./Onward.module.css";

const NONE: never[] = [];

/** At the end of a lesson stands the next one that has not been done, with its picture, and the way to all of them. */
export function Onward({ from }: { from: LessonId }) {
  const words = useWords();
  const t = words.shelf;
  const all = useSyncExternalStore(listen, snapshot, () => NONE);
  const i = SHELF.indexOf(from);
  const next = [...SHELF.slice(i + 1), ...SHELF.slice(0, i)].find((id) => !all.some((m) => m.topic === id)) ?? null;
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
