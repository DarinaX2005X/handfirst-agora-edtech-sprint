import type { Metadata } from "next";
import { CushionFloor } from "@/landing/CushionFloor";
import { ActionLink } from "@/ui/Action";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { LESSON } from "@/ui/links";
import { en } from "@/words/en";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: en.missing.title };

export default function NotFound() {
  const t = en.missing;
  return (
    <>
      <Opening />
      <Header />
      <main className={styles.missing}>
        <CushionFloor />
        <div className={styles.words}>
          <h1>{t.title}</h1>
          <p>{t.line}</p>
          <div>
            <ActionLink href={LESSON}>{en.hero.start}</ActionLink>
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
