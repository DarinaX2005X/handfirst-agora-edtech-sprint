"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { chime } from "@/lib/sound";
import type { PracticeState } from "@/practice/types";
import { useWords } from "@/words";
import styles from "./Sheet.module.css";

/** So long a finger has to rest on the sheet to end the run, in milliseconds. */
const HOLD = 2000;

/**
 * Lies over everything while the phone is under the cushion. Cloth and hands touch the screen there, so no
 * button may be within reach, and only a finger that stays ends the run. What nobody can see under a cushion
 * is told by the sound: two tones when it is ready, a knock for every push, three tones at the end.
 * It hangs on the page itself: within the lesson the header and the bar with "Back" would lie above it.
 */
export function Sheet({ state, stop }: { state: PracticeState; stop: () => void }) {
  const t = useWords().practice;
  const [held, setHeld] = useState(false);
  const end = useRef(stop);
  useEffect(() => {
    end.current = stop;
  }, [stop]);
  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => end.current(), HOLD);
    return () => clearTimeout(timer);
  }, [held]);
  const ready = state.stage === "ready" || state.stage === "doing";
  useEffect(() => {
    if (ready) chime("ready");
  }, [ready]);
  const count = state.readings.find((r) => r.id === "count")?.value ?? 0;
  return createPortal(
    <div
      className={styles.sheet}
      data-held={held || undefined}
      onPointerDown={() => setHeld(true)}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <strong>{count}</strong>
      <p>{ready ? t.ready2 : t.under}</p>
      <div className={styles.hold}>
        <i />
        <span>{t.hold}</span>
      </div>
    </div>,
    document.body,
  );
}
