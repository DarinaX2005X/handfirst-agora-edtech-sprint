"use client";

import { useState } from "react";
import { SITUATIONS } from "@/call/situations";
import { type Country, NUMBERS } from "@/data/numbers";
import { CLAIMS } from "@/data/sources";
import { SourceLine } from "@/ui/SourceLine";
import { useLang, useWords } from "@/words";
import { Calling } from "./Calling";
import styles from "./Emergencies.module.css";

/** After the given emergencies comes a call in which the learner tells of anything. */
const ALL = [...SITUATIONS, null];

/** All emergencies in which one can practise the call, one after another. */
export function Emergencies() {
  const lang = useLang();
  const words = useWords();
  const t = words.calling.page;
  const [at, setAt] = useState(0);
  const [round, setRound] = useState(0);
  const [country, setCountry] = useState<Country>("vn");
  const number = NUMBERS.find((n) => n.id === country)!;
  const open = (i: number) => {
    setAt(i);
    setRound(round + 1);
  };
  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <Calling
          key={round}
          full
          situation={ALL[at]?.id ?? null}
          number={number.number}
          again={() => setRound(round + 1)}
          other={() => open((at + 1) % ALL.length)}
        >
          <h1>{ALL[at]?.title[lang] ?? t.free}</h1>
        </Calling>
      </div>
      <div className={styles.ground}>
        <h2 id="which">{t.which}</h2>
        <ul className={styles.list} aria-labelledby="which">
          {ALL.map((s, i) => (
            <li key={s?.id ?? "free"}>
              <button type="button" aria-current={i === at || undefined} onClick={() => open(i)}>
                {s?.title[lang] ?? t.free}
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.foot}>
          <label>
            {t.where}
            <select value={country} onChange={(e) => setCountry(e.target.value as Country)}>
              {NUMBERS.map((n) => (
                <option key={n.id} value={n.id}>
                  {words.call.countries[n.id]}, {n.number}
                </option>
              ))}
            </select>
          </label>
          <SourceLine of={[number.source, ...CLAIMS["call.facts"]]} />
        </div>
      </div>
    </main>
  );
}
