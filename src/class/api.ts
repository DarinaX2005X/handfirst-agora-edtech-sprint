import { useSyncExternalStore } from "react";
import type { Door, In, LeadChange, LeadView, Make, MyChange, MyView, Person, Refusal, Ticket } from "./types";

/** A request that came to nothing, with a reason that has words of its own. */
export class No extends Error {
  constructor(readonly why: Refusal) {
    super(why);
  }
}

async function once<T>(path: string, method: string, pass?: string, body?: unknown): Promise<T> {
  let answer: Response;
  try {
    answer = await fetch(`/api/class${path}`, {
      method,
      headers: { ...(pass ? { Authorization: `Bearer ${pass}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new No(navigator.onLine ? "busy" : "offline");
  }
  const said = (await answer.json().catch(() => null)) as (T & { why?: Refusal }) | null;
  if (!answer.ok || !said) throw new No(said?.why ?? "busy");
  return said;
}

/** So long nobody notices that something is being asked. After that the page says so. */
const NOTICED = 1200;
/** Before the one repeat. */
const AGAIN = 900;
let slow = 0;
const heard = new Set<() => void>();
const tell = (by: number) => {
  slow += by;
  heard.forEach((l) => l());
};
const listen = (l: () => void) => {
  heard.add(l);
  return () => void heard.delete(l);
};
/** Whether an answer that somebody waits for takes longer than usual. */
export const useSlow = () => useSyncExternalStore(listen, () => slow > 0, () => false);

/**
 * A request that did not go through is sent once more by itself, and only then is anybody told. Every request
 * may be sent twice without harm. `quiet` is for what the page asks in the background.
 */
async function ask<T>(path: string, method: string, pass?: string, body?: unknown, quiet = false): Promise<T> {
  let told = false;
  const timer = setTimeout(() => {
    told = !quiet;
    if (told) tell(1);
  }, NOTICED);
  try {
    return await once<T>(path, method, pass, body).catch(async (e: unknown) => {
      if (reason(e) !== "busy") throw e;
      await new Promise((go) => setTimeout(go, AGAIN));
      return once<T>(path, method, pass, body);
    });
  } finally {
    clearTimeout(timer);
    if (told) tell(-1);
  }
}

/**
 * Everything a page can ask of the server. The same request may be sent twice without harm. A pass is what a
 * device holds once it is inside; it goes out in a header, and never in an address.
 */
export const api = {
  make: <V extends LeadView | MyView>(what: Make) => ask<In<V>>("", "POST", undefined, what),
  look: (code: string) => ask<Door>(`/${encodeURIComponent(code)}`, "GET"),
  join: (code: string, key: string, name: string) => ask<In<MyView>>(`/${encodeURIComponent(code)}`, "POST", undefined, { key, name }),
  lead: (pass: string) => ask<LeadView>("/lead", "GET", pass),
  /** Null when nothing has changed since that version. */
  leadNews: (pass: string, seen: number) => ask<LeadView | { same: true }>(`/lead?seen=${seen}`, "GET", pass, undefined, true).then((v) => ("same" in v ? null : v)),
  leadOne: (pass: string, id: string) => ask<Person>(`/lead?who=${encodeURIComponent(id)}`, "GET", pass),
  leadChange: (pass: string, change: LeadChange) => ask<LeadView>("/lead", "PATCH", pass, change),
  /** A new link for the trainer to keep. It is told only this once. */
  keepLink: (pass: string) => ask<{ link: string }>("/lead", "POST", pass),
  leadEnd: (pass: string) => ask<object>("/lead", "DELETE", pass),
  me: (pass: string, quiet = false) => ask<MyView>("/me", "GET", pass, undefined, quiet),
  myChange: (pass: string, change: MyChange) => ask<MyView>("/me", "PATCH", pass, change),
  leave: (pass: string) => ask<object>("/me", "DELETE", pass),
  /** A link for one more device of the same person. */
  ticket: (pass: string) => ask<{ ticket: string; until: number }>("/device", "POST", pass),
  forget: (pass: string) => ask<object>("/device", "DELETE", pass),
  /** Whose place a link for a device is, without using it up. */
  whose: (link: string) => ask<Ticket>("/enter", "POST", undefined, { with: link }),
  enter: <V extends LeadView | MyView>(link: string, key: string) => ask<In<V>>("/enter", "POST", undefined, { with: link, key }),
};

export const reason = (e: unknown): Refusal => (e instanceof No ? e.why : "busy");
