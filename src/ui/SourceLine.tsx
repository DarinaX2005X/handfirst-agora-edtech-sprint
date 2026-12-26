"use client";

import type { ReactNode } from "react";
import { countryOf } from "@/data/numbers";
import { publisher, SOURCES, type SourceId } from "@/data/sources";
import { useLang, useWords } from "@/words";
import styles from "./SourceLine.module.css";

/** Under a medical statement: where it comes from. */
export function SourceLine({ of, children }: { of: readonly SourceId[]; children?: ReactNode }) {
  const { sourceLabel: label, call } = useWords();
  const lang = useLang();
  const title = (id: SourceId) => {
    const country = countryOf(id);
    return country ? call.countries[country] : SOURCES[id].title;
  };
  // Two documents of the same publisher: the second one says which it is.
  const name = (id: SourceId, i: number) => (of.slice(0, i).some((x) => SOURCES[x].by === SOURCES[id].by) ? title(id) : publisher(id, lang));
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
