"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { Action } from "@/ui/Action";
import { useDecimal, useWords } from "@/words";
import { api } from "../api";
import { useMine } from "../mine";
import { STOP, type Gap, type Outcome } from "./drill";
import styles from "./Over.module.css";
import type { Mate } from "./Round";
import { useTeamWords } from "./words";

const KEY = "handfirst.team.1";

/** The best round of these people on this device, before this one. */
function best(team: string, still: number): number | null {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>;
    const before = all[team] ?? null;
    if (before === null || still < before) localStorage.setItem(KEY, JSON.stringify({ ...all, [team]: still }));
    return before;
  } catch {
    return null;
  }
}

/** The one number of the team, where it comes from, and what to talk about. */
export function Over({ outcome: o, people, measured, example, again }: { outcome: Outcome; people: Mate[]; measured: boolean; example: boolean; again: () => void }) {
  const t = useTeamWords();
  const words = useWords();
  const decimal = useDecimal();
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "";
  const short = (s: number) => (s < 10 ? decimal(s) : `${Math.round(s)}`);
  const long = o.gaps.filter((g) => g.length * 1000 > STOP);
  // The machine needs some seconds to look at the heart, so only what goes beyond them can be made shorter.
  const cost = (g: Gap) => g.length - (g.why === "shock" ? 5 : 0);
  const worst = [...long].sort((a, b) => cost(b) - cost(a))[0];
  const [before, setBefore] = useState<number | null>(null);
  // The moment names the round, so that it is written down once however often somebody presses.
  const [when] = useState(() => Date.now());
  const [sent, setSent] = useState<"no" | "going" | "yes">("no");
  const family = useMine().joined.find((g) => g.kind === "family");
  useEffect(() => {
    if (!measured || example || !o.whole) return;
    const show = setTimeout(() => setBefore(best(people.map((p) => p.name).sort().join(", "), o.still)), 0);
    return () => clearTimeout(show);
  }, [measured, example, people, o.still, o.whole]);
  const at = (s: number) => `${(s / o.lasted) * 100}%`;
  // Whose turn it was, from the first push of each to the first push of the next one.
  const turns: { by: string; from: number; to: number }[] = [];
  for (const b of o.bars) {
    const last = turns.at(-1);
    if (last?.by === b.by) last.to = b.at;
    else turns.push({ by: b.by, from: b.at, to: b.at });
  }
  return (
    <div className={styles.over}>
      <section className={styles.first}>
        <h1>{o.whole ? t.over.title : t.over.stopped}</h1>
        {measured ? (
          <>
            <p className={styles.number}>
              <strong>{short(o.still)}</strong>
              <span>{t.over.without}</span>
            </p>
            <p>{t.over.of(`${Math.round(o.lasted)}`)}</p>
            {before !== null && <p>{t.over.best(short(before))}</p>}
          </>
        ) : (
          <p className={styles.plain}>{t.over.unmeasured}</p>
        )}
        {example && <p className={styles.marked}>{t.marked}</p>}
      </section>
      {measured && (
        <section className={styles.strip} aria-labelledby="strip">
          <h2 id="strip">{t.over.strip}</h2>
          <div className={styles.line} role="img" aria-label={long.map((g) => `${short(g.length)} ${t.over.seconds} ${t.over.gaps[g.why](name(g.by))}`).join(". ")}>
            {turns.map((x) => (
              <b key={x.from} style={{ left: at(x.from), width: `calc(${at(x.to - x.from)} + 6px)` }}>
                {name(x.by)}
              </b>
            ))}
            {o.bars.map((b, i) => (
              <i key={i} style={{ left: at(b.at) }} />
            ))}
            {long.map((g) => (
              <em key={g.at} style={{ left: at(g.at), width: at(g.length) } as CSSProperties} data-worst={g === worst || undefined} />
            ))}
          </div>
          <ol>
            {long.map((g) => (
              <li key={g.at} data-worst={g === worst || undefined}>
                <strong>
                  {short(g.length)} <small>{t.over.seconds}</small>
                </strong>
                <span>{t.over.gaps[g.why](name(g.why === "stop" ? (g.from ?? g.by) : g.by))}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className={styles.talk}>
        {measured && (
          <div className={styles.better}>
            <h2>{t.over.better}</h2>
            <p>{t.over.tip[worst && cost(worst) > 2 ? worst.why : "none"]}</p>
            <h3>{t.over.speed}</h3>
            <dl>
              {o.each
                .filter((e) => e.rate)
                .map((e) => (
                  <div key={e.id} data-yet={e.rate! < 97 || e.rate! > 123 || undefined}>
                    <dt>{name(e.id)}</dt>
                    <dd>
                      {e.rate} {words.pace.unit}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>
        )}
        <div>
          <h2>{t.over.talk}</h2>
          <ul>
            {t.over.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <div className={styles.outs}>
            <Action size="large" onClick={again}>
              {example ? t.start : t.over.again}
            </Action>
            {family && measured && o.whole && !example && (
              <Action
                tone="paper"
                disabled={sent !== "no"}
                onClick={async () => {
                  setSent("going");
                  try {
                    await api.myChange(family.token, {
                      round: { at: when, who: people.map((p) => p.id), lasted: o.lasted, still: o.still, changes: o.gaps.filter((g) => g.why === "change").map((g) => g.length) },
                    });
                    setSent("yes");
                  } catch {
                    setSent("no");
                  }
                }}
              >
                {sent === "yes" ? t.over.kept(family.name) : t.over.keep(family.name)}
              </Action>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
