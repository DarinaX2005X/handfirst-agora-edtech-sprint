"use client";

import { useEffect, useState } from "react";
import { FIRST, LATER, loadFigure } from "@/stage/figure";
import { en } from "@/words/en";
import styles from "./Opening.module.css";

/** How long the page may wait for the things of its lower part once the first screen is there. */
const PATIENCE = 2500;

/**
 * The first moments: the name fills with colour while everything arrives. It stands exactly where
 * the name of the first screen stands, so that nothing jumps when it goes.
 */
export function Opening({ ready }: { ready: boolean }) {
  const [part, setPart] = useState(0.04);
  const [rest, setRest] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let live = true;
    let done = 0;
    const all: Promise<unknown>[] = [document.fonts.ready, ...FIRST.map((n) => loadFigure(n)), ...LATER.map((n) => loadFigure(n))];
    for (const p of all)
      p.catch(() => undefined).then(() => {
        done++;
        if (live) setPart(0.04 + 0.9 * (done / all.length));
      });
    Promise.allSettled(all).then(() => live && setRest(true));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || rest) return;
    const wait = setTimeout(() => setRest(true), PATIENCE);
    return () => clearTimeout(wait);
  }, [ready, rest]);
  const over = ready && rest;
  useEffect(() => {
    if (!over) return;
    const wait = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(wait);
  }, [over]);
  if (gone) return null;
  return (
    <div className={styles.opening} data-over={over || undefined} role="status" aria-label={en.loading}>
      <p aria-hidden="true">
        {en.name}
        <span style={{ clipPath: `inset(0 ${(1 - (over ? 1 : part)) * 100}% 0 0)` }}>{en.name}</span>
      </p>
      <noscript>
        <style>{`.${styles.opening}{display:none}`}</style>
      </noscript>
    </div>
  );
}
