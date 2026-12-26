"use client";

import { useState } from "react";
import { lessonAt } from "@/data/open";
import type { PracticeId } from "@/practice/types";
import { Action, ActionLink } from "@/ui/Action";
import { LESSON } from "@/ui/links";
import { useDecimal, useLang } from "@/words";
import { useSay } from "@/words/say";
import { api, reason } from "../api";
import { useDays } from "../days";
import { Extras } from "../door/Extras";
import { Sharing } from "../door/Sharing";
import { latest, MONTH } from "../insight";
import { useOrigin } from "../lead/Board";
import { familyPath } from "../links";
import { useNotShown } from "../own";
import { Copy } from "../parts/Copy";
import { Qr } from "../parts/Qr";
import type { Named } from "../parts/Room";
import { MOST, type MyChange, type MyView, type Person, type Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Family.module.css";
import { useTeamWords } from "./words";

const everybody = (v: MyView): Person[] => [v.me, ...v.others];

/** Everybody by name. Nobody sees here how well somebody did, so every ring is closed. */
export function familySeats(v: MyView, now: number): Named[] {
  return everybody(v).map((p) => {
    const last = latest(p);
    return { id: p.id, name: p.name, is: !last ? "away" : now - last.at > MONTH * 86_400_000 ? "resting" : "pushing", rate: null, good: true };
  });
}

/** On the wall: the name of the group, and what one can do now. */
export function FamilyWall({ view }: { view: MyView }) {
  const t = useTeamWords().family;
  const lang = useLang();
  const origin = useOrigin();
  const free = MOST.family - view.people;
  const link = origin + familyPath(lang, view.invitation!);
  return (
    <div className={styles.wall}>
      <div>
        <h1>{view.name}</h1>
        <p>{t.togetherLine}</p>
        <div className={styles.go}>
          <ActionLink href="/together/round">{t.together}</ActionLink>
          <ActionLink href={LESSON} tone="paper">
            {t.alone}
          </ActionLink>
        </div>
      </div>
      <div className={styles.invite}>
        <div>
          <h2>{t.invite}</h2>
          <p>{free > 0 ? t.inviteLine(free) : t.full}</p>
          {free > 0 && (
            <Copy tone="paper" small text={() => t.message(view.me.name, link)}>
              {t.copy}
            </Copy>
          )}
        </div>
        {free > 0 && <Qr text={link} label={t.invite} className={styles.qr} />}
      </div>
    </div>
  );
}

type Props = { view: MyView; pass: string; onChange: (v: MyView) => void; onLeave: () => void; onForget: () => void };

/** Who has practised what, what they went through together, and what one shows of oneself. */
export function Family({ view, pass, onChange, onLeave, onForget }: Props) {
  const t = useTeamWords().family;
  const mine = useClassWords().mine;
  const say = useSay();
  const days = useDays();
  const decimal = useDecimal();
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const [out, setOut] = useState<string | null>(null);
  const waiting = useNotShown(view.me.shown).slice(0, 8);
  const people = everybody(view);
  const skills = [...new Set<PracticeId>(["compressions", ...people.flatMap((p) => p.shown.map((s) => s.p))])].filter((p) => lessonAt(p) || people.some((x) => latest(x, p)));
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
  const rounds = [...view.rounds].sort((a, b) => a.at - b.at).slice(-12);
  const most = Math.max(10, ...rounds.map((r) => r.still));
  /** Who was there, each in a line of their own. Of many only the first ones, and how many more. */
  const who = (ids: string[]) => {
    const names = ids.flatMap((id) => people.find((p) => p.id === id)?.name ?? []);
    return names.length > 4 ? [...names.slice(0, 3), `+ ${names.length - 3}`] : names;
  };
  return (
    <>
      <section className={styles.who} aria-labelledby="who">
        <h2 id="who">{t.who}</h2>
        <ul>
          {people.map((p) => (
            <li key={p.id}>
              <strong>
                {p.name} {p.id === view.me.id && <em>{t.you}</em>}
                {view.maker && p.id !== view.me.id && out !== p.id && (
                  <button type="button" onClick={() => setOut(p.id)} aria-label={t.outOf(p.name)}>
                    {t.out}
                  </button>
                )}
              </strong>
              <div>
                {skills.map((s) => {
                  const last = latest(p, s);
                  return (
                    <span key={s} data-done={!!last || undefined}>
                      <small>{say.practice[s]}</small>
                      <b>{last ? days.near(last.at) : t.never}</b>
                    </span>
                  );
                })}
              </div>
              {out === p.id && (
                <div className={styles.out}>
                  <p>{t.outSure(p.name)}</p>
                  <Action
                    small
                    disabled={busy}
                    onClick={async () => {
                      await change({ remove: p.id });
                      setOut(null);
                    }}
                  >
                    {t.outYes}
                  </Action>
                  <Action small tone="paper" onClick={() => setOut(null)}>
                    {t.outNo}
                  </Action>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.rounds} aria-labelledby="rounds">
        <h2 id="rounds">{t.rounds}</h2>
        {!rounds.length ? (
          <div className={styles.none}>
            <p>{t.noRounds}</p>
            <ActionLink href="/together/round">{t.together}</ActionLink>
          </div>
        ) : (
          <ol>
            {rounds.map((r) => (
              <li key={r.at}>
                <i style={{ height: `${Math.max(4, (r.still / most) * 180)}px` }} />
                <strong>{r.still < 10 ? decimal(r.still) : Math.round(r.still)}</strong>
                <span>{days.near(r.at)}</span>
                <small>
                  {who(r.who).map((name, i) => (
                    <b key={i}>{name}</b>
                  ))}
                </small>
              </li>
            ))}
          </ol>
        )}
        {rounds.length > 0 && <p>{t.roundsLine}</p>}
      </section>
      <Sharing
        waiting={waiting}
        shown={view.me.shown}
        line={mine.hereFamily}
        seen={mine.seenFamily}
        bare
        busy={busy}
        why={why}
        show={(s) => change({ show: [s] })}
        hide={(s) => change({ hide: { p: s.p, at: s.at } })}
      />
      <Extras view={view} pass={pass} onChange={onChange} onLeave={onLeave} onForget={onForget} />
      <section className={styles.renew}>
        <Action small tone="paper" disabled={busy} onClick={() => change({ renew: true })}>
          {t.renew}
        </Action>
        <p>{t.renewLine}</p>
      </section>
    </>
  );
}
