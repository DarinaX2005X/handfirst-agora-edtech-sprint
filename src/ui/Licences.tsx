"use client";

import { FILMS, PRODUCT, VOICES, type Work } from "@/data/licences";
import { useText, useWords } from "@/words";
import styles from "./Licences.module.css";

/** What is not ours, whose it is and under which licence, with the full texts. */
export function Licences() {
  const t = useWords().licences;
  return (
    <main className={styles.page}>
      <h1>{t.title}</h1>
      <p>{t.line}</p>
      <h2>{t.product}</h2>
      <Works of={PRODUCT} />
      <p>{t.method}</p>
      <h2>{t.voices}</h2>
      <p>{t.voicesLine}</p>
      <Works of={VOICES} />
      <h2>{t.films}</h2>
      <p>{t.filmsLine}</p>
      <Works of={FILMS} />
      <h2>{t.advice}</h2>
      <p>{t.adviceLine}</p>
      <p>{t.invented}</p>
    </main>
  );
}

function Works({ of }: { of: readonly (Pick<Work, "name" | "by" | "link" | "licence"> & Partial<Work>)[] }) {
  const t = useWords().licences;
  const text = useText();
  return (
    <ul className={styles.works}>
      {of.map((w) => (
        <li key={w.name}>
          <a href={w.link}>{w.name}</a>
          <span>{w.by}</span>
          {w.use && <span>{text(w.use)}</span>}
          <span>
            {w.licence}
            {w.texts?.map((file, i) => (
              <a key={file} href={`/licences/${file}`} lang="en">
                {i === 0 ? t.text : t.more}
              </a>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
