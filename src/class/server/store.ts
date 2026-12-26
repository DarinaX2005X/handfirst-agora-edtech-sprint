import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Client, InValue } from "@libsql/client";

/**
 * All that the server part needs from a place to keep things. A record is a text with a version. It is
 * written only when nobody else has written since it was read, and nobody can read it after `until`.
 */
export interface Store {
  get(key: string): Promise<{ version: number; data: string } | null>;
  /** `was` is the version that was read, 0 when there was nothing. False: somebody was faster. */
  put(key: string, was: number, data: string, until: number): Promise<boolean>;
  drop(key: string): Promise<void>;
  /** Adds one and tells how many there have been since the count began. It begins anew after `seconds`. */
  count(key: string, seconds: number): Promise<number>;
  /** Deletes everything that is over. */
  clean(): Promise<void>;
}

/** Keys are made here and never taken from a request as they come. */
export const KEY = /^[a-z]:[A-Za-z0-9_-]{4,64}$/;

/** A copy of the site without a place that lasts. It says so instead of losing a class. */
export class Nowhere extends Error {}
/** The place exists, but it is closed until next month. Nothing in it is lost. */
export class Spent extends Error {}

export interface Statement {
  sql: string;
  args: InValue[];
}
export interface Answer {
  rows: Record<string, unknown>[];
  /** How many rows the statement has written. */
  changed: number;
}
/** Sends statements to the database, all of them together or none, and gives back an answer to each. */
export type Ask = (statements: Statement[]) => Promise<Answer[]>;

/**
 * Everything is in one table, a record of the interface in each row. The end is a number of milliseconds and
 * is held against the clock of the site, the same one that has set it.
 */
const TABLE = [
  "CREATE TABLE IF NOT EXISTS handfirst_kept (key TEXT PRIMARY KEY, version INTEGER NOT NULL, until INTEGER NOT NULL, data TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS handfirst_kept_until ON handfirst_kept (until)",
];
const GET = "SELECT version, data FROM handfirst_kept WHERE key = ?1 AND until > ?2";
/**
 * Nothing may be there yet. What is over counts as nothing. Whether a write was taken is told by the number of
 * rows and never by RETURNING: a file gives those rows back before it has really kept them.
 */
const FIRST = `INSERT INTO handfirst_kept (key, version, until, data) VALUES (?1, 1, ?3, ?4)
  ON CONFLICT (key) DO UPDATE SET version = 1, until = excluded.until, data = excluded.data WHERE handfirst_kept.until <= ?2`;
const NEXT = "UPDATE handfirst_kept SET version = version + 1, until = ?3, data = ?4 WHERE key = ?1 AND until > ?2 AND version = ?5";
const DROP = "DELETE FROM handfirst_kept WHERE key = ?1";
const COUNT = `INSERT INTO handfirst_kept (key, version, until, data) VALUES (?1, 1, ?3, '')
  ON CONFLICT (key) DO UPDATE SET version = CASE WHEN until > ?2 THEN version + 1 ELSE 1 END, until = CASE WHEN until > ?2 THEN until ELSE excluded.until END`;
const COUNTED = "SELECT version FROM handfirst_kept WHERE key = ?1";
const CLEAN = "DELETE FROM handfirst_kept WHERE until <= ?1";

const words = (e: unknown) => (e instanceof Error ? `${(e as { code?: unknown }).code ?? ""} ${e.message}` : String(e));
const missing = (e: unknown) => /no such table/i.test(words(e));
/** Turso says so when what is free in a month is used up. */
const spent = (e: unknown) => /\bBLOCKED\b|(reads|writes) are blocked|operations are forbidden/i.test(words(e));
/** Somebody else is writing in this very moment, so the statement was not carried out. */
const taken = (e: unknown) => /SQLITE_BUSY|SQLITE_LOCKED|database is locked/i.test(words(e));
/** The request has not reached the database, or no answer came in time. */
const passing = (e: unknown) => !/SQLITE_|HTTP status 4\d\d/.test(words(e));

/**
 * SQLite, on a laptop in a file and on the published site at Turso. Each operation happens wholly or not at
 * all, and the condition on the version is checked by the database itself.
 */
export function sqlStore(ask: Ask): Store {
  /**
   * A question that did not reach the database is asked once more. Only a write is not: it may have arrived
   * all the same, and then a second one would be refused although the first was taken.
   */
  const run = async (statements: Statement[], again = true): Promise<Answer[]> => {
    let made = false;
    for (let turn = 1; ; turn++) {
      try {
        return await ask(statements);
      } catch (e) {
        if (spent(e)) throw new Spent("What is free at Turso is used up for this month");
        if (missing(e) && !made) {
          made = true;
          await run(TABLE.map((sql) => ({ sql, args: [] })));
        } else if (taken(e) && turn < 8) await new Promise((go) => setTimeout(go, 10 * turn + Math.random() * 20));
        else if (again && passing(e)) again = false;
        else throw e;
      }
    }
  };
  return {
    async get(key) {
      const [{ rows: [row] }] = await run([{ sql: GET, args: [key, Date.now()] }]);
      return row ? { version: Number(row.version), data: String(row.data) } : null;
    },
    async put(key, was, data, until) {
      const args = [key, Date.now(), Math.round(until), data];
      const [{ changed }] = await run([was === 0 ? { sql: FIRST, args } : { sql: NEXT, args: [...args, was] }], false);
      return changed === 1;
    },
    async drop(key) {
      await run([{ sql: DROP, args: [key] }]);
    },
    async count(key, seconds) {
      const now = Date.now();
      const [, { rows: [row] }] = await run([{ sql: COUNT, args: [key, now, now + seconds * 1000] }, { sql: COUNTED, args: [key] }]);
      return Number(row.version);
    },
    async clean() {
      await run([{ sql: CLEAN, args: [Date.now()] }]);
    },
  };
}

/** How a client of libSQL is asked. One statement goes by itself, several go as one transaction. */
export const asking =
  (client: () => Promise<Client>): Ask =>
  async (statements) => {
    const db = await client();
    const all = statements.length === 1 ? [await db.execute(statements[0])] : await db.batch(statements, "write");
    return all.map((r) => ({ rows: r.rows as unknown as Answer["rows"], changed: r.rowsAffected }));
  };

/** So long one question may take. */
const PATIENCE = 6000;

/**
 * Opens the database at the first question. The published site talks to Turso with plain requests, so no
 * connection has to be kept open between two visits. The part that reads files is only loaded on a laptop.
 */
export function openStore(url: string, authToken?: string): Store {
  let client: Promise<Client> | null = null;
  const open = async (): Promise<Client> => {
    if (/^file:/.test(url)) {
      // Several copies of the server may write into the same file. Each waits for its turn, and readers stop nobody.
      const file = (await import("@libsql/client/sqlite3")).createClient({ url, timeout: 5000, concurrency: 1 });
      await file.execute("PRAGMA journal_mode = WAL");
      return file;
    }
    try {
      const { createClient } = await import("@libsql/client/http");
      return createClient({ url, authToken, fetch: (to: Request | string, more?: RequestInit) => fetch(to, { ...more, cache: "no-store", signal: AbortSignal.timeout(PATIENCE) }) });
    } catch {
      // What the client says may quote the address.
      throw new Nowhere("TURSO_DATABASE_URL is not the address of a database");
    }
  };
  return sqlStore(
    asking(() => {
      // What could not be opened now is opened anew with the next question.
      client ??= open().catch((e) => {
        client = null;
        throw e;
      });
      return client;
    }),
  );
}

/** Vercel puts the name of a connection in front of both when somebody gives it one. */
function turso(): { url: string; token?: string } | null {
  const name = Object.keys(process.env).find((k) => k === "TURSO_DATABASE_URL") ?? Object.keys(process.env).find((k) => k.endsWith("_TURSO_DATABASE_URL"));
  const url = name && process.env[name];
  return url ? { url, token: process.env[name.replace(/DATABASE_URL$/, "AUTH_TOKEN")] } : null;
}

let store: Store | null = null;

export function theStore(): Store {
  if (store) return store;
  const at = turso();
  if (at) store = openStore(at.url, at.token);
  // The disk of a function on Vercel is thrown away after each request.
  else if (process.env.VERCEL) throw new Nowhere("TURSO_DATABASE_URL is missing");
  else {
    const folder = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.HANDFIRST_DATA ?? ".data");
    mkdirSync(folder, { recursive: true });
    store = openStore(`file:${path.join(folder, "classes.db").replaceAll("\\", "/")}`);
  }
  return store;
}

/** For tests. */
export function setStore(other: Store | null) {
  store = other;
}
