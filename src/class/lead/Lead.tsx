"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Action } from "@/ui/Action";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { useLang, useWords } from "@/words";
import { api, reason } from "../api";
import { useDays } from "../days";
import { daysTo } from "../insight";
import { at, idIn, keyIn, keyPath, leadPath } from "../links";
import { mine, stored, teach, teachNoMore, useMine } from "../mine";
import { Bar } from "../parts/Bar";
import { Copy } from "../parts/Copy";
import { Refused } from "../parts/Refused";
import { Room } from "../parts/Room";
import type { LeadChange, LeadView, Refusal } from "../types";
import { useClassWords } from "../words";
import { Begin } from "./Begin";
import { Board, useOrigin } from "./Board";
import styles from "./Lead.module.css";
import { Later } from "./Later";
import { Own } from "./Own";
import { People } from "./People";
import { seatOf, WAITING } from "./seats";
import { Sheet } from "./Sheet";
import { Wall } from "./Wall";

/** So often the page looks for news while somebody is looking at it. */
const NEWS = 8000;

/** The trainer's side of a class. The key to it is the part of the address behind the #. */
export function Lead() {
  const words = useClassWords();
  const t = words.lead;
  const lang = useLang();
  const pace = useWords().pace;
  const days = useDays();
  const origin = useOrigin();
  const [view, setView] = useState<LeadView | null>(null);
  const [why, setWhy] = useState<Refusal | null>(null);
  const [slip, setSlip] = useState<Refusal | null>(null);
  const [ended, setEnded] = useState(false);
  const [wall, setWall] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const key = useRef("");
  const [held, setHeld] = useState("");
  /** An older answer never replaces a newer one. */
  const turn = useRef(0);
  const { taught } = useMine();

  const take = useCallback((v: LeadView) => {
    setView(v);
    setHeld(key.current);
    setNow(Date.now());
    setWhy(null);
    const id = v.made.toString(36);
    const known = mine().taught.find((x) => x.key === key.current);
    if (!known || known.name !== v.name || known.day !== v.day || known.ends !== v.ends) teach({ key: key.current, id, name: v.name, day: v.day!, ends: v.ends });
    // As soon as this device knows the key, it leaves the address bar.
    if (keyIn(location.hash) && stored()) history.replaceState(null, "", leadPath(lang, id));
  }, [lang]);

  const load = useCallback(async () => {
    const id = idIn(location.hash);
    const known = id && mine().taught.find((x) => x.id === id);
    const mineTurn = ++turn.current;
    if (id && !known) {
      setWhy("keyless");
      return null;
    }
    key.current = known ? known.key : (keyIn(location.hash) ?? "");
    try {
      const v = await api.lead(key.current);
      if (mineTurn === turn.current) take(v);
      return v;
    } catch (e) {
      if (mineTurn === turn.current) setWhy(reason(e));
      return null;
    }
  }, [take]);

  const first = useCallback(async () => {
    const v = await load();
    return v?.people.length ? v.people.map((p) => seatOf(p, v.day, Date.now())) : WAITING;
  }, [load]);

  // News comes while the page is looked at, and at once when somebody comes back to it.
  const here = !!view && !ended;
  useEffect(() => {
    if (!here) return;
    let timer: ReturnType<typeof setTimeout>;
    const look = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") {
        const mineTurn = ++turn.current;
        await api.lead(key.current).then(
          (v) => mineTurn === turn.current && take(v),
          // A lost connection for a moment changes nothing; a class that is gone does.
          (e) => reason(e) === "nothing" && mineTurn === turn.current && (setView(null), setWhy("nothing")),
        );
        timer = setTimeout(look, NEWS);
      }
    };
    timer = setTimeout(look, NEWS);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [here, take]);

  useEffect(() => {
    const other = () => void load();
    addEventListener("hashchange", other);
    return () => removeEventListener("hashchange", other);
  }, [load]);

  const change = async (c: LeadChange) => {
    ++turn.current;
    setSlip(null);
    try {
      take(await api.leadChange(key.current, c));
      ++turn.current;
    } catch (e) {
      setSlip(reason(e));
    }
  };

  const pick = (id: string) => {
    setOpen(id);
    requestAnimationFrame(() => document.getElementById(`p-${id}`)?.scrollIntoView({ block: "center" }));
  };

  const seats = view?.people.length ? view.people.map((p) => ({ ...seatOf(p, view.day, now) })) : WAITING;
  const named = seats.map((s) => ({ ...s, more: s.is === "away" ? t.people.never : s.rate ? `${Math.round(s.rate)} ${pace.unit}` : undefined }));
  const far = view?.day ? daysTo(view.day, now) : 0;
  const practised = view?.people.filter((p) => p.shown.length).length ?? 0;
  const known = taught.find((x) => x.key === held);

  return (
    <>
      <Opening />
      <Bar>
        <Link href={at(lang, "/trainers#classes")}>{words.bar.classes}</Link>
      </Bar>
      <main>
        <div className={styles.first}>
          {view && !ended && known && !known.safe && (
            <aside className={styles.keep} aria-labelledby="keep-title">
              <div>
                <h2 id="keep-title">{t.keep.title}</h2>
                <p>{t.keep.line}</p>
              </div>
              <div className={styles.outs}>
                <Copy tone="floor" text={() => origin + keyPath(lang, held)}>
                  {t.keep.copy}
                </Copy>
                <button type="button" onClick={() => teach({ ...known, safe: true })}>
                  {t.keep.done}
                </button>
              </div>
            </aside>
          )}
          <Room label={t.room} first={first} seats={ended || !view ? WAITING : named} onPick={pick} low={ended || !!why}>
            {ended ? (
              <div className={styles.ended} role="status">
                <h1>{t.own.ended}</h1>
                <p>{t.own.endedLine}</p>
              </div>
            ) : view ? (
              <div className={styles.wall} data-empty={!view.people.length || undefined}>
                <div>
                  <h1>{view.name}</h1>
                  <p>{far >= 0 ? t.on(days.long(view.day!), far) : t.was(days.long(view.day!), -far)}</p>
                  <p className={styles.count} aria-live="polite">
                    {!view.people.length ? t.none : practised ? t.practised(practised, view.people.length) : t.joined(view.people.length)}
                  </p>
                </div>
                <Board code={view.code} invitation={view.invitation} onWall={() => setWall(true)} large={!view.people.length} />
              </div>
            ) : (
              why && <Refused why={why} again={() => void load()} />
            )}
          </Room>
        </div>
        {view && !ended && (
          <>
            <Begin people={view.people} skills={view.skills} />
            <People view={view} open={open} onOpen={setOpen} onRemove={(id) => change({ remove: id })} over={far < 0} />
            <Later view={view} over={far < 0} now={now} change={change} />
            <Sheet view={view} now={now} />
            <Own
              key={view.made}
              view={view}
              change={change}
              forget={() => {
                // An answer that is still on its way must not write the key down again.
                ++turn.current;
                teachNoMore(key.current);
                // Replaced, so that the way back in the browser does not lead to the key either.
                location.replace(at(lang, "/trainers"));
              }}
              end={async () => {
                try {
                  await api.leadEnd(key.current);
                } catch (e) {
                  // Somebody else with the key was faster: it is deleted all the same.
                  if (reason(e) !== "nothing") return setSlip(reason(e));
                }
                ++turn.current;
                setEnded(true);
                teachNoMore(key.current);
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
            />
          </>
        )}
        {slip && (
          <div className={styles.slip} role="alert">
            <p>
              <b>{words.refused[slip].title}.</b> {words.refused[slip].line}
            </p>
            <Action small tone="floor" onClick={() => setSlip(null)}>
              {words.lead.people.close}
            </Action>
          </div>
        )}
      </main>
      <div className={styles.footer}>
        <Footer />
      </div>
      {wall && view && <Wall view={view} onClose={() => setWall(false)} />}
    </>
  );
}
