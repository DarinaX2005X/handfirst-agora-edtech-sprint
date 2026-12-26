"use client";

import { useEffect, useState } from "react";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import { ActionLink } from "./Action";
import styles from "./Header.module.css";
import { LangSwitch } from "./LangSwitch";
import { LESSON } from "./links";
import { Mark } from "./Mark";

/** On the landing page the name joins the sign only when the large one has scrolled away. */
export function Header({ opening }: { opening?: boolean }) {
  const words = useWords();
  const t = words.nav;
  const [named, setNamed] = useState(!opening);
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
        {(
          [
            ["skills", t.skills],
            ["learn", t.learn],
            ["call", t.call],
            ["game", t.game],
            ["sources", t.sources],
          ] as const
        ).map(([id, name]) =>
          // On the first page itself an ordinary jump: nothing has to be loaded or drawn anew for it.
          opening ? (
            <a key={id} href={`#${id}`}>
              {name}
            </a>
          ) : (
            <Way key={id} href={`/#${id}`}>
              {name}
            </Way>
          ),
        )}
      </nav>
      <div className={styles.end}>
        <LangSwitch />
        <ActionLink href={LESSON} tone="paper" small>
          {t.start}
        </ActionLink>
      </div>
    </header>
  );
}
