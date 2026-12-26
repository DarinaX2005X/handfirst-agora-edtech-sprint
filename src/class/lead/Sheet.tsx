"use client";

import { useEffect } from "react";
import { Action } from "@/ui/Action";
import { useSay } from "@/words/say";
import { useDays } from "../days";
import type { LeadView } from "../types";
import { useClassWords } from "../words";
import styles from "./Sheet.module.css";

/**
 * A browser prints the address of the page at the edge of the paper, and here the address holds the key to
 * the class. It is taken away before the paper is made and comes back afterwards.
 */
function useKeylessPrint() {
  useEffect(() => {
    let address: string | null = null;
    const before = () => {
      if (!location.hash) return;
      address = location.href;
      history.replaceState(history.state, "", location.pathname);
    };
    const after = () => {
      if (address) history.replaceState(history.state, "", address);
      address = null;
    };
    addEventListener("beforeprint", before);
    addEventListener("afterprint", after);
    return () => {
      removeEventListener("beforeprint", before);
      removeEventListener("afterprint", after);
      after();
    };
  }, []);
}

/** Who has practised what, and when. What lies here on the screen is what the printer gives. */
export function Sheet({ view, now }: { view: LeadView; now: number }) {
  const t = useClassWords().lead.sheet;
  useKeylessPrint();
  const say = useSay();
  const days = useDays();
  const all = [...new Set(view.people.flatMap((p) => p.shown.map((s) => s.p)))];
  const skills = [...view.skills, ...all.filter((p) => !view.skills.includes(p))];
  const people = [...view.people].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className={styles.sheet} aria-labelledby="sheet-title">
      <div className={styles.words}>
        <h2 id="sheet-title">{t.title}</h2>
        <p>{t.line}</p>
        <Action onClick={() => print()} disabled={!people.length}>
          {t.print}
        </Action>
      </div>
      <article className={styles.paper} aria-label={t.head}>
        <header>
          <h3>{t.head}</h3>
          <dl>
            <div>
              <dt>{t.class}</dt>
              <dd>{view.name}</dd>
            </div>
            <div>
              <dt>{t.trainer}</dt>
              <dd>{view.lead}</dd>
            </div>
            <div>
              <dt>{t.day}</dt>
              <dd>{days.full(view.day!)}</dd>
            </div>
          </dl>
        </header>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.name}</th>
              {skills.map((p) => (
                <th key={p} scope="col">
                  {say.practice[p]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.name}</th>
                {skills.map((skill) => {
                  const on = [...new Set(p.shown.filter((s) => s.p === skill).map((s) => days.short(s.at)))];
                  return (
                    <td key={skill} data-none={!on.length || undefined}>
                      {on.length ? on.map((d) => <span key={d}>{d}</span>) : t.none}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <footer>
          <p>{t.foot}</p>
          <p>{t.made(days.full(now))}</p>
        </footer>
      </article>
    </section>
  );
}
