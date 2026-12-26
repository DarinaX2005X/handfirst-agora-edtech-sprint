"use client";

import { NUMBERS } from "@/data/numbers";
import { CLASSES_OPEN, lessonAt } from "@/data/open";
import { SKILLS } from "@/data/skills";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import styles from "./Footer.module.css";
import { Mark } from "./Mark";

export function Footer() {
  const words = useWords();
  const t = words.footer;
  const nav = words.nav;
  return (
    <footer className={styles.footer}>
      <div className={styles.name}>
        <Mark size={92} />
        <p>{words.name}</p>
        <p className={styles.made}>{t.made}</p>
      </div>
      <nav aria-label={t.learn}>
        <h2>{t.learn}</h2>
        <ul>
          {SKILLS.map((s) => (
            <li key={s.id}>
              <Way href={lessonAt(s.id) ?? "/#skills"}>{words.skills.of[s.id].name}</Way>
            </li>
          ))}
          {(["baby-choking", "recovery-position"] as const).map((id) => (
            <li key={id}>
              <Way href={lessonAt(id)!}>{words.skills.more[id]}</Way>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label={t.site}>
        <h2>{t.site}</h2>
        <ul>
          <li>
            <Way href="/#learn">{nav.learn}</Way>
          </li>
          <li>
            <Way href="/#call">{nav.call}</Way>
          </li>
          <li>
            <Way href="/#game">{nav.game}</Way>
          </li>
          <li>
            <Way href="/#sources">{nav.sources}</Way>
          </li>
          <li>
            <Way href="/progress">{words.progress.link}</Way>
          </li>
          {CLASSES_OPEN && (
            <>
              <li>
                <Way href="/together">{t.together}</Way>
              </li>
              <li>
                <Way href="/trainers">{t.trainers}</Way>
              </li>
            </>
          )}
          <li>
            <Way href="/licences">{t.licences}</Way>
          </li>
        </ul>
      </nav>
      <div>
        <h2>{t.numbers}</h2>
        <dl>
          {NUMBERS.map((n) => (
            <div key={n.id}>
              <dt>{words.call.countries[n.id]}</dt>
              <dd>{n.number}</dd>
            </div>
          ))}
        </dl>
      </div>
    </footer>
  );
}
