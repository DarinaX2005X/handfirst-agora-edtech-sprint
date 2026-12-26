"use client";

import { useMemo, useSyncExternalStore } from "react";
import { type Run, runs } from "@/lib/runs";
import type { FindingId } from "@/practice/types";
import type { Shown } from "./types";

/** Practices that lie on this device. They are read here and sent only by a press on a button. */

const NONE: Run[] = [];
let text = "";
let last: Run[] = NONE;
const now = () => {
  const all = runs();
  const t = `${all.length} ${all.at(-1)?.at}`;
  if (t !== text) {
    text = t;
    last = all;
  }
  return last;
};
const listen = (changed: () => void) => {
  addEventListener("handfirst-runs", changed);
  addEventListener("storage", changed);
  return () => {
    removeEventListener("handfirst-runs", changed);
    removeEventListener("storage", changed);
  };
};
export const useRuns = () => useSyncExternalStore(listen, now, () => NONE);

/** Exactly what goes out when somebody shows a practice. */
export const toShown = (run: Run): Shown => ({
  p: run.practice,
  at: run.at,
  way: run.way,
  v: Object.fromEntries((Object.entries(run.values) as [FindingId, number | null][]).filter(([, v]) => v !== null)) as Shown["v"],
});

/** What has been practised here and not been shown yet, the newest first. */
export function useNotShown(shown: Shown[]): Shown[] {
  const all = useRuns();
  return useMemo(() => all.filter((r) => !shown.some((s) => s.p === r.practice && s.at === r.at)).map(toShown).reverse(), [all, shown]);
}
