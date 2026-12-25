"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { build } from "@/stage/arrival";
import styles from "./Held.module.css";

/** A phone in a hand. The hand is drawn from the same figure as everybody here; the screen is real and can be read and pressed. */
export function Held({ children, on }: { children: ReactNode; on?: boolean }) {
  const hand = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // The page opens with the hand already unpacked, so that it never appears late.
    build("call", async () => {
      await hand.current?.decode().catch(() => undefined);
    });
  }, []);
  return (
    <div className={styles.held}>
      <div className={styles.phone} data-on={on || undefined}>
        <div className={styles.screen}>{children}</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={hand} src="/holding.webp" alt="" width={1200} height={1600} />
    </div>
  );
}
