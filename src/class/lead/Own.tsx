"use client";

import { useState } from "react";
import { Action } from "@/ui/Action";
import { useDays } from "../days";
import { Another } from "../parts/Another";
import type { LeadChange, LeadView } from "../types";
import { useClassWords } from "../words";
import { KeptLink } from "./KeptLink";
import styles from "./Own.module.css";

interface Props {
  view: LeadView;
  pass: string;
  /** The link to keep, right after it was made. */
  link: string | null;
  /** This device came in with the kept link, so the history of the browser holds it. */
  camebyLink: boolean;
  makeLink: () => Promise<void>;
  change: (c: LeadChange) => Promise<unknown>;
  end: () => Promise<void>;
  /** With true the kept link opens nothing any more either. */
  forget: (andLink: boolean) => Promise<void>;
}

/** What the trainer can change about the class: a few words for everybody, who comes in, and its end. */
export function Own({ view, pass, link, camebyLink, makeLink, change, end, forget }: Props) {
  const words = useClassWords();
  const t = words.lead.own;
  const days = useDays();
  const [note, setNote] = useState(view.note);
  const [busy, setBusy] = useState<"note" | "renew" | "forget" | "end" | null>(null);
  const [sure, setSure] = useState<"forget" | "end" | null>(null);
  const work = async (what: typeof busy, act: () => Promise<unknown>) => {
    setBusy(what);
    await act();
    setBusy(null);
  };
  const lost = view.devices === 1 && !view.link;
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
        <h3>{t.renew}</h3>
        <p>{t.renewLine}</p>
        <Action small tone="paper" disabled={busy === "renew"} onClick={() => work("renew", () => change({ renew: true }))}>
          {t.renew}
        </Action>
      </div>
      <Another pass={pass} whose="lead" devices={view.devices} alone={() => change({ alone: true })} />
      <div>
        <h3>{t.link}</h3>
        <p>{link ? words.lead.keep.now : view.link ? t.linkMade(days.long(view.link)) : t.linkNone}</p>
        <div className={styles.outs}>
          <KeptLink link={link} make={makeLink} again={!!view.link} tone="paper" />
          {view.link && !link && (
            <Action small tone="paper" onClick={() => change({ link: null })}>
              {t.linkOff}
            </Action>
          )}
        </div>
      </div>
      <div className={styles.ways}>
        <div>
          <h3>{t.forget}</h3>
          <p>{sure !== "forget" ? t.forgetLine : `${lost ? t.forgetLost : t.forgetStays} ${camebyLink && view.link ? t.forgetHeld : t.forgetHistory}`}</p>
          <div className={styles.outs}>
            {sure === "forget" ? (
              <>
                <Action small disabled={busy === "forget"} onClick={() => work("forget", () => forget(camebyLink && !!view.link))}>
                  {camebyLink && view.link ? t.forgetBoth : t.forgetYes}
                </Action>
                {camebyLink && view.link && (
                  <Action small tone="paper" disabled={busy === "forget"} onClick={() => work("forget", () => forget(false))}>
                    {t.forgetKeep}
                  </Action>
                )}
                <Action small tone="paper" onClick={() => setSure(null)}>
                  {words.cancel}
                </Action>
              </>
            ) : (
              <Action small tone="paper" onClick={() => setSure("forget")}>
                {t.forget}
              </Action>
            )}
          </div>
        </div>
        <div>
          <h3>{t.end}</h3>
          <p>{sure === "end" ? t.endSure : t.endLine(days.full(view.ends))}</p>
          <div className={styles.outs}>
            {sure === "end" ? (
              <>
                <Action small disabled={busy === "end"} onClick={() => work("end", end)}>
                  {t.endYes}
                </Action>
                <Action small tone="paper" onClick={() => setSure(null)}>
                  {words.cancel}
                </Action>
              </>
            ) : (
              <Action small tone="paper" onClick={() => setSure("end")}>
                {t.end}
              </Action>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
