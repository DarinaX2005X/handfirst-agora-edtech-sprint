"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useCallback, useContext, useEffect } from "react";
import { type Lang, langOf } from "./address";
import { en, type Words } from "./en";
import { letters } from "./letters";
import { vi } from "./vi";

export type { Lang } from "./address";

const ALL: Record<Lang, Words> = { en, vi };
const Spoken = createContext<Lang>("en");

/** Everything below it is in this language, whatever the address says. */
export function Speaks({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <Spoken.Provider value={lang}>{children}</Spoken.Provider>;
}

/**
 * The language of the whole page. The address decides it and nothing else, so a link opens in the language
 * in which it was sent. The address can change without loading (`LangSwitch`), and then all words follow.
 */
export function SpeaksByAddress({ children }: { children: ReactNode }) {
  const path = usePathname();
  const lang = langOf(path);
  // The head was written by the server for one language. After a switch the title has to follow.
  useEffect(() => {
    document.documentElement.lang = lang;
    const name = () => {
      const title = document.querySelector<HTMLMetaElement>(`meta[name="title-${lang}"]`)?.content;
      if (title && document.title !== title) document.title = title;
    };
    name();
    const watch = new MutationObserver(name);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [lang, path]);
  // The letters with two marks lie in a file of their own. It is there before somebody switches.
  useEffect(() => {
    const wait = setTimeout(() => void letters("vi"), 4000);
    return () => clearTimeout(wait);
  }, []);
  return <Speaks lang={lang}>{children}</Speaks>;
}

export const useLang = () => useContext(Spoken);
export const useWords = () => ALL[useContext(Spoken)];

/** Picks the right language from a text of the lessons. */
export function useText() {
  const lang = useContext(Spoken);
  return useCallback((text: { en: string; vi: string }) => text[lang], [lang]);
}

/** 2.5 in English, 2,5 in Vietnamese. */
export function useDecimal() {
  const lang = useContext(Spoken);
  return useCallback((value: number, digits = 1) => decimal(value, digits, lang), [lang]);
}
export const decimal = (value: number, digits: number, lang: Lang) => (lang === "vi" ? value.toFixed(digits).replace(".", ",") : value.toFixed(digits));
