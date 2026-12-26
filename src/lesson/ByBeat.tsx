"use client";

import { useEffect, useRef, useState } from "react";
import { knock, wakeSound } from "@/lib/sound";
import type { PracticeId } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useWords } from "@/words";
import { unit } from "@/words/count";
import styles from "./ByBeat.module.css";

const RATE = 110;
const LENGTH = 60;

/** Without a camera and without a sensor: the site keeps the time and counts, and measures nothing. */
export function ByBeat({ id, back }: { id: PracticeId; back: () => void }) {
  const words = useWords();
  const t = words.practice;
  const [on, setOn] = useState(false);
  const [count, setCount] = useState(0);
  const total = Math.round((LENGTH * RATE) / 60);
  const disc = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    const began = performance.now();
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const beat = () => {
      n++;
      setCount(n);
      knock(true);
      disc.current?.animate(
        [{ transform: "none" }, { transform: "scale(1.04, 0.82)", offset: 0.38, easing: "ease-out" }, { transform: "none" }],
        { duration: 480, easing: "ease-in" },
      );
      if (n >= total) return setOn(false);
      // Counted from the start, so that a late moment does not add up.
      timer = setTimeout(beat, Math.max(0, began + ((n + 1) * 60000) / RATE - performance.now()));
    };
    timer = setTimeout(beat, 60000 / RATE);
    return () => clearTimeout(timer);
  }, [on, total]);
  return (
    <section className={styles.beat} aria-labelledby="beat-title">
      <h1 id="beat-title">{t.beatTitle}</h1>
      <p>{t.beatLine}</p>
      <div className={styles.disc} ref={disc} aria-hidden="true">
        <strong>{count}</strong>
        <span>{unit(count, words.board.counted[id])}</span>
      </div>
      <div className={styles.outs}>
        <Action
          onClick={() => {
            wakeSound();
            if (!on) setCount(0);
            setOn(!on);
          }}
        >
          {on ? t.stop : count ? t.again : words.lesson.begin}
        </Action>
        <Action tone="paper" onClick={back}>
          {t.other}
        </Action>
      </div>
    </section>
  );
}
