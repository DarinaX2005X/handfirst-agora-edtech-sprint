"use client";

import { CushionFloor } from "@/landing/CushionFloor";
import { useWords } from "@/words";
import { ActionLink } from "./Action";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { LESSON } from "./links";
import styles from "./Missing.module.css";
import { Opening } from "./Opening";

/** The page for an address that leads nowhere. */
export function Missing() {
  const words = useWords();
  const t = words.missing;
  return (
    <>
      <title>{`${t.title}, ${words.name}`}</title>
      <Opening />
      <Header />
      <main className={styles.missing}>
        <CushionFloor />
        <div className={styles.words}>
          <h1>{t.title}</h1>
          <p>{t.line}</p>
          <div>
            <ActionLink href={LESSON}>{words.hero.start}</ActionLink>
            <ActionLink href="/" tone="paper">
              {t.back}
            </ActionLink>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
