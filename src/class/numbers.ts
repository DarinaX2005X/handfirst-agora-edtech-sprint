"use client";

import type { FindingId } from "@/practice/types";
import { useDecimal, useWords } from "@/words";
import { useSay } from "@/words/say";
import { MAIN } from "./insight";
import type { Shown } from "./types";

const SECONDS: FindingId[] = ["longest-pause", "held-time", "time-to-shock", "restart"];

/** The measured numbers of a practice in words: first the one that says most, then the others. */
export function useNumbers() {
  const say = useSay();
  const words = useWords();
  const decimal = useDecimal();
  const lang = say.unit.seconds;
  const one = (id: FindingId, v: number): string => {
    if (id === "rate") return `${Math.round(v)} ${words.pace.unit}`;
    if (id === "in-rhythm") return `${Math.round(v * 100)}%`;
    if (SECONDS.includes(id)) return `${v < 20 && v % 1 ? decimal(v) : Math.round(v)} ${lang}`;
    // Of five blows or pulls, so many were as they should be.
    if (id === "swung" || id === "sharp") return `${Math.round(v)} ${words.practice.result.of} 5`;
    if (id === "straight-arms") return `${Math.round(v)}°`;
    return `${Math.round(v)}`;
  };
  return {
    one,
    main: (s: Shown): string | null => (s.v[MAIN[s.p]] === undefined ? null : one(MAIN[s.p], s.v[MAIN[s.p]]!)),
    all: (s: Pick<Shown, "v">) => (Object.keys(s.v) as FindingId[]).map((id) => ({ id, name: say.finding[id], value: one(id, s.v[id]!) })),
  };
}
