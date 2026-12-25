"use client";

import { useEffect, useRef, useState } from "react";
import { type Country, NUMBERS } from "@/data/numbers";
import { useWords } from "@/words";
import styles from "./Where.module.css";

/** On the phone itself: the place where the learner lives, and with it the number that stands there. */
export function Where({ country, choose }: { country: Country; choose: (country: Country) => void }) {
  const words = useWords();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus({ preventScroll: true });
  }, [open]);
  const shut = () => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  };
  return (
    <>
      <button ref={button} type="button" className={styles.where} aria-expanded={open} onClick={() => setOpen(true)}>
        {words.call.countries[country]}
      </button>
      {open && (
        <div
          ref={list}
          className={styles.list}
          role="radiogroup"
          aria-label={words.calling.page.where}
          onKeyDown={(e) => {
            if (e.key === "Escape") return shut();
            const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!by) return;
            e.preventDefault();
            const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")];
            all[(all.indexOf(document.activeElement as HTMLElement) + by + all.length) % all.length].focus();
          }}
        >
          {NUMBERS.map((n) => (
            <button
              key={n.id}
              type="button"
              role="radio"
              aria-checked={n.id === country}
              tabIndex={n.id === country ? 0 : -1}
              onClick={() => {
                choose(n.id);
                shut();
              }}
            >
              <span>{words.call.countries[n.id]}</span>
              <b>{n.number}</b>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
