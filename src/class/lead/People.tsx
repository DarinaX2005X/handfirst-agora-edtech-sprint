"use client";

import { type ReactNode, useEffect, useState } from "react";
import type { PracticeId } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useSay } from "@/words/say";
import { useDays } from "../days";
import { latest, notYet, year } from "../insight";
import type { LeadView, Person } from "../types";
import { useClassWords } from "../words";
import styles from "./People.module.css";
import { useNumbers } from "../numbers";

type Props = { view: LeadView; open: string | null; onOpen: (id: string | null) => void; onRemove: (ids: string[], renew: boolean) => Promise<void>; load: (id: string) => Promise<Person>; over: boolean };

/** Everybody in the class, with what they have shown. */
export function People({ view, open, onOpen, onRemove, load, over }: Props) {
  const t = useClassWords().lead.people;
  /** Several are being chosen to be taken out together. */
  const [out, setOut] = useState<string[] | null>(null);
  const chosen = out?.filter((id) => view.people.some((p) => p.id === id)) ?? [];
  const say = useSay();
  const all = [...new Set(view.people.flatMap((p) => p.shown.map((s) => s.p)))];
  const skills = [...view.skills, ...all.filter((p) => !view.skills.includes(p))];
  const people = [...view.people].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className={styles.people} id="learners" aria-labelledby="people-title">
      <h2 id="people-title">{t.title}</h2>
      {people.length > 0 && skills.length === 1 && <p className={styles.only}>{say.practice[skills[0]]}</p>}
      {!people.length ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <ul data-few={skills.length < 3 || undefined}>
          {people.map((p) => (
            <One
              key={p.id}
              person={p}
              skills={skills}
              view={view}
              over={over}
              open={!out && open === p.id}
              chosen={out ? out.includes(p.id) : null}
              onOpen={() => (out ? setOut(out.includes(p.id) ? out.filter((x) => x !== p.id) : [...out, p.id]) : onOpen(open === p.id ? null : p.id))}
              onRemove={(renew) => onRemove([p.id], renew)}
              load={load}
            />
          ))}
        </ul>
      )}
      {people.length > 2 && (
        <div className={styles.several}>
          {out ? (
            <>
              <p>{chosen.length ? t.sureMany(chosen.length) : t.choose}</p>
              <TakeOut
                off={!chosen.length}
                work={async (renew) => {
                  await onRemove(chosen, renew);
                  setOut(null);
                }}
                cancel={() => setOut(null)}
              />
            </>
          ) : (
            <button type="button" onClick={() => setOut([])}>
              {t.several}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** Whoever is taken out still knows the link, so a new one is offered in the same step. */
function TakeOut({ off = false, work, cancel }: { off?: boolean; work: (renew: boolean) => Promise<void>; cancel: () => void }) {
  const words = useClassWords();
  const t = words.lead.people;
  const [busy, setBusy] = useState(false);
  const go = async (renew: boolean) => {
    setBusy(true);
    await work(renew);
    setBusy(false);
  };
  return (
    <div className={styles.ways}>
      <Action small disabled={busy || off} onClick={() => go(true)}>
        {t.yesRenew}
      </Action>
      <Action small tone="paper" disabled={busy || off} onClick={() => go(false)}>
        {t.yes}
      </Action>
      <Action small tone="paper" onClick={cancel}>
        {words.cancel}
      </Action>
    </div>
  );
}

interface OneProps {
  person: Person;
  skills: PracticeId[];
  view: LeadView;
  over: boolean;
  open: boolean;
  /** Null: nobody is being chosen now. */
  chosen: boolean | null;
  onOpen: () => void;
  onRemove: (renew: boolean) => Promise<void>;
  load: (id: string) => Promise<Person>;
}

function One({ person, skills, view, over, open, chosen, onOpen, onRemove, load }: OneProps) {
  const t = useClassWords().lead.people;
  const say = useSay();
  const days = useDays();
  const numbers = useNumbers();
  const [sure, setSure] = useState(false);
  // The class comes with the newest numbers only. All of them are asked for when somebody is opened.
  const [full, setFull] = useState<Person | null>(null);
  const many = person.shown.length;
  useEffect(() => {
    if (!open) return;
    let here = true;
    load(person.id).then(
      (p) => here && setFull(p),
      () => undefined,
    );
    return () => {
      here = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- again only when there is more to see
  }, [open, person.id, many]);
  const all = full && full.shown.length === many ? full : person;
  const last = latest(person);
  return (
    <li id={`p-${person.id}`} data-open={open || undefined} data-chosen={chosen || undefined}>
      <button type="button" className={styles.row} onClick={onOpen} aria-expanded={chosen === null ? open : undefined} aria-pressed={chosen ?? undefined} aria-label={chosen === null ? `${person.name}. ${open ? t.close : t.open}` : person.name}>
        <strong>{person.name}</strong>
        <span className={styles.skills}>
          {skills.map((p) => {
            const s = latest(person, p);
            return (
              <Slab key={p} state={!s ? "none" : notYet(s).length ? "yet" : "good"} label={skills.length > 1 ? say.practice[p] : null}>
                {s ? (numbers.main(s) ?? days.near(s.at)) : t.never}
              </Slab>
            );
          })}
        </span>
        <span className={styles.last}>{last ? days.near(last.at) : ""}</span>
      </button>
      {open && (
        <div className={styles.more}>
          {over && <Year person={person} day={view.day!} />}
          <ol>
            {[...all.shown].reverse().map((s) => (
              <li key={`${s.p} ${s.at}`}>
                <h3>{say.practice[s.p]}</h3>
                <p>{days.long(s.at)}</p>
                <dl>
                  {numbers.all(s).map((n) => (
                    <div key={n.id} data-yet={notYet(s).includes(n.id) || undefined}>
                      <dt>{n.name}</dt>
                      <dd>{n.value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
          <div className={styles.out}>
            {sure ? (
              <>
                <p>{t.sure(person.name)}</p>
                <TakeOut work={onRemove} cancel={() => setSure(false)} />
              </>
            ) : (
              <>
                <p>{t.joined(days.long(person.since))}</p>
                <button type="button" onClick={() => setSure(true)}>
                  {t.remove}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function Slab({ state, label, children }: { state: "none" | "yet" | "good"; label: string | null; children: ReactNode }) {
  return (
    <span className={styles.slab} data-state={state}>
      {label && <small>{label}</small>}
      <b>{children}</b>
    </span>
  );
}

/** Twelve months after the class: a month with a practice in it is filled. */
function Year({ person, day }: { person: Person; day: string }) {
  const days = useDays();
  const months = year(person, day);
  const start = new Date(`${day}T12:00:00`);
  return (
    <ul className={styles.year}>
      {months.map((n, i) => {
        const at = new Date(start.getFullYear(), start.getMonth() + i, 1, 12).getTime();
        return (
          <li key={i} data-on={n > 0 || undefined}>
            <span>{days.month(at).split(" ").slice(0, days.month(at).startsWith("tháng") ? 2 : 1).join(" ")}</span>
          </li>
        );
      })}
    </ul>
  );
}
