"use client";

import { useState } from "react";
import { useWords } from "@/words";
import styles from "./Ways.module.css";

/** Deletes everything this browser knows of the learner, after one question. */
export function Forget({ clean }: { clean: () => void }) {
  const t = useWords().progress;
  const [sure, setSure] = useState(false);
  if (!sure)
    return (
      <button type="button" className={styles.quiet} onClick={() => setSure(true)}>
        {t.forget}
      </button>
    );
  return (
    <p role="alert">
      {t.sure}
      <span className={styles.both}>
        <button type="button" className={styles.quiet} onClick={() => (clean(), setSure(false))}>
          {t.yes}
        </button>
        <button type="button" className={styles.quiet} onClick={() => setSure(false)}>
          {t.no}
        </button>
      </span>
    </p>
  );
}
