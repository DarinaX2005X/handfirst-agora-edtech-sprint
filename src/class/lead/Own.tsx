"use client";

import { useState } from "react";
import { Action } from "@/ui/Action";
import { useDays } from "../days";
import type { LeadChange, LeadView } from "../types";
import { useClassWords } from "../words";
import styles from "./Own.module.css";

/** What the trainer can change about the class: a few words for everybody, a new link, and its end. */
export function Own({ view, change, end, forget }: { view: LeadView; change: (c: LeadChange) => Promise<unknown>; end: () => Promise<void>; forget: () => void }) {
  const words = useClassWords();
  const t = words.lead.own;
  const days = useDays();
  const [note, setNote] = useState(view.note);
  const [busy, setBusy] = useState<"note" | "renew" | "end" | null>(null);
  const [sure, setSure] = useState(false);
  const work = async (what: typeof busy, act: () => Promise<unknown>) => {
    setBusy(what);
    await act();
    setBusy(null);
  };
  return (
    <section className={styles.own} aria-labelledby="own-title">
      <h2 id="own-title">{t.title}</h2>
      <div className={styles.note}>
        <label htmlFor="note">{t.note}</label>
        <textarea id="note" rows={3} maxLength={240} value={note} placeholder={t.noteLike} onChange={(e) => setNote(e.target.value)} />
        <Action small tone="paper" disabled={note.trim() === view.note || busy === "note"} onClick={() => work("note", () => change({ note }))}>
          {words.save}
        </Action>
      </div>
      <div>
        <p>{t.renewLine}</p>
        <Action small tone="paper" disabled={busy === "renew"} onClick={() => work("renew", () => change({ renew: true }))}>
          {t.renew}
        </Action>
      </div>
      <div>
        <p>{t.forgetLine}</p>
        <Action small tone="paper" onClick={forget}>
          {t.forget}
        </Action>
      </div>
      <div>
        <p>{sure ? t.endSure : t.endLine(days.full(view.ends))}</p>
        <div className={styles.outs}>
          {sure ? (
            <>
              <Action small disabled={busy === "end"} onClick={() => work("end", end)}>
                {t.endYes}
              </Action>
              <Action small tone="paper" onClick={() => setSure(false)}>
                {words.cancel}
              </Action>
            </>
          ) : (
            <Action small tone="paper" onClick={() => setSure(true)}>
              {t.end}
            </Action>
          )}
        </div>
      </div>
    </section>
  );
}
