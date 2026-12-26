import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LeadView } from "../types";
import { fileStore } from "./file";
import { address, body, forgetCounts, guessing, limitJoining, limitKey, limitMaking, rightCode, secret } from "./guard";
import * as g from "./groups";
import { Refused } from "./refused";
import { setStore, type Store } from "./store";
import { join, lead, leadChange, look, make } from "./trial";

let folder = "";
const ask = (headers: Record<string, string> = {}, init: RequestInit = {}) => new Request("http://localhost:3500/api/class/X", { headers, ...init });
const why = async (work: () => unknown) => {
  try {
    await work();
  } catch (e) {
    if (e instanceof Refused) return e.why;
    throw e;
  }
  return "taken";
};
const day = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const aClass = () => make({ kind: "class", key: "k".repeat(22), name: "Tuesday", lead: "Hạnh", day, skills: ["compressions"] }) as Promise<LeadView>;
const LETTERS = "BCDFGHJKMN";
const wrong = (n: number) => String(n).padStart(8, "0").replace(/\d/g, (d) => LETTERS[Number(d)]);

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "handfirst-guard-"));
  setStore(fileStore(folder));
  (globalThis as unknown as { handfirstFiles: { counts: Map<string, unknown> } }).handfirstFiles.counts.clear();
  forgetCounts();
});
afterEach(async () => {
  vi.unstubAllEnvs();
  setStore(null);
  await rm(folder, { recursive: true, force: true });
});

describe("whose request it is", () => {
  it("believes the headers with an address only on Vercel", async () => {
    vi.stubEnv("VERCEL", "");
    const invented = Array.from({ length: 70 }, (_, i) => ask({ "x-real-ip": `10.0.0.${i}`, "x-forwarded-for": `10.1.0.${i}` }));
    expect(invented.every((r) => address(r) === null)).toBe(true);
    // Invented addresses do not make the limit for new classes any larger.
    const told = [];
    for (const r of invented) told.push(await why(() => limitMaking(r)));
    expect(told.filter((w) => w === "taken")).toHaveLength(60);
    vi.stubEnv("VERCEL", "1");
    expect(new Set(invented.map(address)).size).toBe(70);
  });

  it("counts a /64 of IPv6 as one address", () => {
    vi.stubEnv("VERCEL", "1");
    const of = (ip: string) => address(ask({ "x-real-ip": ip }));
    expect(of("2001:db8:1:2::1")).toBe(of("2001:0db8:0001:0002:ffff:eeee:dddd:1234"));
    expect(of("2001:db8:1:2::1")).not.toBe(of("2001:db8:1:3::1"));
    expect(of("2001:db8::1")).toBe(of("2001:db8:0:0:9::"));
    expect(of("::ffff:203.0.113.9")).toBe(of("203.0.113.9"));
  });

  it("limits each key by itself", async () => {
    for (let i = 0; i < 120; i++) limitKey("one", "write");
    expect(await why(() => limitKey("one", "write"))).toBe("often");
    expect(await why(() => limitKey("two", "write"))).toBe("taken");
    // Whatever was written before: the class can still be ended.
    expect(await why(() => limitKey("one", "end"))).toBe("taken");
  });

  it("takes the secret only from its header and a body only from this site", async () => {
    expect(await why(() => secret(ask()))).toBe("nothing");
    expect(await why(() => secret(ask({ authorization: "Bearer <script>" })))).toBe("nothing");
    const json = { "content-type": "application/json", host: "localhost:3500" };
    const post = (text: string, headers = {}) => ask({ ...json, ...headers }, { method: "POST", body: text });
    expect(await body(post('{"a":1}'))).toEqual({ a: 1 });
    expect(await why(() => body(post('{"a":1}', { origin: "https://elsewhere.example" })))).toBe("wrong");
    expect(await why(() => body(post("[1]")))).toBe("wrong");
    expect(await why(() => body(post(`{"a":"${"x".repeat(13_000)}"}`)))).toBe("wrong");
  });
});

describe("guessing", () => {
  const guess = (request: Request, code: string) => why(() => guessing(request, code, () => look(code)));

  it("stops one address after forty wrong codes, also when the next one would be right", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("HANDFIRST_STORE", "file");
    const { code, invitation } = await aClass();
    const he = ask({ "x-real-ip": "203.0.113.5" });
    const told = [];
    for (let i = 0; i < 45; i++) told.push(await guess(he, wrong(i)));
    expect(told.indexOf("often")).toBe(40);
    expect(await guess(he, code)).toBe("often");
    // Even there the link of a class goes on working.
    expect(await guess(he, invitation)).toBe("taken");
  });

  it("lets the rest of a room in when one phone there has tried too many wrong codes", async () => {
    vi.stubEnv("VERCEL", "1");
    const { code } = await aClass();
    const room = ask({ "x-real-ip": "203.0.113.6" });
    const elsewhere = ask({ "x-real-ip": "203.0.113.7" });
    // The trainer sits there with the page of the class open.
    await rightCode(room, code);
    for (const from of [room, elsewhere]) for (let i = 0; i < 45; i++) await guess(from, wrong(i));
    expect(await guess(room, code)).toBe("taken");
    // Another copy of the server knows it too.
    forgetCounts();
    expect(await guess(room, wrong(77))).toBe("often");
    expect(await guess(room, code)).toBe("taken");
    expect(await guess(elsewhere, code)).toBe("often");
  });

  it("does not let a flood of wrong codes from many addresses stop a class with the right one", async () => {
    vi.stubEnv("VERCEL", "1");
    const { code, invitation } = await aClass();
    const by = (n: number) => ask({ "x-real-ip": `198.51.100.${n}` });
    const told: string[] = [];
    let n = 0;
    for (let who = 0; who < 40; who++) for (let i = 0; i < 12; i++) told.push(await guess(by(who), wrong(n++)));
    // The first ones could try 12 each. After 300 together an address is stopped at its tenth.
    expect(told.slice(0, 300).every((w) => w === "nothing")).toBe(true);
    expect(told.slice(-12)).toEqual([...Array(10).fill("nothing"), "often", "often"]);
    for (let who = 100; who < 125; who++) expect(await guess(by(who), code)).toBe("taken");
    // Somebody of the class mistypes twice and gets in with the third try.
    expect([await guess(by(150), wrong(1)), await guess(by(150), wrong(2)), await guess(by(150), code)]).toEqual(["nothing", "nothing", "taken"]);
    expect(await guess(by(0), invitation)).toBe("taken");
  }, 30_000);

  it("refuses nobody where no address can be believed, and never slows down a link", async () => {
    vi.stubEnv("VERCEL", "");
    const { code, invitation } = await aClass();
    for (let i = 0; i < 41; i++) await guess(ask(), wrong(i));
    // Whether somebody is made to wait is asked for directly: the time itself says little on a busy computer.
    const waits = vi.spyOn(globalThis, "setTimeout");
    const made = async (code: string) => {
      waits.mockClear();
      return [await guess(ask(), code), waits.mock.calls.filter(([, ms]) => ms === 1000).length];
    };
    expect(await made(code)).toEqual(["taken", 1]);
    expect(await made(invitation)).toEqual(["taken", 0]);
    waits.mockRestore();
    for (let i = 0; i < 25; i++) expect(await why(() => guessing(ask(), invitation, () => join(invitation, { key: String(i).padStart(22, "j"), name: `P${i}` })))).toBe("taken");
  }, 30_000);
});

describe("what a flood costs", () => {
  /** Counts what is asked of the store. */
  function counting(store: Store) {
    const asked = { n: 0 };
    const one = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A) => (asked.n++, f(...a));
    return { asked, store: { get: one(store.get), put: one(store.put), drop: one(store.drop), count: one(store.count) } satisfies Store };
  }

  it("asks the store nothing for invented passes and links, and little for wrong codes", async () => {
    vi.stubEnv("VERCEL", "1");
    const { asked, store } = counting(fileStore(folder));
    setStore(store);
    const { view } = await g.make(g.wanted({ kind: "class", key: "k".repeat(22), name: "Tuesday", lead: "Hạnh", day, skills: ["compressions"] }));
    const he = ask({ "x-real-ip": "203.0.113.77" });
    const cost = async (work: (i: number) => Promise<unknown>, n = 300) => {
      const before = asked.n;
      for (let i = 0; i < n; i++) expect(["nothing", "wrong", "often"]).toContain(await why(() => work(i)));
      return asked.n - before;
    };
    const k = (i: number) => String(i).padStart(22, "x");
    expect(await cost((i) => g.me(`${k(i)}.${k(i)}.12345678`))).toBe(0);
    expect(await cost((i) => g.lead(`${k(i)}.${k(i)}.12345678`))).toBe(0);
    expect(await cost((i) => g.leadEnd(`${k(i)}.${k(i)}.12345678`))).toBe(0);
    expect(await cost((i) => g.enter({ with: k(i), key: k(i) }))).toBe(0);
    expect(await cost((i) => guessing(he, k(i), () => g.look(k(i))))).toBe(0);
    expect(await cost(async () => g.make(g.wanted({})))).toBe(0);
    expect(await cost((i) => guessing(he, wrong(i), () => g.look(wrong(i))), 1000)).toBeLessThan(140);
    expect(view.name).toBe("Tuesday");
  }, 30_000);

  it("counts only a request that would make a class", async () => {
    vi.stubEnv("VERCEL", "1");
    const he = ask({ "x-real-ip": "203.0.113.78" });
    const send = async (input: g.Input) => {
      const what = g.wanted(input);
      await limitMaking(he);
      return what;
    };
    for (let i = 0; i < 30; i++) expect(await why(() => send({}))).toBe("wrong");
    expect(await why(() => send({ kind: "class", key: "m".repeat(22), name: "A", lead: "B", day, skills: ["compressions"] }))).toBe("taken");
  });

  it("stops somebody who fills a class, and the trainer takes all of them out in one step", async () => {
    vi.stubEnv("VERCEL", "1");
    const { code, invitation } = await aClass();
    const he = ask({ "x-real-ip": "203.0.113.79" });
    let came = 0;
    for (let i = 0; i < 25; i++)
      if ((await why(async () => (limitJoining(he, code), join(code, { key: String(i).padStart(22, "j"), name: `Nobody ${i}` })))) === "taken") came++;
    expect(came).toBe(8);
    // Somebody in another place is not held up by that.
    expect(await why(() => limitJoining(ask({ "x-real-ip": "203.0.113.80" }), code))).toBe("taken");
    const { people } = await lead("k".repeat(22));
    const left = await leadChange("k".repeat(22), { remove: people.map((p) => p.id), renew: true });
    expect(left.people).toEqual([]);
    expect(await why(() => look(code))).toBe("nothing");
    expect(await why(() => look(invitation))).toBe("nothing");
  });
});
