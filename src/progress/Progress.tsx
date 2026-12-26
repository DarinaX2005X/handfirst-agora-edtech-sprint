"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Groups } from "@/class/Groups";
import { lessonAt } from "@/data/open";
import { nextCheck } from "@/lessons/checks";
import type { Check, Topic } from "@/lessons/checks/types";
import { forget, freshness, listen, mark, snapshot } from "@/lib/learned";
import { Action, ActionLink } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { useLang, useText, useWords } from "@/words";
import { Pillow } from "./Pillow";
import styles from "./Progress.module.css";

const TOPICS: Topic[] = ["compressions", "defibrillator-round", "child-compressions", "baby-compressions", "wound-pressure", "back-blows", "abdominal-thrusts", "baby-choking", "recovery-position", "call"];
const NONE: never[] = [];

/** What the hands still know, and one short check for what is about to be forgotten. */
export function Progress() {
  const words = useWords();
  const t = words.progress;
  const lang = useLang();
  const all = useSyncExternalStore(listen, snapshot, () => NONE);
  const here = useSyncExternalStore(
    listen,
    () => true,
    () => false,
  );
  // The moment of opening the page, so that nothing sinks while somebody reads. A page left open looks again
  // when one comes back to it, which may be the next day.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const back = () => document.visibilityState === "visible" && setNow(Date.now());
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  /** What somebody has picked himself, and what the page asks because it is due. */
  const [chosen, setChosen] = useState<Topic | null>(null);
  const [asked, setAsked] = useState<Topic | null>(null);
  const [round, setRound] = useState(0);
  const [sure, setSure] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const state = useMemo(() => TOPICS.map((topic) => ({ topic, ...freshness(all, topic, Math.max(now, all.at(-1)?.at ?? 0)) })), [all, now]);
  // What is due comes first, then what will be due next.
  const first = state.filter((s) => s.last !== null).sort((a, b) => a.next - b.next || a.full - b.full)[0];
  // A question that has been asked stays, also when another tab answers one meanwhile.
  if (here && !asked && first?.due) setAsked(first.topic);
  const at = chosen ?? asked;
  const mine = state.find((s) => s.topic === at);
  const name = (topic: Topic) => t.names[topic];
  const day = (days: number) => new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day").toLowerCase();
  const pick = (topic: Topic) => {
    setChosen(topic);
    setRound(round + 1);
    if (matchMedia("(max-width: 860px)").matches) panel.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  return (
    <main className={styles.page}>
      <div className={styles.panel} ref={panel}>
        {!here ? null : !at || !mine ? (
          first ? (
            <Fresh when={day(first.next)} name={name(first.topic)} ask={() => pick(first.topic)} />
          ) : (
            <Begin topic="compressions" name={name("compressions")} empty />
          )
        ) : mine.last === null ? (
          <Begin topic={at} name={name(at)} empty={!all.length} />
        ) : (
          <OneCheck key={`${at}-${round}`} topic={at} name={name(at)} met={all.flatMap((m) => m.check ?? [])} stay={() => setChosen(at)} more={() => setRound(round + 1)} />
        )}
      </div>
      <section className={styles.shelf} aria-labelledby="shelf-title">
        <h1 id="shelf-title">{t.title}</h1>
        <p>{t.line}</p>
        <ul>
          {state.map((s) => (
            <li key={s.topic} data-due={s.due || undefined}>
              <button type="button" aria-pressed={s.topic === at} onClick={() => pick(s.topic)}>
                <Pillow full={here ? s.full : 0} never={s.last === null} />
                <strong>{name(s.topic)}</strong>
                <span>{!here || s.last === null ? t.never : s.due ? t.due : t.did.replace("{when}", day(-s.ago))}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.foot}>
          <p>{t.stays}</p>
          {all.length > 0 &&
            (sure ? (
              <p>
                {t.sure}{" "}
                <button type="button" onClick={() => (forget(), setSure(false), setChosen(null), setAsked(null))}>
                  {t.yes}
                </button>{" "}
                <button type="button" onClick={() => setSure(false)}>
                  {t.no}
                </button>
              </p>
            ) : (
              <button type="button" onClick={() => setSure(true)}>
                {t.forget}
              </button>
            ))}
        </div>
        <Groups />
      </section>
    </main>
  );
}

const pageOf = (topic: Topic) => (topic === "call" ? "/call" : (lessonAt(topic) ?? "/#skills"));

/** Nothing is due: when the site asks next, and what one can do until then. */
function Fresh({ when, name, ask }: { when: string; name: string; ask: () => void }) {
  const t = useWords().progress;
  return (
    <>
      <h2>{t.fresh}</h2>
      <p className={styles.story}>{t.freshLine.replace("{when}", when).replace("{name}", name)}</p>
      <div className={styles.outs}>
        <ActionLink href="/#skills">{t.learnMore}</ActionLink>
        <Action tone="floor" onClick={ask}>
          {t.askNow}
        </Action>
      </div>
    </>
  );
}

/** A skill that has not been learned yet leads to its lesson. */
function Begin({ topic, name, empty }: { topic: Topic; name: string; empty: boolean }) {
  const t = useWords().progress;
  return (
    <>
      <h2>{empty ? t.empty : name}</h2>
      <p className={styles.story}>{empty ? t.emptyLine : t.neverLine}</p>
      <ActionLink href={pageOf(topic)} size="large" wide>
        {topic === "call" ? t.openCall : t.openLesson}
      </ActionLink>
    </>
  );
}

/** A moment from ordinary life, one decision, and then the hands. */
function OneCheck({ topic, name, met, stay, more }: { topic: Topic; name: string; met: string[]; stay: () => void; more: () => void }) {
  const text = useText();
  const t = useWords().progress;
  const [check] = useState<Check>(() => nextCheck(topic, met));
  // They come shuffled already.
  const { answers } = check;
  const [picked, setPicked] = useState<number | null>(null);
  const after = useRef<HTMLDivElement>(null);
  const said = picked === null ? null : answers[picked];
  const right = answers.find((a) => a.right)!;
  const pick = (i: number) => {
    setPicked(i);
    // The cushion rises now and another one needs it more. The answer still has to be read here.
    stay();
    mark({ topic, how: "check", good: answers[i].right, check: check.id });
    requestAnimationFrame(() => after.current?.focus({ preventScroll: true }));
  };
  const todo = check.then.do;
  // The hands go to the practice that the sentence asks for, which may belong to another skill.
  const practice = todo.with === "doll" || todo.with === "person" || todo.with === "voice" || todo.with === "cushion" ? null : pageOf(todo.with);
  if (!said)
    return (
      <>
        <h2>{name}</h2>
        <p className={styles.story}>{text(check.story)}</p>
        <h3>{text(check.question)}</h3>
        <ul className={styles.answers}>
          {answers.map((a, i) => (
            <li key={i}>
              <button type="button" onClick={() => pick(i)}>
                {text(a.text)}
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  return (
    <div className={styles.after} ref={after} tabIndex={-1}>
      <div className={styles.said} data-tone={said.right ? "good" : "off"} role="status">
        <strong>{text(said.text)}</strong>
        <p>{text(said.say)}</p>
      </div>
      {!said.right && (
        <div className={styles.said} data-tone="good">
          <strong>{text(right.text)}</strong>
          <p>{text(right.say)}</p>
        </div>
      )}
      <SourceLine of={said.right ? said.say.sources : right.say.sources} />
      <p className={styles.story}>{text(check.then.story)}</p>
      <p className={styles.do}>{text(todo.say)}</p>
      <div className={styles.outs}>
        {topic === "call" ? (
          <ActionLink href="/call">{t.openCall}</ActionLink>
        ) : practice ? (
          <ActionLink href={`${practice}#hands`}>{t.withHands}</ActionLink>
        ) : null}
        <Action tone="floor" onClick={more}>
          {t.another}
        </Action>
      </div>
    </div>
  );
}
