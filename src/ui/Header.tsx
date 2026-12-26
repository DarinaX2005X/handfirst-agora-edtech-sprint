"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { listen, snapshot } from "@/lib/learned";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import { ActionLink } from "./Action";
import styles from "./Header.module.css";
import { LangSwitch } from "./LangSwitch";
import { LESSON } from "./links";
import { Mark } from "./Mark";
import { Menu } from "./Menu";

/** On the landing page the name joins the sign only when the large one has scrolled away. */
export function Header({ opening }: { opening?: boolean }) {
  const words = useWords();
  const t = words.nav;
  const [named, setNamed] = useState(!opening);
  const known = useSyncExternalStore(
    listen,
    () => snapshot().length > 0,
    () => false,
  );
  useEffect(() => {
    if (!opening) return;
    const large = document.querySelector("h1");
    if (!large) return;
    const watch = new IntersectionObserver(([e]) => setNamed(!e.isIntersecting), { rootMargin: "-90px 0px 0px" });
    watch.observe(large);
    return () => watch.disconnect();
  }, [opening]);
  return (
    <header className={styles.header}>
      <Way href="/" className={styles.home} aria-label={words.name} data-named={named || undefined}>
        <Mark size={40} />
        <span aria-hidden="true">{words.name}</span>
      </Way>
      <nav aria-label={t.label} className={styles.nav}>
        {/* The first way on every page, and the one that stays on a phone. */}
        <Way href="/lessons">{words.shelf.header}</Way>
        {/* The same word leads to the same place on every page, also where the first page tells of it. */}
        <Way href="/#learn">{t.learn}</Way>
        <Way href="/call">{t.call}</Way>
        <Way href="/game">{t.game}</Way>
        <Way href="/#sources">{t.sources}</Way>
      </nav>
      <div className={styles.end}>
        <LangSwitch />
        {/* Whoever has practised here before goes on where the hands are needed. */}
        <ActionLink href={known ? "/lessons" : LESSON} tone="paper" small>
          {known ? t.goOn : t.start}
        </ActionLink>
        <Menu />
      </div>
    </header>
  );
}
