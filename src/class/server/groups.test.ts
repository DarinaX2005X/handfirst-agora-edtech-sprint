import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LeadView, MyView, Shown } from "../types";
import { fileStore } from "./file";
import { join, lead, leadChange, leadEnd, leave, look, make, me, myChange } from "./trial";
import { Refused } from "./refused";
import { setStore } from "./store";

let folder = "";
const key = (n: number) => String(n).padStart(22, "k");
const day = (from = 0) => new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
const aClass = (n = 1) => ({ kind: "class", key: key(n), name: "Kitchen team, Tuesday", lead: "Hạnh", day: day(9), skills: ["compressions"] });
const run = (at = Date.now() - 1000, rate = 92): Shown => ({ p: "compressions", at, way: "camera", v: { count: 88, rate } });
const why = async (work: Promise<unknown>) => {
  try {
    await work;
  } catch (e) {
    if (e instanceof Refused) return e.why;
    throw e;
  }
  return "taken";
};

/** What lies in the store, without the seal, which belongs to no class. */
const files = async () => (await readdir(folder)).filter((f) => f !== "s-seal.json");

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "handfirst-"));
  setStore(fileStore(folder));
});
afterEach(async () => {
  vi.useRealTimers();
  setStore(null);
  await rm(folder, { recursive: true, force: true });
});

describe("a class", () => {
  it("goes from the trainer to a learner and back", async () => {
    const made = (await make(aClass())) as LeadView;
    expect(made.code).toMatch(/^[BCDFGHJKMNPQRTVWXYZ2346789]{8}$/);
    expect(await look(made.invitation)).toMatchObject({ lead: "Hạnh" });
    expect(await look(made.code)).toMatchObject({ name: "Kitchen team, Tuesday", lead: "Hạnh", people: 0, practised: 0 });
    const { view } = await join(made.code, { key: key(7), name: "  Tuấn \u202e " });
    const { place } = view;
    expect(view.me.name).toBe("Tuấn");
    expect(view.others).toEqual([]);
    const mine = `${place}.${key(7)}`;
    await myChange(mine, { show: [run()] });
    const seen = await lead(key(1));
    expect(seen.people).toHaveLength(1);
    expect(seen.people[0].shown[0]).toMatchObject({ p: "compressions", v: { rate: 92 } });
    expect(JSON.stringify(seen)).not.toContain(key(7));
    await leave(mine);
    expect((await lead(key(1))).people).toEqual([]);
    expect(await why(me(mine))).toBe("nothing");
  });

  it("keeps no key in the store", async () => {
    const made = (await make(aClass())) as LeadView;
    await join(made.code, { key: key(7), name: "Tuấn" });
    for (const file of await files()) {
      const text = await readFile(path.join(folder, file), "utf8");
      expect(text).not.toContain(key(1));
      expect(text).not.toContain(key(7));
    }
  });

  it("makes one class of the same request sent twice, also at the same moment", async () => {
    const both = (await Promise.all([make(aClass()), make(aClass()), make(aClass())])) as LeadView[];
    expect(new Set(both.map((x) => x.code)).size).toBe(1);
    expect((await files()).filter((f) => f.startsWith("c-"))).toHaveLength(2);
  });

  it("loses nobody when a whole class joins and shows at once, and lets no more in than fit", async () => {
    const { code } = (await make(aClass())) as LeadView;
    const all = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => join(code, { key: key(100 + i), name: `Learner ${i}` })));
    const inside = all.flatMap((x, i) => (x.status === "fulfilled" ? [`${x.value.view.place}.${key(100 + i)}`] : []));
    expect(inside.length).toBe(25);
    await Promise.all(inside.map((t, i) => myChange(t, { show: [run(Date.now() - 1000 - i)] })));
    const { people } = await lead(key(1));
    expect(people).toHaveLength(25);
    expect(people.every((p) => p.shown.length === 1)).toBe(true);
  }, 30_000);

  it("counts the same learner and the same practice once", async () => {
    const { code } = (await make(aClass())) as LeadView;
    const twice = await Promise.all([join(code, { key: key(7), name: "Tuấn" }), join(code, { key: key(7), name: "Tuấn" })]);
    const mine = `${twice[0].view.place}.${key(7)}`;
    const one = run();
    await Promise.all([myChange(mine, { show: [one] }), myChange(mine, { show: [one, one] })]);
    const { people } = await lead(key(1));
    expect(people).toHaveLength(1);
    expect(people[0].shown).toHaveLength(1);
    expect((await myChange(mine, { hide: { p: one.p, at: one.at } })).me.shown).toEqual([]);
  });

  it("opens nothing for a guessed, a replaced or a foreign key", async () => {
    const { code, invitation } = (await make(aClass())) as LeadView;
    const { place } = (await join(code, { key: key(7), name: "Tuấn" })).view;
    expect(await why(look("BBBBBBBB"))).toBe("nothing");
    expect(await why(look("../../x"))).toBe("nothing");
    expect(await why(lead(key(2)))).toBe("nothing");
    expect(await why(lead(key(7)))).toBe("nothing");
    expect(await why(lead(place))).toBe("nothing");
    expect(await why(me(`${place}.${key(8)}`))).toBe("nothing");
    expect(await why(myChange(`${place}.${key(8)}`, { renew: true }))).toBe("nothing");
    const { code: fresh } = await leadChange(key(1), { renew: true });
    expect(fresh).not.toBe(code);
    expect(await why(look(code))).toBe("nothing");
    expect(await why(look(invitation))).toBe("nothing");
    expect(await why(join(code, { key: key(9), name: "Late" }))).toBe("nothing");
    // Whoever was in it stays in it.
    expect((await me(`${place}.${key(7)}`)).me.name).toBe("Tuấn");
    expect((await files()).filter((f) => f.startsWith("c-"))).toHaveLength(2);
  });

  it("is gone twelve months after its day", async () => {
    vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] });
    const { code, invitation } = (await make(aClass())) as LeadView;
    vi.setSystemTime(Date.now() + 370 * 86_400_000);
    expect((await look(code)).name).toBe("Kitchen team, Tuesday");
    vi.setSystemTime(Date.now() + 10 * 86_400_000);
    expect(await why(look(code))).toBe("nothing");
    expect(await why(look(invitation))).toBe("nothing");
    expect(await why(lead(key(1)))).toBe("nothing");
    expect(await files()).toEqual([]);
  });

  it("is deleted at once when the trainer ends it", async () => {
    const { code } = (await make(aClass())) as LeadView;
    await leadEnd(key(1));
    expect(await why(look(code))).toBe("nothing");
    expect(await files()).toEqual([]);
  });

  it("refuses what cannot be a class or a practice", async () => {
    for (const bad of [{ name: "" }, { name: "x".repeat(61) }, { day: "2026-02-31" }, { day: day(900) }, { skills: ["knitting"] }, { skills: "compressions" }, { key: "short" }, { lead: 5 }])
      expect(await why(make({ ...aClass(), ...bad }))).toBe("wrong");
    const { code } = (await make(aClass())) as LeadView;
    const { place } = (await join(code, { key: key(7), name: "Tuấn" })).view;
    const mine = `${place}.${key(7)}`;
    for (const bad of [{ show: "x" }, { show: [{}] }, { show: [run(Date.now() + 9e8)] }, { show: [{ ...run(), p: "__proto__" }] }, { show: Array.from({ length: 21 }, () => run()) }])
      expect(await why(myChange(mine, bad))).toBe("wrong");
    const { me: self } = await myChange(mine, { show: [{ ...run(), v: { rate: 9999, count: Number.NaN, evil: 3, "longest-pause": 1.234 }, note: "<script>" }] });
    expect(self.shown[0]).toEqual({ p: "compressions", at: expect.any(Number), way: "camera", v: { "longest-pause": 1.23 } });
  });
});

it("keeps no number of a practice that cannot be measured", async () => {
  const { code } = (await make(aClass())) as LeadView;
  const { place } = (await join(code, { key: key(7), name: "Tuấn" })).view;
  await myChange(`${place}.${key(7)}`, { show: [{ p: "abdominal-thrusts", at: Date.now() - 5, way: "camera", v: { count: 5, sharp: 2 } }] });
  expect((await lead(key(1))).people[0].shown[0]).toMatchObject({ p: "abdominal-thrusts", v: {} });
});

describe("a family", () => {
  it("shows that the others have practised, and nothing that was measured", async () => {
    const made = (await make({ kind: "family", key: key(1), name: "Home", me: "Lan" })) as MyView;
    expect(made.maker).toBe(true);
    const { place } = (await join(made.invitation!, { key: key(2), name: "Minh" })).view;
    const [lan, minh] = [`${place}.${key(1)}`, `${place}.${key(2)}`];
    await myChange(minh, { show: [run()] });
    const seen = await me(lan);
    expect(seen.others[0]).toMatchObject({ name: "Minh", shown: [{ p: "compressions", v: {} }] });
    const round = { at: Date.now() - 5, who: [seen.me.id, "stranger"], lasted: 121.26, still: 6, changes: [2.4] };
    await Promise.all([myChange(lan, { round }), myChange(lan, { round })]);
    const after = await me(minh);
    expect(after.rounds).toEqual([{ ...round, who: [seen.me.id], lasted: 121.3 }]);
    expect(await why(lead(key(1)))).toBe("nothing");
    expect((await myChange(minh, { remove: seen.me.id })).others).toHaveLength(1);
    await leave(lan);
    await leave(minh);
    expect(await files()).toEqual([]);
  });

  it("has room for six", async () => {
    const { invitation } = (await make({ kind: "family", key: key(1), name: "Home", me: "Lan" })) as MyView;
    for (let i = 2; i <= 6; i++) await join(invitation!, { key: key(i), name: `P${i}` });
    expect(await why(join(invitation!, { key: key(7), name: "P7" }))).toBe("full");
  });
});

describe("who is asking", () => {
  const aFamily = { kind: "family", key: key(1), name: "Home", me: "Lan" };

  it("answers a repeated request only to the one who made it", async () => {
    const made = (await make(aFamily)) as MyView;
    const { place } = (await join(made.invitation!, { key: key(2), name: "Minh" })).view;
    expect(((await make(aFamily)) as MyView).me.name).toBe("Lan");
    // The maker leaves. The same request again must not open the family through somebody else's eyes.
    await leave(`${place}.${key(1)}`);
    expect(await why(make(aFamily))).toBe("nothing");
    expect((await me(`${place}.${key(2)}`)).me.name).toBe("Minh");
  });

  it("never answers with the other kind", async () => {
    await make(aFamily);
    expect(await why(make(aClass(1)))).toBe("nothing");
    await make(aClass(3));
    expect(await why(make({ ...aFamily, key: key(3) }))).toBe("nothing");
  });

  it("does not take the key of a family for a trainer's key, and leaves nothing behind when it is tried", async () => {
    await make(aFamily);
    const before = await files();
    expect(await why(lead(key(1)))).toBe("nothing");
    expect(await why(leadChange(key(1), { renew: true, name: "Mine" }))).toBe("nothing");
    expect(await why(leadEnd(key(1)))).toBe("nothing");
    expect((await files()).sort()).toEqual(before.sort());
  });

  it("lets a learner change only their own name and results", async () => {
    const { code } = (await make(aClass())) as LeadView;
    const { place } = (await join(code, { key: key(7), name: "Tuấn" })).view;
    await join(code, { key: key(8), name: "Mai" });
    const [tuan, mai] = [`${place}.${key(7)}`, `${place}.${key(8)}`];
    const one = run();
    await myChange(mai, { show: [one] });
    const maiId = (await me(mai)).me.id;
    await myChange(tuan, { name: "Tuấn Anh", hide: { p: one.p, at: one.at }, remove: maiId, renew: true });
    const { people, code: still } = await lead(key(1));
    expect(still).toBe(code);
    expect(people.map((p) => p.name)).toEqual(["Tuấn Anh", "Mai"]);
    expect(people[1].shown).toHaveLength(1);
    expect(await me(tuan)).toMatchObject({ others: [], rounds: [] });
    // Taken out by the trainer: the own key opens nothing any more.
    await leadChange(key(1), { remove: maiId });
    expect(await why(me(mai))).toBe("nothing");
    expect(await why(myChange(mai, { show: [run()] }))).toBe("nothing");
    expect(await why(leave(mai))).toBe("nothing");
  });

  it("never hands the link of a class to somebody inside, before or after it was renewed", async () => {
    const made = (await make(aClass())) as LeadView;
    const { view } = await join(made.invitation, { key: key(7), name: "Tuấn" });
    const mine = `${view.place}.${key(7)}`;
    const fresh = await leadChange(key(1), { renew: true, note: "Room 3", next: day(90) });
    for (const seen of [view, await me(mine), await myChange(mine, { show: [run()], renew: true })]) {
      expect(seen.invitation).toBeNull();
      for (const secret of [made.invitation, made.code, fresh.invitation, fresh.code]) expect(JSON.stringify(seen)).not.toContain(secret);
    }
    // The way home of a learner is no door.
    expect(await why(look(`at-${view.place}`))).toBe("nothing");
    expect(await why(join(`at-${view.place}`, { key: key(9), name: "X" }))).toBe("nothing");
    expect(await why(look(view.place))).toBe("nothing");
  });

  it("tells somebody at the door no names and none of the trainer's words", async () => {
    const { invitation } = (await make(aClass())) as LeadView;
    await join(invitation, { key: key(7), name: "Tuấn" });
    await leadChange(key(1), { note: "The door code is 4711", next: day(90) });
    const said = JSON.stringify(await look(invitation));
    for (const inside of ["Tuấn", "4711", day(90), "ends", "made"]) expect(said).not.toContain(inside);
  });
});
