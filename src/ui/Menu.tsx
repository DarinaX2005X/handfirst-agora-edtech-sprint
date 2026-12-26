"use client";

import { useRef } from "react";
import { CLASSES_OPEN } from "@/data/open";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import styles from "./Menu.module.css";

/** On a phone the header has room for two words. Behind the third one stand all ways of the site, the same on every page. */
export function Menu({ className }: { className?: string }) {
  const words = useWords();
  const t = words.nav;
  const sheet = useRef<HTMLDialogElement>(null);
  const close = () => sheet.current?.close();
  const ways = [
    ["/lessons", words.shelf.title],
    ["/call", t.call],
    ["/game", t.game],
    ...(CLASSES_OPEN ? ([["/together", words.footer.together], ["/trainers", words.footer.trainers]] as const) : []),
    ["/#learn", t.learn],
    ["/#sources", t.sources],
  ] as const;
  return (
    <>
      <button type="button" className={[styles.open, className].filter(Boolean).join(" ")} aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {t.menu}
      </button>
      {/* A press beside the page of paper closes it. */}
      <dialog ref={sheet} className={styles.sheet} aria-label={t.menu} onClick={(e) => e.target === e.currentTarget && close()}>
        <nav aria-label={t.label}>
          <button type="button" className={styles.close} onClick={close}>
            {t.close}
          </button>
          <ul>
            {ways.map(([href, name]) => (
              <li key={href}>
                <Way href={href} onClick={close}>
                  {name}
                </Way>
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
