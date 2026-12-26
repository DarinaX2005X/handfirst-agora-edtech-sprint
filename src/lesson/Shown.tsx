"use client";

import { shown } from "@/lessons/shown";
import type { PracticeResult } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useText, useWords } from "@/words";
import styles from "./Shown.module.css";

/** After an example: what she did, and the way to one's own hands. The learner has only watched, so nothing here is about him. */
export function Shown({ result, again, back }: { result: PracticeResult; again: () => void; back: () => void }) {
  const t = useWords().practice;
  const text = useText();
  return (
    <section className={styles.shown} aria-labelledby="shown-title">
      <div>
        <h1 id="shown-title">{t.result.exampleTitle}</h1>
        {shown(result).map((line) => (
          <p key={line.en}>{text(line)}</p>
        ))}
        <div className={styles.outs}>
          <Action size="large" onClick={back}>
            {t.title}
          </Action>
          <button type="button" onClick={again}>
            {t.watchAgain}
          </button>
        </div>
      </div>
    </section>
  );
}
