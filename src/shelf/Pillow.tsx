import type { CSSProperties } from "react";
import styles from "./Pillow.module.css";

/** A cushion that stands for a skill: plump when it was practised, flat when it is time to come back. */
export function Pillow({ full, never }: { full: number; never?: boolean }) {
  return (
    <svg className={styles.pillow} viewBox="0 0 220 132" aria-hidden="true" data-never={never || undefined} style={{ "--full": full } as CSSProperties}>
      <ellipse className={styles.shade} cx="110" cy="122" rx="92" ry="8" />
      <g>
        <path className={styles.side} d="M14 104C2 112 4 122 18 121C48 118 172 118 202 121C216 122 218 112 206 104L198 78L22 78Z" />
        <path className={styles.face} d="M14 100C0 110 2 120 18 117C52 109 168 109 202 117C218 120 220 110 206 100C194 76 194 46 206 22C218 10 208 2 194 8C164 18 56 18 26 8C12 2 2 10 14 22C26 46 26 76 14 100Z" />
      </g>
    </svg>
  );
}
