"use client";

import { pageOf } from "@/data/shelf";
import type { Topic } from "@/lessons/checks/types";
import type { Past } from "@/lib/standing";
import { useLang, useWords } from "@/words";
import { agree, unit } from "@/words/count";
import { Way } from "@/words/way";
import styles from "./Last.module.css";

const DAY = 86_400_000;

/** What was done last: the day, the skill, what was measured, and the way to do it again. */
export function Last({ list, day, now, pick }: { list: Past[]; day: (days: number) => string; now: number; pick: (topic: Topic) => void }) {
  const words = useWords();
  const lang = useLang();
  const t = words.shelf;
  const when = (at: number) => {
    const start = (x: number) => new Date(x).setHours(0, 0, 0, 0);
    const ago = Math.max(0, Math.round((start(now) - start(at)) / DAY));
    return ago < 7 ? day(-ago) : new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" }).format(at);
  };
  const what = (p: Past) => {
    if (p.what !== "practice") return t.did[p.what];
    const v = p.run?.values ?? {};
    const n = (x: number) => `${Math.round(x)}`;
    if (typeof v["time-to-shock"] === "number") return agree(t.did.shock.replace("{n}", n(v["time-to-shock"])));
    if (typeof v["held-time"] === "number") return agree(t.did.held.replace("{n}", n(v["held-time"])));
    if (typeof v.rate === "number") return `${n(v.rate)} ${words.pace.unit}`;
    if (typeof v.count === "number" && p.run) return `${n(v.count)} ${unit(Math.round(v.count), words.board.counted[p.run.practice])}`;
    return t.did.practised;
  };
  return (
    <section aria-labelledby="shelf-last">
      <h2 id="shelf-last" className={styles.title}>
        {t.last}
      </h2>
      <ul className={styles.list}>
        {list.map((p) => (
          <li key={`${p.at}-${p.topic}`}>
            <span>{when(p.at)}</span>
            <strong>{words.progress.names[p.topic]}</strong>
            <span>{what(p)}</span>
            {p.what === "right" || p.what === "wrong" ? (
              <button type="button" onClick={() => pick(p.topic)}>
                {t.again}
              </button>
            ) : (
              <Way href={p.what === "practice" ? `${pageOf(p.topic)}#hands` : pageOf(p.topic)}>{t.again}</Way>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
