"use client";

import { useEffect, useState } from "react";
import { onArrival } from "@/stage/arrival";
import { en } from "@/words/en";
import styles from "./Opening.module.css";

/** On a slow line the page opens with its first screen after this time, and the rest comes behind it. */
const PATIENCE = 9000;

/**
 * The first moments. The name takes colour push by push while the page is being built, and the page
 * opens when all of it is there. The name stands exactly where the name of the first screen stands.
 */
export function Opening() {
  const [part, setPart] = useState(0);
  const [tired, setTired] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => onArrival(setPart), []);
  useEffect(() => {
    const wait = setTimeout(() => setTired(true), PATIENCE);
    return () => clearTimeout(wait);
  }, []);
  const over = part >= 1 || (tired && part > 0);
  useEffect(() => {
    if (!over) return;
    scrollTo({ top: location.hash ? scrollY : 0, behavior: "instant" });
    const wait = setTimeout(() => setGone(true), 1000);
    return () => clearTimeout(wait);
  }, [over]);
  if (gone) return null;
  return (
    <div className={styles.opening} data-over={over || undefined} role="status" aria-label={en.loading}>
      <p aria-hidden="true">
        <b>{en.name}</b>
        <span style={{ clipPath: `inset(-10% ${(1 - (over ? 1 : 0.03 + part * 0.94)) * 100}% -10% 0)` }}>{en.name}</span>
      </p>
      <noscript>
        <style>{`.${styles.opening}{display:none}`}</style>
      </noscript>
    </div>
  );
}
