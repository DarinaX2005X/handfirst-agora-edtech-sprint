"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { say } from "@/practice";
import type { Practice, PracticeState, Rep } from "@/practice/types";
import { knock } from "@/lib/sound";
import { useWords } from "@/words";
import { Beats } from "./Beats";
import styles from "./Board.module.css";
import { Pace } from "./Pace";

/** The screen on which a practice is watched: the picture, the numbers beside it, every push below. */
type Props = {
  practice: Practice;
  state: PracticeState;
  picture: ReactNode;
  note?: string;
  /** Width divided by height of the picture. */
  aspect?: number;
  /** Whether pushes can be heard. The learner may turn it off. */
  sound?: boolean;
  /** Lies over the picture. */
  cover?: ReactNode;
};

export function Board({ practice, state, picture, note, aspect, sound, cover }: Props) {
  const words = useWords();
  const t = words.board;
  const [loud, setLoud] = useState(!!sound);
  const [reps, setReps] = useState<Rep[]>([]);
  const count = useRef<HTMLElement>(null);
  useEffect(
    () =>
      practice.onEvent((e) => {
        if (e.type !== "rep") return;
        setReps((all) => (e.n === 1 ? [e] : [...all, e]));
        if (loud) knock(e.quality === "good" || e.quality === "unsure");
        count.current?.animate([{ transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 240, easing: "ease-out" });
      }),
    [practice, loud],
  );
  const reading = (id: string) => state.readings.find((r) => r.id === id);
  const rate = reading("rate")?.value ?? null;
  const pause = reading("pause")?.value;
  const arms = reading("arms");
  const running = state.stage === "doing";
  const seen = running || state.stage === "placing" || state.stage === "ready";
  const trouble = seen ? state.trouble[0] : undefined;
  const hint = running && state.hint ? say.hint[state.hint] : state.stage === "ready" ? words.practice.ready : null;
  const alert = trouble ? say.trouble[trouble] : hint;
  const calm = !trouble && (state.hint === "good-rhythm" || state.stage === "ready");
  return (
    <div className={styles.board}>
      <figure className={styles.picture} style={aspect ? { aspectRatio: aspect } : undefined}>
        {picture}
        {cover}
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
        {sound && (
          <button type="button" aria-pressed={loud} onClick={() => setLoud(!loud)}>
            {loud ? t.soundOff : t.soundOn}
          </button>
        )}
      </div>
    </div>
  );
}
