/**
 * Classes and families on the server.
 *
 * WHO MAY KNOW AND DO WHAT. Every route and every stored thing is held against this list, and a new one has
 * to be. A person is known by the keys of their devices and by nothing else. A device makes its own key of
 * 128 bits, the server keeps its fingerprint only, and every answer is given to the owner of the key that
 * came with the request. See pass.ts for how a request carries it.
 *
 * The trainer, with the key of a device that was let in
 *   knows  everything about the class, the names, and the practices that learners have shown
 *   does   change it, take learners out, renew the link and the code together, delete it, let in another
 *          device, make one link to keep, and put out every other device and that link
 *   never  sees a practice that was not shown, or does anything under a learner's name
 *
 * A learner, with the key of an own device in one class
 *   knows  the class, the trainer's words, how many are in it and have practised, and the own practices
 *   does   show and take back the own practices, change the own name, let in another own device, leave with
 *          everything
 *   never  sees another name, or gets the link or the code of the class again: when the trainer renews them
 *          because they got into wrong hands, those hands may belong to somebody inside
 *
 * Somebody in a family, with the key of an own device
 *   knows  the names of the others, which skill they have shown and when, but no number that was measured;
 *          the invitation, because everybody in it may invite
 *   does   the same as a learner, renew the invitation, and write down an emergency they went through
 *          together. Whoever has been in it the longest may take somebody out, and that renews the
 *          invitation in the same moment, because the old one would let them in again
 *
 * Somebody with the link or the code who is not inside
 *   knows  the name of the class and of the trainer, its day, its skills, and how many people are in it
 *   does   join, while there is a free place
 *   never  learns a name, or the trainer's words to the class
 *
 * A new device, with a link that was made for it on a device that is inside
 *   knows  whose place it is and in which class, so that nobody takes over a place by mistake
 *   does   come in with a key of its own, once, within ten minutes
 *
 * The link that a trainer keeps
 *   does   let in a device with a key of its own, and nothing else, until the trainer makes a new one
 *
 * Somebody with an old link, with a key that was taken out, or with a class that is over
 *   gets   the same answer as for an address that never existed
 *
 * A stranger
 *   does   make a class of their own, and try codes, slowly (see guard.ts)
 *
 * Vercel, once a day, with the secret CRON_SECRET (see daily.ts)
 *   does   have everything deleted whose time is over
 *   never  gets an answer with anything in it
 *
 * A computer that others use as well
 *   holds  the keys in its browser (src/class/mine.ts) until somebody leaves or forgets the class. A key is
 *          written down in two moments only: when a class is made or joined, and when somebody says that a
 *          link for another device is their own. Forgetting deletes it here as well as there. A key of a
 *          device never stands in an address. What a history may still hold is a link that was used up, or
 *          the link that a trainer keeps, and the page says so
 *
 * WHAT IS KEPT
 *   g:<place>   the class. The place follows from the first key and does not lead back to it
 *   c:<code>    where a link or a code leads; both are deleted when they are renewed
 *   t:<print>   a link for one device, for ten minutes
 *   s:seal      with what passes are sealed
 *   r:, b:, o:  counts, stops, and codes that were right, by the fingerprint of an address, for a while
 *   Everything carries its own end. From then on nobody can read it, and the next cleaning deletes it: once
 *   a day, and whenever a class is made on a copy of the server that has not cleaned for an hour.
 *
 * Tests: groups.test.ts, devices.test.ts and guard.test.ts for who may do what, ../leaks.test.ts for what
 * leaves a device, ../mine.test.ts for what stays on it.
 */
import { randomBytes, randomInt } from "node:crypto";
import { latest, measured } from "../insight";
import { type Door, type In, type Kind, type LeadChange, type LeadView, MOST, type MyChange, type MyView, type Person, type Round, type Shown, type Ticket } from "../types";
import * as clean from "./clean";
import { isOurs, isPass, newSecret, passOf, print, readPass, same } from "./pass";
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
  /** Until when the link and the code are kept. */
  doors: number;
  /** The devices of the trainer. Empty in a family. */
  keys: string[];
  /** When the trainer last put every other device out. A link for a device from before opens nothing. */
  cut: number;
  /** The link that the trainer keeps. */
  link: { mark: string; since: number } | null;
  /** The end of the link: too long to be guessed. */
  invitation: string;
  /** The short code for the board. Only a class has one. */
  code: string | null;
  people: (Person & { keys: string[]; cut: number })[];
  rounds: Round[];
}

const DAY = 86_400_000;
/** The most that is kept of one person: more than one practice a week for a year. */
const RUNS = 60;
const ROUNDS = 60;

/** Without vowels no word can come out by chance, and nothing in it can be taken for something else. */
const LETTERS = "BCDFGHJKMNPQRTVWXYZ2346789";
export const CODE = /^[BCDFGHJKMNPQRTVWXYZ2346789]{8}$/;
/** So many devices of one person hold a key. A further one takes the place of the oldest. */
const DEVICES = 6;
/** A link for another device is good for so long, and once. */
const TICKET = 10 * 60_000;

/** The place of a class follows from its key, so the same request sent twice finds the same class. */
const placeOf = (key: string) => print("place", key).slice(0, 22);
const has = (keys: string[], mark: string) => keys.some((k) => same(k, mark));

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
async function change<T>(place: string, work: (group: Kept) => T): Promise<{ group: Kept; out: T; version: number }> {
  for (let i = 0; i < 12; i++) {
    const { version, group } = await read(place);
    const before = JSON.stringify(group);
    const out = work(group);
    const after = JSON.stringify(group);
    if (after === before) return { group, out, version };
    if (await theStore().put(g(place), version, after, group.ends)) return { group, out, version: version + 1 };
    await new Promise((go) => setTimeout(go, 15 + Math.random() * 40 * (i + 1)));
  }
  throw new Refused("busy");
}

type Ways = Pick<Kept, "invitation" | "code">;

/** A family lives longer with every practice, so its invitation is kept longer than the family itself. */
const doorsOf = (kind: Kind, ends: number) => (kind === "class" ? ends : ends + 365 * DAY);

/** Makes a fresh invitation, and for a class a fresh code for the board, that lead to this place. */
async function newDoor(store: Store, kind: Kind, place: string, until: number): Promise<Ways> {
  const lead = async (make: () => string | Promise<string>) => {
    for (let i = 0; i < 6; i++) {
      const code = await make();
      if (await store.put(c(code), 0, place, until)) return code;
    }
    throw new Refused("busy");
  };
  return {
    invitation: await lead(() => newSecret("invitation")),
    code: kind === "class" ? await lead(() => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")) : null,
  };
}

/** The link and the code last as long as the class, also when its day has moved. */
async function keepDoor(store: Store, { invitation, code }: Ways, until: number) {
  for (const one of [invitation, code]) {
    const line = one && (await store.get(c(one)));
    if (line) await store.put(c(one), line.version, line.data, until);
  }
}

async function closeDoor(store: Store, { invitation, code }: Ways) {
  await store.drop(c(invitation));
  if (code) await store.drop(c(code));
}

/** Whether this code or this link still belongs to the class it once led to. */
const opens = (group: Kept, code: string) => group.invitation === code || group.code === code;

async function placeOfCode(code: string): Promise<string> {
  if (!CODE.test(code) && !(await isOurs("invitation", code))) throw new Refused("nothing");
  const line = await theStore().get(c(code));
  if (!line) throw new Refused("nothing");
  return line.data;
}

/* ---------------------------------------------------------------- views */

const sign = ({ kind, name, lead, day, skills }: Kept) => ({ kind, name, lead, day, skills });
const about = ({ kind, name, lead, day, skills, note, next, made, ends }: Kept) => ({ kind, name, lead, day, skills, note, next, made, ends });
const open = ({ id, name, since, shown }: Person): Person => ({ id, name, since, shown });

const door = (group: Kept, place: string): Door => ({
  ...sign(group),
  place,
  people: group.people.length,
  practised: group.people.filter((p) => p.shown.length).length,
  full: group.people.length >= MOST[group.kind],
});

/** Every day of a practice stays, and the numbers only where the room needs them: at the newest of each skill. */
function short(p: Person): Person {
  const keep = new Set(
    [...new Set(p.shown.map((s) => s.p))].flatMap((skill) => [latest(p, skill), latest({ ...p, shown: p.shown.filter(measured) }, skill)]),
  );
  return { ...open(p), shown: p.shown.map((s) => (keep.has(s) ? s : { ...s, v: {} })) };
}

const leadView = (group: Kept, version: number): LeadView => ({
  ...about(group),
  version,
  devices: group.keys.length,
  link: group.link?.since ?? null,
  invitation: group.invitation,
  code: group.code ?? "",
  people: group.people.map(short),
});

function myView(group: Kept, me: Kept["people"][number], place: string): MyView {
  const family = group.kind === "family";
  return {
    ...door(group, place),
    ...about(group),
    invitation: family ? group.invitation : null,
    me: open(me),
    devices: me.keys.length,
    maker: family && group.people[0]?.id === me.id,
    // Of the others a family sees who has practised what and when, and nothing that was measured.
    others: family ? group.people.filter((p) => p.id !== me.id).map((p) => ({ ...open(p), shown: p.shown.map((s) => ({ ...s, v: {} })) })) : [],
    rounds: family ? group.rounds : [],
  };
}

/* -------------------------------------------------------------- actions */

export type Input = Record<string, unknown>;

const person = (name: string, key: string, now: number): Kept["people"][number] => ({
  id: print("person", key).slice(0, 10),
  keys: [print("key", key)],
  cut: 0,
  name,
  since: now,
  shown: [],
});

/** The person a key belongs to. Nobody else is ever answered for. */
function whoHas(group: Kept, mark: string): Kept["people"][number] {
  const me = group.people.find((p) => has(p.keys, mark));
  if (!me) throw new Refused("nothing");
  return me;
}

/** Everything about a new class or family, before anything is written. What cannot be one is refused here. */
export function wanted(input: Input): { key: string; fresh: Kept } {
  const now = Date.now();
  const key = clean.key(input.key);
  const family = input.kind === "family";
  const fresh: Kept = {
    kind: family ? "family" : "class",
    name: clean.line(input.name, 60),
    lead: family ? "" : clean.line(input.lead, 40),
    day: family ? null : clean.day(input.day, now, 60, 365),
    skills: family ? [] : clean.skills(input.skills),
    note: "",
    next: null,
    made: now,
    ends: 0,
    doors: 0,
    keys: family ? [] : [print("key", key)],
    cut: 0,
    link: null,
    invitation: "",
    code: null,
    people: family ? [person(clean.line(input.me, 30), key, now)] : [],
    rounds: [],
  };
  fresh.ends = yearAfter(fresh.day ? noon(fresh.day) : now);
  fresh.doors = doorsOf(fresh.kind, fresh.ends);
  return { key, fresh };
}

/** When this copy of the server has cleaned last. */
let cleaned = 0;
/** What is over goes, also where nobody has set up the daily run. The one who makes a class never waits for a mistake in it. */
async function cleanUp(store: Store) {
  if (Date.now() - cleaned < 3_600_000) return;
  cleaned = Date.now();
  await store.clean().catch((e: unknown) => console.error("[class] Cleaning failed:", e instanceof Error ? e.message : e));
}

/**
 * Makes a class or a family. The same request sent twice gives the same one, but only to whoever made it:
 * the kind has to be the same, and this very key has to be inside still.
 */
export async function make({ key, fresh }: ReturnType<typeof wanted>): Promise<In<LeadView | MyView>> {
  const place = placeOf(key);
  const mark = print("key", key);
  const store = theStore();
  const answer = async (group: Kept, version: number): Promise<In<LeadView | MyView>> => {
    if (group.kind !== fresh.kind || (group.kind === "class" && !has(group.keys, mark))) throw new Refused("nothing");
    return { view: group.kind === "class" ? leadView(group, version) : myView(group, whoHas(group, mark), place), pass: await passOf(place, key) };
  };
  const found = await read(place).catch((e: unknown) => {
    if (e instanceof Refused && e.why === "nothing") return null;
    throw e;
  });
  if (found) return answer(found.group, found.version);
  const group: Kept = { ...fresh, ...(await newDoor(store, fresh.kind, place, fresh.doors)) };
  if (await store.put(g(place), 0, JSON.stringify(group), group.ends)) {
    await cleanUp(store);
    return answer(group, 1);
  }
  // The same request was here a moment ago.
  await closeDoor(store, group);
  const other = await read(place);
  return answer(other.group, other.version);
}

export async function look(code: string): Promise<Door> {
  const place = await placeOfCode(code);
  const { group } = await read(place);
  // A code that was replaced leads nowhere, even while it is still being deleted.
  if (!opens(group, code)) throw new Refused("nothing");
  return door(group, place);
}

/** The name and the key of somebody who wants to come in, before anything is looked up. */
export const comer = (input: Input) => ({ key: clean.key(input.key), name: clean.line(input.name, 30) });

/** Lets somebody in. Whoever sends it twice is in it once. */
export async function join(code: string, { key, name }: ReturnType<typeof comer>): Promise<In<MyView>> {
  const place = await placeOfCode(code);
  const { group, out } = await change(place, (group) => {
    // The code may have been replaced since it was read.
    if (!opens(group, code)) throw new Refused("nothing");
    const known = group.people.find((p) => has(p.keys, print("key", key)));
    if (known) return known;
    if (group.people.length >= MOST[group.kind]) throw new Refused("full");
    const me = person(name, key, Date.now());
    // The same key may have been here before with another device. It is a new person all the same.
    if (group.people.some((p) => p.id === me.id)) throw new Refused("wrong");
    group.people.push(me);
    return me;
  });
  return { view: myView(group, out, place), pass: await passOf(place, key) };
}

/* ------------------------------------------------------------ the trainer */

/** The class of a trainer. The key of a learner, of a family, or of the kept link is no key of a trainer's device. */
async function led(pass: string) {
  const { place, mark } = await readPass(pass);
  const mine = (group: Kept) => {
    if (group.kind !== "class" || !has(group.keys, mark)) throw new Refused("nothing");
  };
  const found = await read(place);
  mine(found.group);
  return { ...found, place, mark, mine };
}

/** `seen` is the version that the page shows already: when nothing has changed since, there is nothing to send. */
export async function lead(pass: string, seen?: number): Promise<LeadView | { same: true }> {
  const { group, version } = await led(pass);
  return seen === version ? { same: true } : leadView(group, version);
}

/** One learner with all the numbers that were shown. */
export async function leadOne(pass: string, id: string): Promise<Person> {
  const one = (await led(pass)).group.people.find((p) => p.id === id);
  if (!one) throw new Refused("nothing");
  return open(one);
}

export async function leadChange(pass: string, input: Input): Promise<LeadView> {
  const now = Date.now();
  const store = theStore();
  const { place, mark, mine, group: before } = await led(pass);
  const wish = input as LeadChange;
  const work = (group: Kept, fresh: Ways | null) => {
    mine(group);
    if (wish.name !== undefined) group.name = clean.line(wish.name, 60);
    if (wish.lead !== undefined) group.lead = clean.line(wish.lead, 40);
    if (wish.skills !== undefined) group.skills = clean.skills(wish.skills);
    if (wish.note !== undefined) group.note = clean.line(wish.note, 240, 0);
    if (wish.next !== undefined) group.next = wish.next === null ? null : clean.day(wish.next, now, 0, 730);
    if (wish.day !== undefined && wish.day !== group.day) {
      // The twelve months belong to the first day; moving it by a year would make them two years.
      group.day = clean.day(wish.day, now, 365, 365);
      group.ends = Math.min(yearAfter(noon(group.day)), yearAfter(group.made + 365 * DAY));
      group.doors = doorsOf(group.kind, group.ends);
    }
    if (wish.remove !== undefined) {
      const out = clean.ids(wish.remove, MOST.class);
      group.people = group.people.filter((p) => !out.includes(p.id));
    }
    if (wish.link === null) group.link = null;
    if (wish.alone) {
      group.keys = [mark];
      group.cut = now;
      group.link = null;
    }
    const old: Ways = { invitation: group.invitation, code: group.code };
    if (fresh) Object.assign(group, fresh);
    return old;
  };
  // Tried on a copy first: what is refused must leave nothing behind, neither a new code nor half a change.
  const trial = structuredClone(before);
  work(trial, null);
  // The way in is made to last before the class says so. Too long for a moment does no harm, too short would.
  if (trial.doors !== before.doors) await keepDoor(store, before, trial.doors);
  return leadView(...(await exchange(place, "class", wish.renew ? trial.doors : null, work)));
}

/** Changes a class together with its link and code. Whichever pair is not used in the end is deleted. */
async function exchange(place: string, kind: Kind, renew: number | null, work: (group: Kept, fresh: Ways | null) => Ways): Promise<[Kept, number]> {
  const store = theStore();
  const fresh = renew === null ? null : await newDoor(store, kind, place, renew);
  let unused = fresh;
  try {
    const { group, out, version } = await change(place, (group) => work(group, fresh));
    // When the store has written it, but told us so too late, the new pair is already the one in use.
    if (fresh) unused = out.invitation === fresh.invitation ? null : out;
    return [group, version];
  } catch (e) {
    // The store may have written it and only answered too late. Then the new way in is in use and has to stay.
    if (fresh && !(e instanceof Refused)) {
      const now = await read(place).catch(() => null);
      if (!now || now.group.invitation === fresh.invitation) unused = null;
    }
    throw e;
  } finally {
    if (unused) await closeDoor(store, unused);
  }
}

/** A new link for the trainer to keep. It is told once, here, and the one before opens nothing from now on. */
export async function keepLink(pass: string): Promise<{ link: string }> {
  const { place, mine } = await led(pass);
  const key = randomBytes(16).toString("base64url");
  await change(place, (group) => {
    mine(group);
    group.link = { mark: print("key", key), since: Date.now() };
  });
  return { link: await passOf(place, key) };
}

export async function leadEnd(pass: string): Promise<void> {
  const { place, group } = await led(pass);
  await theStore().drop(g(place));
  await closeDoor(theStore(), group);
}

/* ------------------------------------------------------- somebody inside */

export async function me(pass: string): Promise<MyView> {
  const { place, mark } = await readPass(pass);
  const { group } = await read(place);
  return myView(group, whoHas(group, mark), place);
}

export async function myChange(pass: string, input: Input): Promise<MyView> {
  const now = Date.now();
  const store = theStore();
  const { place, mark } = await readPass(pass);
  const wish = input as MyChange;
  const work = (group: Kept, fresh: Ways | null) => {
    const me = whoHas(group, mark);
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
    if (wish.alone) {
      me.keys = [mark];
      me.cut = now;
    }
    if (puts(group, me, wish)) group.people = group.people.filter((p) => p.id !== wish.remove);
    // A family goes on for twelve months after the last time somebody practised.
    if (family && (wish.show || wish.round)) {
      group.ends = Math.max(group.ends, Math.floor(yearAfter(now) / DAY) * DAY);
      if (group.ends > group.doors) group.doors = doorsOf(group.kind, group.ends);
    }
    const old: Ways = { invitation: group.invitation, code: group.code };
    if (fresh) Object.assign(group, fresh);
    return old;
  };
  const { group: before } = await read(place);
  const trial = structuredClone(before);
  work(trial, null);
  if (trial.doors !== before.doors) await keepDoor(store, before, trial.doors);
  // Whoever is taken out of a family knows its invitation, so it changes in the same moment.
  const renew = before.kind === "family" && (wish.renew || puts(before, whoHas(before, mark), wish));
  const [group] = await exchange(place, before.kind, renew ? trial.doors : null, work);
  return myView(group, whoHas(group, mark), place);
}

/** Whether this wish takes somebody out of a family, and comes from the one who may. */
const puts = (group: Kept, me: Person, wish: MyChange) =>
  group.kind === "family" && typeof wish.remove === "string" && group.people[0]?.id === me.id && wish.remove !== me.id && group.people.some((p) => p.id === wish.remove);

/** Leaves and takes everything along. The last one of a family closes the door. */
export async function leave(pass: string): Promise<void> {
  const { place, mark } = await readPass(pass);
  const { group } = await change(place, (group) => {
    const me = whoHas(group, mark);
    group.people = group.people.filter((p) => p.id !== me.id);
    for (const r of group.rounds) r.who = r.who.filter((id) => id !== me.id);
  });
  if (group.kind === "family" && !group.people.length) {
    await theStore().drop(g(place));
    await closeDoor(theStore(), group);
  }
}

/* --------------------------------------------------------------- devices */

/** The keys among which this one is: those of the trainer, or those of one person. */
function keysWith(group: Kept, mark: string): { keys: string[]; who: string | null } {
  if (group.kind === "class" && has(group.keys, mark)) return { keys: group.keys, who: null };
  const me = whoHas(group, mark);
  return { keys: me.keys, who: me.id };
}

interface Slip {
  place: string;
  /** Whose device it is for: the id of a person, or null for the trainer. */
  who: string | null;
  /** The device that made it, which has to be inside still. */
  by: string;
  made: number;
  /** The device that came in with it. */
  used: string | null;
}
const t = (ticket: string) => `t:${print("ticket", ticket)}`;

/** A link that lets one more device of the same person in, once and soon. */
export async function newTicket(pass: string): Promise<{ ticket: string; until: number }> {
  const { place, mark } = await readPass(pass);
  const { who } = keysWith((await read(place)).group, mark);
  const ticket = await newSecret("ticket");
  const made = Date.now();
  if (!(await theStore().put(t(ticket), 0, JSON.stringify({ place, who, by: mark, made, used: null } satisfies Slip), made + TICKET))) throw new Refused("busy");
  return { ticket, until: made + TICKET };
}

type Behind = { place: string; link: string } | { place: string; slip: Slip; version: number };

/** What stands behind such a link, or behind the one that a trainer keeps. Looking does not use it up. */
async function behind(given: unknown): Promise<Behind> {
  if (typeof given !== "string") throw new Refused("nothing");
  if (isPass(given)) {
    const { place, mark } = await readPass(given);
    return { place, link: mark };
  }
  const line = (await isOurs("ticket", given)) ? await theStore().get(t(given)) : null;
  if (!line) throw new Refused("nothing");
  const slip = JSON.parse(line.data) as Slip;
  return { place: slip.place, slip, version: line.version };
}

/** The keys to which one more may be added, as long as whoever made the link still belongs there. */
function lets(group: Kept, b: Behind): { keys: string[]; me: Kept["people"][number] | null } {
  const me = ("slip" in b && b.slip.who && group.people.find((p) => p.id === b.slip.who)) || null;
  const { keys, cut } = me ?? group;
  const good = "link" in b ? !!group.link && same(group.link.mark, b.link) : (!b.slip.who || !!me) && has(keys, b.slip.by) && b.slip.made > cut;
  if (!good) throw new Refused("nothing");
  return { keys, me };
}

export async function ticketFor(input: Input): Promise<Ticket> {
  const b = await behind(input.with);
  if ("slip" in b && b.slip.used) throw new Refused("nothing");
  const { group } = await read(b.place);
  return { kind: group.kind, name: group.name, place: b.place, me: lets(group, b).me?.name ?? null };
}

/** Lets a device in with a key of its own. The same device may ask twice, another one may not. */
export async function enter(input: Input): Promise<In<LeadView | MyView>> {
  const key = clean.key(input.key);
  const mark = print("key", key);
  const b = await behind(input.with);
  if ("slip" in b) {
    if (b.slip.used && !same(b.slip.used, mark)) throw new Refused("nothing");
    // Of two devices at the same moment only one gets it.
    if (!b.slip.used && !(await theStore().put(t(input.with as string), b.version, JSON.stringify({ ...b.slip, used: mark } satisfies Slip), b.slip.made + TICKET))) throw new Refused("nothing");
  }
  const { group, out, version } = await change(b.place, (group) => {
    const { keys, me } = lets(group, b);
    if (!has(keys, mark)) {
      // The oldest one makes room, but never the one that has just made the link.
      if (keys.length >= DEVICES) keys.splice(keys.findIndex((k) => !("slip" in b) || k !== b.slip.by), 1);
      keys.push(mark);
    }
    return me;
  });
  return { view: out ? myView(group, out, b.place) : leadView(group, version), pass: await passOf(b.place, key) };
}

/** From now on the key of this device opens nothing. The place in the class stays for the other devices. */
export async function forgetDevice(pass: string): Promise<void> {
  const { place, mark } = await readPass(pass);
  await change(place, (group) => {
    const { keys } = keysWith(group, mark);
    keys.splice(keys.findIndex((k) => same(k, mark)), 1);
  });
}
