"use client";

import type { ReactNode } from "react";
import { SOURCES, type SourceId } from "@/data/sources";
import { useWords } from "@/words";
import styles from "./SourceLine.module.css";

/** Under a medical statement: where it comes from. */
export function SourceLine({ of, children }: { of: readonly SourceId[]; children?: ReactNode }) {
  const label = useWords().sourceLabel;
  return (
    <p className={styles.source}>
      {children && <span>{children} </span>}
      {label}:{" "}
      {of.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <a href={SOURCES[id].url}>{SOURCES[id].by}</a>
        </span>
      ))}
    </p>
  );
}
