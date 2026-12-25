import type { CSSProperties } from "react";
import { RATE, stand } from "@/lib/pace";
import { useWords } from "@/words";
import styles from "./Pace.module.css";

const FROM = 60;
const TO = 160;
const at = (rate: number) => (Math.min(TO, Math.max(FROM, rate)) - FROM) / (TO - FROM);

/** The speed of the pushes on a scale, with the part to stay in marked. */
export function Pace({ rate, note }: { rate: number | null; note?: string }) {
  const t = useWords().pace;
  const where = rate === null ? null : stand(rate);
  return (
    <div className={styles.pace} data-stand={where ?? "none"}>
      <div className={styles.top}>
        <p className={styles.number}>
          {rate === null ? (
            <strong className={styles.aim}>
              {RATE.min}–{RATE.max}
            </strong>
          ) : (
            <strong>{rate}</strong>
          )}
          <span>{t.unit}</span>
        </p>
        <p className={styles.verdict}>{note ?? (where ? t[where] : t.none)}</p>
      </div>
      <div
        className={styles.scale}
        style={{ "--a": at(RATE.min), "--b": at(RATE.max), "--at": at(rate ?? FROM) } as CSSProperties}
        aria-hidden="true"
      >
        <i className={styles.goal} />
        <i className={styles.needle} />
        <span className={styles.min}>{RATE.min}</span>
        <span className={styles.max}>{RATE.max}</span>
      </div>
    </div>
  );
}
