"use client";

import { useRef, useState } from "react";
import { pageOf } from "@/data/shelf";
import { nextCheck } from "@/lessons/checks";
import type { Check, Topic } from "@/lessons/checks/types";
import { mark } from "@/lib/learned";
import { Action, ActionLink } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { useText, useWords } from "@/words";
import styles from "./OneCheck.module.css";

/** A moment from ordinary life, one decision, and then the hands. */
export function OneCheck({ topic, name, met, stay, more }: { topic: Topic; name: string; met: string[]; stay: () => void; more: () => void }) {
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
      <div className={styles.ask}>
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
      </div>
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
