"use client";

import { Way } from "@/words/way";
import styles from "./Groups.module.css";
import { useClassWords } from "./words";

/** The way in for somebody whose trainer has given a code and no link. */
export function ByCode({ className }: { className?: string }) {
  const t = useClassWords().groups;
  return (
    <Way href="/class" className={className ?? styles.code}>
      {t.code}
    </Way>
  );
}
