import type { Rep } from "@/practice/types";
import styles from "./Beats.module.css";

/** Every push of a run on one line: right speed, too fast or too slow, and the empty places are pauses. */
export function Beats({ reps, span = 20000, label }: { reps: Pick<Rep, "at" | "quality">[]; span?: number; label: string }) {
  const start = reps[0]?.at ?? 0;
  const end = reps.length ? reps[reps.length - 1].at - start : 0;
  const long = Math.max(span, end + 600);
  return (
    <svg className={styles.beats} viewBox="0 0 1000 56" preserveAspectRatio="none" role="img" aria-label={label}>
      <rect className={styles.ground} width="1000" height="56" rx="0" />
      {reps.map((r) => (
        <rect
          key={r.at}
          className={styles.beat}
          data-quality={r.quality}
          x={8 + ((r.at - start) / long) * 984}
          y="8"
          width={Math.max(2.4, Math.min(9, 200000 / long))}
          height="40"
        />
      ))}
    </svg>
  );
}
