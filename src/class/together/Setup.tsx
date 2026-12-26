"use client";

import { type FormEvent, useEffect, useId, useState } from "react";
import type { FailureCode } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useSay } from "@/words/say";
import { api } from "../api";
import { useMine } from "../mine";
import { Drill } from "./drill";
import type { Feed } from "./feed";
import type { Mate } from "./Round";
import styles from "./Setup.module.css";
import { useTeamWords } from "./words";

const MOST = 6;
let made = 0;
/** The id holds no name: it is sent with a round that a family keeps, and whoever was only here today has agreed to nothing. */
const mate = (name: string): Mate => ({ id: `mate ${++made}`, name });

/** The names of the people in the room, and what has to lie ready. */
export function Setup({ people, why, go }: { people: Mate[]; why: FailureCode | null; go: (kind: Feed["kind"], team: Mate[]) => void }) {
  const t = useTeamWords();
  const say = useSay();
  const id = useId();
  const [team, setTeam] = useState<Mate[]>(people);
  const [name, setName] = useState("");
  const family = useMine().joined.find((g) => g.kind === "family");
  const pass = family?.pass;
  // Whoever belongs to a family finds the names already there.
  useEffect(() => {
    if (!pass || people.length) return;
    let here = true;
    api.me(pass, true).then(
      (v) => here && setTeam((now) => (now.length ? now : [v.me, ...v.others].slice(0, MOST).map((p) => ({ id: p.id, name: p.name })))),
      () => undefined,
    );
    return () => {
      here = false;
    };
  }, [pass, people.length]);
  const add = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim().slice(0, 20);
    if (!clean || team.length >= MOST) return;
    setTeam([...team, mate(clean)]);
    setName("");
  };
  // A name that is still being typed counts too when somebody goes on.
  const ready = () => {
    const clean = name.trim().slice(0, 20);
    return clean && team.length < MOST ? [...team, mate(clean)] : team;
  };
  const enough = team.length + Number(!!name.trim()) >= 2;
  const turn = team.length >= 2 ? new Drill(team.map((p) => p.id)).turn / 1000 : 40;
  return (
    <div className={styles.setup}>
      <section className={styles.who} aria-labelledby="who">
        <h1 id="who">{t.setup.title}</h1>
        <p>{t.setup.line}</p>
        <ol>
          {team.map((p, i) => (
            <li key={p.id} data-first={i === 0 || undefined}>
              <strong>{p.name}</strong>
              {i > 0 && (
                <button type="button" onClick={() => setTeam([p, ...team.filter((x) => x !== p)])} aria-label={t.setup.up(p.name)}>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M4 12.5 10 6l6 6.5" />
                  </svg>
                </button>
              )}
              <button type="button" onClick={() => setTeam(team.filter((x) => x !== p))} aria-label={t.setup.remove(p.name)}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            </li>
          ))}
          {t.setup.slots.slice(team.length).map((x) => (
            <li key={x} data-free="">
              {x}
            </li>
          ))}
        </ol>
        {team.length < MOST && (
          <form onSubmit={add}>
            <label htmlFor={id}>{t.setup.name}</label>
            <input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="off" />
            <Action type="submit" tone="paper" disabled={!name.trim()}>
              {t.setup.add}
            </Action>
          </form>
        )}
      </section>
      <section className={styles.things} aria-labelledby="things">
        <h2 id="things">{t.setup.things}</h2>
        <ol>
          {t.setup.list.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
        {why && (
          <p className={styles.why} role="alert">
            {say.failure[why]}
          </p>
        )}
        <Action size="large" wide disabled={!enough} onClick={() => go("camera", ready())}>
          {t.setup.camera}
        </Action>
        <p>
          {enough ? t.setup.private : t.setup.few} {enough && t.setup.turn(turn)}
        </p>
        <div className={styles.other}>
          <button type="button" disabled={!enough} onClick={() => go("none", ready())}>
            {t.setup.without}
          </button>
          <button type="button" onClick={() => go("example", [])}>
            {t.example}
          </button>
        </div>
        <p className={styles.without}>{t.setup.withoutLine}</p>
      </section>
    </div>
  );
}
