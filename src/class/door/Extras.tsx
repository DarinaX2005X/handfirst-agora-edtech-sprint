"use client";

import { type ReactNode, useState } from "react";
import { forget as forgetAll } from "@/lib/learned";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { api, reason } from "../api";
import { calendar } from "../calendar";
import { useOrigin } from "../lead/Board";
import { homeOf } from "../links";
import { Another } from "../parts/Another";
import { forgetBest } from "../together/best";
import type { MyView, Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Extras.module.css";

type Props = { view: MyView; pass: string; onChange: (v: MyView) => void; onLeave: () => void; onForget: () => void };

/** Another device, the own calendar, and the two ways out: for this device, and for good. */
export function Extras({ view, pass, onChange, onLeave, onForget }: Props) {
  const words = useClassWords();
  const t = words.mine;
  const lang = useLang();
  const origin = useOrigin();
  const [all, setAll] = useState(false);
  const family = view.kind === "family";
  const save = () => {
    const page = origin + homeOf(lang, view);
    const file = URL.createObjectURL(new Blob([calendar(t.calendarTitle, t.calendarText, page, Date.now())], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = file;
    a.download = "handfirst.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(file), 10_000);
  };
  return (
    <section className={styles.extras}>
      <Another pass={pass} whose="me" devices={view.devices} alone={async () => onChange(await api.myChange(pass, { alone: true }))} />
      <div>
        <h2>{t.calendar}</h2>
        <p>{t.calendarLine}</p>
        <Action small tone="paper" onClick={save}>
          {words.save}
        </Action>
      </div>
      <Out
        title={t.forget}
        line={t.forgetLine}
        sure={
          <>
            {view.devices === 1 ? t.forgetOnly : t.forgetOther} {t.forgetHistory}
            <label className={styles.all}>
              <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
              <span>{t.forgetAll}</span>
            </label>
          </>
        }
        yes={t.forgetYes}
        work={async () => {
          // Without a connection the key is deleted here all the same, and then nobody has it any more.
          await api.forget(pass).catch(() => undefined);
          forgetBest();
          if (all) forgetAll();
          onForget();
        }}
      />
      <Out
        title={family ? t.leaveGroup : t.leave}
        line={t.leaveLine}
        sure={t.leaveSure}
        yes={t.leaveYes}
        work={async () => {
          await api.leave(pass).catch((e: unknown) => {
            // Somebody else was faster: the place is gone all the same.
            if (reason(e) !== "nothing") throw e;
          });
          forgetBest();
          onLeave();
        }}
      />
    </section>
  );
}

/** Something that cannot be taken back: first what it does, then the question, then it is done. */
function Out({ title, line, sure, yes, work }: { title: string; line: string; sure: ReactNode; yes: string; work: () => Promise<void> }) {
  const words = useClassWords();
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const go = async () => {
    setBusy(true);
    setWhy(null);
    try {
      await work();
    } catch (e) {
      setWhy(reason(e));
      setBusy(false);
    }
  };
  return (
    <div>
      <h2>{title}</h2>
      <div className={styles.line} role={why ? "alert" : undefined}>
        {why ? `${words.refused[why].title}. ${words.refused[why].line}` : asked ? sure : line}
      </div>
      <div className={styles.outs}>
        {asked ? (
          <>
            <Action small disabled={busy} onClick={go}>
              {yes}
            </Action>
            <Action small tone="paper" onClick={() => setAsked(false)}>
              {words.cancel}
            </Action>
          </>
        ) : (
          <Action small tone="paper" onClick={() => setAsked(true)}>
            {title}
          </Action>
        )}
      </div>
    </div>
  );
}
