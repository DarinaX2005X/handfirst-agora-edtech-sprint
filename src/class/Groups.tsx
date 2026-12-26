"use client";

import Link from "next/link";
import { useLang } from "@/words";
import { useDays } from "./days";
import styles from "./Groups.module.css";
import { homeOf, leadPath } from "./links";
import { useMine } from "./mine";
import { useClassWords } from "./words";

/** The classes and families this device belongs to. Nothing when there are none. */
export function Groups() {
  const t = useClassWords().groups;
  const lang = useLang();
  const { joined } = useMine();
  if (!joined.length) return null;
  return (
    <section className={styles.groups} aria-labelledby="groups-title">
      <h2 id="groups-title">{t.title}</h2>
      <ul>
        {joined.map((g) => (
          <li key={g.place}>
            <Link href={homeOf(lang, g)}>
              <strong>{g.name}</strong>
              <span>{g.lead || g.me}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The classes somebody teaches, known to this device. */
export function Taught() {
  const words = useClassWords();
  const lang = useLang();
  const days = useDays();
  const { taught } = useMine();
  if (!taught.length) return null;
  return (
    <section className={styles.groups} id="classes" aria-labelledby="taught-title">
      <h2 id="taught-title">{words.bar.classes}</h2>
      <ul>
        {taught.map((g) => (
          <li key={g.key}>
            <Link href={leadPath(lang, g.key)}>
              <strong>{g.name}</strong>
              <span>{days.long(g.day)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
