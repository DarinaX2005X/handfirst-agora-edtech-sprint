"use client";

import { SHELF } from "@/data/shelf";
import type { Standing } from "@/lib/standing";
import { useWords } from "@/words";
import styles from "./Head.module.css";

/** Whose room this is and how far he has come: one piece for each lesson, filled when it is done. */
export function Head({ state }: { state: Standing | null }) {
  const t = useWords().shelf;
  const all = `${SHELF.length}`;
  const done = state?.learned.size ?? 0;
  return (
    <header className={styles.head}>
      <h1>{t.title}</h1>
      <div className={styles.far}>
        <strong>{!state || state.blank || !done ? t.lessonsNew.replace("{all}", all) : t.lessons.replace("{n}", `${done}`).replace("{all}", all)}</strong>
        <span className={styles.pieces} aria-hidden="true">
          {SHELF.map((id, i) => (
            <i key={id} data-done={i < done || undefined} />
          ))}
        </span>
      </div>
    </header>
  );
}
