"use client";

import type { Lesson } from "@/lessons/types";
import { SourceLine } from "@/ui/SourceLine";
import { useText, useWords } from "@/words";
import styles from "./More.module.css";

/** What does not belong into the steps and still has to be known: how to tell, other people, wrong advice, when to stop. */
export function More({ lesson }: { lesson: Lesson }) {
  const text = useText();
  const t = useWords().more;
  const { others, advice = [], stop, signs } = lesson;
  return (
    <section className={styles.more} aria-labelledby="more-title">
      <h2 id="more-title">{t.title}</h2>
      {/* When to stop and who needs something else come first: somebody in a hurry reads only the top. */}
      <div className={styles.halves}>
        <div>
          <h3>{t.stop}</h3>
          <ul className={styles.plain}>
            {stop.map((s) => (
              <li key={s.en}>
                {text(s)}
                <SourceLine of={s.sources} />
              </li>
            ))}
          </ul>
        </div>
        {signs.length > 0 && (
          <div>
            <h3>{t.signs[lesson.id]}</h3>
            <ul className={styles.plain}>
              {signs.map((s) => (
                <li key={s.text.en}>
                  {text(s.text)}
                  <SourceLine of={s.text.sources} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {others.length > 0 && (
        <>
          <h3>{t.others}</h3>
          <dl className={styles.others}>
            {others.map((o) => (
              <div key={text(o.who)}>
                <dt>{text(o.who)}</dt>
                <dd>
                  {text(o.text)}
                  <SourceLine of={o.text.sources} />
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {advice.length > 0 && (
        <>
          <h3>{t.advice}</h3>
          <p className={styles.think}>{t.think}</p>
          <ul className={styles.advice}>
            {advice.map((a) => (
              <li key={a.id}>
                <details>
                  <summary>
                    <b>{t.wrong}</b> {text(a.shout)}
                  </summary>
                  <strong>{text(a.reply)}</strong>
                  <div>{text(a.why)}</div>
                  <SourceLine of={a.why.sources} />
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
