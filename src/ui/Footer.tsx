import Link from "next/link";
import { NUMBERS } from "@/data/numbers";
import { SKILLS } from "@/data/skills";
import { en } from "@/words/en";
import styles from "./Footer.module.css";
import { Mark } from "./Mark";

export function Footer() {
  const t = en.footer;
  const nav = en.nav;
  return (
    <footer className={styles.footer}>
      <div className={styles.name}>
        <Mark size={92} />
        <p>{en.name}</p>
        <p className={styles.made}>{t.made}</p>
      </div>
      <nav aria-label={t.learn}>
        <h2>{t.learn}</h2>
        <ul>
          {SKILLS.map((s) => (
            <li key={s.id}>
              <Link href={s.lesson ?? "/#skills"}>{en.skills.of[s.id].name}</Link>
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
              <dt>{en.call.countries[n.id]}</dt>
              <dd>
                <a href={`tel:${n.number}`}>{n.number}</a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </footer>
  );
}
