"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useDays } from "../days";
import { dayOf, noon } from "../insight";
import { useClassWords } from "../words";
import styles from "./Month.module.css";

const DAY = 86_400_000;
const add = (day: string, n: number) => dayOf(noon(day) + n * DAY);
const firstOf = (day: string, months = 0) => {
  const d = new Date(noon(day));
  return dayOf(new Date(d.getFullYear(), d.getMonth() + months, 1, 12).getTime());
};
/** Monday is the first day of the week in Vietnam and in Europe. */
const weekday = (day: string) => (new Date(noon(day)).getDay() + 6) % 7;

type Props = { label: string; value: string | null; onChange: (day: string) => void; from: string; to: string };

/** One month to choose a day from. */
export function Month({ label, value, onChange, from, to }: Props) {
  const t = useClassWords();
  const days = useDays();
  const [shown, setShown] = useState(() => firstOf(value ?? from));
  const [focus, setFocus] = useState(value ?? from);
  const grid = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus();
  }, [focus]);
  const start = add(shown, -weekday(shown));
  const inside = (day: string) => day >= from && day <= to;
  const step = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = add(focus, by);
    if (!inside(next)) return;
    moved.current = true;
    setFocus(next);
    setShown(firstOf(next));
  };
  const turn = (by: number) => {
    const next = firstOf(shown, by);
    setShown(next);
    setFocus(next < from ? from : next);
  };
  // Six rows always, so that nothing below moves when one goes on to another month.
  const all = Array.from({ length: 42 }, (_, i) => add(start, i));
  return (
    <div className={styles.month} role="group" aria-label={label}>
      <div className={styles.top}>
        <button type="button" onClick={() => turn(-1)} disabled={shown <= firstOf(from)} aria-label={t.make.month.before}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M13 3 6 10l7 7" />
          </svg>
        </button>
        <p aria-live="polite">{days.month(shown)}</p>
        <button type="button" onClick={() => turn(1)} disabled={firstOf(shown, 1) > to} aria-label={t.make.month.after}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m7 3 7 7-7 7" />
          </svg>
        </button>
      </div>
      <div className={styles.names} aria-hidden="true">
        {all.slice(0, 7).map((d) => (
          <span key={d}>{days.letter(d)}</span>
        ))}
      </div>
      <div className={styles.days} ref={grid} onKeyDown={step}>
        {all.map((d) =>
          d.slice(0, 7) === shown.slice(0, 7) ? (
            <button
              key={d}
              type="button"
              data-day={d}
              disabled={!inside(d)}
              aria-pressed={d === value}
              aria-label={days.long(d)}
              tabIndex={d === focus ? 0 : -1}
              onClick={() => {
                setFocus(d);
                onChange(d);
              }}
            >
              {Number(d.slice(8))}
            </button>
          ) : (
            <span key={d} />
          ),
        )}
      </div>
    </div>
  );
}
