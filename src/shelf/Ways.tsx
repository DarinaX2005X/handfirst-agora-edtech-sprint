"use client";

import Link from "next/link";
import { homeOf, leadPath } from "@/class/links";
import { useMine } from "@/class/mine";
import { CLASSES_OPEN } from "@/data/open";
import { LangSwitch } from "@/ui/LangSwitch";
import { Mark } from "@/ui/Mark";
import { Menu } from "@/ui/Menu";
import { ByCode } from "@/class/ByCode";
import type { Card } from "@/data/shelf";
import { useLang, useWords } from "@/words";
import { Way } from "@/words/way";
import { Forget } from "./Forget";
import { Take } from "./Take";
import styles from "./Ways.module.css";

/** The quiet column at the left: where else one can go from here, the groups one belongs to, and the language. */
export function Ways({ cards, clean }: { cards: Card[]; clean: (() => void) | null }) {
  const words = useWords();
  const lang = useLang();
  const { joined, taught } = useMine();
  const ways = [
    ["/call", words.nav.call],
    ["/game", words.nav.game],
    ...(CLASSES_OPEN ? ([["/together", words.footer.together], ["/trainers", words.footer.trainers]] as const) : []),
    ["/#sources", words.nav.sources],
  ] as const;
  const groups = [...taught.map((g) => ({ key: g.id, name: g.name, href: leadPath(lang, g.id) })), ...joined.map((g) => ({ key: g.place, name: g.name, href: homeOf(lang, g) }))];
  return (
    <aside className={styles.side}>
      <Way href="/" className={styles.home} aria-label={words.name}>
        <Mark size={38} />
        <span aria-hidden="true">{words.name}</span>
      </Way>
      <nav className={styles.ways} aria-label={words.nav.label}>
        <ul>
          <li>
            <span aria-current="page">{words.shelf.title}</span>
          </li>
          {ways.map(([href, name]) => (
            <li key={href}>
              <Way href={href}>{name}</Way>
            </li>
          ))}
        </ul>
      </nav>
      {(groups.length > 0 || CLASSES_OPEN) && (
        <section className={styles.groups} aria-label={words.shelf.groups}>
          {groups.length > 0 && (
            <>
              <h2>{words.shelf.groups}</h2>
              <ul>
                {groups.map((g) => (
                  <li key={g.key}>
                    <Link href={g.href}>{g.name}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {/* For whoever got only a code from the trainer. */}
          {CLASSES_OPEN && <ByCode className={styles.code} />}
        </section>
      )}
      <div className={styles.lang}>
        <LangSwitch />
        <Menu />
      </div>
      <div className={styles.foot}>
        <p>{words.progress.stays}</p>
        {clean && (
          <>
            <Take cards={cards} className={styles.quiet} />
            <Forget clean={clean} />
          </>
        )}
      </div>
    </aside>
  );
}
