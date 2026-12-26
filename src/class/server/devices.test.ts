import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LeadView, MyView } from "../types";
import { fileStore } from "./file";
import * as g from "./groups";
import { Refused } from "./refused";
import { setStore } from "./store";

let folder = "";
const key = (n: number) => String(n).padStart(22, "k");
const day = (from = 1) => new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
const why = async (work: Promise<unknown>) => {
  try {
    await work;
  } catch (e) {
    if (e instanceof Refused) return e.why;
    throw e;
  }
  return "taken";
};
const files = async (first = "") => (await readdir(folder)).filter((f) => f !== "s-seal.json" && f.startsWith(first));
const until = async (code: string) => (JSON.parse(await readFile(path.join(folder, `c-${code}.json`), "utf8")) as { until: number }).until;
const aClass = async (more = {}) => (await g.make(g.wanted({ kind: "class", key: key(1), name: "Tuesday", lead: "Hạnh", day: day(), skills: ["compressions"], ...more }))) as { view: LeadView; pass: string };
const comes = (code: string, n: number, name = `P${n}`) => g.join(code, g.comer({ key: key(n), name }));
const run = (at: number, rate: number) => ({ p: "compressions", at, way: "camera", v: { rate, count: 60 } });

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "handfirst-devices-"));
  setStore(fileStore(folder));
});
afterEach(async () => {
  vi.useRealTimers();
  setStore(null);
  await rm(folder, { recursive: true, force: true });
});

describe("a link for one more device", () => {
  it("lets one device in, once, with a key of its own", async () => {
    const { view, pass } = await aClass();
    const tuan = await comes(view.code, 7, "Tuấn");
    for (const [own, me] of [[pass, null], [tuan.pass, "Tuấn"]] as const) {
      const { ticket } = await g.newTicket(own);
      // Looking does not use it up.
      for (let i = 0; i < 2; i++) expect(await g.ticketFor({ with: ticket })).toMatchObject({ name: "Tuesday", me });
      const [a, b] = await Promise.all([why(g.enter({ with: ticket, key: key(20) })), why(g.enter({ with: ticket, key: key(21) }))]);
      expect([a, b].sort()).toEqual(["nothing", "taken"]);
      const winner = key(a === "taken" ? 20 : 21);
      // The same device may ask again when the answer was lost on the way.
      const second = await g.enter({ with: ticket, key: winner });
      expect(second.pass).not.toBe(own);
      expect(second.view).toMatchObject({ devices: 2 });
      expect(await why(g.enter({ with: ticket, key: key(22) }))).toBe("nothing");
      expect(await why(g.ticketFor({ with: ticket }))).toBe("nothing");
      expect(await why(me ? g.me(second.pass) : g.lead(second.pass))).toBe("taken");
    }
  });

  it("opens nothing after ten minutes, or when the device that made it was put out", async () => {
    vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] });
    const { pass } = await aClass();
    const old = await g.newTicket(pass);
    vi.setSystemTime(Date.now() + 10 * 60_000 + 1);
    expect(await why(g.enter({ with: old.ticket, key: key(20) }))).toBe("nothing");
    const { ticket } = await g.newTicket(pass);
    vi.setSystemTime(Date.now() + 1000);
    await g.leadChange(pass, { alone: true });
    expect(await why(g.enter({ with: ticket, key: key(20) }))).toBe("nothing");
  });

  it("never gives a learner the trainer's side, or one learner the place of another", async () => {
    const { view, pass } = await aClass();
    const tuan = await comes(view.code, 7, "Tuấn");
    await comes(view.code, 8, "Mai");
    const { ticket } = await g.newTicket(tuan.pass);
    const second = (await g.enter({ with: ticket, key: key(20) })) as { view: MyView; pass: string };
    expect(second.view.me.name).toBe("Tuấn");
    expect(await why(g.lead(second.pass))).toBe("nothing");
    expect(await why(g.me(pass))).toBe("nothing");
    expect(await why(g.keepLink(second.pass))).toBe("nothing");
    // Taken out: every device of this person is out, also with a link made before.
    const late = await g.newTicket(tuan.pass);
    await g.leadChange(pass, { remove: second.view.me.id });
    for (const own of [tuan.pass, second.pass]) expect(await why(g.me(own))).toBe("nothing");
    expect(await why(g.enter({ with: late.ticket, key: key(21) }))).toBe("nothing");
  });
});

describe("the keys of a trainer", () => {
  it("opens nothing with a key that was forgotten, put out or replaced", async () => {
    const first = await aClass();
    const { link } = await g.keepLink(first.pass);
    expect(await why(g.lead(link))).toBe("nothing");
    const second = await g.enter({ with: link, key: key(20) });
    // The kept link goes on working, and a new one makes it useless.
    const third = await g.enter({ with: link, key: key(21) });
    const { link: fresh } = await g.keepLink(second.pass);
    expect(await why(g.enter({ with: link, key: key(22) }))).toBe("nothing");
    await g.forgetDevice(third.pass);
    expect(await why(g.lead(third.pass))).toBe("nothing");
    // The very first key opens nothing for ever only because the place follows from it.
    expect(await g.leadChange(second.pass, { alone: true })).toMatchObject({ devices: 1, link: null });
    expect(await why(g.lead(first.pass))).toBe("nothing");
    expect(await why(aClass())).toBe("nothing");
    expect(await why(g.enter({ with: fresh, key: key(23) }))).toBe("nothing");
    expect(await why(g.lead(second.pass))).toBe("taken");
  });

  it("keeps no key, no pass and no link in the store", async () => {
    const { view, pass } = await aClass();
    const { link } = await g.keepLink(pass);
    const tuan = await comes(view.code, 7);
    const { ticket } = await g.newTicket(tuan.pass);
    const all = (await Promise.all((await files()).map((f) => readFile(path.join(folder, f), "utf8")))).join() + (await files()).join();
    for (const secret of [key(1), key(7), pass, link.split(".")[1], ticket]) expect(all).not.toContain(secret);
  });
});

describe("a family", () => {
  it("puts a stranger out for good: the invitation changes in the same step, and only the maker may", async () => {
    const lan = (await g.make(g.wanted({ kind: "family", key: key(1), name: "Home", me: "Lan" }))) as { view: MyView; pass: string };
    const old = lan.view.invitation!;
    const minh = await comes(old, 2, "Minh");
    const stranger = await comes(old, 3, "Stranger");
    expect((await g.myChange(minh.pass, { remove: stranger.view.me.id })).others).toHaveLength(2);
    const after = await g.myChange(lan.pass, { remove: stranger.view.me.id });
    expect(after.others.map((p) => p.name)).toEqual(["Minh"]);
    expect(after.invitation).not.toBe(old);
    expect(await why(g.me(stranger.pass))).toBe("nothing");
    expect(await why(comes(old, 3, "Stranger"))).toBe("nothing");
    expect((await g.me(minh.pass)).invitation).toBe(after.invitation);
    expect(await files("c-")).toHaveLength(1);
  });
});

describe("what is written", () => {
  it("leaves nothing behind when a renewal is refused", async () => {
    const { pass, view } = await aClass();
    const before = await files();
    for (let i = 0; i < 5; i++) expect(await why(g.leadChange(pass, { renew: true, name: "" }))).toBe("wrong");
    expect(await why(g.leadChange(pass, { renew: true, name: "New", remove: ["<script>"] }))).toBe("wrong");
    expect(await files()).toEqual(before);
    expect((await g.look(view.code)).name).toBe("Tuesday");
  });

  it("keeps link and code as long as the class when its day moves", async () => {
    const { pass, view } = await aClass();
    const later = await g.leadChange(pass, { day: day(120) });
    expect(later.ends).toBeGreaterThan(view.ends);
    for (const code of [view.code, view.invitation]) expect(await until(code)).toBe(later.ends);
    const sooner = await g.leadChange(pass, { day: day(3), renew: true });
    for (const code of [sooner.code, sooner.invitation]) expect(await until(code)).toBe(sooner.ends);
  });

  it("sends the numbers only where the room needs them, and all of them for one learner", async () => {
    const { pass, view } = await aClass();
    const tuan = await comes(view.code, 7);
    const now = Date.now();
    await g.myChange(tuan.pass, { show: [run(now - 9000, 88), run(now - 6000, 96), run(now - 3000, 108)] });
    const seen = (await g.lead(pass)) as LeadView;
    expect(seen.people[0].shown.map((s) => s.v)).toEqual([{}, {}, { rate: 108, count: 60 }]);
    expect((await g.leadOne(pass, seen.people[0].id)).shown.map((s) => s.v.rate)).toEqual([88, 96, 108]);
    expect(await why(g.leadOne(tuan.pass, seen.people[0].id))).toBe("nothing");
    // Whoever asks again hears only whether something is new.
    expect(await g.lead(pass, seen.version)).toEqual({ same: true });
    await g.myChange(tuan.pass, { name: "Tuấn" });
    expect(await g.lead(pass, seen.version)).toMatchObject({ people: [{ name: "Tuấn" }] });
  });
});
