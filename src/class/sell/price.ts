import type { Lang } from "@/words";

/** What a class costs, in Vietnam and everywhere else. Whatever names a price reads it here. */
export const PRICE = {
  one: { dong: 490_000, dollars: 49 },
  ten: { dong: 4_400_000, dollars: 440 },
} as const;

export const dong = (n: number, lang: Lang) => `${new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-GB").format(n)}\u00a0₫`;
export const dollars = (n: number) => `$${n}`;
