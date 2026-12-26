"use client";

import { useState } from "react";
import { lessonAt } from "@/data/open";
import type { PracticeId } from "@/practice/types";
import { ActionLink } from "@/ui/Action";
import { useSay } from "@/words/say";
import { Way } from "@/words/way";
import { api, reason } from "../api";
import { useDays } from "../days";
import { latest } from "../insight";
import { useNotShown } from "../own";
import type { MyChange, MyView, Refusal } from "../types";
import { useClassWords } from "../words";
import { Extras } from "./Extras";
import styles from "./Mine.module.css";
import { Sharing } from "./Sharing";

/** On the wall: the class, and the one thing to do next. */
export function MineWall({ view }: { view: MyView }) {
  const t = useClassWords().mine;
  const say = useSay();
  const days = useDays();
  const open = view.skills.filter((p) => lessonAt(p));
  const next = open.find((p) => !latest(view.me, p));
  // When all is done, the one that lies furthest back.
  const again = [...open].sort((a, b) => (latest(view.me, a)?.at ?? 0) - (latest(view.me, b)?.at ?? 0))[0];
  const p: PracticeId | undefined = next ?? again;
  return (
    <div className={styles.wall}>
      <div>
        <h1>{view.name}</h1>
        <p className={styles.hello}>{t.hello(view.me.name)}</p>
        {view.next && <p className={styles.hello}>{t.nextCourse(days.long(view.next))}</p>}
        {view.note && (
          <figure>
            <figcaption>{t.note(view.lead)}</figcaption>
            <blockquote>{view.note}</blockquote>
          </figure>
        )}
      </div>
      {p && (
        <div className={styles.next}>
          <p>{next ? t.next : t.done}</p>
          <h2>{say.practice[p]}</h2>
          <p>{next ? t.lesson : t.doneLine}</p>
          <ActionLink href={lessonAt(p)!} size="large" wide>
            {next ? t.start : t.once}
          </ActionLink>
        </div>
      )}
    </div>
  );
}

type Props = { view: MyView; pass: string; onChange: (v: MyView) => void; onLeave: () => void; onForget: () => void };

/** The learner's own side: what to practise, what the trainer sees, and the way out. */
export function Mine({ view, pass, onChange, onLeave, onForget }: Props) {
  const t = useClassWords().mine;
  const say = useSay();
  const days = useDays();
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const waiting = useNotShown(view.me.shown).slice(0, 8);
  const change = async (c: MyChange) => {
    setBusy(true);
    setWhy(null);
    try {
      onChange(await api.myChange(pass, c));
    } catch (e) {
      setWhy(reason(e));
    }
    setBusy(false);
  };
  return (
    <>
      <section className={styles.list} aria-labelledby="list-title">
        <h2 id="list-title">{t.list}</h2>
        <ul>
          {view.skills.map((p) => {
            const last = latest(view.me, p);
            const href = lessonAt(p);
            const inside = (
              <>
                <strong>{say.practice[p]}</strong>
                <span>{last ? `${t.ready} ${days.near(last.at)}` : t.waiting}</span>
              </>
            );
            return (
              <li key={p} data-done={!!last || undefined}>
                {href ? <Way href={href}>{inside}</Way> : <div>{inside}</div>}
              </li>
            );
          })}
        </ul>
      </section>
      <Sharing
        waiting={waiting}
        shown={view.me.shown}
        line={t.hereLine(view.lead)}
        seen={t.seen(view.lead)}
        busy={busy}
        why={why}
        show={(s) => change({ show: [s] })}
        hide={(s) => change({ hide: { p: s.p, at: s.at } })}
      />
      <Extras view={view} pass={pass} onChange={onChange} onLeave={onLeave} onForget={onForget} />
    </>
  );
}

