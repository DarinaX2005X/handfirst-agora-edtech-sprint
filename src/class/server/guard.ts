import { createHash } from "node:crypto";
import { isIPv6 } from "node:net";
import type { Refusal } from "../types";
import { CODE, type Input } from "./groups";
import { Refused } from "./refused";
import { Nowhere, Spent, theStore } from "./store";

const STATUS: Record<Refusal, number> = { nothing: 404, full: 409, wrong: 400, often: 429, busy: 503, nowhere: 503, keyless: 404, homeless: 404, late: 404, spent: 503, offline: 503 };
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

/**
 * Counts inside this running copy of the server. It costs the store nothing, so every limit asks here first:
 * a flood is stopped before it can use up what the classes need. Many copies may run at the same time, and
 * what has to hold for all of them together is counted in the store as well.
 */
const counts = new Map<string, { n: number; until: number }>();
function counted(what: string, seconds: number): number {
  const now = Date.now();
  if (counts.size > 20_000) for (const [k, c] of counts) if (c.until < now || counts.size > 20_000) counts.delete(k);
  const c = counts.get(what);
  if (c && c.until > now) return ++c.n;
  counts.delete(what);
  counts.set(what, { n: 1, until: now + seconds * 1000 });
  return 1;
}
/** Until when something holds, as far as this copy knows. */
const holds = new Map<string, number>();
const hold = (what: string, ms: number) => {
  if (holds.size > 20_000) for (const [k, until] of holds) if (until < Date.now() || holds.size > 20_000) holds.delete(k);
  holds.set(what, Date.now() + ms);
};
const held = (what: string) => (holds.get(what) ?? 0) > Date.now();
/** For tests: as if another copy of the server had started. */
export const forgetCounts = () => (counts.clear(), holds.clear());

/** A new class takes room in the store. Only a request that would really make one is counted. */
export async function limitMaking(request: Request) {
  const who = address(request);
  const [name, most] = [`make_${who ?? "all"}`, who ? 12 : 60];
  if (counted(name, 3600) > most || (await theStore().count(`r:${name}`, 3600)) > most) throw new Refused("often");
}

/**
 * What is done with one pass. Passes are sealed, so nobody can use up what belongs to somebody else, and no
 * address is counted: a whole classroom may sit behind one. Deleting and leaving have a share of their own,
 * so that whatever was written before, the class can always be ended.
 */
export function limitKey(pass: string, what: "read" | "write" | "end" | "device" | "enter") {
  const [most, seconds] = { read: [60, 60], write: [120, 600], end: [30, 600], device: [12, 600], enter: [30, 600] }[what];
  if (counted(`${what}_${mark(pass)}`, seconds) > most) throw new Refused("often");
}

/** Looking at the door of one class from one address. */
export function limitLooking(request: Request, code: string) {
  const who = address(request);
  if (who && counted(`look_${who}_${mark(code)}`, 60) > 120) throw new Refused("often");
}

/**
 * Coming into one class from one address. A room full of people needs its time to type their names; somebody
 * who fills a class with invented ones is stopped after a few, and the trainer can take all of them out at once.
 */
export function limitJoining(request: Request, code: string) {
  const who = address(request);
  if (!who) return;
  const at = `${who}_${mark(code)}`;
  if (counted(`join_${at}`, 20) > 8 || counted(`joins_${at}`, 600) > 40) throw new Refused("often");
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
/** So long a code that was right stays open for its own address. */
const RIGHT = 6 * 3_600_000;

/**
 * This code is right for this address: somebody there has opened the class, or teaches it. When another phone
 * in the same room has tried too many wrong ones, the room still comes in. It tells nobody anything new,
 * because only somebody who had the right code has ever opened it.
 */
export async function rightCode(request: Request, code: string) {
  const who = address(request);
  const name = `${who}_${mark(code)}`;
  if (!who || !CODE.test(code) || held(`right_${name}`)) return;
  hold(`right_${name}`, RIGHT / 2);
  const key = `o:${name}`;
  const line = await theStore().get(key);
  await theStore().put(key, line?.version ?? 0, "1", Date.now() + RIGHT);
}
async function isRight(who: string, code: string): Promise<boolean> {
  const name = `${who}_${mark(code)}`;
  if (held(`right_${name}`)) return true;
  // Asking the store is limited too, or this would be the hole through which a flood comes in.
  if (counted(`ask_${who}`, WRONG.seconds) > 15 || !(await theStore().get(`o:${name}`))) return false;
  hold(`right_${name}`, RIGHT / 2);
  return true;
}

/**
 * Slows down whoever tries one code after another. Only an address that has itself sent wrong codes is ever
 * refused, and never for a code that has been right there. A link is sealed, so it is not counted at all.
 */
export async function guessing<T>(request: Request, code: string, work: () => Promise<T>): Promise<T> {
  if (!CODE.test(code)) return work();
  const store = theStore();
  const who = address(request);
  const name = `wrong_${who ?? "all"}`;
  const stopped = async () => {
    if (held(name)) return true;
    // What another copy of the server has found out is asked for once a minute.
    if (held(`free_${name}`)) return false;
    const line = await store.get(`b:${name}`);
    if (line) hold(name, Math.max(1000, Number(line.data) - Date.now()));
    else hold(`free_${name}`, 60_000);
    return !!line;
  };
  if (await stopped()) {
    if (!who) await new Promise((go) => setTimeout(go, SLOW));
    else if (!(await isRight(who, code))) throw new Refused("often");
  }
  try {
    const out = await work();
    await rightCode(request, code);
    return out;
  } catch (e) {
    if (e instanceof Refused && e.why === "nothing") {
      const here = counted(name, WRONG.seconds);
      const own = Math.max(here, await store.count(`r:${name}`, WRONG.seconds));
      const flood = !!who && (await store.count("r:wrong_together", WRONG.seconds)) > WRONG.flood;
      if (own >= (flood ? WRONG.strict : WRONG.usual) && !held(name)) {
        const until = Date.now() + WRONG.seconds * 1000;
        hold(name, WRONG.seconds * 1000);
        await store.put(`b:${name}`, 0, String(until), until);
      }
    }
    throw e;
  }
}

/** The secret comes in a header, so it never stands in an address or in a log of addresses. */
export function secret(request: Request): string {
  const given = /^Bearer ([A-Za-z0-9_.-]{54})$/.exec(request.headers.get("authorization") ?? "");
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
    else if (e instanceof Spent) why = "spent";
    if (!(e instanceof Refused)) console.error("[class]", e instanceof Error ? e.message : e);
    return Response.json({ why }, { status: STATUS[why], headers: HEADERS });
  }
}
