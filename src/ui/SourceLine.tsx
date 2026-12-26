"use client";

import type { ReactNode } from "react";
import { publisher, SOURCES, type SourceId } from "@/data/sources";
import { useLang, useWords } from "@/words";
import styles from "./SourceLine.module.css";

/** Under a medical statement: where it comes from. */
export function SourceLine({ of, children }: { of: readonly SourceId[]; children?: ReactNode }) {
  const label = useWords().sourceLabel;
  const lang = useLang();
  // Two documents of the same publisher: the second one says which it is.
  const name = (id: SourceId, i: number) => (of.slice(0, i).some((x) => SOURCES[x].by === SOURCES[id].by) ? SOURCES[id].title : publisher(id, lang));
  return (
    <p className={styles.source}>
      {children && <span>{children} </span>}
      {label}:{" "}
      {of.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <a href={SOURCES[id].url}>{name(id, i)}</a>
        </span>
      ))}
    </p>
  );
}
