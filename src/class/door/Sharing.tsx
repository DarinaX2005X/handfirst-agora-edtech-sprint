"use client";

import type { ReactNode } from "react";
import { Action } from "@/ui/Action";
import { Numbers } from "../parts/Numbers";
import type { Refusal, Shown } from "../types";
import { useClassWords } from "../words";
import styles from "./Mine.module.css";

type Props = {
  /** On this device and nowhere else. */
  waiting: Shown[];
  shown: Shown[];
  line: string;
  seen: string;
  /** In a family no numbers go out, so none are shown here either. */
  bare?: boolean;
  busy: boolean;
  why: Refusal | null;
  show: (s: Shown) => void;
  hide: (s: Shown) => void;
};

/** On one side what only this device knows, on the other what others see. Each thing goes over by a press. */
export function Sharing({ waiting, shown, line, seen, bare, busy, why, show, hide }: Props) {
  const words = useClassWords();
  const t = words.mine;
  return (
    <section className={styles.sharing}>
      {waiting.length > 0 && (
        <div className={styles.here}>
          <h2>{t.here}</h2>
          <p>{line}</p>
          <ul>
            {waiting.map((s) => (
              <Item key={`${s.p} ${s.at}`} of={s} bare={bare}>
                <Action small disabled={busy} onClick={() => show(s)}>
                  {t.show}
                </Action>
              </Item>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h2>{seen}</h2>
        {shown.length === 0 && <p>{t.seenNone}</p>}
        <ul>
          {[...shown].reverse().map((s) => (
            <Item key={`${s.p} ${s.at}`} of={s} bare={bare}>
              <button type="button" disabled={busy} onClick={() => hide(s)}>
                {t.back}
              </button>
            </Item>
          ))}
        </ul>
      </div>
      {why && (
        <p className={styles.wrong} role="alert">
          <b>{words.refused[why].title}.</b> {words.refused[why].line}
        </p>
      )}
    </section>
  );
}

function Item({ of, children, bare }: { of: Shown; children: ReactNode; bare?: boolean }) {
  return (
    <li className={styles.item}>
      <Numbers of={of} bare={bare} />
      <div>{children}</div>
    </li>
  );
}
