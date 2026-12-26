import { same } from "./pass";
import { Nowhere, theStore } from "./store";

/** Vercel asks for at least so many signs. A shorter secret counts as none. */
const SHORTEST = 16;
const nothing = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/**
 * The cleaning, once a day, called by Vercel (vercel.json). A class that is over cannot be opened from that
 * moment on, and here it is really deleted, with every name in it. The answer tells nothing but whether it worked.
 */
export async function daily(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < SHORTEST || !same(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return nothing(401);
  try {
    await theStore().clean();
  } catch (e) {
    // A copy of the site without a database has nothing to clean.
    if (e instanceof Nowhere) return nothing(204);
    console.error("[class] The daily cleaning failed:", e instanceof Error ? e.message : e);
    return nothing(503);
  }
  return nothing(204);
}
