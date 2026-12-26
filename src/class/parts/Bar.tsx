"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LangSwitch } from "@/ui/LangSwitch";
import { Mark } from "@/ui/Mark";
import { useLang } from "@/words";
import { at } from "../links";
import { useClassWords } from "../words";
import styles from "./Bar.module.css";

/** The narrow bar over every page of a class: the way home on the left, and what belongs to the page on the right. */
export function Bar({ children }: { children?: ReactNode }) {
  const t = useClassWords();
  const lang = useLang();
  return (
    <header className={styles.bar}>
      <Link href={at(lang, "/")} className={styles.home} aria-label={t.bar.home}>
        <Mark size={34} />
        <span aria-hidden="true">Handfirst</span>
      </Link>
      <div>
        <LangSwitch />
        {children}
      </div>
    </header>
  );
}
