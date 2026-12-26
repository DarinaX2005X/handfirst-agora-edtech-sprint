"use client";

import { useState } from "react";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { useDays } from "../days";
import { dayOf, due } from "../insight";
import { doorPath } from "../links";
import { Copy } from "../parts/Copy";
import { Month } from "../parts/Month";
import type { LeadChange, LeadView } from "../types";
import { useClassWords } from "../words";
import { useOrigin } from "./Board";
import styles from "./Later.module.css";

const DAY = 86_400_000;

/** After the class: whom it is time to invite, and a message that does it without naming anybody. */
export function Later({ view, over, now, change }: { view: LeadView; over: boolean; now: number; change: (c: LeadChange) => Promise<unknown> }) {
  const t = useClassWords().lead.later;
  const days = useDays();
  const lang = useLang();
  const origin = useOrigin();
  const [choosing, setChoosing] = useState(false);
  const away = due(view.people, view.day!, now);
  const link = origin + doorPath(lang, view.invitation);
  const text = over ? t.text(view.lead, view.name, link, view.next && days.long(view.next)) : t.textBefore(view.lead, days.long(view.day!), link);
  const head = !over ? t.before : away.length ? { title: t.title, line: t.line } : t.nobody;
  return (
    <section className={styles.later} aria-labelledby="later-title">
      <div>
        <h2 id="later-title">{head.title}</h2>
        <p className={styles.line}>{head.line}</p>
        {away.length > 0 && (
          <ul className={styles.away}>
            {away.map((a) => (
              <li key={a.person.id}>
                <strong>{a.person.name}</strong>
                <span>{t.weeks(Math.floor(a.days / 7))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={styles.message}>
        <h3>{t.message}</h3>
        <p>{text}</p>
        <Copy tone="floor" text={() => text}>
          {t.copy}
        </Copy>
        <div className={styles.next}>
          <h3>{t.next}</h3>
          <button type="button" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
            {view.next ? days.long(view.next) : t.nextNone}
          </button>
          {choosing && (
            <div className={styles.month}>
              <Month
                label={t.next}
                value={view.next}
                from={dayOf(now)}
                to={dayOf(now + 720 * DAY)}
                onChange={(day) => {
                  setChoosing(false);
                  void change({ next: day });
                }}
              />
              {view.next && (
                <Action
                  small
                  tone="floor"
                  onClick={() => {
                    setChoosing(false);
                    void change({ next: null });
                  }}
                >
                  {t.nextOff}
                </Action>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
