import { same } from "./pass";
import { Nowhere, theStore } from "./store";

/** Vercel asks for at least so many signs. A shorter secret counts as none. */
const SHORTEST = 16;
const nothing = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/**
 * One question to the store, once a day, asked by Vercel (vercel.json). A database that nobody asks anything
 * is deleted by its provider after a while, and a class is promised for twelve months. It also shows in the
 * log of the runs whether the store still answers. It reads one record, changes nothing and tells nothing.
 */
export async function daily(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < SHORTEST || !same(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return nothing(401);
  try {
    await theStore().get("s:seal");
  } catch (e) {
    // A copy of the site without a database has nothing to keep.
    if (e instanceof Nowhere) return nothing(204);
    console.error("[class] The daily question to the store failed:", e instanceof Error ? e.message : e);
    return nothing(503);
  }
  return nothing(204);
}
