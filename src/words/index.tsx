"use client";

import { createContext, type ReactNode, useCallback, useContext } from "react";
import { en, type Words } from "./en";

export type Lang = "en" | "vi";

const ALL: Record<Lang, Words> = { en, vi: en };
const Language = createContext<Lang>("en");

/** The language of everything below it. The address decides it, so a link opens in the same language. */
export function Speaks({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <Language.Provider value={lang}>{children}</Language.Provider>;
}

export const useLang = () => useContext(Language);
export const useWords = () => ALL[useContext(Language)];

/** Picks the right language from a text of the lessons. */
export function useText() {
  const lang = useContext(Language);
  return useCallback((text: { en: string; vi: string }) => text[lang], [lang]);
}
