"use client";

import { useState } from "react";
import { Calling } from "@/calling/Calling";
import { type Country, NUMBERS, placeOf } from "@/data/numbers";
import { CLAIMS } from "@/data/sources";
import { SourceLine } from "@/ui/SourceLine";
import { useText, useWords } from "@/words";
import { Way } from "@/words/way";
import styles from "./Call.module.css";

/** An emergency call that the visitor makes, not one to watch: the operator really answers what is said. */
export function Call() {
  const t = useWords().call;
  const text = useText();
  const [country, setCountry] = useState<Country>("vn");
  const [round, setRound] = useState(0);
  const { source, also } = placeOf(country);
  return (
    <section id="call" className={styles.call} aria-labelledby="call-title">
      <Calling key={round} situation="father" country={country} again={() => setRound(round + 1)}>
        <h2 id="call-title">{t.title}</h2>
        <p className={styles.line}>{t.line}</p>
      </Calling>
      <div className={styles.where}>
        <div className={styles.countries} role="radiogroup" aria-label={t.where}>
          {NUMBERS.map((n) => (
            <button key={n.id} type="button" role="radio" aria-checked={n.id === country} onClick={() => setCountry(n.id)}>
              <span>{t.countries[n.id]}</span>
              <b>{n.number}</b>
            </button>
          ))}
        </div>
        <div className={styles.foot}>
          <SourceLine of={[source, ...(also?.sources ?? []), ...CLAIMS["call.facts"]]}>
            {[also && text(also.note), country === "vn" && t.vietnamese].filter(Boolean).join(" ")}
          </SourceLine>
          <Way href="/call">{t.all}</Way>
        </div>
      </div>
    </section>
  );
}
