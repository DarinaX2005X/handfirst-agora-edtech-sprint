"use client";

import { useEffect, useRef, useState } from "react";
import { NUMBERS, type Country } from "@/data/numbers";
import { CLAIMS } from "@/data/sources";
import { SourceLine } from "@/ui/SourceLine";
import { en } from "@/words/en";
import styles from "./Call.module.css";

/** Time for one word of an answer, and for the operator to ask the next question. */
const WORD = 210;
const ASK = 900;

export function Call() {
  const t = en.call;
  const [country, setCountry] = useState<Country>("vn");
  const root = useRef<HTMLElement>(null);
  // The talk as one line of time: which turn it is, and how many words have been said.
  const [turn, setTurn] = useState(0);
  const [said, setSaid] = useState(99);
  const now = NUMBERS.find((n) => n.id === country)!;
  const turns = t.turns;

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    let i = 0;
    let w = 0;
    const step = () => {
      const words = turns[i].answer.split(" ").length;
      if (w < words) {
        w++;
        setSaid(w);
        timer = setTimeout(step, w === 1 ? WORD : WORD * (0.8 + Math.random() * 0.5));
      } else {
        const over = i === turns.length - 1;
        timer = setTimeout(
          () => {
            i = over ? 0 : i + 1;
            w = 0;
            setTurn(i);
            setSaid(0);
            timer = setTimeout(step, ASK);
          },
          over ? 5200 : 1100,
        );
      }
    };
    const watch = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (!e.isIntersecting) return;
        i = 0;
        w = 0;
        setTurn(0);
        setSaid(0);
        timer = setTimeout(step, ASK);
      },
      { threshold: 0.3 },
    );
    watch.observe(el);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [turns]);

  const { ask, answer } = turns[turn];
  const words = answer.split(" ");
  return (
    <section id="call" ref={root} className={styles.call} aria-labelledby="call-title">
      <div className={styles.words}>
        <h2 id="call-title">{t.title}</h2>
        <p>{t.line}</p>
        <p>{t.speaker}</p>
        <SourceLine of={CLAIMS["call.facts"]} />
        <div className={styles.countries} role="radiogroup" aria-label={t.where}>
          {NUMBERS.map((n) => (
            <button key={n.id} type="button" role="radio" aria-checked={n.id === country} onClick={() => setCountry(n.id)}>
              <span>{t.countries[n.id]}</span>
              <b>{n.number}</b>
            </button>
          ))}
        </div>
        <SourceLine of={[now.source]}>{country === "vn" ? t.vietnamese : null}</SourceLine>
      </div>
      <div className={styles.talk}>
        <div className={styles.phone}>
          <p className={styles.number}>{now.number}</p>
          <p className={styles.speakerOn}>{t.speakerOn}</p>
          <p className={styles.ask}>{ask}</p>
          <p className={styles.answer}>
            <span className="unseen">{answer}</span>
            <span aria-hidden="true">
              {words.map((word, i) => (
                <i key={`${turn}-${i}`} data-said={i < said || undefined}>
                  {word}{" "}
                </i>
              ))}
            </span>
          </p>
        </div>
        <ol className={styles.facts}>
          {turns.map((x, i) => {
            const known = i < turn || (i === turn && said >= x.answer.split(" ").length);
            return (
              <li key={x.fact} data-known={known || undefined}>
                <h3>{x.fact}</h3>
                <p>{x.short}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
