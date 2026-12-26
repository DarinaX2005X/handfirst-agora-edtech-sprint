"use client";

import type { Text } from "@/lessons/types";
import { voice } from "@/voice";
import { useVoice } from "@/voice/react";
import { useLang, useWords } from "@/words";
import styles from "./Lesson.module.css";

/** One or several sentences of the lesson to listen to. The button is there only when exactly these words have been recorded. */
export function Aloud({ said }: { said: Text | readonly Text[] }) {
  const t = useWords().lesson;
  const line = useVoice(said, useLang());
  if (!line.there) return null;
  return (
    <button
      type="button"
      className={styles.aloud}
      aria-pressed={line.on}
      onClick={() => {
        voice().muted = false;
        line.toggle();
      }}
    >
      {line.on ? t.quiet : t.aloud}
    </button>
  );
}
