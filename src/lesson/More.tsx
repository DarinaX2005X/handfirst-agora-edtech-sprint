"use client";

import type { Lesson } from "@/lessons/types";
import { SourceLine } from "@/ui/SourceLine";
import { useText, useWords } from "@/words";
import styles from "./More.module.css";

/** What does not belong into the steps and still has to be known: other people, wrong advice, and when to stop. */
export function More({ lesson }: { lesson: Lesson }) {
  const text = useText();
  const t = useWords().more;
  const { others, advice = [], stop, signs } = lesson;
  return (
    <section className={styles.more} aria-labelledby="more-title">
      <h2 id="more-title">{t.title}</h2>
      <div className={styles.halves}>
        {others.length > 0 && (
          <div>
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
          </div>
        )}
        <div>
          {advice.length > 0 && (
            <>
              <h3>{t.advice}</h3>
              <ul className={styles.advice}>
                {advice.map((a) => (
                  <li key={a.id}>
                    <q>{text(a.shout)}</q>
                    <q>{text(a.reply)}</q>
                    <div>
                      {text(a.why)}
                      <SourceLine of={a.why.sources} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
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
      </div>
      {signs.length > 0 && (
        <>
          <h3>{t.signs}</h3>
          <ul className={styles.signs}>
            {signs.map((s) => (
              <li key={s.text.en}>
                {text(s.text)}
                <SourceLine of={s.text.sources} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
