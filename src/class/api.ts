import type { Door, LeadChange, LeadView, Make, MyChange, MyView, Refusal } from "./types";

/** A request that came to nothing, with a reason that has words of its own. */
export class No extends Error {
  constructor(readonly why: Refusal) {
    super(why);
  }
}

async function ask<T>(path: string, method: string, key?: string, body?: unknown): Promise<T> {
  let answer: Response;
  try {
    answer = await fetch(`/api/class${path}`, {
      method,
      headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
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

/** Everything a page can ask of the server. The same request may be sent twice without harm. */
export const api = {
  make: <V extends LeadView | MyView>(what: Make) => ask<V>("", "POST", undefined, what),
  look: (code: string) => ask<Door>(`/${encodeURIComponent(code)}`, "GET"),
  join: (code: string, key: string, name: string) => ask<{ view: MyView }>(`/${encodeURIComponent(code)}`, "POST", undefined, { key, name }),
  lead: (key: string) => ask<LeadView>("/lead", "GET", key),
  leadChange: (key: string, change: LeadChange) => ask<LeadView>("/lead", "PATCH", key, change),
  leadEnd: (key: string) => ask<object>("/lead", "DELETE", key),
  me: (token: string) => ask<MyView>("/me", "GET", token),
  myChange: (token: string, change: MyChange) => ask<MyView>("/me", "PATCH", token, change),
  leave: (token: string) => ask<object>("/me", "DELETE", token),
};

export const reason = (e: unknown): Refusal => (e instanceof No ? e.why : "busy");
