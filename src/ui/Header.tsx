"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { en } from "@/words/en";
import { ActionLink } from "./Action";
import styles from "./Header.module.css";
import { LESSON } from "./links";
import { Mark } from "./Mark";

/** On the landing page the name joins the sign only when the large one has scrolled away. */
export function Header({ opening }: { opening?: boolean }) {
  const t = en.nav;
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
      <Link href="/" className={styles.home} aria-label={en.name} data-named={named || undefined}>
        <Mark size={40} />
        <span aria-hidden="true">{en.name}</span>
      </Link>
      <nav aria-label={t.label} className={styles.nav}>
        <Link href="/#skills">{t.skills}</Link>
        <Link href="/#learn">{t.learn}</Link>
        <Link href="/#call">{t.call}</Link>
        <Link href="/#game">{t.game}</Link>
        <Link href="/#sources">{t.sources}</Link>
      </nav>
      <ActionLink href={LESSON} tone="paper" small>
        {t.start}
      </ActionLink>
    </header>
  );
}
