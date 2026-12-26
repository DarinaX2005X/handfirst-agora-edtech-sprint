"use client";

import { countryOf, NUMBERS } from "@/data/numbers";
import { SKILLS } from "@/data/skills";
import { CLAIMS, publisher, SOURCES, type SourceId } from "@/data/sources";
import { useLang, useWords } from "@/words";
import styles from "./Sources.module.css";

/** What this page itself rests on. Every lesson names its own sources at each step. */
const HERE = new Set<SourceId>([
  ...Object.values(CLAIMS).flat(),
  ...SKILLS.flatMap((s) => s.sources),
  ...NUMBERS.map((n) => n.source),
]);

export function Sources() {
  const words = useWords();
  const t = words.sources;
  const lang = useLang();
  const groups = new Map<string, { title: string; url: string }[]>();
  for (const id of HERE) {
    const s = SOURCES[id];
    const by = publisher(id, lang);
    const country = countryOf(id);
    groups.set(by, [...(groups.get(by) ?? []), country ? { url: s.url, title: words.call.countries[country] } : s]);
  }
  return (
    <section id="sources" className={styles.sources} aria-labelledby="sources-title">
      <div className={styles.words}>
        <h2 id="sources-title">{t.title}</h2>
        <p>{t.line}</p>
        <p className={styles.limits}>{t.limits}</p>
      </div>
      <dl className={styles.list}>
        {[...groups].map(([by, items]) => (
          <div key={by} data-many={items.length > 6 || undefined}>
            <dt>{by}</dt>
            {items.map((s) => (
              <dd key={s.url}>
                <a href={s.url}>{s.title}</a>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  );
}
