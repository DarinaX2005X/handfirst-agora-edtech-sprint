import { createHash } from "node:crypto";
import { isIPv6 } from "node:net";
import type { Refusal } from "../types";
import { CODE, type Input } from "./groups";
import { Refused } from "./refused";
import { Nowhere, theStore } from "./store";

const STATUS: Record<Refusal, number> = { nothing: 404, full: 409, wrong: 400, often: 429, busy: 503, nowhere: 503, keyless: 404, homeless: 404, offline: 503 };
/** The longest request that has a meaning here. */
const LARGEST = 12_000;

const mark = (what: string) => createHash("sha256").update(what).digest("base64url").slice(0, 16);

/** One household usually owns a whole /64 of IPv6 addresses, so these count as one. */
function network(ip: string): string {
  if (!isIPv6(ip)) return ip;
  const four = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (four) return four[1];
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const all = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return all.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(":");
}

/**
 * Whose address this is, as a fingerprint that is kept for minutes. Only Vercel overwrites these headers;
 * anywhere else a visitor can write anything into them, so there nobody has an address.
 */
export function address(request: Request): string | null {
  if (!process.env.VERCEL) return null;
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  return ip ? mark(`from:${network(ip)}`) : null;
}

const tooMany = async (what: string, who: string, most: number, seconds: number) => (await theStore().count(`r:${what}_${who}`, seconds)) > most;

/** A new class takes room in the store. Without an address everybody shares a larger number. */
export async function limitMaking(request: Request) {
  const who = address(request);
  if (await tooMany("make", who ?? "all", who ? 12 : 60, 3600)) throw new Refused("often");
}

/** What comes from one address. A whole classroom may sit behind it. */
export async function limitAddress(request: Request, what: string, most: number, seconds: number) {
  const who = address(request);
  if (who && (await tooMany(what, who, most, seconds))) throw new Refused("often");
}

/** What is done with one key. Nobody can use up what belongs to somebody else. */
export async function limitKey(key: string, what: string, most: number, seconds: number) {
  if (await tooMany(what, mark(`key:${key}`), most, seconds)) throw new Refused("often");
}

/** Reading costs the store nothing extra: this counts inside one running copy of the server only. */
const seen = new Map<string, { n: number; until: number }>();
export function limitReading(request: Request) {
  const who = address(request);
  if (!who) return;
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const s = seen.get(who);
  if (!s || s.until < now) seen.set(who, { n: 1, until: now + 60_000 });
  else if (++s.n > 240) throw new Refused("often");
}

/**
 * How many wrong codes one address may try in ten minutes, and how many while very many come in from
 * everywhere together.
 *
 * Eight signs out of 26 make 208,827,064,576 codes. One address may try 40 in ten minutes, 5,760 a day.
 * With a thousand classes open at the same time it would find one of them after about a hundred years. A
 * thousand addresses together would need more than a month, and with the stricter number five months. What
 * they find is the name of a class and its trainer; the names of learners are never behind a code.
 */
const WRONG = { usual: 40, strict: 10, flood: 300, seconds: 600 };
/** Without addresses nobody is refused. The answers only come later when there have been many wrong codes. */
const SLOW = 1000;

/**
 * Slows down whoever tries one code after another. Only an address that has itself sent wrong codes is ever
 * refused, so a stranger cannot close the door for a class. A link is too long to be guessed and is not
 * counted at all.
 */
export async function guessing<T>(request: Request, code: string, work: () => Promise<T>): Promise<T> {
  if (!CODE.test(code)) return work();
  const store = theStore();
  const who = address(request);
  const block = `b:wrong_${who ?? "all"}`;
  if (await store.get(block)) {
    if (who) throw new Refused("often");
    await new Promise((go) => setTimeout(go, SLOW));
  }
  try {
    return await work();
  } catch (e) {
    if (e instanceof Refused && e.why === "nothing") {
      const own = await store.count(`r:wrong_${who ?? "all"}`, WRONG.seconds);
      const flood = !!who && (await store.count("r:wrong_together", WRONG.seconds)) > WRONG.flood;
      if (own >= (flood ? WRONG.strict : WRONG.usual)) await store.put(block, 0, "1", Date.now() + WRONG.seconds * 1000);
    }
    throw e;
  }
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
  if (origin && !ownPage(origin, request)) throw new Refused("wrong");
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

const ownPage = (origin: string, request: Request) => {
  const host = (process.env.VERCEL && request.headers.get("x-forwarded-host")) || request.headers.get("host");
  return URL.canParse(origin) && new URL(origin).host === host;
};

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
