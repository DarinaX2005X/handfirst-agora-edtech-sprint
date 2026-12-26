"use client";

import { useEffect, useState } from "react";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { api, reason } from "../api";
import { useOrigin } from "../lead/Board";
import { oncePath } from "../links";
import type { Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Another.module.css";
import { Copy } from "./Copy";
import { Qr } from "./Qr";

/** So long the square stands on the screen. Whoever looks over a shoulder later sees nothing. */
const SHOWN = 60_000;

/**
 * Lets one more device of the same person in. The square is made by a press, works once, disappears after a
 * minute and is never printed.
 */
export function Another({ pass, whose, devices, alone }: { pass: string; whose: "lead" | "me"; devices: number; alone: () => Promise<unknown> }) {
  const words = useClassWords();
  const t = words.device;
  const lang = useLang();
  const origin = useOrigin();
  const [ticket, setTicket] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  useEffect(() => {
    if (!ticket) return;
    const timer = setTimeout(() => setTicket(null), SHOWN);
    return () => clearTimeout(timer);
  }, [ticket]);
  const work = async (what: () => Promise<unknown>) => {
    setBusy(true);
    setWhy(null);
    try {
      await what();
    } catch (e) {
      setWhy(reason(e));
    }
    setBusy(false);
  };
  const link = ticket && origin + oncePath(lang, whose, ticket);
  return (
    <div className={styles.another}>
      <h2>{t.title}</h2>
      {link ? (
        <div className={styles.now}>
          <Qr text={link} label={t.title} className={styles.qr} />
          <div>
            <p>{t.now}</p>
            <div className={styles.outs}>
              <Copy small tone="paper" text={() => link}>
                {t.copy}
              </Copy>
              <Action small tone="paper" onClick={() => setTicket(null)}>
                {t.hide}
              </Action>
            </div>
          </div>
        </div>
      ) : (
        <>
          <p role={why ? "alert" : undefined}>{why ? `${words.refused[why].title}. ${words.refused[why].line}` : t.line[whose]}</p>
          <Action small tone="paper" disabled={busy} onClick={() => work(async () => setTicket((await api.ticket(pass)).ticket))}>
            {t.show}
          </Action>
        </>
      )}
      {devices > 1 && (
        <p className={styles.others}>
          {t.devices(devices)}{" "}
          <button type="button" disabled={busy} onClick={() => work(alone)}>
            {t.alone}
          </button>
        </p>
      )}
    </div>
  );
}
