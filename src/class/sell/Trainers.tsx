"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { CushionFloor } from "@/landing/CushionFloor";
import { loadExample } from "@/practice";
import { usePractice } from "@/practice/react";
import type { Recording } from "@/practice/types";
import { ActionLink } from "@/ui/Action";
import { Board } from "@/ui/Board";
import { ExamplePicture } from "@/ui/ExamplePicture";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { Switch } from "@/ui/Switch";
import { useLang, useWords } from "@/words";
import { ByCode } from "../ByCode";
import { Taught } from "../Groups";
import { standings } from "../insight";
import { Speeds } from "../lead/Begin";
import { Legend } from "../lead/Legend";
import { seatOf } from "../lead/seats";
import { at } from "../links";
import { Room } from "../parts/Room";
import { MOST } from "../types";
import { useClassWords } from "../words";
import { example, type Moment } from "./example";
import { dollars, dong, PRICE } from "./price";
import styles from "./Trainers.module.css";
import { useSellWords } from "./words";

/** What a class is for a trainer, shown with the parts of a real one and people who are marked as made up. */
export function Trainers() {
  return (
    <>
      <Opening />
      <Header />
      <main>
        <First />
        <Taught />
        <Begin />
        <Home />
        <Parts />
        <Year />
        <Price />
        <Limits />
        <End />
      </main>
      <Footer />
    </>
  );
}

function First() {
  const t = useSellWords();
  const lang = useLang();
  const [now] = useState(() => Date.now());
  const [moment, setMoment] = useState<Moment>("eve");
  const seats = useMemo(() => {
    const { people, day } = example(moment, now);
    return people.map((p) => seatOf(p, day, now));
  }, [moment, now]);
  const first = useCallback(async () => {
    const { people, day } = example("eve", now);
    return people.map((p) => seatOf(p, day, now));
  }, [now]);
  return (
    <Room label={t.room} first={first} seats={seats}>
      <div className={styles.first}>
        <h1 style={{ "--n": t.title.length } as CSSProperties}>{t.title}</h1>
        <div>
          <p className={styles.line}>{t.line}</p>
          <div className={styles.go}>
            <ActionLink href={at(lang, "/trainers/new")}>{t.make}</ActionLink>
            <p>{t.free}</p>
          </div>
          <ByCode />
        </div>
        <div className={styles.look}>
          <Switch
            label={t.when}
            value={moment}
            onChange={setMoment}
            options={[
              ["week", t.moments.week],
              ["eve", t.moments.eve],
              ["later", t.moments.later],
            ]}
          />
          <div aria-live="polite">
            <Legend seats={seats} />
          </div>
          <p className={styles.example}>{t.example}</p>
        </div>
      </div>
    </Room>
  );
}

function Begin() {
  const t = useSellWords();
  const lead = useClassWords().lead.begin;
  const [now] = useState(() => Date.now());
  const speed = useMemo(() => standings(example("eve", now).people, "compressions").find((s) => s.id === "rate")!, [now]);
  const low = Math.min(...speed.who.filter((w) => w.yet).map((w) => w.value));
  const high = Math.max(...speed.who.filter((w) => w.yet).map((w) => w.value));
  const rate = lead.of.rate!;
  return (
    <section className={styles.begin} aria-labelledby="sell-begin">
      <div className={styles.words}>
        <h2 id="sell-begin">{t.begin.title}</h2>
        <p>{t.begin.line}</p>
        <p>{t.begin.second}</p>
      </div>
      <div className={styles.answer}>
        <div className={styles.scale}>
          <h3>{rate.title}</h3>
          <p>{rate.say(speed.yet, speed.who.length, low, high)}</p>
          <Speeds of={speed} />
          <p className={styles.example}>{t.example}</p>
        </div>
        <blockquote>
          <h3>{lead.aloud}</h3>
          <p>{rate.aloud(speed.yet > speed.who.length / 2, low, high)}</p>
        </blockquote>
      </div>
    </section>
  );
}

/** The practice as a learner sees it at home, played from calculated numbers. */
function Home() {
  const t = useSellWords();
  const [recording, setRecording] = useState<Recording | null>(null);
  useEffect(() => {
    let live = true;
    loadExample("compressions").then(
      (r) => live && setRecording(r),
      (e) => console.error(e),
    );
    return () => {
      live = false;
    };
  }, []);
  return (
    <section className={styles.home} aria-labelledby="sell-home">
      <div>
        <h2 id="sell-home">{t.home.title}</h2>
        <p>{t.home.line}</p>
      </div>
      {recording ? <Played recording={recording} /> : <div className={styles.waiting} />}
    </section>
  );
}

function Played({ recording }: { recording: Recording }) {
  const words = useWords();
  const { practice, state } = usePractice("compressions", { replay: recording });
  useEffect(() => {
    if (state.stage !== "finished") return;
    const again = setTimeout(() => void practice.again(), 2600);
    return () => clearTimeout(again);
  }, [state.stage, practice]);
  return <Board practice={practice} state={state} picture={<ExamplePicture practice={practice} onNear={() => void practice.start()} />} note={words.camera.note} />;
}

function Parts() {
  const t = useSellWords().parts;
  return (
    <section className={styles.parts} aria-labelledby="sell-parts">
      <h2 id="sell-parts">{t.title}</h2>
      <div>
        <h3>{t.home}</h3>
        <ul>
          {t.homeList.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <div data-you="">
        <h3>{t.you}</h3>
        <ul>
          {t.youList.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <p>{t.note}</p>
    </section>
  );
}

/**
 * Share of the 167 nurses who still did excellent compressions after a year, by how often they had practised for a few minutes.
 * Numbers: the abstract of the study. Who they were and what counts as excellent: clinicaltrials.gov, NCT02998307.
 */
const TRIAL = [
  { every: 1, share: 58 },
  { every: 3, share: 26 },
  { every: 6, share: 21 },
  { every: 12, share: 15 },
];
const STUDY = { url: "https://pubmed.ncbi.nlm.nih.gov/30391370/", by: "Anderson and others, Resuscitation, 2019" };

function Year() {
  const t = useSellWords().year;
  return (
    <section className={styles.year} aria-labelledby="sell-year">
      <div className={styles.words}>
        <h2 id="sell-year">{t.title}</h2>
        <p>{t.line}</p>
        <p>{t.after}</p>
      </div>
      <figure>
        <p className={styles.share}>{t.share}</p>
        <ul>
          {TRIAL.map((x, i) => (
            <li key={x.every}>
              <p>{t.every[i]}</p>
              <div aria-hidden="true">
                {Array.from({ length: 12 }, (_, m) => (
                  <i key={m} data-on={(m + 1) % x.every === 0 || undefined} style={{ "--m": m } as CSSProperties} />
                ))}
              </div>
              <strong>{x.share}%</strong>
            </li>
          ))}
        </ul>
        <figcaption>
          <p>{t.legend}</p>
          <p>
            {t.honest} {t.source}: <a href={STUDY.url}>{STUDY.by}</a>
          </p>
        </figcaption>
      </figure>
    </section>
  );
}

function Price() {
  const { price: t, make } = useSellWords();
  const lang = useLang();
  /** The reader's own currency stands first and large, the other one below it. */
  const both = (p: (typeof PRICE)["one" | "ten"]) => {
    const [here, there] = lang === "vi" ? [dong(p.dong, lang), t.dollars(dollars(p.dollars))] : [dollars(p.dollars), t.dong(dong(p.dong, lang))];
    return (
      <>
        <strong>{here}</strong>
        <em>{there}</em>
      </>
    );
  };
  return (
    <section className={styles.price} aria-labelledby="sell-price">
      <div className={styles.words}>
        <h2 id="sell-price">{t.title}</h2>
        <p>{t.line}</p>
      </div>
      <ul>
        <li data-one="">
          <div>
            <h3>{t.one.name}</h3>
            {both(PRICE.one)}
            <p>{t.one.line(MOST.class)}</p>
          </div>
          <ul>
            {t.inside.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </li>
        <li>
          <h3>{t.first.name}</h3>
          <strong>{t.first.price}</strong>
          <p>{t.first.line}</p>
        </li>
        <li>
          <h3>{t.ten.name}</h3>
          {both(PRICE.ten)}
          <p>{t.ten.line}</p>
        </li>
      </ul>
      <div className={styles.now}>
        <p>{t.now}</p>
        <ActionLink href={at(lang, "/trainers/new")} tone="floor" size="large">
          {make}
        </ActionLink>
      </div>
      <p className={styles.sum}>{t.sum(dong(PRICE.one.dong, lang))}</p>
    </section>
  );
}

function Limits() {
  const t = useSellWords();
  return (
    <section className={styles.limits} aria-labelledby="sell-limits">
      <div>
        <h2 id="sell-limits">{t.limits.title}</h2>
        <dl>
          {t.limits.list.map((x) => (
            <div key={x.what}>
              <dt>{x.what}</dt>
              <dd>{x.why}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={styles.privacy}>
        <h3>{t.privacy.title}</h3>
        <p>{t.privacy.line}</p>
      </div>
    </section>
  );
}

function End() {
  const t = useSellWords();
  const lang = useLang();
  return (
    <section className={styles.end} aria-labelledby="sell-end">
      <CushionFloor />
      <div className={styles.call}>
        <h2 id="sell-end">{t.end.title}</h2>
        <p>{t.end.line}</p>
        <ActionLink href={at(lang, "/trainers/new")}>{t.make}</ActionLink>
      </div>
    </section>
  );
}
