import { fileStore } from "./file";
import { redisStore } from "./redis";

/**
 * All that the server part needs from a place to keep things. A record is a text with a version. It is
 * written only when nobody else has written since it was read, and it disappears by itself after `until`.
 */
export interface Store {
  get(key: string): Promise<{ version: number; data: string } | null>;
  /** `was` is the version that was read, 0 when there was nothing. False: somebody was faster. */
  put(key: string, was: number, data: string, until: number): Promise<boolean>;
  drop(key: string): Promise<void>;
  /** Adds one and tells how many there have been since the count began. It begins anew after `seconds`. */
  count(key: string, seconds: number): Promise<number>;
}

/** Keys are made here and never taken from a request as they come. */
export const KEY = /^[a-z]:[A-Za-z0-9_-]{4,64}$/;

/** A copy of the site without a place that lasts. It says so instead of losing a class. */
export class Nowhere extends Error {}

let store: Store | null = null;

export function theStore(): Store {
  if (store) return store;
  const kind = process.env.HANDFIRST_STORE ?? (process.env.VERCEL ? "redis" : "file");
  if (kind === "redis") {
    // Vercel sets the first pair when the database is connected, Upstash itself names the second one.
    const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) throw new Nowhere("HANDFIRST_STORE is redis, but its address or its token is missing");
    store = redisStore(url, token);
  } else {
    // The disk of a function on Vercel is thrown away after each request.
    if (process.env.VERCEL) throw new Nowhere("A file on the disk does not last on Vercel");
    store = fileStore(process.env.HANDFIRST_DATA ?? ".data");
  }
  return store;
}

/** For tests. */
export function setStore(other: Store | null) {
  store = other;
}
