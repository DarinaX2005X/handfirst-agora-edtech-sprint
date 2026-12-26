"use client";

import type { Named } from "../parts/Room";
import { useClassWords } from "../words";
import styles from "./Legend.module.css";

/** What the people in the picture mean, with the same signs: a closed ring, a broken one, somebody sitting back, a cushion. */
export function Legend({ seats }: { seats: Named[] }) {
  const t = useClassWords().lead.legend;
  const all = [
    { id: "yet", n: seats.filter((s) => s.is === "pushing" && s.good === false).length, say: t.yet },
    { id: "good", n: seats.filter((s) => s.is === "pushing" && s.good).length, say: t.good },
    { id: "plain", n: seats.filter((s) => s.is === "pushing" && s.good === null).length, say: t.plain },
    { id: "resting", n: seats.filter((s) => s.is === "resting").length, say: t.resting },
    { id: "away", n: seats.filter((s) => s.is === "away").length, say: t.away },
  ] as const;
  return (
    <ul className={styles.legend}>
      {all.map((x) => x.n > 0 && (
        <li key={x.id}>
          <Sign of={x.id} />
          {x.say(x.n)}
        </li>
      ))}
    </ul>
  );
}

function Sign({ of }: { of: "yet" | "good" | "plain" | "resting" | "away" }) {
  return (
    <svg viewBox="0 0 44 28" aria-hidden="true" data-sign={of}>
      {(of === "yet" || of === "good") && <ellipse cx="22" cy="15" rx="19" ry="10.5" pathLength="96" />}
      {(of === "resting" || of === "plain") && (
        <>
          <circle cx="22" cy="6.4" r="4.6" />
          <path d="M14.5 22c0-7 3-10 7.5-10s7.5 3 7.5 10z" />
        </>
      )}
      {of !== "resting" && of !== "plain" && <path data-cushion="" d="M12 12.5q10 2.2 20 0q-1.6 3.2 0 6.4q-10 2.2-20 0q1.6-3.2 0-6.4z" />}
      {(of === "resting" || of === "plain") && <path data-cushion="" d="M10 21.5q12 1.6 24 0q-1.2 2.4 0 4.8q-12 1.6-24 0q1.2-2.4 0-4.8z" />}
    </svg>
  );
}
