"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { type Card, SHEET_AT } from "@/data/shelf";
import type { Topic } from "@/lessons/checks/types";
import { bytesIn, joined, unpack } from "@/lib/carry";
import { adopt, forget, listen, snapshot } from "@/lib/learned";
import { useLeft } from "@/lib/left";
import { runs as keptRuns } from "@/lib/runs";
import { recent, standing } from "@/lib/standing";
import { stays as keptStays, type Stays } from "@/lib/steps";
import { build } from "@/stage/arrival";
import { early } from "@/stage/early";
import { useLang, useWords } from "@/words";
import { agree } from "@/words/count";
import { Cushions } from "./Cushions";
import { Facts } from "./Facts";
import { Head } from "./Head";
import { Last } from "./Last";
import { Now } from "./Now";
import styles from "./Shelf.module.css";
import { known, stepsOf } from "./Take";
import { Topics } from "./Topics";
import { Ways } from "./Ways";

const NONE: never[] = [];
const NOWHERE: Stays = {};

/** Everything one can learn here on one page: what to do now, what has been learned, and what the hands are about to forget. */
export function Shelf({ cards }: { cards: Card[] }) {
  // Both of them live in almost every room, whichever one the banner will show.
  early("lan", "minh");
  preload(SHEET_AT, { as: "image" });
  const words = useWords();
  const lang = useLang();
  const all = useSyncExternalStore(listen, snapshot, () => NONE);
  const stays = useSyncExternalStore(listen, keptStays, () => NOWHERE);
  /** What is known here lies in the browser, so the server cannot say it. */
  const here = useSyncExternalStore(
    listen,
    () => true,
    () => false,
  );
  // The moment of opening the page, so that nothing sinks while somebody reads. A page left open looks again
  // when one comes back to it, which may be the next day.
  const [opened, setOpened] = useState(() => Date.now());
  useEffect(() => {
    const back = () => document.visibilityState === "visible" && setOpened(Date.now());
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a run is always kept together with its mark
  const runs = useMemo(() => (here ? keptRuns() : NONE), [here, all]);
  const state = useMemo(() => standing(all, runs, stays, cards, Math.max(opened, all.at(-1)?.at ?? 0)), [all, runs, stays, cards, opened]);
  /** What somebody has picked himself, and what the page asks because it is due. */
  const [chosen, setChosen] = useState<Topic | null>(null);
  const [asked, setAsked] = useState<Topic | null>(null);
  useLeft("topic", chosen, setChosen);
  // A question that has been asked stays, also when another tab answers one meanwhile.
  if (here && !asked && state.now.kind === "due") setAsked(state.now.topic);
  const top = useRef<HTMLDivElement>(null);

  // The pictures of the cards are here before the page opens, so that none of them comes in late.
  useEffect(() => {
    const sheet = new Image();
    sheet.src = SHEET_AT;
    build("shelf", () => sheet.decode().catch(() => undefined));
  }, []);

  /** What an address has brought along from another device: how much was new here, or null when it was damaged. */
  const [came, setCame] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    const take = () => {
      const bytes = bytesIn(location.hash);
      if (bytes === undefined) return;
      const theirs = bytes && unpack(bytes, stepsOf(cards));
      // It has done its work and belongs neither into the history nor into a link that is passed on.
      history.replaceState(null, "", location.pathname + location.search);
      if (!theirs) return setCame(null);
      const both = joined(known(), theirs);
      if (both.came) adopt(both.marks, both.runs, both.stays);
      setCame(both.came);
    };
    take();
    addEventListener("hashchange", take);
    return () => removeEventListener("hashchange", take);
  }, [cards]);

  const day = (days: number) => new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day").toLowerCase();
  const pick = (topic: Topic) => {
    setChosen(topic);
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const clean = () => {
    forget();
    setChosen(null);
    setAsked(null);
  };
  return (
    <div className={styles.page}>
      <Ways cards={cards} clean={here && !state.blank ? clean : null} />
      <main className={styles.body}>
        <div className={styles.middle}>
          <div className={styles.head}>
            <Head state={here ? state : null} />
            {came !== undefined && (
              <p className={styles.came} role="status" data-tone={came === null ? "off" : undefined}>
                {came === null ? words.shelf.take.broken : came ? agree(words.shelf.take.came.replace("{n}", `${came}`)) : words.shelf.take.same}
              </p>
            )}
          </div>
          <div className={styles.now} ref={top}>
            <Now state={here ? state : null} cards={cards} topic={chosen ?? asked} stay={setChosen} pick={pick} day={day} met={all.flatMap((m) => m.check ?? [])} />
          </div>
          <div className={styles.facts}>
            <Facts state={here ? state : null} first={cards[0]?.minutes ?? 5} day={day} />
          </div>
          <div className={styles.cards}>
            <Topics cards={cards} stays={stays} state={state} day={day} />
          </div>
          <div className={styles.last}>{here && all.length > 0 && <Last list={recent(all, runs)} day={day} now={opened} pick={pick} />}</div>
        </div>
        <div className={styles.cushions}>
          <Cushions state={state} stays={stays} here={here} at={chosen ?? asked} pick={pick} day={day} />
        </div>
      </main>
    </div>
  );
}

