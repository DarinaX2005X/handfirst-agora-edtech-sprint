import { createClient } from "@libsql/client/sqlite3";
import type { LeadView, MyView } from "../types";
import * as g from "./groups";
import { passOf, print } from "./pass";
import { asking, sqlStore } from "./store";

/**
 * For tests only: the same actions with the bare key of a device, or with "place.key", so that a test can say
 * who is asking without carrying passes around. The seal is put on here as the server would.
 */
const placeOf = (key: string) => print("place", key).slice(0, 22);
export const leadPass = (key: string) => passOf(placeOf(key), key);
export const myPass = (token: string) => passOf(...(token.split(".") as [string, string]));

export const make = async (input: g.Input): Promise<LeadView | MyView> => (await g.make(g.wanted(input))).view;
export const join = async (code: string, input: g.Input) => g.join(code, g.comer(input));
export const look = g.look;
export const lead = async (key: string) => (await g.lead(await leadPass(key))) as LeadView;
export const leadChange = async (key: string, input: g.Input) => g.leadChange(await leadPass(key), input);
export const leadEnd = async (key: string) => g.leadEnd(await leadPass(key));
export const me = async (token: string) => g.me(await myPass(token));
export const myChange = async (token: string, input: g.Input) => g.myChange(await myPass(token), input);
export const leave = async (token: string) => g.leave(await myPass(token));

/** The real database engine in the memory of the test, and a look at everything that lies in it. */
export function memory() {
  const db = createClient({ url: ":memory:" });
  const ask = asking(async () => db);
  return {
    ask,
    store: sqlStore(ask),
    /** Without the seal, which belongs to no class. `first` is what the keys begin with. */
    kept: async (first = "") => {
      const all = (await db.execute("SELECT name FROM sqlite_master WHERE name = 'handfirst_kept'")).rows.length ? (await db.execute("SELECT key, until, data FROM handfirst_kept ORDER BY key")).rows : [];
      return all.map((r) => ({ key: String(r.key), until: Number(r.until), data: String(r.data) })).filter((r) => r.key !== "s:seal" && r.key.startsWith(first));
    },
    close: () => db.close(),
  };
}
