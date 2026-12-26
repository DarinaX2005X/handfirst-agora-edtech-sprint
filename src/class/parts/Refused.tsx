"use client";

import { Action, ActionLink } from "@/ui/Action";
import { LESSON } from "@/ui/links";
import type { Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Refused.module.css";

/** On the wall of an empty room: what happened, what is still safe, and what to do next. */
export function Refused({ why, again }: { why: Refusal; again?: () => void }) {
  const t = useClassWords();
  const { title, line } = t.refused[why];
  const mayHelp = again && (why === "busy" || why === "offline" || why === "often");
  return (
    <div className={styles.refused} role="alert">
      <h1>{title}</h1>
      <p>{line}</p>
      <div>
        {mayHelp && <Action onClick={again}>{t.again}</Action>}
        <ActionLink href={LESSON} tone={mayHelp ? "paper" : "shirt"}>
          {t.toLessons}
        </ActionLink>
      </div>
    </div>
  );
}
