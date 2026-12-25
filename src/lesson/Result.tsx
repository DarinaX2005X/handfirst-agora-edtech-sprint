"use client";

import type { Run } from "@/lib/runs";
import { say } from "@/practice";
import type { Finding, PracticeResult } from "@/practice/types";
import { Action } from "@/ui/Action";
import { Beats } from "@/ui/Beats";
import { useWords } from "@/words";
import styles from "./Result.module.css";

type Props = { result: PracticeResult; example?: boolean; earlier?: Run; again: () => void; back: () => void };

/** What was measured, what to change, and what nothing here can measure. */
export function Result({ result, example, earlier, again, back }: Props) {
  const words = useWords();
  const t = words.practice;
  const r = t.result;
  const few = result.reps.length < 10;
  const of = (verdict: Finding["verdict"]) => result.findings.filter((f) => f.verdict === verdict);
  const rate = result.findings.find((f) => f.id === "rate")?.value ?? null;
  const advice = (f: Finding) => {
    const key = f.id === "rate" ? ((f.value ?? 0) < (f.goal?.min ?? 100) ? "rate-below" : "rate-above") : f.id;
    return key in t.advice ? t.advice[key as keyof typeof t.advice] : null;
  };
  const good = of("good");
  const change = of("not-yet");
  const unsure = of("unsure");
  return (
    <section className={styles.result} aria-labelledby="result-title">
      <header>
        <h1 id="result-title">{example ? r.exampleTitle : r.title}</h1>
        {few ? (
          <p>{r.few}</p>
        ) : (
          <p className={styles.main}>
            <strong>{result.reps.length}</strong>
            <span>{words.board.pushes}</span>
            {rate !== null && (
              <>
                <strong>{Math.round(rate)}</strong>
                <span>{words.pace.unit}</span>
              </>
            )}
          </p>
        )}
        {earlier && !few && (
          <p className={styles.last}>
            {r.last}: {earlier.count} {words.board.pushes}
            {earlier.rate !== null && `, ${Math.round(earlier.rate)} ${words.pace.unit}`}
          </p>
        )}
      </header>
      {!few && <Beats reps={result.reps} label={words.board.beats} />}
      {!few && (
        <div className={styles.columns}>
          {change.length > 0 && (
            <div className={styles.change}>
              <h2>{r.change}</h2>
              <ul>
                {change.map((f) => (
                  <li key={f.id}>
                    <Row f={f} />
                    <p>{advice(f)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {good.length > 0 && (
            <div className={styles.good}>
              <h2>{r.good}</h2>
              <ul>
                {good.map((f) => (
                  <li key={f.id}>
                    <Row f={f} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className={styles.blind}>
            {unsure.length > 0 && (
              <>
                <h2>{r.unsure}</h2>
                <ul>
                  {unsure.map((f) => (
                    <li key={f.id}>{say.finding[f.id]}</li>
                  ))}
                </ul>
              </>
            )}
            <h2>{r.blind}</h2>
            <ul>
              {result.notMeasured.map((n) => (
                <li key={n}>{say.notMeasured[n]}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <footer>
        <Action onClick={again}>{t.again}</Action>
        <Action tone="paper" onClick={back}>
          {t.other}
        </Action>
      </footer>
    </section>
  );
}

function Row({ f }: { f: Finding }) {
  const v = f.value;
  const shown =
    v === null
      ? "–"
      : f.unit === "share"
        ? `${Math.round(v * 100)}%`
        : f.unit === "seconds"
          ? <>{v.toFixed(1)} <small>s</small></>
          : f.unit === "degrees"
            ? `${Math.round(v)}°`
            : `${Math.round(v)}`;
  return (
    <div className={styles.row}>
      <span>{say.finding[f.id]}</span>
      <b>{shown}</b>
    </div>
  );
}
