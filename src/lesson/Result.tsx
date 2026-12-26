"use client";

import { useEffect, useRef, useState } from "react";
import { Offer } from "@/class/Offer";
import { after, answered } from "@/lessons/after";
import { finished, keep, type Run, runs } from "@/lib/runs";
import type { AnswerCode, Finding, PracticeResult } from "@/practice/types";
import { Action } from "@/ui/Action";
import { Beats } from "@/ui/Beats";
import { useDecimal, useText, useWords } from "@/words";
import { unit } from "@/words/count";
import { useSay } from "@/words/say";
import { Way } from "@/words/way";
import styles from "./Result.module.css";

type Props = { result: PracticeResult; example?: boolean; again: () => void; back: () => void };

/** Numbers a beginner can do something with. Everything else is told in a sentence. */
const BIG = ["count", "rate", "held-time", "time-to-shock", "restart", "swung"];

const ANSWERS: AnswerCode[] = ["yes", "partly", "no"];

/** What was measured, the one thing to change, and what nothing here can measure. */
export function Result({ result, example, again, back }: Props) {
  const words = useWords();
  const text = useText();
  const say = useSay();
  const t = words.practice;
  const r = t.result;
  const told = after(result);
  const [before, setBefore] = useState<Run | null>(null);
  /** The run as it was kept. A practice the site only leads is kept once the question is answered. */
  const [run, setRun] = useState<Run | null>(null);
  const seen = useRef<PracticeResult | null>(null);
  useEffect(() => {
    if (example || seen.current === result) return;
    seen.current = result;
    const last = runs().filter((x) => x.practice === result.practice).at(-1) ?? null;
    const own = result.way !== "led" && finished(result) ? keep(result) : null;
    setTimeout(() => {
      setBefore(last);
      setRun(own);
    }, 0);
  }, [example, result]);
  const group = (mood: "good" | "change" | "unknown") =>
    told.all.filter((x) => x.mood === mood && x.id !== told.first.id).map((x) => text(x.text));
  const change = group("change");
  const good = group("good");
  const blind = [...group("unknown"), ...told.notMeasured.map((x) => text(x.text))];
  const numbers = result.findings.filter((f) => f.value !== null && BIG.includes(f.id)).slice(0, 3);
  return (
    <section className={styles.result} aria-labelledby="result-title">
      <header data-mood={told.first.mood}>
        <div>
          <h1 id="result-title">{example ? r.exampleTitle : r.title}</h1>
          <p className={styles.first}>{text(told.first.text)}</p>
          {told.guess && <p>{text(told.guess)}</p>}
        </div>
        <dl className={styles.main}>
          {numbers.map((f) => (
            <div key={f.id}>
              <dt>{f.id === "count" ? unit(Math.round(f.value ?? 0), words.board.counted[result.practice]) : f.id === "rate" ? words.pace.unit : say.finding[f.id]}</dt>
              <dd>
                <Value f={f} />
              </dd>
              {before?.values[f.id] != null && (
                <dd className={styles.last}>
                  {r.last}: <Value f={{ ...f, value: before.values[f.id]! }} />
                </dd>
              )}
            </div>
          ))}
        </dl>
      </header>
      {!example && <Offer result={result} run={run} />}
      {result.ask && !example && <Ask result={result} kept={setRun} />}
      {result.reps.length > 5 && <Beats reps={result.reps} label={words.board.beats} />}
      <div className={styles.columns}>
        {change.length > 0 && <Sentences title={r.change} look={styles.change} items={change} />}
        {good.length > 0 && <Sentences title={r.good} look={styles.good} items={good} />}
        {blind.length > 0 && <Sentences title={r.blind} look={styles.blind} items={blind} />}
      </div>
      <footer>
        <Action onClick={again}>{t.again}</Action>
        <Action tone="paper" onClick={back}>
          {t.other}
        </Action>
        <Way href="/#skills" className={styles.on}>
          {t.next}
        </Way>
        {!example && (
          <Way href="/progress" className={styles.on}>
            {words.progress.link}
          </Way>
        )}
      </footer>
    </section>
  );
}

/** What nothing here can see: the learner says it, and gets the one sentence that helps. */
function Ask({ result, kept }: { result: PracticeResult; kept: (run: Run) => void }) {
  const text = useText();
  const say = useSay();
  const [answer, setAnswer] = useState<AnswerCode | null>(null);
  const question = result.ask!;
  const told = answer && answered(question, answer);
  return (
    <div className={styles.ask} data-mood={told ? told.mood : undefined}>
      <h2>{say.ask[question]}</h2>
      {told ? (
        <p role="status">{text(told.text)}</p>
      ) : (
        <div>
          {ANSWERS.map((a) => (
            <Action
              key={a}
              tone="floor"
              onClick={() => {
                setAnswer(a);
                if (result.way === "led" && finished(result)) kept(keep(result, a === "yes"));
              }}
            >
              {say.answer[a]}
            </Action>
          ))}
        </div>
      )}
    </div>
  );
}

function Sentences({ title, look, items }: { title: string; look: string; items: string[] }) {
  return (
    <div className={look}>
      <h2>{title}</h2>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

function Value({ f }: { f: Pick<Finding, "value" | "unit"> }) {
  const say = useSay();
  const decimal = useDecimal();
  const v = f.value;
  if (v === null) return "0";
  if (f.unit === "share") return `${Math.round(v * 100)}%`;
  if (f.unit === "seconds")
    return (
      <>
        {v < 30 ? decimal(v) : Math.round(v)} <small>{say.unit.seconds}</small>
      </>
    );
  return `${Math.round(v)}`;
}
