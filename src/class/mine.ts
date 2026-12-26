"use client";

import { useSyncExternalStore } from "react";
import type { Kind } from "./types";

/**
 * What this device knows about classes: a pass to each that somebody teaches or has joined. There is no
 * account, so the passes live here. Every device has its own.
 */
export interface Taught {
  pass: string;
  /** Names the class in the address on this device. It opens nothing. */
  id: string;
  name: string;
  day: string;
  ends: number;
  /** The trainer does not want to be reminded of a link to keep. */
  safe?: boolean;
  /** This device came in through the link that the trainer keeps, so the history of the browser holds it. */
  kept?: boolean;
}
export interface Joined {
  pass: string;
  place: string;
  /** The link or the code through which this person came in, to know it again. */
  door: string;
  kind: Kind;
  name: string;
  lead: string;
  me: string;
  ends: number;
  /** Practices this person wants to keep to themselves, as "practice moment". */
  kept?: string[];
  /** Those that have been shown. */
  shown?: string[];
}
interface Mine {
  taught: Taught[];
  joined: Joined[];
}

const KEY = "handfirst.classes.2";
const NONE: Mine = { taught: [], joined: [] };
let text: string | null = null;
let last: Mine = NONE;

export function mine(): Mine {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    return last;
  }
  if (now === text) return last;
  text = now;
  try {
    const m = JSON.parse(now ?? "{}") as Partial<Mine>;
    const alive = <T extends { ends: number }>(all: T[] | undefined) => (Array.isArray(all) ? all.filter((x) => x.ends > Date.now()) : []);
    last = { taught: alive(m.taught), joined: alive(m.joined) };
  } catch {
    last = NONE;
  }
  return last;
}

function save(next: Mine) {
  last = next;
  text = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, text);
  } catch {
    // A private window may keep nothing. The page still works for as long as it is open.
  }
  dispatchEvent(new Event("handfirst-classes"));
}

/** Whether this browser really keeps what is written down here. A private window may not. */
export function stored(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

const put = <T>(all: T[], one: T, same: (x: T) => boolean) => (all.some(same) ? all.map((x) => (same(x) ? { ...x, ...one } : x)) : [one, ...all]);

/**
 * Writes a pass down. This happens in two moments only: when a class is made or joined, and when somebody
 * says that a link for another device is their own. Everything else goes through `amend…`, which changes an entry and never makes one, so
 * that a late answer cannot bring back what somebody has just let go of.
 */
export const teach = (one: Taught) => save({ ...mine(), taught: put(mine().taught, one, (x) => x.id === one.id) });
export const belong = (one: Joined) => save({ ...mine(), joined: put(mine().joined, one, (x) => x.place === one.place) });

const change = <T extends object>(all: T[], same: (x: T) => boolean, what: Partial<NoInfer<T>>): T[] | null => {
  const old = all.find(same);
  if (!old || (Object.keys(what) as (keyof T)[]).every((k) => JSON.stringify(old[k]) === JSON.stringify(what[k]))) return null;
  return all.map((x) => (same(x) ? { ...x, ...what } : x));
};
export function amendTaught(pass: string, what: Partial<Omit<Taught, "pass" | "id">>) {
  const taught = change(mine().taught, (x) => x.pass === pass, what);
  if (taught) save({ ...mine(), taught });
}
export function amendJoined(pass: string, what: Partial<Omit<Joined, "pass" | "place">>) {
  const joined = change(mine().joined, (x) => x.pass === pass, what);
  if (joined) save({ ...mine(), joined });
}

export const teachNoMore = (pass: string) => save({ ...mine(), taught: mine().taught.filter((x) => x.pass !== pass) });
export const belongNoMore = (place: string) => save({ ...mine(), joined: mine().joined.filter((x) => x.place !== place) });

const listen = (changed: () => void) => {
  addEventListener("handfirst-classes", changed);
  addEventListener("storage", changed);
  return () => {
    removeEventListener("handfirst-classes", changed);
    removeEventListener("storage", changed);
  };
};
export const useMine = () => useSyncExternalStore(listen, mine, () => NONE);

/** A secret of 128 bits. Works on a plain http address in the home network too. */
export function newKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
