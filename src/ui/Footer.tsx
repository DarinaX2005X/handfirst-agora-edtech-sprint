"use client";

import Link from "next/link";
import { NUMBERS } from "@/data/numbers";
import { lessonAt } from "@/data/open";
import { SKILLS } from "@/data/skills";
import { useWords } from "@/words";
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
              <Link href={lessonAt(s.id) ?? "/#skills"}>{words.skills.of[s.id].name}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label={t.site}>
        <h2>{t.site}</h2>
        <ul>
          <li>
            <Link href="/#learn">{nav.learn}</Link>
          </li>
          <li>
            <Link href="/#call">{nav.call}</Link>
          </li>
          <li>
            <Link href="/#game">{nav.game}</Link>
          </li>
          <li>
            <Link href="/#sources">{nav.sources}</Link>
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
