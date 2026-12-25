"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FAILURE_WORDS } from "@/call/hearing";
import { useTalk } from "@/call/react";
import { SITUATIONS } from "@/call/situations";
import type { FactId } from "@/call/types";
import { FACT_NAMES } from "@/call/words";
import { Action } from "@/ui/Action";
import { useLang, useWords } from "@/words";
import styles from "./Calling.module.css";
import { Held } from "./Held";

type Props = {
  /** Null: the learner tells of whatever has happened. */
  situation: string | null;
  /** The number of the place the learner has chosen. It is shown and never dialled. */
  number: string;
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

function OneCall({ situation, number, full, again, other, children }: Props) {
  const lang = useLang();
  const t = useWords().calling;
  const { talk, call, state } = useTalk({ lang, situation });
  const about = SITUATIONS.find((s) => s.id === situation);
  // Without a given emergency the operator decides what has to be known, and the notes grow with it.
  const needs: FactId[] = about?.needs ?? [...new Set([...FIRST, ...call.facts.map((f) => f.fact), ...call.open])];
  const { stage } = call;
  const you = useRef<HTMLDivElement>(null);

  // The buttons of a finished turn go away; whoever uses the keyboard goes on where the new ones are.
  const before = useRef(stage);
  useEffect(() => {
    if (before.current === stage) return;
    before.current = stage;
    you.current?.focus({ preventScroll: true });
  }, [stage]);

  const parts = call.now?.parts ?? [];
  const speaking = state.turn === "dispatcher";
  return (
    <div className={styles.calling}>
      <div className={styles.scene}>
        {children}
        <p key={call.scene ?? "before"}>{call.scene ?? about?.see[lang] ?? t.free}</p>
      </div>
      <div className={styles.do} ref={you} tabIndex={-1}>
        {stage === "ringing" && (
          <>
            {full && <Aloud talk={talk} state={state} />}
            <Action size="large" wide onClick={() => talk.start()}>
              {t.start}
            </Action>
            <p className={styles.small}>{t.practice}</p>
          </>
        )}
        {stage === "talking" && (
          <>
            <p className={styles.turn}>{t.say}</p>
            <ul className={styles.choices}>
              {call.choices.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => talk.choose(c.id)}>
                    {c.text}
                  </button>
                </li>
              ))}
            </ul>
            {full && (
              <>
                <Typed say={(text) => talk.say(text)} />
                <Aloud talk={talk} state={state} />
              </>
            )}
          </>
        )}
        {stage === "ended" && call.review && (
          <Told review={call.review} full={full} again={again} other={other} />
        )}
      </div>
      <div className={styles.held}>
        <Held on={stage === "talking"}>
        <div className={styles.face} data-call={stage}>
          <p className={styles.number} data-small={stage !== "ringing" || undefined} data-long={number.length > 3 || undefined}>
            {number}
          </p>
          <p className={styles.state}>{stage === "ringing" ? t.notDialled : stage === "talking" ? t.speaker : t.over}</p>
          {stage === "talking" && (
            <p className={styles.line} aria-live="polite" data-much={(call.now?.text.length ?? 0) > 120 || undefined}>
              {parts.map((p, i) => (
                <span key={i} data-said={!speaking || i <= state.part || undefined} data-place={"slot" in p || undefined}>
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

function Note({ fact, known, asked }: { fact: FactId; known?: { short: string; enough: boolean }; asked: boolean }) {
  const lang = useLang();
  return (
    <li data-known={known?.enough || undefined} data-asked={(asked && !known?.enough) || undefined}>
      <h3>{FACT_NAMES[fact][lang]}</h3>
      <p>{known?.short}</p>
    </li>
  );
}

type Talking = Pick<ReturnType<typeof useTalk>, "talk" | "state">;

/** The microphone. To whom the browser sends the voice stands here before it is ever switched on. */
function Aloud({ talk, state }: Talking) {
  const lang = useLang();
  const t = useWords().calling;
  const { ear, aloud, failure, turn } = state;
  return (
    <div className={styles.aloud}>
      <button type="button" aria-pressed={aloud} onClick={() => talk.speak(!aloud)}>
        {aloud ? t.micOff : t.micOn}
      </button>
      <p role="status">
        {failure ? FAILURE_WORDS[failure][lang] : aloud && turn === "learner" ? ear.words || (ear.stage === "asking" ? t.asking : t.listening) : talk.notice}
      </p>
    </div>
  );
}

function Typed({ say }: { say: (text: string) => void }) {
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
    </form>
  );
}

type Review = NonNullable<ReturnType<typeof useTalk>["call"]["review"]>;

/** What the ambulance knew, what it had to ask for, and one good way to say it all. */
function Told({ review, full, again, other }: { review: Review; full?: boolean; again: () => void; other?: () => void }) {
  const lang = useLang();
  const t = useWords().calling;
  const names = (when: Review["facts"][number]["when"]) => review.facts.filter((f) => f.when === when).map((f) => FACT_NAMES[f.fact][lang]);
  const missing = names("never");
  const asked = names("asked");
  return (
    <div className={styles.told}>
      <p className={styles.after} data-good={review.placeAfter !== null || undefined}>
        {review.placeAfter === null ? t.noPlace : t.placeAfter.replace("{n}", `${Math.max(1, Math.round(review.placeAfter / 1000))}`)}
      </p>
      {missing.length > 0 && (
        <p>
          {t.missing} <b>{missing.join(", ")}</b>
        </p>
      )}
      {full && asked.length > 0 && (
        <p>
          {t.asked} <b>{asked.join(", ")}</b>
        </p>
      )}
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
          <Link className={styles.more} href="/call">
            {t.other}
          </Link>
        )}
      </div>
    </div>
  );
}
