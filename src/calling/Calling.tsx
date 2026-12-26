"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FAILURE_WORDS } from "@/call/hearing";
import { useTalk } from "@/call/react";
import { SITUATIONS } from "@/call/situations";
import type { FactId } from "@/call/types";
import { FACT_NAMES } from "@/call/words";
import { type Country, NUMBERS } from "@/data/numbers";
import { mark } from "@/lib/learned";
import { Action } from "@/ui/Action";
import { useLang, useWords } from "@/words";
import { agree } from "@/words/count";
import { Way } from "@/words/way";
import styles from "./Calling.module.css";
import { helped } from "./helped";
import { Held } from "./Held";
import { Where } from "./Where";

type Props = {
  /** Null: the learner tells of whatever has happened. */
  situation: string | null;
  /** Where the learner lives. The number of the ambulance there is shown and never dialled. */
  country: Country;
  /** Lets the learner choose another place on the phone. */
  choose?: (country: Country) => void;
  /** Nothing has been chosen yet: the children take the place of the scene and of the button. */
  waiting?: boolean;
  /** With the microphone, the field for typing and the full review. */
  full?: boolean;
  /** Another call with the same or another situation. */
  again: () => void;
  other?: () => void;
  /** Stands above the scene. */
  children?: ReactNode;
};

const never = () => () => undefined;
const FIRST: FactId[] = ["place", "happened"];
/** Asked for one of these, the answers are a street, a number, a landmark or an age: four short ones, two by two. */
const SHORT: readonly string[] = ["street", "number", "near", "age"];
const USUAL: FactId[] = ["place", "happened", "awake", "breathing", "age", "phone"];

/** Browser and server know different things about microphones, so a call begins to exist in the browser. */
export function Calling(props: Props) {
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  if (here) return <OneCall {...props} />;
  return (
    <div className={styles.calling}>
      <div className={styles.scene}>{props.children}</div>
    </div>
  );
}

function OneCall({ situation, country, choose, waiting, full, again, other, children }: Props) {
  const { number } = NUMBERS.find((n) => n.id === country)!;
  const lang = useLang();
  const t = useWords().calling;
  const { talk, call, state } = useTalk({ lang, situation });
  const about = SITUATIONS.find((s) => s.id === situation);
  // Without a given emergency the operator decides what has to be known, and the notes grow with it.
  const needs: FactId[] = about?.needs ?? [...new Set([...(waiting ? USUAL : FIRST), ...call.facts.map((f) => f.fact), ...call.open])];
  const { stage } = call;
  const you = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);

  // The buttons of a finished turn go away; whoever uses the keyboard goes on where the new ones are.
  const before = useRef(stage);
  useEffect(() => {
    if (before.current === stage) return;
    before.current = stage;
    // Without the place no ambulance could come, so whoever hung up before that has not made the call.
    if (stage === "ended" && call.review && call.review.placeAfter !== null) mark({ topic: "call", how: "call", good: helped(call.review) });
    you.current?.focus({ preventScroll: true });
    // On a small screen the phone stands above the answers: the first sentence has to be seen.
    if (stage === "talking" && matchMedia("(max-width: 860px)").matches)
      phone.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [stage, call.review]);

  // On a small screen the answers stand below the phone. Every new sentence of the operator has to be seen.
  const sentence = call.now?.text;
  useEffect(() => {
    if (stage !== "talking" || !sentence || !phone.current || !matchMedia("(max-width: 860px)").matches) return;
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    const { top, bottom } = phone.current.getBoundingClientRect();
    if (top < 60 || bottom > innerHeight) phone.current.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [stage, sentence]);

  const parts = call.now?.parts ?? [];
  const news = call.choices.find((c) => c.news);
  const answers = call.choices.filter((c) => !c.news);
  const speaking = state.turn === "dispatcher";
  return (
    <div className={styles.calling} data-waiting={waiting || undefined}>
      <div className={styles.scene}>
        {children}
        {!waiting && <p key={call.scene ?? "before"}>{call.scene ?? about?.see[lang] ?? t.free}</p>}
      </div>
      <div className={styles.do} ref={you} tabIndex={-1}>
        {stage === "ringing" && !waiting && (
          <>
            {full && (
              <div className={styles.aloud}>
                <Microphone talk={talk} state={state} />
                <Hears talk={talk} state={state} />
              </div>
            )}
            <Action size="large" wide onClick={() => talk.start()}>
              {t.start}
            </Action>
            <p className={styles.small}>
              {t.practice}{" "}
              {other && (
                <button type="button" onClick={other}>
                  {t.other}
                </button>
              )}
            </p>
          </>
        )}
        {stage === "talking" && (
          <>
            {/* Something has happened that nobody has told yet. On a phone this is all one sees of it. */}
            {news && (
              <button type="button" className={styles.news} key={news.id} onClick={() => talk.choose(news.id)}>
                {news.text}
              </button>
            )}
            <p className={styles.turn}>{t.say}</p>
            <ul className={styles.choices} data-short={(call.asks && SHORT.includes(call.asks)) || undefined}>
              {answers.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => talk.choose(c.id)}>
                    {c.text}
                  </button>
                </li>
              ))}
            </ul>
            {full && (
              <>
                <Typed say={(text) => talk.say(text)}>
                  <Microphone talk={talk} state={state} />
                </Typed>
                <Hears talk={talk} state={state} />
              </>
            )}
          </>
        )}
        {stage === "ended" && call.review && (
          <Told review={call.review} full={full} words={call.log.some((e) => e.by === "learner" && e.way !== "chosen")} again={again} other={other} />
        )}
      </div>
      <div className={styles.held} ref={phone} data-talking={stage === "talking" || undefined}>
        <Held on={stage === "talking"}>
        <div className={styles.face} data-call={stage}>
          <p className={styles.number} data-small={stage !== "ringing" || undefined} data-long={number.length > 3 || undefined}>
            {number}
          </p>
          {stage === "talking" ? (
            <button type="button" className={styles.speaker} aria-pressed={!state.muted} onClick={() => talk.mute(!state.muted)}>
              {state.muted ? t.speakerOff : t.speaker}
            </button>
          ) : (
            <p className={styles.state}>{stage === "ringing" ? t.notDialled : t.over}</p>
          )}
          {stage === "ringing" && choose && <Where country={country} choose={choose} />}
          {stage === "talking" && (
            <p className={styles.line} aria-live="polite" data-much={(call.now?.text.length ?? 0) > 120 || undefined}>
              {parts.map((p, i) => (
                <span key={i} data-said={!speaking || state.muted || i <= state.part || undefined} data-place={"slot" in p || undefined}>
                  {p.text}{" "}
                </span>
              ))}
            </p>
          )}
          {call.review && (
            <p className={styles.line} data-much={call.review.better.length > 120 || undefined}>
              <b>{t.better}</b>
              <span data-said="">{call.review.better}</span>
            </p>
          )}
          {stage === "talking" && (
            <button type="button" className={styles.end} onClick={() => talk.hangUp()}>
              {t.hangUp}
            </button>
          )}
        </div>
        </Held>
      </div>
      <ol className={styles.notes} aria-label={t.notes}>
        {needs.map((fact) => (
          <Note key={fact} fact={fact} known={call.facts.find((f) => f.fact === fact)} asked={call.asking === fact} />
        ))}
      </ol>
    </div>
  );
}

/** What the operator believes. It stays there when it is no longer so, but as something of before. */
function Note({ fact, known, asked }: { fact: FactId; known?: { short: string; enough: boolean; was: boolean }; asked: boolean }) {
  const lang = useLang();
  const t = useWords().calling;
  const holds = known?.enough && !known.was;
  return (
    <li data-known={holds || undefined} data-was={known?.was || undefined} data-asked={(asked && !holds) || undefined}>
      <h3>{FACT_NAMES[fact][lang]}</h3>
      <p>{known?.was ? t.was.replace("{what}", known.short) : known?.short}</p>
    </li>
  );
}

type Talking = Pick<ReturnType<typeof useTalk>, "talk" | "state">;

function Microphone({ talk, state }: Talking) {
  const t = useWords().calling;
  return (
    <button type="button" className={styles.microphone} aria-pressed={state.aloud} onClick={() => talk.speak(!state.aloud)}>
      {state.aloud ? t.micOff : t.micOn}
    </button>
  );
}

/** What is heard right now. Before the microphone is ever switched on, it stands here to whom the browser sends the voice. */
function Hears({ talk, state }: Talking) {
  const lang = useLang();
  const t = useWords().calling;
  const { ear, aloud, failure, turn } = state;
  return (
    <p className={styles.hears} role="status">
      {failure ? FAILURE_WORDS[failure][lang] : aloud && turn === "learner" ? ear.words || (ear.stage === "asking" ? t.asking : t.listening) : talk.notice}
    </p>
  );
}

function Typed({ say, children }: { say: (text: string) => void; children: ReactNode }) {
  const t = useWords().calling;
  const [text, setText] = useState("");
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    say(text);
    setText("");
  };
  return (
    <form className={styles.typed} onSubmit={send}>
      <input value={text} onChange={(e) => setText(e.target.value)} aria-label={t.own} placeholder={t.own} maxLength={300} autoComplete="off" />
      <button type="submit">{t.send}</button>
      {children}
    </form>
  );
}

type Review = NonNullable<ReturnType<typeof useTalk>["call"]["review"]>;

/**
 * What the ambulance knew, what it had to ask for, and one good way to say it all. Whoever chose every answer could
 * only say one thing at a time, so what had to be asked for is told only after own `words`.
 */
function Told({ review, full, words, again, other }: { review: Review; full?: boolean; words: boolean; again: () => void; other?: () => void }) {
  const lang = useLang();
  const t = useWords().calling;
  const names = (when: Review["facts"][number]["when"]) => review.facts.filter((f) => f.when === when).map((f) => FACT_NAMES[f.fact][lang]);
  const missing = names("never");
  const asked = names("asked");
  const wrong = review.facts.filter((f) => f.right === false).map((f) => FACT_NAMES[f.fact][lang]);
  return (
    <div className={styles.told}>
      <p className={styles.after} data-good={helped(review) || undefined}>
        {review.placeAfter === null ? t.noPlace : agree(t.placeAfter.replace("{n}", `${Math.max(1, Math.round(review.placeAfter / 1000))}`))}
        {review.cost && <span>{review.cost}</span>}
      </p>
      {wrong.length > 0 && (
        <p>
          {t.wrong} <b>{wrong.join(", ")}</b>
        </p>
      )}
      {missing.length > 0 && (
        <p>
          {t.missing} <b>{missing.join(", ")}</b>
        </p>
      )}
      {words && asked.length > 0 && (
        <p>
          {t.asked} <b>{asked.join(", ")}</b>
        </p>
      )}
      {review.stillAsked && <p>{t.stillAsked.replace("{what}", review.stillAsked)}</p>}
      {full && review.weakest && (
        <p>
          {t.weakest} “{review.weakest.said}” {review.weakest.why}
        </p>
      )}
      <div className={styles.outs}>
        <Action onClick={again}>{t.again}</Action>
        {other ? (
          <Action tone="floor" onClick={other}>
            {t.other}
          </Action>
        ) : (
          <Way className={styles.more} href="/call">
            {t.other}
          </Way>
        )}
      </div>
    </div>
  );
}
