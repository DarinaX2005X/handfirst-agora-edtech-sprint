import { CHECKS } from "@/lessons/checks";
import type { Topic } from "@/lessons/checks/types";
import type { LessonId } from "@/lessons/types";
import type { FindingId, PracticeId, Way } from "@/practice/types";
import type { Mark } from "./learned";
import type { Run } from "./runs";
import type { Stay, Stays } from "./steps";

/**
 * Takes everything somebody has done here to another device, without an account and without a server: it stands in
 * the part of an address behind #, which a browser never sends anywhere. Packed so tightly that it fits into a code
 * for the camera of a phone.
 */
export interface Known {
  marks: readonly Mark[];
  runs: readonly Run[];
  stays: Stays;
}

/** The numbers of these stand in links that are out there. New ones come at the end, and none ever changes its place. */
const TOPICS: readonly Topic[] = ["compressions", "defibrillator-round", "child-compressions", "baby-compressions", "wound-pressure", "back-blows", "abdominal-thrusts", "baby-choking", "recovery-position", "call"];
const HOWS: readonly Mark["how"][] = ["lesson", "check", "call", "practice"];
const WAYS: readonly Way[] = ["camera", "phone", "led"];
const FINDINGS: readonly FindingId[] = ["count", "rate", "in-rhythm", "longest-pause", "straight-arms", "hands", "swung", "held-time", "lifted", "pad-places", "time-to-shock", "hands-off", "restart"];
const VERSION = 1;
const HEAD = "#take-";
/** So many bytes still make a code that a phone reads from a screen. */
export const FITS = 900;

/** A short number for the name of a check, the same on every device. */
export const sign = (id: string) => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) & 0xffff, 7) || 1;

class Pen {
  readonly bytes: number[] = [];
  put(value: number, size: number) {
    for (let i = size - 1; i >= 0; i--) this.bytes.push(Math.floor(value / 256 ** i) % 256);
  }
}
class Eye {
  at = 0;
  constructor(private readonly bytes: Uint8Array) {}
  get(size: number) {
    if (this.at + size > this.bytes.length) throw new Error("too short");
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 256 + this.bytes[this.at++];
    return value;
  }
  get over() {
    return this.at === this.bytes.length;
  }
}
const seconds = (at: number) => Math.floor(at / 1000);

/** `steps` are the steps of each lesson in their order, so that a step is a number and not a word. */
export function pack({ marks, runs, stays }: Known, steps: Partial<Record<LessonId, string[]>>): Uint8Array {
  const pen = new Pen();
  const own = marks.filter((m) => m.how !== "practice" && TOPICS.includes(m.topic));
  pen.put(own.length, 2);
  for (const m of own) {
    pen.put(TOPICS.indexOf(m.topic) * 16 + HOWS.indexOf(m.how) * 2 + (m.good ? 1 : 0), 1);
    pen.put(m.check ? sign(m.check) : 0, 2);
    pen.put(seconds(m.at), 5);
  }
  const done = runs.filter((r) => TOPICS.includes(r.practice));
  pen.put(done.length, 2);
  for (const r of done) {
    pen.put(TOPICS.indexOf(r.practice) * 16 + Math.max(0, WAYS.indexOf(r.way)) * 2 + (r.good ? 1 : 0), 1);
    pen.put(seconds(r.at), 5);
    const has = FINDINGS.filter((f) => r.values[f] !== undefined);
    pen.put(
      has.reduce((n, f) => n + 2 ** FINDINGS.indexOf(f), 0),
      2,
    );
    for (const f of has) {
      const v = r.values[f];
      pen.put(v === null || v === undefined ? 0xffff : Math.min(0xfffe, Math.max(0, Math.round(v * 100))), 2);
    }
  }
  const begun = (Object.entries(stays) as [LessonId, Stay][]).filter(([id, s]) => steps[id]?.includes(s.step));
  pen.put(begun.length, 1);
  for (const [id, s] of begun) {
    const all = steps[id]!;
    pen.put(TOPICS.indexOf(id) * 16 + all.indexOf(s.step), 1);
    pen.put(seconds(s.at), 5);
    pen.put(
      all.reduce((n, step, i) => n + (s.done.includes(step) ? 2 ** i : 0), 0),
      2,
    );
  }
  const sum = pen.bytes.reduce((a, b) => (a * 31 + b) % 65521, VERSION);
  return Uint8Array.from([VERSION, ...pen.bytes, sum >> 8, sum & 255]);
}

/** Null for everything that is not a whole and undamaged packet of ours. */
export function unpack(bytes: Uint8Array, steps: Partial<Record<LessonId, string[]>>): Known | null {
  try {
    if (bytes.length < 8 || bytes[0] !== VERSION) return null;
    const inner = bytes.slice(1, -2);
    if (inner.reduce((a, b) => (a * 31 + b) % 65521, VERSION) !== bytes[bytes.length - 2] * 256 + bytes[bytes.length - 1]) return null;
    const eye = new Eye(inner);
    // A clock that runs ahead must not bring practices out of the future.
    const time = () => Math.min(Date.now(), eye.get(5) * 1000);
    const marks = Array.from({ length: eye.get(2) }, (): Mark => {
      const head = eye.get(1);
      const check = eye.get(2);
      const topic = TOPICS[head >> 4];
      const how = HOWS[(head >> 1) & 7];
      if (!topic || !how) throw new Error("unknown");
      const known = check ? CHECKS.find((c) => sign(c.id) === check) : null;
      return { topic, how, good: !!(head & 1), at: time(), ...(known ? { check: known.id } : {}) };
    });
    const runs = Array.from({ length: eye.get(2) }, (): Run => {
      const head = eye.get(1);
      const practice = TOPICS[head >> 4] as PracticeId;
      const way = WAYS[(head >> 1) & 7];
      if (!practice || !way) throw new Error("unknown");
      const at = time();
      const mask = eye.get(2);
      const values: Run["values"] = {};
      for (const [i, f] of FINDINGS.entries())
        if (mask & (2 ** i)) {
          const v = eye.get(2);
          values[f] = v === 0xffff ? null : v / 100;
        }
      return { practice, at, way, good: !!(head & 1), values };
    });
    const stays: Stays = {};
    for (let i = eye.get(1); i > 0; i--) {
      const head = eye.get(1);
      const at = time();
      const mask = eye.get(2);
      const id = TOPICS[head >> 4] as LessonId;
      const all = steps[id];
      const step = all?.[head & 15];
      if (all && step) stays[id] = { step, at, done: all.filter((_, k) => mask & (2 ** k)) };
    }
    return eye.over ? { marks, runs, stays } : null;
  } catch {
    return null;
  }
}

/** What both devices know, together. Whatever one of them has already is not taken twice. */
export function joined(mine: Known, theirs: Known): Known & { came: number } {
  const same = (a: { at: number }, b: { at: number }) => seconds(a.at) === seconds(b.at);
  const marks = theirs.marks.filter((m) => !mine.marks.some((o) => o.topic === m.topic && o.how === m.how && same(o, m)));
  const runs = theirs.runs.filter((r) => !mine.runs.some((o) => o.practice === r.practice && same(o, r)));
  const stays: Stays = { ...mine.stays };
  let steps = 0;
  for (const [id, s] of Object.entries(theirs.stays) as [LessonId, Stay][]) {
    const own = stays[id];
    const done = [...new Set([...(own?.done ?? []), ...s.done])];
    if (own && done.length === own.done.length && seconds(own.at) >= seconds(s.at)) continue;
    steps++;
    // Where somebody stopped last is where he goes on.
    stays[id] = own && own.at > s.at ? { ...own, done } : { ...s, done };
  }
  const byTime = <T extends { at: number }>(all: T[]) => all.sort((a, b) => a.at - b.at);
  return { marks: byTime([...mine.marks, ...marks]), runs: byTime([...mine.runs, ...runs]), stays, came: marks.length + runs.length + steps };
}

const toText = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
export const hashOf = (bytes: Uint8Array) => HEAD + toText(bytes);
/** What an address brings along: undefined when it brings nothing, null when it is damaged. */
export function bytesIn(hash: string): Uint8Array | null | undefined {
  if (!hash.startsWith(HEAD)) return undefined;
  const text = hash.slice(HEAD.length);
  if (!/^[A-Za-z0-9_-]{8,60000}$/.test(text)) return null;
  try {
    return Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/** The newest part of it that still fits into a code. Whoever has done so much more takes the link, which carries all. */
export function fitting(known: Known, steps: Partial<Record<LessonId, string[]>>, most = FITS): Uint8Array {
  let { marks, runs } = known;
  let bytes = pack(known, steps);
  while (bytes.length > most && (marks.length || runs.length)) {
    if (runs.length > marks.length / 2) runs = runs.slice(Math.ceil(runs.length / 8));
    else marks = marks.slice(Math.ceil(marks.length / 8));
    bytes = pack({ ...known, marks, runs }, steps);
  }
  return bytes;
}
