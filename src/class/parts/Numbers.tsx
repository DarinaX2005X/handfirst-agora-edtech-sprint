"use client";

import { useSay } from "@/words/say";
import { useDays } from "../days";
import { useNumbers } from "../numbers";
import type { Shown } from "../types";
import styles from "./Numbers.module.css";

/** One practice as it is sent or as others see it: which one, when, and in a class the numbers. */
export function Numbers({ of, bare }: { of: Shown; bare?: boolean }) {
  const say = useSay();
  const days = useDays();
  const numbers = useNumbers();
  return (
    <div className={styles.numbers}>
      <p>
        <strong>{say.practice[of.p]}</strong> <span>{days.near(of.at)}</span>
      </p>
      {!bare && (
        <dl>
          {numbers.all(of).map((n) => (
            <div key={n.id}>
              <dt>{n.name}</dt>
              <dd>{n.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
