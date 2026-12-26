"use client";

import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import { LangSwitch } from "@/ui/LangSwitch";
import { Mark } from "@/ui/Mark";
import { useLang, useWords } from "@/words";
import { Way } from "@/words/way";
import { at } from "../links";
import { useClassWords } from "../words";
import styles from "./Bar.module.css";

/** The narrow bar over every page of a class: the way home on the left, and what belongs to the page on the right. */
export function Bar({ children }: { children?: ReactNode }) {
  const t = useClassWords();
  const lang = useLang();
  const words = useWords();
  // Whoever comes here from the middle of another page begins at the top of this one.
  useEffect(() => {
    // In braces: scrolling gives a promise back, and an effect may not.
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <header className={styles.bar}>
      <Link href={at(lang, "/")} className={styles.home} aria-label={t.bar.home}>
        <Mark size={34} />
        <span aria-hidden="true">Handfirst</span>
      </Link>
      <div>
        <Way href="/lessons">{words.shelf.header}</Way>
        <LangSwitch />
        {children}
      </div>
    </header>
  );
}
