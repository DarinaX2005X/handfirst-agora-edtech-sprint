import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LeadView } from "../types";
import { fileStore } from "./file";
import { look, make } from "./groups";
import { body, from, guessing, limit, secret } from "./guard";
import { Refused } from "./refused";
import { setStore } from "./store";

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
});
afterEach(async () => {
  vi.unstubAllEnvs();
  setStore(null);
  await rm(folder, { recursive: true, force: true });
});

describe("whose request it is", () => {
  it("believes the headers with an address only on Vercel", async () => {
    vi.stubEnv("VERCEL", "");
    const invented = Array.from({ length: 20 }, (_, i) => ask({ "x-real-ip": `10.0.0.${i}`, "x-forwarded-for": `10.1.0.${i}` }));
    expect(new Set(invented.map(from)).size).toBe(1);
    // Twenty invented addresses do not make the limit any larger.
    const told = [];
    for (const r of invented) told.push(await why(() => limit(r, "make", 12, 600)));
    expect(told.filter((w) => w === "taken")).toHaveLength(12);
    vi.stubEnv("VERCEL", "1");
    expect(new Set(invented.map(from)).size).toBe(20);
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
  it("stops one address after forty wrong codes, also when the next one would be right", async () => {
    const { code } = await aClass();
    const told = [];
    for (let i = 0; i < 45; i++) told.push(await why(() => guessing(ask(), wrong(i), () => look(wrong(i)))));
    expect(told.indexOf("often")).toBe(40);
    expect(await why(() => guessing(ask(), code, () => look(code)))).toBe("often");
  });

  it("stops many addresses together, and the link goes on working", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("HANDFIRST_STORE", "file");
    const { code, invitation } = await aClass();
    const by = (n: number) => ask({ "x-real-ip": `203.0.113.${n}` });
    let tried = 0;
    // Each address stays below its own limit.
    for (let n = 0; n < 12; n++) for (let i = 0; i < 30; i++) if ((await why(() => guessing(by(n), wrong(tried), () => look(wrong(tried))))) === "nothing") tried++;
    expect(tried).toBe(300);
    expect(await why(() => guessing(by(200), code, () => look(code)))).toBe("often");
    expect(await why(() => guessing(by(200), invitation, () => look(invitation)))).toBe("taken");
  });
});
