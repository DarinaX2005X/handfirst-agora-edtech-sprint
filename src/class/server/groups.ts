import { createHash, randomInt, randomBytes, timingSafeEqual } from "node:crypto";
import { type Door, type Kind, type LeadChange, type LeadView, MOST, type MyChange, type MyView, type Person, type Round, type Shown } from "../types";
import * as clean from "./clean";
import { Refused } from "./refused";
import { KEY, type Store, theStore } from "./store";

/** What is kept of one class or family. Keys are kept only as fingerprints, so the store opens nothing. */
interface Kept {
  kind: Kind;
  name: string;
  lead: string;
  day: string | null;
  skills: Shown["p"][];
  note: string;
  next: string | null;
  made: number;
  ends: number;
  code: string;
  people: (Person & { key: string })[];
  rounds: Round[];
}

const DAY = 86_400_000;
/** The most that is kept of one person: more than one practice a week for a year. */
const RUNS = 60;
const ROUNDS = 60;

/** Without vowels no word can come out by chance, and nothing in it can be taken for something else. */
const LETTERS = "BCDFGHJKMNPQRTVWXYZ2346789";
export const CODE = /^[BCDFGHJKMNPQRTVWXYZ2346789]{6}$/;
const INVITATION = /^[A-Za-z0-9_-]{22}$/;

const print = (what: string, key: string) => createHash("sha256").update(`${what}:${key}`).digest("base64url");
/** The place of a class follows from its key, so the same request sent twice finds the same class. */
const placeOf = (key: string) => print("place", key).slice(0, 22);
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Twelve months after a day. */
const yearAfter = (at: number) => {
  const d = new Date(at);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.getTime() + DAY;
};
const noon = (day: string) => Date.parse(`${day}T12:00:00Z`);

const g = (place: string) => `g:${place}`;
const c = (code: string) => `c:${code}`;

async function read(place: string): Promise<{ version: number; group: Kept }> {
  const line = KEY.test(g(place)) ? await theStore().get(g(place)) : null;
  if (!line) throw new Refused("nothing");
  const group = JSON.parse(line.data) as Kept;
  if (group.ends < Date.now()) throw new Refused("nothing");
  return { version: line.version, group };
}

/**
 * Reads, changes and writes back. When somebody else has written in between, it begins again with what is
 * there now, so that of two people at the same moment neither loses anything.
 */
async function change<T>(place: string, work: (group: Kept) => T | Promise<T>): Promise<{ group: Kept; out: T }> {
  for (let i = 0; i < 12; i++) {
    const { version, group } = await read(place);
    const before = JSON.stringify(group);
    const out = await work(group);
    const after = JSON.stringify(group);
    if (after === before) return { group, out };
    if (await theStore().put(g(place), version, after, group.ends)) return { group, out };
    await new Promise((go) => setTimeout(go, 15 + Math.random() * 40 * (i + 1)));
  }
  throw new Refused("busy");
}

/** Finds a free code and makes it lead to the class. */
async function newCode(store: Store, kind: Kind, place: string, until: number): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const code = kind === "class" ? Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("") : randomBytes(16).toString("base64url");
    // A family lives longer with every practice, so its invitation is kept longer too.
    if (await store.put(c(code), 0, place, kind === "class" ? until : until + 730 * DAY)) return code;
  }
  throw new Refused("busy");
}

async function placeOfCode(code: string): Promise<string> {
  if (!CODE.test(code) && !INVITATION.test(code)) throw new Refused("nothing");
  const line = await theStore().get(c(code));
  if (!line) throw new Refused("nothing");
  return line.data;
}

/* ---------------------------------------------------------------- views */

const about = ({ kind, name, lead, day, skills, note, next, made, ends }: Kept) => ({ kind, name, lead, day, skills, note, next, made, ends });
const open = ({ id, name, since, shown }: Person): Person => ({ id, name, since, shown });

const door = (group: Kept): Door => ({
  ...about(group),
  people: group.people.length,
  practised: group.people.filter((p) => p.shown.length).length,
  full: group.people.length >= MOST[group.kind],
});

const leadView = (group: Kept): LeadView => ({ ...about(group), code: group.code, people: group.people.map(open) });

function myView(group: Kept, me: Person): MyView {
  const family = group.kind === "family";
  return {
    ...door(group),
    code: group.code,
    me: open(me),
    maker: family && group.people[0]?.id === me.id,
    // Of the others a family sees who has practised what and when, and nothing that was measured.
    others: family ? group.people.filter((p) => p.id !== me.id).map((p) => ({ ...open(p), shown: p.shown.map((s) => ({ ...s, v: {} })) })) : [],
    rounds: family ? group.rounds : [],
  };
}

/* -------------------------------------------------------------- actions */

export type Input = Record<string, unknown>;

/** Makes a class or a family. The same request sent twice gives the same one. */
export async function make(input: Input): Promise<LeadView | MyView> {
  const now = Date.now();
  const key = clean.key(input.key);
  const place = placeOf(key);
  const store = theStore();
  const kind: Kind = input.kind === "family" ? "family" : "class";
  const found = await read(place).catch((e: unknown) => {
    if (e instanceof Refused && e.why === "nothing") return null;
    throw e;
  });
  if (found) return kind === "class" ? leadView(found.group) : myView(found.group, found.group.people[0]);
  const fresh: Kept =
    kind === "class"
      ? {
          kind,
          name: clean.line(input.name, 60),
          lead: clean.line(input.lead, 40),
          day: clean.day(input.day, now, 60, 365),
          skills: clean.skills(input.skills),
          note: "",
          next: null,
          made: now,
          ends: 0,
          code: "",
          people: [],
          rounds: [],
        }
      : {
          kind,
          name: clean.line(input.name, 60),
          lead: "",
          day: null,
          skills: [],
          note: "",
          next: null,
          made: now,
          ends: 0,
          code: "",
          people: [person(clean.line(input.me, 30), key, now)],
          rounds: [],
        };
  fresh.ends = yearAfter(fresh.day ? noon(fresh.day) : now);
  fresh.code = await newCode(store, kind, place, fresh.ends);
  if (!(await store.put(g(place), 0, JSON.stringify(fresh), fresh.ends))) {
    // The same request was here a moment ago.
    await store.drop(c(fresh.code));
    return make(input);
  }
  return kind === "class" ? leadView(fresh) : myView(fresh, fresh.people[0]);
}

const person = (name: string, key: string, now: number): Kept["people"][number] => ({
  id: print("person", key).slice(0, 10),
  key: print("key", key),
  name,
  since: now,
  shown: [],
});

export async function look(code: string): Promise<Door> {
  const { group } = await read(await placeOfCode(code));
  // A code that was replaced leads nowhere, even while it is still being deleted.
  if (group.code !== code) throw new Refused("nothing");
  return door(group);
}

/** Lets somebody in. Whoever sends it twice is in it once. */
export async function join(code: string, input: Input): Promise<{ place: string; view: MyView }> {
  const key = clean.key(input.key);
  const name = clean.line(input.name, 30);
  const place = await placeOfCode(code);
  const { group, out } = await change(place, (group) => {
    // The code may have been replaced since it was read.
    if (group.code !== code) throw new Refused("nothing");
    const known = group.people.find((p) => same(p.key, print("key", key)));
    if (known) return known;
    if (group.people.length >= MOST[group.kind]) throw new Refused("full");
    const me = person(name, key, Date.now());
    group.people.push(me);
    return me;
  });
  return { place, view: myView(group, out) };
}

/** The trainer's key opens the class, and nothing else does. */
export async function lead(key: string): Promise<LeadView> {
  const { group } = await read(placeOf(leadKey(key)));
  if (group.kind !== "class") throw new Refused("nothing");
  return leadView(group);
}

const leadKey = (key: string) => {
  // A wrong key is told the same as a class that is over.
  if (!/^[A-Za-z0-9_-]{22}$/.test(key)) throw new Refused("nothing");
  return key;
};

export async function leadChange(key: string, input: Input): Promise<LeadView> {
  const now = Date.now();
  const place = placeOf(leadKey(key));
  const wish = input as LeadChange;
  let old: string | null = null;
  const code = wish.renew ? await newCode(theStore(), "class", place, (await read(place)).group.ends) : null;
  const { group } = await change(place, (group) => {
    if (group.kind !== "class") throw new Refused("nothing");
    if (wish.name !== undefined) group.name = clean.line(wish.name, 60);
    if (wish.lead !== undefined) group.lead = clean.line(wish.lead, 40);
    if (wish.skills !== undefined) group.skills = clean.skills(wish.skills);
    if (wish.note !== undefined) group.note = clean.line(wish.note, 240, 0);
    if (wish.next !== undefined) group.next = wish.next === null ? null : clean.day(wish.next, now, 0, 730);
    if (wish.day !== undefined && wish.day !== group.day) {
      // The twelve months belong to the first day; moving it by a year would make them two years.
      group.day = clean.day(wish.day, now, 365, 365);
      group.ends = Math.min(yearAfter(noon(group.day)), yearAfter(group.made + 365 * DAY));
    }
    if (typeof wish.remove === "string") group.people = group.people.filter((p) => p.id !== wish.remove);
    if (code) {
      old = group.code;
      group.code = code;
    }
  });
  if (old) await theStore().drop(c(old));
  return leadView(group);
}

export async function leadEnd(key: string): Promise<void> {
  const place = placeOf(leadKey(key));
  const { group } = await read(place);
  if (group.kind !== "class") throw new Refused("nothing");
  await theStore().drop(g(place));
  await theStore().drop(c(group.code));
}

/** The token of somebody in a class: where it is, and their own key. */
function mine(token: string) {
  const [place = "", key = ""] = token.split(".");
  if (!INVITATION.test(place) || !INVITATION.test(key)) throw new Refused("nothing");
  const mark = print("key", key);
  return {
    place,
    find(group: Kept) {
      const me = group.people.find((p) => same(p.key, mark));
      if (!me) throw new Refused("nothing");
      return me;
    },
  };
}

export async function me(token: string): Promise<MyView> {
  const { place, find } = mine(token);
  const { group } = await read(place);
  return myView(group, find(group));
}

export async function myChange(token: string, input: Input): Promise<MyView> {
  const now = Date.now();
  const { place, find } = mine(token);
  const wish = input as MyChange;
  let old: string | null = null;
  let code: string | null = null;
  if (wish.renew) {
    const { group } = await read(place);
    find(group);
    if (group.kind === "family") code = await newCode(theStore(), "family", place, group.ends);
  }
  const { group, out } = await change(place, (group) => {
    const me = find(group);
    const family = group.kind === "family";
    if (wish.name !== undefined) me.name = clean.line(wish.name, 30);
    if (wish.show !== undefined) {
      for (const one of clean.shown(wish.show, now, !family)) if (!me.shown.some((s) => s.p === one.p && s.at === one.at)) me.shown.push(one);
      me.shown.sort((a, b) => a.at - b.at);
      me.shown = me.shown.slice(-RUNS);
    }
    if (wish.hide) me.shown = me.shown.filter((s) => s.p !== wish.hide!.p || s.at !== wish.hide!.at);
    if (wish.round !== undefined && family) {
      const round = clean.round(wish.round, now, group.people.map((p) => p.id));
      if (!group.rounds.some((r) => r.at === round.at)) group.rounds = [...group.rounds, round].slice(-ROUNDS);
    }
    if (typeof wish.remove === "string" && family && group.people[0]?.id === me.id && wish.remove !== me.id)
      group.people = group.people.filter((p) => p.id !== wish.remove);
    if (code) {
      old = group.code;
      group.code = code;
    }
    // A family goes on for twelve months after the last time somebody practised.
    if (family && (wish.show || wish.round)) group.ends = Math.max(group.ends, Math.floor(yearAfter(now) / DAY) * DAY);
    return me;
  });
  if (old) await theStore().drop(c(old));
  return myView(group, out);
}

/** Leaves and takes everything along. The last one of a family closes the door. */
export async function leave(token: string): Promise<void> {
  const { place, find } = mine(token);
  const { group } = await change(place, (group) => {
    const me = find(group);
    group.people = group.people.filter((p) => p.id !== me.id);
    for (const r of group.rounds) r.who = r.who.filter((id) => id !== me.id);
  });
  if (group.kind === "family" && !group.people.length) {
    await theStore().drop(g(place));
    await theStore().drop(c(group.code));
  }
}
