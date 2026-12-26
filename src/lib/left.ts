"use client";

import { useEffect } from "react";

/**
 * The way back leads to the place one left. Every entry in the history of the browser has a key of its own; under it
 * stands what was open there: how far one had scrolled, which skill was chosen, at which step a lesson stood. It
 * stays in this tab. A page that is opened anew gets a new key and begins at its beginning.
 */
type Seen = Record<string, unknown>;

const KEY = "handfirst.left.1";
const MOST = 60;
let all: Map<string, Seen> | null = null;
let wait: ReturnType<typeof setTimeout> | undefined;
/** The entry to which the browser went back or forward, or which was loaded again. */
let returned: string | null = null;

/** The key of the entry in which the visitor is now. Browsers that do not know it go back the way they always did. */
export const entry = (): string | null => (globalThis as { navigation?: { currentEntry?: { key?: string } } }).navigation?.currentEntry?.key ?? null;

function known(): Map<string, Seen> {
  if (all) return all;
  try {
    all = new Map(JSON.parse(sessionStorage.getItem(KEY) ?? "[]"));
  } catch {
    all = new Map();
  }
  const [how] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (how && how.type !== "navigate") returned = entry();
  return all;
}

function write() {
  clearTimeout(wait);
  wait = undefined;
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...known()].slice(-MOST)));
  } catch {
    // A private window may refuse to keep anything. Within this page it is remembered all the same.
  }
}
if (typeof window !== "undefined") addEventListener("pagehide", write);

export function keep(name: string, value: unknown): void {
  const at = entry();
  if (!at) return;
  const seen = known().get(at) ?? {};
  known().delete(at);
  known().set(at, { ...seen, [name]: value });
  wait ??= setTimeout(write, 300);
}

/** What stood here when one left. Nothing, when this page was opened anew. */
export function left<T>(name: string): T | undefined {
  const at = entry();
  const seen = at ? known().get(at) : undefined;
  return at && at === returned ? (seen?.[name] as T | undefined) : undefined;
}

/** Told by `src/ui/ComeBack.tsx` in the moment in which the browser goes back or forward. */
export function comesBack(): void {
  known();
  returned = entry();
}

/** Keeps a choice for the way back and brings it along on the way back. */
export function useLeft<T>(name: string, value: T, set: (was: T) => void): void {
  useEffect(() => {
    const was = left<T>(name);
    if (was !== undefined) setTimeout(() => set(was), 0);
    // Only once, when the page appears. After that the visitor decides.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => keep(name, value), [name, value]);
}
