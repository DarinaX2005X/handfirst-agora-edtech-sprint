import type { Store } from "./store";

/** Compares the version and writes in one step; the database deletes the record by itself in the end. */
const PUT = `
if (redis.call('HGET', KEYS[1], 'n') or '0') ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'n', ARGV[2], 'd', ARGV[3])
redis.call('PEXPIREAT', KEYS[1], ARGV[4])
return 1`;

/** Without its own end a count would last for ever, so both happen together. */
const COUNT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return n`;

/** Upstash Redis over plain HTTPS, as the Vercel Marketplace offers it. No library is needed for five commands. */
export function redisStore(url: string, token: string, ask: typeof fetch = fetch): Store {
  const send = async (...command: (string | number)[]): Promise<unknown> => {
    const answer = await ask(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    const { result, error } = (await answer.json()) as { result?: unknown; error?: string };
    // The message may name the command, so it goes into the log and never to the visitor.
    if (!answer.ok || error) throw new Error(`The store answered ${answer.status}: ${error ?? "no reason"}`);
    return result;
  };
  return {
    async get(key) {
      const [n, d] = (await send("HMGET", key, "n", "d")) as [string | null, string | null];
      return n === null || d === null ? null : { version: Number(n), data: d };
    },
    async put(key, was, data, until) {
      return Number(await send("EVAL", PUT, 1, key, String(was), String(was + 1), data, Math.round(until))) === 1;
    },
    async drop(key) {
      await send("DEL", key);
    },
    async count(key, seconds) {
      return Number(await send("EVAL", COUNT, 1, key, seconds));
    },
  };
}
