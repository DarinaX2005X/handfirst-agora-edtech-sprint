"use client";

import { Action, ActionLink } from "@/ui/Action";
import { LESSON } from "@/ui/links";
import { useLang } from "@/words";
import { at } from "../links";
import type { Refusal } from "../types";
import { useClassWords } from "../words";
import styles from "./Refused.module.css";

/** On the wall of an empty room: what happened, what is still safe, and what to do next. */
export function Refused({ why, again }: { why: Refusal; again?: () => void }) {
  const t = useClassWords();
  const lang = useLang();
  const { title, line } = t.refused[why];
  const mayHelp = again && (why === "busy" || why === "offline" || why === "often" || why === "spent");
  return (
    <div className={styles.refused} role="alert">
      <h1>{title}</h1>
      <p>{line}</p>
      <div>
        {mayHelp && <Action onClick={again}>{t.again}</Action>}
        {why === "homeless" && <ActionLink href={at(lang, "/class")}>{t.door.code}</ActionLink>}
        <ActionLink href={LESSON} tone={mayHelp || why === "homeless" ? "paper" : "shirt"}>
          {t.toLessons}
        </ActionLink>
      </div>
    </div>
  );
}
