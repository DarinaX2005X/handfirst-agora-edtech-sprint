import { createHash } from "node:crypto";
import type { Refusal } from "../types";
import type { Input } from "./groups";
import { Refused } from "./refused";
import { Nowhere, theStore } from "./store";

const STATUS: Record<Refusal, number> = { nothing: 404, full: 409, wrong: 400, often: 429, busy: 503, nowhere: 503, offline: 503 };
/** The longest request that has a meaning here. */
const LARGEST = 12_000;

/** On Vercel the platform itself writes these headers and a visitor cannot. Only a fingerprint is kept, for minutes. */
const from = (request: Request) => {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "here";
  return createHash("sha256").update(`from:${ip}`).digest("base64url").slice(0, 16);
};

/** Refuses when there have been more than `most` within `seconds`. A whole class may sit behind one address. */
export async function limit(request: Request, what: string, most: number, seconds: number) {
  if ((await theStore().count(`r:${what}_${from(request)}`, seconds)) > most) throw new Refused("often");
}

/** Wrong codes one after another close the door for ten minutes. A classroom behind one address may mistype a few. */
export async function guessing<T>(request: Request, work: () => Promise<T>): Promise<T> {
  const store = theStore();
  const block = `b:${from(request)}`;
  if (await store.get(block)) throw new Refused("often");
  try {
    return await work();
  } catch (e) {
    if (e instanceof Refused && e.why === "nothing" && (await store.count(`r:guess_${from(request)}`, 600)) > 40)
      await store.put(block, 0, "1", Date.now() + 600_000);
    throw e;
  }
}

/** Reading costs the store nothing here: this counts inside one running copy of the server only. */
const seen = new Map<string, { n: number; until: number }>();
export function limitReading(request: Request) {
  const who = from(request);
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const s = seen.get(who);
  if (!s || s.until < now) seen.set(who, { n: 1, until: now + 60_000 });
  else if (++s.n > 240) throw new Refused("often");
}

/** The secret comes in a header, so it never stands in an address or in a log of addresses. */
export function secret(request: Request): string {
  const given = /^Bearer ([A-Za-z0-9_.-]{22,60})$/.exec(request.headers.get("authorization") ?? "");
  if (!given) throw new Refused("nothing");
  return given[1];
}

/** A small JSON object from a page of this site. */
export async function body(request: Request): Promise<Input> {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && new URL(origin).host !== host) throw new Refused("wrong");
  if (!request.headers.get("content-type")?.startsWith("application/json") || !request.body) throw new Refused("wrong");
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > LARGEST) throw new Refused("wrong");
    parts.push(part);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Input;
  } catch {
    // Not JSON: the same as any other request that cannot be read.
  }
  throw new Refused("wrong");
}

const HEADERS = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };

/** Runs the work of a route and turns whatever happens into an answer that gives nothing away. */
export async function answer(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json((await work()) ?? {}, { headers: HEADERS });
  } catch (e) {
    let why: Refusal = "busy";
    if (e instanceof Refused) why = e.why;
    else if (e instanceof Nowhere) why = "nowhere";
    if (!(e instanceof Refused)) console.error("[class]", e instanceof Error ? e.message : e);
    return Response.json({ why }, { status: STATUS[why], headers: HEADERS });
  }
}
