import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Store } from "./store";

type Line = { version: number; until: number; data: string };

/**
 * For one computer: every record is a file. One process may write at a time, which is how the local
 * version runs. The routes of Next are separate bundles, so what they share hangs on `globalThis`.
 */
const shared = globalThis as unknown as {
  handfirstFiles?: { lines: Map<string, Promise<unknown>>; counts: Map<string, { n: number; until: number }>; swept: number };
};
const state = (shared.handfirstFiles ??= { lines: new Map(), counts: new Map(), swept: 0 });
const HOUR = 3_600_000;

export function fileStore(folder: string): Store {
  const root = path.resolve(/* turbopackIgnore: true */ process.cwd(), folder);
  const file = (key: string) => path.join(root, `${key.replace(":", "-")}.json`);

  const read = async (key: string): Promise<Line | null> => {
    let line: Line;
    try {
      line = JSON.parse(await readFile(file(key), "utf8")) as Line;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
    if (line.until > Date.now()) return line;
    await rm(file(key), { force: true });
    return null;
  };

  /** One after another for each record. */
  const alone = <T>(key: string, work: () => Promise<T>): Promise<T> => {
    const id = file(key);
    const before = state.lines.get(id) ?? Promise.resolve();
    const mine = before.then(work, work);
    const end = mine.catch(() => undefined);
    state.lines.set(id, end);
    void end.then(() => state.lines.get(id) === end && state.lines.delete(id));
    return mine;
  };

  /** Deletes what is over, also when nobody asks for it any more. */
  const sweep = async () => {
    if (Date.now() - state.swept < HOUR) return;
    state.swept = Date.now();
    for (const name of await readdir(root).catch(() => [] as string[])) {
      const key = name.replace(/\.json$/, "").replace("-", ":");
      if (name.endsWith(".json")) await alone(key, () => read(key)).catch(() => null);
    }
  };

  return {
    get: (key) => {
      void sweep();
      return alone(key, () => read(key));
    },
    put: (key, was, data, until) =>
      alone(key, async () => {
        const now = await read(key);
        if ((now?.version ?? 0) !== was) return false;
        await mkdir(root, { recursive: true });
        // Written beside it and then moved, so that a stop in the middle never leaves half a record.
        const fresh = `${file(key)}.${process.pid}.new`;
        await writeFile(fresh, JSON.stringify({ version: was + 1, until, data } satisfies Line));
        await rename(fresh, file(key));
        return true;
      }),
    drop: (key) => alone(key, () => rm(file(key), { force: true })),
    async count(key, seconds) {
      const now = Date.now();
      if (state.counts.size > 5000) for (const [k, c] of state.counts) if (c.until < now) state.counts.delete(k);
      const c = state.counts.get(key);
      if (c && c.until > now) return ++c.n;
      state.counts.set(key, { n: 1, until: now + seconds * 1000 });
      return 1;
    },
  };
}
