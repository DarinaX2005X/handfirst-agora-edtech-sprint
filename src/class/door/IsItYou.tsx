"use client";

import { Action } from "@/ui/Action";
import type { Joined } from "../mine";
import type { Ticket } from "../types";
import { useClassWords } from "../words";
import styles from "../parts/Refused.module.css";

/**
 * Somebody has opened a link for one more device. Nobody becomes another person by opening a link: it
 * says whose place it is, and a place that this device already holds is only given up by a clear choice.
 */
export function IsItYou({ whose, held, busy, yes, no }: { whose: Ticket; held: Joined | null; busy: boolean; yes: () => void; no: () => void }) {
  const t = useClassWords().mine.is;
  const name = whose.me ?? "";
  return (
    <div className={styles.refused}>
      <h1>{held ? t.other(held.me) : t.title(name)}</h1>
      <p>{held ? t.otherLine(held.me, name) : t.line(name, whose.name)}</p>
      <div>
        {held ? (
          <>
            <Action onClick={no}>{t.stay(held.me)}</Action>
            <Action tone="paper" disabled={busy} onClick={yes}>
              {t.change(name)}
            </Action>
          </>
        ) : (
          <>
            <Action disabled={busy} onClick={yes}>
              {t.yes(name)}
            </Action>
            <Action tone="paper" onClick={no}>
              {t.no}
            </Action>
          </>
        )}
      </div>
    </div>
  );
}
