"use client";

import { usePathname } from "next/navigation";
import { useSlow } from "../api";
import { useClassWords } from "../words";
import styles from "./Waking.module.css";

/** While an answer takes longer than usual: what is happening, above everything else, the loading screen too. */
export function Waking() {
  const group = usePathname().includes("/together");
  const t = useClassWords().waking;
  const slow = useSlow();
  return (
    <div className={styles.waking} role="status" data-on={slow || undefined}>
      {slow && (
        <p>
          <b>{group ? t.group : t.class}</b> {t.line}
        </p>
      )}
    </div>
  );
}
