import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import type { InValue } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LeadView, MyView } from "../types";
import * as g from "./groups";
import { answer } from "./guard";
import { type Ask, Nowhere, openStore, setStore, Spent, sqlStore, type Store, theStore } from "./store";
import { memory } from "./trial";

const DAY = 86_400_000;
const key = (n: number) => String(n).padStart(22, "k");
const day = (from = 1) => new Date(Date.now() + from * DAY).toISOString().slice(0, 10);
const aClass = (n = 1) => g.make(g.wanted({ kind: "class", key: key(n), name: "Tuesday", lead: "Hạnh", day: day(), skills: ["compressions"] })) as Promise<{ view: LeadView; pass: string }>;
const comes = (code: string, n: number) => g.join(code, g.comer({ key: key(n), name: `P${n}` }));
let db: ReturnType<typeof memory>;
let store: Store;

beforeEach(() => {
  db = memory();
  store = db.store;
  setStore(store);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  setStore(null);
  db.close();
});

describe("one record", () => {
  it("is written only by the one who has read the newest version", async () => {
    const end = Date.now() + 60_000;
    expect(await store.get("g:none")).toBeNull();
    expect(await store.put("g:a", 0, "one", end)).toBe(true);
    expect(await store.put("g:a", 0, "again", end)).toBe(false);
    expect(await store.get("g:a")).toEqual({ version: 1, data: "one" });
    expect((await Promise.all([store.put("g:a", 1, "left", end), store.put("g:a", 1, "right", end)])).sort()).toEqual([false, true]);
    expect((await store.get("g:a"))!.version).toBe(2);
    // Whoever has read something that is gone meanwhile does not bring it back.
    await store.drop("g:a");
    expect(await store.put("g:a", 2, "ghost", end)).toBe(false);
    expect(await db.kept()).toEqual([]);
  });

  it("counts, and begins anew when the time is over", async () => {
    vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] });
    expect((await Promise.all([1, 2, 3, 4].map(() => store.count("r:x_y", 60)))).sort()).toEqual([1, 2, 3, 4]);
    vi.setSystemTime(Date.now() + 60_001);
    expect(await store.count("r:x_y", 60)).toBe(1);
  });

  it("cannot be read once it is over, and the cleaning deletes it and nothing else", async () => {
    vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] });
    await store.put("g:old", 0, "Tuấn", Date.now() + 1000);
    await store.put("g:new", 0, "Mai", Date.now() + DAY);
    vi.setSystemTime(Date.now() + 1001);
    expect(await store.get("g:old")).toBeNull();
    await store.clean();
    expect((await db.kept()).map((r) => r.key)).toEqual(["g:new"]);
    // The place is free again, also when nobody has cleaned.
    await store.put("g:more", 0, "a", Date.now() + 10);
    vi.setSystemTime(Date.now() + 11);
    expect(await store.put("g:more", 0, "b", Date.now() + DAY)).toBe(true);
    expect(await store.get("g:more")).toEqual({ version: 1, data: "b" });
  });
});

/** The answers of a database at Turso, given by the same engine: what the published site sends goes through here. */
async function turso(token: string, broken: { status?: number; error?: { message: string; code: string }; sleeps?: number } = {}) {
  const asked: string[] = [];
  const server = http.createServer(async (q, a) => {
    let text = "";
    for await (const part of q) text += part;
    const send = (status: number, body: unknown) => a.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    if (q.method !== "POST") return send(200, {});
    if (q.headers.authorization !== `Bearer ${token}`) return send(401, { error: "Unauthorized" });
    if (broken.sleeps && broken.sleeps-- > 0) return void q.socket.destroy();
    if (broken.status) return send(broken.status, { error: "no" });
    type Value = { type: string; value?: string };
    type Run = { sql?: string; sql_id?: number; args?: Value[] };
    const { requests } = JSON.parse(text) as { requests: { type: string; sql_id?: number; sql?: string; stmt?: Run; batch?: { steps: { stmt: Run }[] } }[] };
    // A statement that is sent often gets a number first, and then only the number comes.
    const texts = new Map<number, string>();
    const said = (x: Run) => ({ sql: x.sql ?? texts.get(x.sql_id!)!, args: x.args });
    const none = { cols: [], rows: [], affected_row_count: 0, last_insert_rowid: null };
    const run = async (all: ReturnType<typeof said>[]) =>
      (await db.ask(all.map((x) => ({ sql: x.sql, args: (x.args ?? []).map((v): InValue => (v.type === "null" ? null : v.type === "text" ? v.value! : Number(v.value))) })))).map(({ rows, changed }) => {
        const cols = Object.keys(rows[0] ?? {}).filter((k) => !/^\d+$|^length$/.test(k));
        const cell = (v: unknown) => (typeof v === "number" ? { type: "integer", value: String(v) } : { type: "text", value: String(v) });
        return { ...none, cols: cols.map((name) => ({ name, decltype: null })), rows: rows.map((row) => cols.map((c) => cell(row[c]))), affected_row_count: changed };
      });
    const results: unknown[] = [];
    for (const r of requests) {
      if (r.type === "store_sql") texts.set(r.sql_id!, r.sql!);
      if (r.type !== "execute" && r.type !== "batch") {
        results.push({ type: "ok", response: { type: r.type } });
        continue;
      }
      // Several statements come wrapped into BEGIN, COMMIT and ROLLBACK.
      const all = (r.type === "execute" ? [r.stmt!] : r.batch!.steps.map((x) => x.stmt)).map(said);
      const own = all.map((x) => !/^(BEGIN|COMMIT|ROLLBACK)/.test(x.sql));
      asked.push(all[own.indexOf(true)].sql.split(" ")[0]);
      if (broken.error) {
        results.push({ type: "error", error: broken.error });
        continue;
      }
      try {
        const done = await run(all.filter((_, i) => own[i]));
        const each = all.map((x, i) => (own[i] ? done.shift() : x.sql.startsWith("ROLLBACK") ? null : none));
        results.push({ type: "ok", response: r.type === "execute" ? { type: "execute", result: each[0] } : { type: "batch", result: { step_results: each, step_errors: all.map(() => null) } } });
      } catch (e) {
        const error = { message: (e as Error).message, code: "SQLITE_ERROR" };
        const each = all.map((x) => (x.sql.startsWith("BEGIN") ? none : null));
        results.push(r.type === "execute" ? { type: "error", error } : { type: "ok", response: { type: "batch", result: { step_results: each, step_errors: all.map((_, i) => (i === own.indexOf(true) ? error : null)) } } });
      }
    }
    send(200, { baton: null, base_url: null, results });
  });
  await new Promise<void>((go) => server.listen(0, "127.0.0.1", go));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, asked, close: () => server.close() };
}

describe.each(["in a file on a laptop", "over the network, as at Turso"])("a class %s", (where) => {
  let end: () => Promise<unknown>;
  beforeEach(async () => {
    if (where.startsWith("in")) {
      const folder = await mkdtemp(path.join(tmpdir(), "handfirst-store-"));
      setStore(openStore(`file:${path.join(folder, "classes.db").replaceAll("\\", "/")}`));
      // Windows keeps an open file, so the folder goes when the system cleans up.
      end = () => rm(folder, { recursive: true, force: true }).catch(() => undefined);
    } else {
      const far = await turso("the-token");
      setStore(openStore(far.url, "the-token"));
      end = async () => far.close();
    }
  });
  afterEach(() => end());

  it("loses nobody when thirty come and show at once, and lets no more in than fit", async () => {
    const { view, pass } = await aClass();
    const all = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => comes(view.code, 100 + i)));
    const inside = all.flatMap((x) => (x.status === "fulfilled" ? [x.value.pass] : []));
    expect(inside).toHaveLength(25);
    await Promise.all(inside.map((p, i) => g.myChange(p, { show: [{ p: "compressions", at: Date.now() - 1000 - i, way: "camera", v: { rate: 100 } }] })));
    const { people } = (await g.lead(pass)) as LeadView;
    expect(people.map((p) => p.shown.length)).toEqual(Array(25).fill(1));
  }, 30_000);

  it("makes one class of the same request sent three times, and lets the same learner in once", async () => {
    const three = await Promise.all([aClass(), aClass(), aClass()]);
    expect(new Set(three.map((x) => x.view.code)).size).toBe(1);
    const [a, b] = await Promise.all([comes(three[0].view.code, 7), comes(three[0].view.code, 7)]);
    expect([a.view.me.id, b.view.people]).toEqual([b.view.me.id, 1]);
  });

  it("keeps every round that a family writes down at the same moment", async () => {
    const home = (await g.make(g.wanted({ kind: "family", key: key(1), name: "Home", me: "Lan" }))) as { view: MyView; pass: string };
    const minh = await comes(home.view.invitation!, 2);
    const round = (n: number) => ({ round: { at: Date.now() - n * 1000, who: [home.view.me.id], lasted: 120, still: n, changes: [2] } });
    await Promise.all(Array.from({ length: 12 }, (_, i) => g.myChange(i % 2 ? home.pass : minh.pass, round(i + 1))));
    expect((await g.me(home.pass)).rounds.map((r) => r.still).sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  }, 30_000);
});

describe("a database that does not answer as it should", () => {
  it("is asked once more by itself, but never for a write", async () => {
    const broken = { sleeps: 0 };
    const far = await turso("t", broken);
    setStore((store = openStore(far.url, "t")));
    const { pass } = await aClass();
    broken.sleeps = 1;
    expect(await g.lead(pass)).toMatchObject({ name: "Tuesday" });
    broken.sleeps = 2;
    await expect(g.lead(pass)).rejects.toThrow();
    broken.sleeps = 1;
    await expect(store.put("g:x", 0, "a", Date.now() + DAY)).rejects.toThrow();
    expect((await db.kept("g:x"))).toEqual([]);
    far.close();
  });

  it("keeps the new link when it was written and only the answer got lost", async () => {
    let lose = false;
    const losing: Ask = async (statements) => {
      const out = await db.ask(statements);
      if (!lose || !statements[0].sql.startsWith("UPDATE")) return out;
      lose = false;
      throw new Error("fetch failed");
    };
    setStore(sqlStore(losing));
    const { pass, view } = await aClass();
    lose = true;
    await expect(g.leadChange(pass, { renew: true })).rejects.toThrow("fetch failed");
    // The page sends it once more by itself, and what it shows then has to work.
    const now = (await g.lead(pass)) as LeadView;
    expect(now.code).not.toBe(view.code);
    for (const way of [now.code, now.invitation]) expect((await g.look(way)).name).toBe("Tuesday");
  });

  it("waits its turn when somebody else is writing in the same moment", async () => {
    let busy = 3;
    const crowded = sqlStore((all) => (busy-- > 0 ? Promise.reject(Object.assign(new Error("database is locked"), { code: "SQLITE_BUSY" })) : db.ask(all)));
    expect(await crowded.put("g:a", 0, "x", Date.now() + DAY)).toBe(true);
  });

  it("makes its table by itself, also when many come to an empty database at once", async () => {
    expect(await Promise.all(Array.from({ length: 6 }, (_, i) => sqlStore(db.ask).put(`g:n${i}`, 0, "x", Date.now() + DAY)))).toEqual(Array(6).fill(true));
    expect(await db.kept()).toHaveLength(6);
  });

  it("says that the month is used up, and tells a visitor nothing else", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const far = await turso("t", { error: { message: "Operation was blocked: SQL read operations are forbidden (reads are blocked, do you need to upgrade your plan?)", code: "BLOCKED" } });
    await expect(openStore(far.url, "t").get("g:x")).rejects.toBeInstanceOf(Spent);
    setStore(openStore(far.url, "t"));
    far.asked.length = 0;
    const said = await answer(() => aClass());
    expect([said.status, await said.json(), far.asked.length]).toEqual([503, { why: "spent" }, 1]);
    // A token that opens nothing: the visitor hears that it did not go through, and the log says why.
    setStore(openStore(far.url, "another-token"));
    const refused = await answer(() => aClass());
    expect([refused.status, await refused.text()]).toEqual([503, '{"why":"busy"}']);
    expect(String(vi.mocked(console.error).mock.calls.at(-1))).toContain("401");
    expect(String(vi.mocked(console.error).mock.calls)).not.toContain("another-token");
    far.close();
  });
});

describe("which place it is", () => {
  const NAMES = ["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN", "HANDFIRST_DATA", "VERCEL"];
  beforeEach(() => {
    setStore(null);
    for (const name of NAMES) vi.stubEnv(name, undefined);
  });

  it("is Turso as soon as Vercel has set its two variables, also with the name of a connection in front", async () => {
    const far = await turso("t");
    for (const front of ["", "CLASSES_"]) {
      setStore(null);
      vi.unstubAllEnvs();
      vi.stubEnv("VERCEL", "1");
      vi.stubEnv(`${front}TURSO_DATABASE_URL`, far.url);
      vi.stubEnv(`${front}TURSO_AUTH_TOKEN`, "t");
      expect(await theStore().put(`g:front${front.length}`, 0, "x", Date.now() + DAY)).toBe(true);
    }
    expect(await db.kept()).toHaveLength(2);
    far.close();
  });

  it("is a file on a laptop, and says on Vercel when nothing is connected", async () => {
    const folder = await mkdtemp(path.join(tmpdir(), "handfirst-place-"));
    vi.stubEnv("HANDFIRST_DATA", path.join(folder, "new"));
    expect(await theStore().put("g:here", 0, "x", Date.now() + DAY)).toBe(true);
    expect(await readdir(path.join(folder, "new"))).toContain("classes.db");
    setStore(null);
    vi.stubEnv("VERCEL", "1");
    expect(() => theStore()).toThrow(Nowhere);
  });

  it("opens again with the next question when it could not be opened before", async () => {
    const folder = path.join(await mkdtemp(path.join(tmpdir(), "handfirst-later-")), "later");
    const late = openStore(`file:${path.join(folder, "classes.db").replaceAll("\\", "/")}`);
    await expect(late.get("g:x")).rejects.toThrow();
    await mkdir(folder);
    expect(await late.put("g:x", 0, "a", Date.now() + DAY)).toBe(true);
  });

  it("does not repeat an address that nobody can read", async () => {
    await expect(openStore("nonsense-with-s3cret", "t").get("g:x")).rejects.toThrow(/^TURSO_DATABASE_URL is not the address of a database$/);
  });
});
