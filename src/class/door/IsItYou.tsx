"use client";

import { Action } from "@/ui/Action";
import type { Joined } from "../mine";
import type { MyView } from "../types";
import { useClassWords } from "../words";
import styles from "../parts/Refused.module.css";

/**
 * Somebody has opened the square of a place in a class. Nobody becomes another person by opening a link: it
 * says whose place it is, and a place that this device already holds is only given up by a clear choice.
 */
export function IsItYou({ view, held, yes, no }: { view: MyView; held: Joined | null; yes: () => void; no: () => void }) {
  const t = useClassWords().mine.is;
  const { name } = view.me;
  return (
    <div className={styles.refused}>
      <h1>{held ? t.other(held.me) : t.title(name)}</h1>
      <p>{held ? t.otherLine(held.me, name) : t.line(name, view.name)}</p>
      <div>
        {held ? (
          <>
            <Action onClick={no}>{t.stay(held.me)}</Action>
            <Action tone="paper" onClick={yes}>
              {t.change(name)}
            </Action>
          </>
        ) : (
          <>
            <Action onClick={yes}>{t.yes(name)}</Action>
            <Action tone="paper" onClick={no}>
              {t.no}
            </Action>
          </>
        )}
      </div>
    </div>
  );
}
