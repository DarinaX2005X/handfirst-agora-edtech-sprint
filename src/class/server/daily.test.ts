import { existsSync, readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { daily } from "./daily";
import { setStore, type Store } from "./store";

const SECRET = "a-secret-of-Vercel-0123456789";
const ask = (authorization?: string) => daily(new Request("http://x/api/class/daily", { headers: authorization ? { authorization } : {} }));
/** Counts what is asked of the store. Everything but reading would be a mistake. */
function counting(get: Store["get"] = async () => null) {
  const asked: string[] = [];
  const never = async (): Promise<never> => {
    throw new Error("only reading is allowed");
  };
  setStore({ get: (key) => (asked.push(key), get(key)), put: never, drop: never, count: never });
  return asked;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  setStore(null);
});

it("refuses everybody who does not bring the secret, and asks the store nothing", async () => {
  const asked = counting();
  vi.stubEnv("CRON_SECRET", SECRET);
  for (const wrong of [undefined, SECRET, `Bearer ${SECRET}x`, "Bearer ", `bearer ${SECRET}`, `Bearer ${SECRET.slice(0, -1)}é`]) {
    const answer = await ask(wrong);
    expect([answer.status, await answer.text()]).toEqual([401, ""]);
  }
  // No secret, or one that is too short, opens the door to nobody.
  for (const none of [undefined, "", "short"]) {
    vi.stubEnv("CRON_SECRET", none);
    for (const given of ["Bearer ", "Bearer undefined", "Bearer short"]) expect((await ask(given)).status).toBe(401);
  }
  expect(asked).toEqual([]);
});

it("asks the store one thing and tells nothing", async () => {
  vi.stubEnv("CRON_SECRET", SECRET);
  const asked = counting(async () => ({ version: 1, data: "the seal" }));
  const answer = await ask(`Bearer ${SECRET}`);
  expect([answer.status, await answer.text()]).toEqual([204, ""]);
  expect(asked).toEqual(["s:seal"]);
});

it("does nothing where no store is set up", async () => {
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.stubEnv("VERCEL", "1");
  for (const name of ["HANDFIRST_STORE", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) vi.stubEnv(name, undefined);
  const network = vi.spyOn(globalThis, "fetch");
  const answer = await ask(`Bearer ${SECRET}`);
  expect([answer.status, await answer.text()]).toEqual([204, ""]);
  expect(network).not.toHaveBeenCalled();
});

it("shows in the log of the runs when the store does not answer", async () => {
  vi.stubEnv("CRON_SECRET", SECRET);
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  counting(async () => {
    throw new Error("The store answered 401: Unauthorized");
  });
  const answer = await ask(`Bearer ${SECRET}`);
  expect([answer.status, await answer.text()]).toEqual([503, ""]);
  expect(log.mock.calls.join()).not.toContain(SECRET);
});

it("is asked for once a day, at an address that exists", () => {
  const { crons } = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };
  expect(crons).toHaveLength(1);
  expect(existsSync(`src/app${crons[0].path}/route.ts`)).toBe(true);
  // The free plan of Vercel refuses to publish anything that would run more often.
  expect(crons[0].schedule).toMatch(/^\d+ \d+ \* \* \*$/);
});
