"use client";

import { useEffect, useMemo, useRef } from "react";
import { knock } from "@/lib/sound";
import { usePractice } from "@/practice/react";
import type { PracticeId } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useWords } from "@/words";
import { unit } from "@/words/count";
import { useSay } from "@/words/say";
import styles from "./ByBeat.module.css";
import { Result } from "./Result";

/** The site gives the time for every pull or blow. It sees nothing and counts nothing; it says which one is due. */
export function Led({ id, back }: { id: PracticeId; back: () => void }) {
  const words = useWords();
  const say = useSay();
  const t = words.practice;
  const options = useMemo(() => ({ way: "led" as const }), []);
  const { practice, state } = usePractice(id, options);
  const disc = useRef<HTMLDivElement>(null);
  // The press on the button of the choice has asked for it; nothing is opened here.
  useEffect(() => {
    void practice.start();
  }, [practice]);
  useEffect(
    () =>
      practice.onEvent((e) => {
        if (e.type !== "cue") return;
        knock(true);
        navigator.vibrate?.(24);
        disc.current?.animate(
          [{ transform: "none" }, { transform: "scale(0.86, 1.1) translateY(-6%)", offset: 0.16, easing: "ease-out" }, { transform: "none" }],
          { duration: 620, easing: "ease-in" },
        );
      }),
    [practice],
  );
  if (state.stage === "finished" && state.result) return <Result result={state.result} again={() => void practice.again()} back={back} />;
  const now = state.readings[0];
  const turn = now?.id === "turn";
  return (
    <section className={styles.beat} aria-labelledby="led-title">
      <h1 id="led-title">{turn ? t.now[id === "back-blows" ? "blow" : "pull"] : t.ledTitle}</h1>
      <p aria-live="polite">{state.step ? say.step[state.step] : t.ledLine}</p>
      <div className={styles.disc} ref={disc} aria-hidden="true">
        <strong>{now?.value === null || now === undefined ? "" : Math.round(now.value)}</strong>
        <span>{turn ? `${t.result.of} ${practice.info.target ?? 5}` : unit(now?.value ? Math.round(now.value) : 0, t.untilFirst)}</span>
      </div>
      <div className={styles.outs}>
        <Action tone="paper" onClick={back}>
          {t.other}
        </Action>
      </div>
    </section>
  );
}
