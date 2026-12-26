import type { Lang } from "@/call/types";

/**
 * Many recordings in one file, because a hundred small requests take far longer than one large one:
 *
 *     4 bytes   the length of the table
 *     the table as JSON: { "<name of the file>": [start, length] }, counted from the end of the table
 *     the MP3 files, one after another
 */
export type Table = Record<string, [start: number, length: number]>;

/** public/voice/en.json: the name of a line, then the name of its file and its length in milliseconds. */
export type Manifest = Record<string, [id: string, ms: number]>;
/** A line to say. `key` is needed only when two people say the same words. */
export interface Wanted {
  text: string;
  key?: string;
}

/** Where a pack lies, also for a preload in the head of a page. */
export const packUrl = (name: string, lang: Lang) => `/api/voice/${name}.${lang}.bin`;

/** A short name for a sentence. tools/voice/speak.py makes the same one. */
export function wordsId(text: string, lang: Lang): string {
  let h = 0x811c9dc5;
  for (const c of `${lang} ${text.normalize("NFC")}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(36);
}

export interface Known {
  byKey: Map<string, [id: string, ms: number]>;
  byWords: Map<string, [id: string, ms: number]>;
}
export function knownFrom(m: Manifest): Known {
  const all = Object.entries(m);
  // Two people may say the same words. The second one's file has a number behind the name.
  return { byKey: new Map(all), byWords: new Map(all.map(([, r]): [string, [string, number]] => [r[0].split("-")[0], r]).reverse()) };
}
/** The recording that says these words. Without a key the words alone find it. */
export function find(k: Known, text: string | null, lang: Lang, key?: string): [id: string, ms: number] | null {
  const words = text === null ? null : wordsId(text, lang);
  const named = key ? k.byKey.get(key) : undefined;
  return (named && (words === null || named[0].split("-")[0] === words) ? named : words && k.byWords.get(words)) || null;
}

/** Puts the recordings of these lines into one file. `missing` are the lines that have none. */
export function pack(wanted: readonly Wanted[], known: Known, lang: Lang, read: (id: string) => Uint8Array): { body: Uint8Array<ArrayBuffer>; ids: string[]; missing: string[] } {
  const ids = new Set<string>();
  const missing: string[] = [];
  for (const { text, key } of wanted) {
    const r = find(known, text, lang, key);
    if (r) ids.add(r[0]);
    else missing.push(text);
  }
  const table: Table = {};
  const files: Uint8Array[] = [];
  let at = 0;
  for (const id of ids) {
    const file = read(id);
    table[id] = [at, file.length];
    files.push(file);
    at += file.length;
  }
  const head = new TextEncoder().encode(JSON.stringify(table));
  const body = new Uint8Array(4 + head.length + at);
  new DataView(body.buffer).setUint32(0, head.length, true);
  body.set(head, 4);
  let end = 4 + head.length;
  for (const f of files) {
    body.set(f, end);
    end += f.length;
  }
  return { body, ids: [...ids], missing };
}

/** Takes such a file apart. A file that was cut off on the way gives what has arrived whole. */
export function unpack(body: ArrayBuffer): Map<string, ArrayBuffer> {
  const out = new Map<string, ArrayBuffer>();
  if (body.byteLength < 4) return out;
  const head = new DataView(body).getUint32(0, true);
  if (4 + head > body.byteLength) return out;
  let table: Table;
  try {
    table = JSON.parse(new TextDecoder().decode(new Uint8Array(body, 4, head))) as Table;
  } catch {
    return out;
  }
  for (const [id, [start, length]] of Object.entries(table)) {
    const from = 4 + head + start;
    if (from + length <= body.byteLength) out.set(id, body.slice(from, from + length));
  }
  return out;
}
