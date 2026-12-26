"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Action } from "@/ui/Action";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { useLang, useWords } from "@/words";
import { api, No, reason } from "../api";
import { useDays } from "../days";
import { daysTo } from "../insight";
import { at, idIn, keptPath, leadPath, linkIn } from "../links";
import { amendTaught, mine, newKey, teach, teachNoMore, useMine } from "../mine";
import { Bar } from "../parts/Bar";
import { Refused } from "../parts/Refused";
import { Room } from "../parts/Room";
import { Waking } from "../parts/Waking";
import type { LeadChange, LeadView, Refusal, Ticket } from "../types";
import { useClassWords } from "../words";
import { Begin } from "./Begin";
import { Board, useOrigin } from "./Board";
import styles from "./Lead.module.css";
import { KeptLink } from "./KeptLink";
import { Later } from "./Later";
import { Legend } from "./Legend";
import { Own } from "./Own";
import { People } from "./People";
import { seatOf, WAITING } from "./seats";
import { Sheet } from "./Sheet";
import { Wall } from "./Wall";

/** So often the page looks for news while somebody is looking at it. */
const NEWS = 8000;

/** The trainer's side of a class. This device finds the pass to it by itself, or is let in by a link behind the #. */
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
  const [gone, setGone] = useState<"ended" | "forgotten" | null>(null);
  const [wall, setWall] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const pass = useRef("");
  const [held, setHeld] = useState("");
  /** A link was opened. Nothing is taken over before somebody has said that the class is theirs. */
  const [asked, setAsked] = useState<{ whose: Ticket; link: string; once: boolean } | null>(null);
  const [entering, setEntering] = useState(false);
  // Made once, so that a second press lets the same device in and no other one.
  const [fresh] = useState(newKey);
  /** The link to keep, right after it was made. Nothing here ever writes it down. */
  const [link, setLink] = useState<string | null>(null);
  const version = useRef(0);
  /** An older answer never replaces a newer one. */
  const turn = useRef(0);
  const { taught } = useMine();

  const take = useCallback((v: LeadView) => {
    setView(v);
    version.current = v.version;
    setNow(Date.now());
    setWhy(null);
    // An answer may correct what this device knows about the class. It never writes a pass down.
    amendTaught(pass.current, { name: v.name, day: v.day!, ends: v.ends });
  }, []);

  const load = useCallback(async () => {
    const mineTurn = ++turn.current;
    setAsked(null);
    let known = mine().taught.find((x) => x.id === idIn(location.hash));
    try {
      const given = linkIn(location.hash);
      if (given) {
        const whose = await api.whose(given.link).catch((e: unknown) => {
          throw given.once && reason(e) === "nothing" ? new No("late") : e;
        });
        if (mineTurn !== turn.current) return null;
        if (whose.me !== null || whose.kind !== "class") throw new No("late");
        known = mine().taught.find((x) => x.pass.startsWith(`${whose.place}.`));
        if (!known) {
          // Another class may be on the screen still.
          setView(null);
          setWhy(null);
          setAsked({ whose, ...given });
          return null;
        }
        // This device is inside already, so the link is not needed. The history of the browser has it now.
        if (!given.once) amendTaught(known.pass, { kept: true });
        history.replaceState(null, "", leadPath(lang, known.id));
      }
      if (!known) throw new No("keyless");
      pass.current = known.pass;
      setHeld(known.pass);
      const v = await api.lead(known.pass);
      if (mineTurn !== turn.current) return null;
      take(v);
      return v;
    } catch (e) {
      if (mineTurn === turn.current) setWhy(reason(e));
      return null;
    }
  }, [take, lang]);

  /** The class is theirs: this device gets a key of its own, and the link leaves the address bar. */
  const enter = async () => {
    if (!asked) return;
    setEntering(true);
    try {
      const { view: v, pass: own } = await api.enter<LeadView>(asked.link, fresh);
      const id = v.made.toString(36);
      ++turn.current;
      teach({ pass: own, id, name: v.name, day: v.day!, ends: v.ends, kept: !asked.once });
      history.replaceState(null, "", leadPath(lang, id));
      pass.current = own;
      setHeld(own);
      setAsked(null);
      take(v);
    } catch (e) {
      setAsked(null);
      setWhy(asked.once && reason(e) === "nothing" ? "late" : reason(e));
    }
    setEntering(false);
  };

  /** Lets go of everything at once: no answer that is still on its way can bring it back. */
  const letGo = useCallback((how: "ended" | "forgotten") => {
    ++turn.current;
    const old = pass.current;
    pass.current = "";
    setLink(null);
    setGone(how);
    setView(null);
    setHeld("");
    if (old) teachNoMore(old);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Forgotten or deleted in another tab: this one lets go of it too.
  const known = taught.find((x) => x.pass === held);
  const had = useRef(false);
  useEffect(() => {
    if (known) had.current = true;
    else if (had.current && held) letGo("forgotten");
  }, [known, held, letGo]);

  const first = useCallback(async () => {
    const v = await load();
    return v?.people.length ? v.people.map((p) => seatOf(p, v.day, Date.now())) : WAITING;
  }, [load]);

  // News comes while the page is looked at, and at once when somebody comes back to it.
  const here = !!view;
  useEffect(() => {
    if (!here) return;
    let timer: ReturnType<typeof setTimeout>;
    let over = false;
    const look = async () => {
      clearTimeout(timer);
      if (!over && document.visibilityState === "visible") {
        const mineTurn = ++turn.current;
        await api.leadNews(pass.current, version.current).then(
          // Nothing new: only the clock goes on.
          (v) => mineTurn === turn.current && (v ? take(v) : setNow(Date.now())),
          // A lost connection for a moment changes nothing; a class that is gone does.
          (e) => reason(e) === "nothing" && mineTurn === turn.current && (setView(null), setWhy("nothing")),
        );
        if (!over) timer = setTimeout(look, NEWS);
      }
    };
    timer = setTimeout(look, NEWS);
    document.addEventListener("visibilitychange", look);
    return () => {
      over = true;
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
      take(await api.leadChange(pass.current, c));
      if (c.link === null || c.alone) setLink(null);
      ++turn.current;
    } catch (e) {
      setSlip(reason(e));
    }
  };
  const makeLink = async () => {
    setSlip(null);
    try {
      const made = await api.keepLink(pass.current);
      setLink(origin + keptPath(lang, made.link));
      const mineTurn = ++turn.current;
      const v = await api.lead(pass.current);
      if (mineTurn === turn.current) take(v);
    } catch (e) {
      setSlip(reason(e));
    }
  };

  const pick = (id: string) => {
    setOpen(id);
    requestAnimationFrame(() => document.getElementById(`p-${id}`)?.scrollIntoView({ block: "center" }));
  };

  const seats = view?.people.length ? view.people.map((p) => ({ ...seatOf(p, view.day, now) })) : WAITING;
  // While the room looks on, no name stands anywhere on this page, not even behind the picture.
  const named = seats.map((s) => ({ ...s, name: wall ? "" : s.name, more: s.is === "away" ? t.people.never : s.rate ? `${Math.round(s.rate)} ${pace.unit}` : undefined }));
  const far = view?.day ? daysTo(view.day, now) : 0;
  const practised = view?.people.filter((p) => p.shown.length).length ?? 0;
  return (
    <>
      <Opening />
      <Waking />
      <Bar>
        <Link href={at(lang, "/trainers#classes")}>{words.bar.classes}</Link>
      </Bar>
      <main>
        <div className={styles.first}>
          {view && known && !known.safe && (!view.link || link) && (
            <aside className={styles.keep} aria-labelledby="keep-title">
              <div>
                <h2 id="keep-title">{t.keep.title}</h2>
                <p>{link ? t.keep.now : t.keep.line}</p>
              </div>
              <div className={styles.outs}>
                <KeptLink link={link} make={makeLink} tone="floor" />
                <button type="button" onClick={() => amendTaught(held, { safe: true })}>
                  {link ? t.keep.done : t.keep.later}
                </button>
              </div>
            </aside>
          )}
          <Room label={t.room} first={first} seats={view ? named : WAITING} onPick={pick} low={!!gone || !!why || !!asked}>
            {gone ? (
              <div className={styles.ended} role="status">
                <h1>{t.own[gone]}</h1>
                <p>{gone === "ended" ? t.own.endedLine : t.own.forgottenLine}</p>
              </div>
            ) : view ? (
              <div className={styles.wall} data-empty={!view.people.length || undefined}>
                <div>
                  <h1>{view.name}</h1>
                  <p>{far >= 0 ? t.on(days.long(view.day!), far) : t.was(days.long(view.day!), -far)}</p>
                  <p className={styles.count} aria-live="polite">
                    {!view.people.length ? t.none : practised ? t.practised(practised, view.people.length) : t.joined(view.people.length)}
                  </p>
                  {practised > 0 && <Legend seats={named} />}
                </div>
                <Board code={view.code} invitation={view.invitation} onWall={() => setWall(true)} large={!view.people.length} />
              </div>
            ) : asked ? (
              <div className={styles.ended}>
                <h1>{t.asked.title}</h1>
                <p>{t.asked.line(asked.whose.name)}</p>
                <div className={styles.outs}>
                  <Action disabled={entering} onClick={() => void enter()}>
                    {t.asked.yes}
                  </Action>
                  <Action
                    tone="paper"
                    onClick={() => {
                      history.replaceState(null, "", at(lang, "/trainers/class"));
                      void load();
                    }}
                  >
                    {t.asked.no}
                  </Action>
                </div>
              </div>
            ) : (
              why && <Refused why={why} again={() => void load()} />
            )}
          </Room>
        </div>
        {view && !wall && (
          <>
            <Begin people={view.people} skills={view.skills} />
            <People view={view} open={open} onOpen={setOpen} onRemove={(ids, renew) => change({ remove: ids, ...(renew ? { renew: true as const } : {}) })} load={(id) => api.leadOne(held, id)} over={far < 0} />
            <Later view={view} over={far < 0} now={now} change={change} />
            <Sheet view={view} now={now} />
            <Own
              key={view.made}
              view={view}
              pass={held}
              link={link}
              camebyLink={!!known?.kept}
              makeLink={makeLink}
              change={change}
              forget={async (andLink) => {
                // Without a connection the key is deleted here all the same, and then nobody has it any more.
                try {
                  if (andLink) await api.leadChange(pass.current, { link: null });
                } catch (e) {
                  // The link would go on opening the class, so nothing is forgotten yet.
                  return setSlip(reason(e));
                }
                await api.forget(pass.current).catch(() => undefined);
                letGo("forgotten");
                // Replaced, so that the way back in the browser does not lead to the class either.
                history.replaceState(null, "", at(lang, "/trainers/class"));
              }}
              end={async () => {
                try {
                  await api.leadEnd(pass.current);
                } catch (e) {
                  // Somebody else with the key was faster: it is deleted all the same.
                  if (reason(e) !== "nothing") return setSlip(reason(e));
                }
                letGo("ended");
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
