"use client";

import Link from "next/link";
import { useState } from "react";
import { finished, type Run } from "@/lib/runs";
import type { PracticeResult } from "@/practice/types";
import { Action } from "@/ui/Action";
import { useLang } from "@/words";
import { api, reason } from "./api";
import { homeOf } from "./links";
import { amendJoined, belongNoMore, type Joined, useMine } from "./mine";
import styles from "./Offer.module.css";
import { toShown, useRuns } from "./own";
import { Numbers } from "./parts/Numbers";
import type { Refusal, Shown } from "./types";
import { useClassWords } from "./words";

const name = (s: Shown) => `${s.p} ${s.at}`;

/**
 * Whether what lies on this device is really what has just been done. After a practice that the site leads,
 * nothing is written down before the learner has answered, and until then the newest one is an older one.
 */
const isOf = (run: Run, result: PracticeResult, since: number) =>
  run.way === result.way && (result.way === "led" ? run.at >= since : result.findings.every((f) => (run.values[f.id] ?? null) === f.value));

/**
 * After a practice: whether this result may be shown to the class or the family. It says what would be sent
 * before anything is, and there is nothing to see for people who are in neither.
 */
export function Offer({ result, run: given }: { result: PracticeResult; run?: Run | null }) {
  const { joined } = useMine();
  const [since] = useState(() => Date.now());
  const newest = useRuns().filter((r) => r.practice === result.practice).at(-1);
  const run = given !== undefined ? given : newest && finished(result) && isOf(newest, result, since) ? newest : null;
  if (!joined.length || !run) return null;
  const what = toShown(run);
  return (
    <div className={styles.offers}>
      {joined.map((group) => (
        <One key={`${group.place} ${what.at}`} group={group} what={what} />
      ))}
    </div>
  );
}

function One({ group, what }: { group: Joined; what: Shown }) {
  const words = useClassWords();
  const t = words.offer;
  const lang = useLang();
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<Refusal | null>(null);
  const family = group.kind === "family";
  const shown = group.shown?.includes(name(what));
  const kept = group.kept?.includes(name(what));
  if (shown || kept)
    return (
      <section className={styles.done} data-shown={shown || undefined} role="status">
        <div>
          <h2>{shown ? (family ? t.sentFamily : t.sent(group.lead)) : t.kept}</h2>
          {!shown && <p>{t.keptLine}</p>}
        </div>
        <Link href={homeOf(lang, group)} className={styles.way}>
          {family ? t.toFamily : t.toClass}
        </Link>
      </section>
    );
  const show = async () => {
    setBusy(true);
    setWhy(null);
    try {
      await api.myChange(group.pass, { show: [what] });
      amendJoined(group.pass, { shown: [...(group.shown ?? []), name(what)] });
    } catch (e) {
      const no = reason(e);
      setWhy(no);
      // The class is over or this person was taken out: there is nobody left to show it to.
      if (no === "nothing") setTimeout(() => belongNoMore(group.place), 8000);
    }
    setBusy(false);
  };
  return (
    <section className={styles.offer}>
      <div className={styles.what}>
        <h2>{family ? t.family : t.title(group.lead)}</h2>
        <p>{t.what}</p>
        <div className={styles.numbers}>
          <Numbers of={what} bare={family} />
        </div>
      </div>
      <div className={styles.choose}>
        <p role={why ? "alert" : undefined}>{why ? `${words.refused[why].title}. ${words.refused[why].line}` : family ? t.noFamily : t.no}</p>
        <div>
          <Action disabled={busy} onClick={show}>
            {t.yes}
          </Action>
          <Action tone="paper" disabled={busy} onClick={() => amendJoined(group.pass, { kept: [...(group.kept ?? []), name(what)] })}>
            {t.not}
          </Action>
        </div>
      </div>
    </section>
  );
}
