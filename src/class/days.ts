"use client";

import { useMemo } from "react";
import { type Lang, useLang } from "@/words";
import { dayOf, noon } from "./insight";
import { useClassWords } from "./words";

const LOCALE: Record<Lang, string> = { en: "en-GB", vi: "vi-VN" };

/** Days in the words of the reader. */
export function useDays() {
  const lang = useLang();
  const t = useClassWords();
  return useMemo(() => {
    const as = (options: Intl.DateTimeFormatOptions) => {
      const format = new Intl.DateTimeFormat(LOCALE[lang], options);
      return (at: number | string) => format.format(typeof at === "string" ? noon(at) : at);
    };
    const short = as({ day: "numeric", month: lang === "vi" ? "numeric" : "short" });
    return {
      /** Tuesday, 5 January */
      long: as({ weekday: "long", day: "numeric", month: "long" }),
      full: as({ day: "numeric", month: "long", year: "numeric" }),
      month: as({ month: "long", year: "numeric" }),
      letter: as({ weekday: "short" }),
      short,
      /** today, yesterday, 3 Jan */
      near(at: number, now = Date.now()) {
        const days = Math.round((noon(dayOf(now)) - noon(dayOf(at))) / 86_400_000);
        return days === 0 ? t.today : days === 1 ? t.yesterday : short(at);
      },
    };
  }, [lang, t]);
}
