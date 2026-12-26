"use client";

import type { CSSProperties } from "react";
import { CLASSES_OPEN } from "@/data/open";
import { type Card, GROUPS, type Place, SHEET, SHEET_AT } from "@/data/shelf";
import { type Standing, type State, stateOf } from "@/lib/standing";
import type { Stays } from "@/lib/steps";
import { useWords } from "@/words";
import { agree } from "@/words/count";
import { Way } from "@/words/way";
import styles from "./Topics.module.css";

type Props = { cards: Card[]; stays: Stays; state: Standing; day: (days: number) => string };

const WAYS: Record<"call" | "game" | "together", string> = { call: "/call", game: "/game", together: "/together" };
const isLesson = (p: Place, cards: Card[]) => cards.find((c) => c.id === p);

/** All lessons under the topics by which one looks for them. Every topic says how many of its lessons are done. */
export function Topics({ cards, stays, state, day }: Props) {
  const words = useWords();
  const t = words.shelf;
  return (
    <div className={styles.topics}>
      {GROUPS.map(({ id, places }) => {
        const open = places.filter((p) => (p === "together" ? CLASSES_OPEN : p === "call" || p === "game" || isLesson(p, cards)));
        const counts = open.filter((p) => p !== "game" && p !== "together");
        const done = counts.filter((p) => (p === "call" ? state.fresh.call.last !== null : state.learned.has(p as Card["id"]))).length;
        return (
          <section key={id} className={styles.topic} style={{ "--wide": open.length } as CSSProperties} aria-labelledby={`topic-${id}`}>
            <header>
              <h2 id={`topic-${id}`}>{t.topics[id]}</h2>
              {counts.length > 0 && <p>{t.count.replace("{n}", `${done}`).replace("{all}", `${counts.length}`)}</p>}
            </header>
            <ul>
              {open.map((p) => {
                const card = isLesson(p, cards);
                return <One key={p} place={p} card={card} state={card ? stateOf(card, state, stays) : p === "call" ? stateOf("call", state, stays) : null} day={day} />;
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** One lesson: the picture of its own room, and below it a plate that says how it stands, in words and in form. */
function One({ place, card, state, day }: { place: Place; card?: Card; state: State | null; day: (days: number) => string }) {
  const words = useWords();
  const t = words.shelf;
  const name = place === "game" ? words.nav.game : place === "together" ? words.footer.together : words.progress.names[place];
  const says =
    state === null
      ? t.states[place as "game" | "together"]
      : state.kind === "step"
        ? state.left === null
          ? t.states.step.replace("{n}", `${state.at}`).replace("{all}", `${state.parts.length}`)
          : agree(t.states.left.replace("{n}", `${state.left}`))
        : state.kind === "done"
          ? t.states.done.replace("{when}", day(-state.ago))
          : t.states[state.kind];
  return (
    <li>
      <Way href={card?.href ?? WAYS[place as "call" | "game" | "together"]} className={styles.card}>
        <span className={styles.slab} data-state={state?.kind ?? "open"}>
          <i className={styles.picture} style={{ "--x": SHEET.indexOf(place) % 4, "--y": Math.floor(SHEET.indexOf(place) / 4), backgroundImage: `url(${SHEET_AT})` } as CSSProperties} />
          <span className={styles.plate}>
            {state && state.kind !== "step" && <Sign kind={state.kind} />}
            <b>{says}</b>
            {state?.kind === "step" && (
              <span className={styles.steps} aria-hidden="true">
                {state.parts.map((done, i) => (
                  <i key={i} data-done={done || undefined} />
                ))}
              </span>
            )}
          </span>
        </span>
        <span className={styles.words}>
          <strong>{t.who[place]}</strong>
          <span>{name}</span>
          {card && (state?.kind === "new" || state?.kind === "step") && <span className={styles.time}>{t.minutes.replace("{n}", `${card.minutes}`)}</span>}
        </span>
      </Way>
    </li>
  );
}

/** The state as a form, for whoever does not see the colour: an empty ring, a tick, a way round again. */
function Sign({ kind }: { kind: "new" | "done" | "repeat" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {kind === "new" && <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="3" />}
      {kind === "done" && (
        <>
          <circle cx="12" cy="12" r="11" fill="currentColor" />
          <path d="M6.6 12.4l3.6 3.7 7.2-7.8" fill="none" stroke="var(--face)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === "repeat" && (
        <>
          <path d="M19.4 14.4a8 8 0 1 1-1.6-7.6" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M20.8 2.6v7.2h-7.2z" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
