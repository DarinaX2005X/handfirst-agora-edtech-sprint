"use client";

import { ActionLink } from "@/ui/Action";
import { LESSON } from "@/ui/links";
import { useWords } from "@/words";
import styles from "./Closing.module.css";
import { CushionFloor } from "./CushionFloor";

export function Closing() {
  const words = useWords();
  const t = words.closing;
  return (
    <section className={styles.closing} aria-labelledby="closing-title">
      <CushionFloor />
      <div className={styles.words}>
        <h2 id="closing-title">{t.title}</h2>
        <p>{t.line}</p>
        <ActionLink href={LESSON}>{words.hero.start}</ActionLink>
      </div>
    </section>
  );
}
