import { SOURCES } from "@/data/sources";
import { en } from "@/words/en";
import styles from "./Sources.module.css";

export function Sources() {
  const t = en.sources;
  const groups = new Map<string, { title: string; url: string }[]>();
  for (const s of Object.values(SOURCES)) groups.set(s.by, [...(groups.get(s.by) ?? []), s]);
  return (
    <section id="sources" className={styles.sources} aria-labelledby="sources-title">
      <div className={styles.words}>
        <h2 id="sources-title">{t.title}</h2>
        <p>{t.line}</p>
        <p className={styles.limits}>{t.limits}</p>
      </div>
      <dl className={styles.list}>
        {[...groups].map(([by, items]) => (
          <div key={by}>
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
