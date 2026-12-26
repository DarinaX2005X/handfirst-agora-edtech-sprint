"use client";

import { useEffect, useRef, useState } from "react";
import { SITUATIONS } from "@/call/situations";
import { type Country, placeOf } from "@/data/numbers";
import { CLAIMS } from "@/data/sources";
import { useLeft } from "@/lib/left";
import { SourceLine } from "@/ui/SourceLine";
import { useLang, useWords } from "@/words";
import { Calling } from "./Calling";
import styles from "./Emergencies.module.css";

/** After the given emergencies comes a call in which the learner tells of anything. */
const ALL = [...SITUATIONS, null];

/** All emergencies in which one can practise the call. Choosing and calling happen in the same place. */
export function Emergencies() {
  const lang = useLang();
  const t = useWords().calling.page;
  const [at, setAt] = useState<number | null>(null);
  useLeft("situation", at, setAt);
  const [round, setRound] = useState(0);
  const [country, setCountry] = useState<Country>("vn");
  const { source, also } = placeOf(country);
  const title = useRef<HTMLHeadingElement>(null);
  const open = (to: number | null) => {
    setAt(to);
    setRound(round + 1);
    scrollTo({ top: 0 });
  };
  // The button that was pressed is gone; the keyboard and the reader go on with what has come instead.
  const fresh = useRef(true);
  useEffect(() => {
    if (!fresh.current) title.current?.focus({ preventScroll: true });
    fresh.current = false;
  }, [at]);
  const chosen = at === null ? undefined : ALL[at];
  return (
    <main className={styles.page}>
      <Calling
        key={round}
        full
        waiting={at === null}
        situation={chosen?.id ?? null}
        country={country}
        choose={setCountry}
        again={() => setRound(round + 1)}
        other={() => open(null)}
      >
        <h1 ref={title} tabIndex={-1}>
          {at === null ? t.which : (chosen?.title[lang] ?? t.free)}
        </h1>
        {at === null && (
          <ul className={styles.list}>
            {ALL.map((s, i) => (
              <li key={s?.id ?? "free"}>
                <button type="button" onClick={() => open(i)}>
                  {s?.title[lang] ?? t.free}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Calling>
      <div className={styles.foot}>
        <SourceLine of={[source, ...(also?.sources ?? []), ...CLAIMS["call.facts"]]}>{also && also.note[lang]}</SourceLine>
      </div>
    </main>
  );
}
