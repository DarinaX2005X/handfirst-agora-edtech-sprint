"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { left } from "@/lib/left";
import { onArrival, type Progress } from "@/stage/arrival";
import { useWords } from "@/words";
import styles from "./Opening.module.css";

/** How long the way from this screen into the page takes; the same as in the styles. */
const FALL = 960;
/** Somebody who already wants to go somewhere does not wait for that: it fades within this time. */
const QUICK = 160;

/**
 * The first moments of every page: a screen of its own while everything the page can show is made
 * ready. A hand pushes a cushion at the speed of compressions, and the name takes colour with what
 * has really been loaded. Then this ground falls into its place as the floor of the first picture.
 *
 * All movement here is left to the graphics card (transform and opacity only), so it goes on evenly
 * while the page behind it is being built.
 */
export function Opening({ home }: { home?: boolean }) {
  const words = useWords();
  const t = words.loading;
  const [progress, setProgress] = useState<Progress>({ part: 0, name: null, open: false });
  const [stage, setStage] = useState<"loading" | "falling" | "quick" | "gone">("loading");
  const [plain, setPlain] = useState(!home);
  useEffect(() => {
    // The sections below announce themselves in the same moment, so the first look comes just after it.
    let off: (() => void) | undefined;
    const wait = setTimeout(() => (off = onArrival(setProgress)), 0);
    return () => {
      clearTimeout(wait);
      off?.();
    };
  }, []);
  // The page opens once and in one direction. What is prepared later must neither cover it again nor hold this up.
  const loading = stage === "loading";
  useEffect(() => {
    if (!progress.open || !loading) return;
    // Not every part behind a # is the name of a section, so it is looked up as a name and never as a selector.
    // Whoever comes back stands where he left the page, which `ComeBack` takes care of.
    if (location.hash && left("y") === undefined) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    // One more moment, so that the last words of the progress are seen to be complete.
    const fall = setTimeout(() => {
      // Somebody who arrives in the middle of the page does not see the first picture.
      setPlain(!home || scrollY > 40);
      setStage("falling");
    }, 90);
    return () => clearTimeout(fall);
  }, [progress.open, home, loading]);
  useEffect(() => {
    if (stage !== "falling" && stage !== "quick") return;
    const end = setTimeout(() => setStage("gone"), stage === "quick" ? QUICK : FALL);
    // A press, a key, the wheel, an address with a # or the way back: from here on the page belongs to the visitor.
    const from = scrollY;
    const go = () => setStage("quick");
    const moved = () => Math.abs(scrollY - from) > 8 && go();
    const signs = ["pointerdown", "keydown", "wheel", "touchmove", "hashchange", "popstate"] as const;
    for (const s of signs) addEventListener(s, go, { capture: true, passive: true });
    addEventListener("scroll", moved, { passive: true });
    return () => {
      clearTimeout(end);
      for (const s of signs) removeEventListener(s, go, { capture: true });
      removeEventListener("scroll", moved);
    };
  }, [stage]);
  if (stage === "gone") return null;
  const name = progress.name && progress.name in t ? t[progress.name as keyof typeof t] : null;
  return (
    <div
      className={styles.opening}
      data-stage={stage}
      data-plain={plain || undefined}
      role="status"
      aria-label={t.label}
      style={{ "--part": progress.part } as CSSProperties}
    >
      <div className={styles.ground} />
      <div className={styles.middle} aria-hidden="true">
        <div className={styles.push}>
          <i />
          <i />
          <i />
          {/* Drawn from the same figures as everything else; it moves by itself while the page is built. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hands.webp" alt="" width={720} height={600} fetchPriority="high" />
        </div>
        <p className={styles.name} data-opening-name="">
          <b>{words.name}</b>
          <span>
            <span>{words.name}</span>
          </span>
        </p>
        <p className={styles.what}>
          <span>{name}</span>
          <strong>{Math.round(progress.part * 100)}%</strong>
        </p>
      </div>
      <noscript>
        <style>{`.${styles.opening}{display:none}`}</style>
      </noscript>
    </div>
  );
}
