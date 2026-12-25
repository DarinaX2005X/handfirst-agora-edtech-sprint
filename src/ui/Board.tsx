"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { say } from "@/practice";
import type { Practice, PracticeState, Rep } from "@/practice/types";
import { en } from "@/words/en";
import { Beats } from "./Beats";
import styles from "./Board.module.css";
import { Pace } from "./Pace";

/** The screen on which a practice is watched: the picture, the numbers beside it, every push below. */
export function Board({ practice, state, picture, note }: { practice: Practice; state: PracticeState; picture: ReactNode; note?: string }) {
  const t = en.board;
  const [reps, setReps] = useState<Rep[]>([]);
  const count = useRef<HTMLElement>(null);
  useEffect(
    () =>
      practice.onEvent((e) => {
        if (e.type !== "rep") return;
        setReps((all) => (e.n === 1 ? [e] : [...all, e]));
        count.current?.animate([{ transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 240, easing: "ease-out" });
      }),
    [practice],
  );
  const reading = (id: string) => state.readings.find((r) => r.id === id);
  const rate = reading("rate")?.value ?? null;
  const pause = reading("pause")?.value;
  const arms = reading("arms");
  const running = state.stage === "doing";
  const alert = running ? (state.trouble[0] ? say.trouble[state.trouble[0]] : state.hint && say.hint[state.hint]) : null;
  const calm = !state.trouble[0] && state.hint === "good-rhythm";
  return (
    <div className={styles.board}>
      <figure className={styles.picture}>
        {picture}
        <p className={styles.hint} data-calm={calm || undefined} data-on={!!alert || undefined} aria-live="polite">
          {alert}
        </p>
      </figure>
      <div className={styles.numbers}>
        <p className={styles.count}>
          <strong ref={count}>{reading("count")?.value ?? 0}</strong>
          <span>{t.pushes}</span>
        </p>
        <Pace rate={rate === null ? null : Math.round(rate)} note={running ? undefined : t.waiting} />
        <dl>
          <div data-stands={pause ? "off" : undefined}>
            <dt>{t.pause}</dt>
            <dd>{pause ? `${pause.toFixed(1)} s` : t.no}</dd>
          </div>
          <div data-stands={running && arms?.stands === "below" ? "off" : undefined}>
            <dt>{t.arms}</dt>
            <dd>{!running || arms?.value == null ? "–" : arms.stands === "below" ? t.bent : t.straight}</dd>
          </div>
        </dl>
      </div>
      <div className={styles.beats}>
        <Beats reps={reps} label={t.beats} />
        {note && <p>{note}</p>}
      </div>
    </div>
  );
}
