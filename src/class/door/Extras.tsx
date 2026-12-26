"use client";

import { useState, useSyncExternalStore } from "react";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { api, reason } from "../api";
import { calendar } from "../calendar";
import { useOrigin } from "../lead/Board";
import { homeOf, minePath } from "../links";
import { Qr } from "../parts/Qr";
import type { MyView, Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Extras.module.css";

const never = () => () => undefined;

/** Another device, the own calendar, and the way out. */
export function Extras({ view, token, door, onLeave }: { view: MyView; token: string; door: string; onLeave: () => void }) {
  const words = useClassWords();
  const t = words.mine;
  const lang = useLang();
  const origin = useOrigin();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const here = useSyncExternalStore(never, () => true, () => false);
  const save = () => {
    const page = origin + homeOf(lang, { kind: view.kind, door, token });
    const file = URL.createObjectURL(new Blob([calendar(t.calendarTitle, t.calendarText, page, Date.now(), view.me.id)], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = file;
    a.download = "handfirst.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(file), 10_000);
  };
  const leave = async () => {
    setBusy(true);
    try {
      await api.leave(token);
      onLeave();
    } catch (e) {
      if (reason(e) === "nothing") return onLeave();
      setWhy(reason(e));
      setBusy(false);
    }
  };
  return (
    <section className={styles.extras}>
      <div className={styles.device}>
        {here && <Qr text={origin + minePath(lang, token)} label={t.device} className={styles.qr} />}
        <div>
          <h2>{t.device}</h2>
          <p>{t.deviceLine}</p>
        </div>
      </div>
      <div>
        <h2>{t.calendar}</h2>
        <p>{t.calendarLine}</p>
        <Action small tone="paper" onClick={save}>
          {words.save}
        </Action>
      </div>
      <div>
        <h2>{t.leave}</h2>
        <p role={why ? "alert" : undefined}>{why ? `${words.refused[why].title}. ${words.refused[why].line}` : sure ? t.leaveSure : t.leaveLine}</p>
        <div className={styles.outs}>
          {sure ? (
            <>
              <Action small disabled={busy} onClick={leave}>
                {t.leaveYes}
              </Action>
              <Action small tone="paper" onClick={() => setSure(false)}>
                {words.cancel}
              </Action>
            </>
          ) : (
            <Action small tone="paper" onClick={() => setSure(true)}>
              {t.leave}
            </Action>
          )}
        </div>
      </div>
    </section>
  );
}
