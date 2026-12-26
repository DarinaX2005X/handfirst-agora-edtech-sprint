"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { useLang } from "@/words";
import { at, plain } from "@/words/address";
import styles from "./LangSwitch.module.css";

const NAMES = { en: "English", vi: "Tiếng Việt" };

/**
 * Changes the language of the page without loading it. Only the address and the words change, so a lesson in
 * the middle, a practice and all figures stay as they are. A call to the ambulance begins again, because its
 * operator speaks one language. Without scripts this is an ordinary link.
 */
export function LangSwitch() {
  const lang = useLang();
  const other = lang === "en" ? "vi" : "en";
  const there = at(other, plain(usePathname()));
  const place = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    place.current?.();
    place.current = null;
  }, [lang]);
  return (
    <a
      className={styles.switch}
      href={there}
      lang={other}
      hrefLang={other}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        place.current = keep();
        // What stands behind the # may be a key, so it stays.
        history.replaceState(null, "", there + location.search + location.hash);
      }}
    >
      <span>{NAMES[other]}</span>
      {/* Holds the width of the longer name, so that nothing beside it moves. */}
      <span aria-hidden="true">{NAMES[lang]}</span>
    </a>
  );
}

/** Texts are longer or shorter in the other language. The part one was looking at stays before the eyes. */
function keep(): () => void {
  const middle = innerHeight / 2;
  const parts = [...document.querySelectorAll<HTMLElement>("main > *, footer")];
  const seen = parts.find((p) => {
    const box = p.getBoundingClientRect();
    return box.top <= middle && box.bottom > middle;
  });
  if (!seen || scrollY < 2) return () => {};
  const box = seen.getBoundingClientRect();
  const part = (middle - box.top) / box.height;
  return () => {
    const now = seen.getBoundingClientRect();
    scrollBy({ top: now.top + part * now.height - middle, behavior: "instant" });
  };
}
