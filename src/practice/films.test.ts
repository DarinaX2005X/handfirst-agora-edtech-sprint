import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { judgeFor, judgeRecording } from "./judges";
import type { Look, PracticeId } from "./types";

/** One uncut stretch of a film: points of the body, the drift of the picture, and the compressions a person has marked in it. */
interface Stretch {
  aspect: number;
  marks: number[];
  /** Moments at a cut of the film, where a compression may be seen or not. */
  either: number[];
  looks: Look[];
}

const folder = new URL("./films/", import.meta.url);

/** The learner is seen for a moment before beginning; a film begins in the middle of things. */
function withStart(looks: Look[]): Look[] {
  const before = Array.from({ length: 30 }, (_, i) => ({ ...looks[0], t: -(30 - i) * 33 }));
  return [...before, ...looks];
}

/** A practice lasts longer than these pieces: the same piece again and again, of which only the first round is compared. */
function goesOn(looks: Look[]): Look[] {
  const length = looks[looks.length - 1].t - looks[0].t + 40;
  return [0, 1, 2].flatMap((round) => looks.map((l) => ({ ...l, t: l.t + round * length, ...(l.at === undefined ? {} : { at: l.at + round * length }) })));
}

function compare(practice: PracticeId, { aspect, marks, either, looks }: Stretch): { real: number; missed: number; extra: number; off: number[] } {
  const { result } = judgeRecording({ format: 1, practice, way: "camera", from: "film", aspect, looks: withStart(goesOn(looks)) });
  const free = result.reps.map((r) => r.at).filter((at) => at <= looks[looks.length - 1].t);
  const off: number[] = [];
  let missed = 0;
  for (const mark of marks) {
    const near = free.reduce((best, at, i) => (Math.abs(at - mark) < Math.abs((free[best] ?? Infinity) - mark) ? i : best), -1);
    if (near >= 0 && Math.abs(free[near] - mark) < 250) off.push(free.splice(near, 1)[0] - mark);
    else missed++;
  }
  const extra = free.filter((at) => !either.some((e) => Math.abs(e - at) < 300)).length;
  return { real: marks.length, missed, extra, off };
}

const films = readdirSync(folder).filter((f) => f.endsWith(".json.gz"));
const read = (name: string) => JSON.parse(gunzipSync(readFileSync(new URL(name, folder))).toString()) as Stretch[];
/** Films in which people talk, wave or treat a wound, and nobody presses. */
const WITHOUT = ["talking.json.gz", "treating-a-wound.json.gz"];

describe("compressions in films of real people", () => {
  it.each(WITHOUT)("counts nothing in %s", (name) => {
    for (const stretch of read(name)) expect(compare("compressions", stretch).extra).toBe(0);
  });

  const total = { real: 0, missed: 0, extra: 0, seconds: 0 };
  it.each(films.filter((f) => !WITHOUT.includes(f)))("counts %s", (name) => {
    for (const stretch of read(name)) {
      const { real, missed, extra, off } = compare("compressions", stretch);
      total.real += real;
      total.missed += missed;
      total.extra += extra;
      total.seconds += stretch.looks[stretch.looks.length - 1].t / 1000;
      expect(extra).toBe(0);
      expect(missed).toBeLessThanOrEqual(1);
      for (const o of off) expect(Math.abs(o)).toBeLessThan(150);
    }
  });

  it("runs ahead of the models, and counts nothing until they have seen somebody", () => {
    const [stretch] = read("beside-the-doll.json.gz");
    const without = (from: number) => stretch.looks.map((l) => (l.t < from ? { ...l, pose: null, looked: false as const } : l));
    expect(compare("compressions", { ...stretch, looks: without(Infinity) }).missed).toBe(stretch.marks.length);
    // Halfway the first model arrives, and what was done before is added.
    const { missed, extra } = compare("compressions", { ...stretch, looks: without(6000) });
    expect(missed).toBeLessThanOrEqual(1);
    expect(extra).toBe(0);
  });

  it("shows the first pushes together as soon as somebody has been seen making them, and then every one", () => {
    const [stretch] = read("beside-the-doll.json.gz");
    const { events, result } = judgeRecording({ format: 1, practice: "compressions", way: "camera", from: "film", aspect: stretch.aspect, looks: withStart(stretch.looks) });
    const told = events.flatMap((e) => (e.type === "rep" ? [e] : []));
    expect(told[0].at).toBeLessThan(stretch.marks[4]);
    const known = events.findIndex((e) => e.type === "recount" && e.reps.length > 0);
    expect(known).toBeGreaterThanOrEqual(0);
    const list = events.slice(known).reduce<number>((n, e) => (e.type === "recount" ? e.reps.length : e.type === "rep" ? n + 1 : n), 0);
    expect(list).toBe(result.reps.length);
  });

  /** A busy device: only every so many pictures arrive, and the movement in between is in the next one. */
  const thinned = (looks: Look[], every: number, from: number, to: number): Look[] => {
    let sum: number[] | null = null;
    return looks.flatMap((l, i) => {
      if (l.t < from || l.t >= to) return [l];
      if (l.flow) sum = l.flow.map((v, k) => (k % 2 ? v : v + (sum?.[k] ?? 0)));
      if (i % every) return [];
      const flow = sum ?? undefined;
      sum = null;
      return [{ ...l, flow }];
    });
  };

  it("says that the device is too busy, and never calls that a pause", () => {
    const [stretch] = read("beside-the-doll.json.gz");
    const looks = withStart(thinned(stretch.looks, 6, 9200, 12400));
    const { events, result } = judgeRecording({ format: 1, practice: "compressions", way: "camera", from: "film", aspect: stretch.aspect, looks });
    expect(events.some((e) => e.type === "sight" && !e.enough && e.trouble.includes("busy"))).toBe(true);
    expect(result.pauses).toHaveLength(0);
    // Before and after it the pushes are counted.
    expect(result.reps.filter((r) => r.at < 9200).length).toBe(5);
    expect(result.reps.filter((r) => r.at > 13500).length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the first pushes when the picture stops for a moment", () => {
    const [stretch] = read("beside-the-doll.json.gz");
    const judge = judgeFor("compressions", "camera", { aspect: stretch.aspect, target: null, length: null });
    const { marks } = stretch;
    let shown = 0;
    // Four pushes, three seconds without a picture, and on.
    const stop = marks[3] + 600;
    for (const look of withStart(stretch.looks).flatMap((l) => (l.t > stop && l.t < stop + 2600 ? [] : [l]))) {
      judge.look!(look);
      const count = judge.now.readings[0].value ?? 0;
      if (look.t > stop) expect(count).toBeGreaterThanOrEqual(Math.max(3, shown - 1));
      shown = count;
    }
    expect(shown).toBeGreaterThan(7);
  });

  /** A model that gives so many answers a second, each one late by as long as it took. The movement of every picture is there. */
  const slowly = (looks: Look[], answers: number): Look[] => {
    let sent = looks[0];
    return looks.map((l) => {
      if (l !== looks[0] && l.t - sent.t < 1000 / answers) return { ...l, pose: null, hands: [], looked: false as const };
      const { pose, hands, t: at } = sent;
      sent = l;
      return { ...l, pose, hands, at };
    });
  };

  it.each([10, 7, 5])("counts just as well with a model that answers %i times a second", (answers) => {
    let real = 0;
    let missed = 0;
    let extra = 0;
    for (const name of films)
      for (const stretch of read(name)) {
        const got = compare("compressions", { ...stretch, looks: slowly(stretch.looks, answers) });
        extra += got.extra;
        // A person is known after four or five pushes, and then the first ones are added. Shorter pieces end before.
        if (got.real < 5) continue;
        real += got.real;
        missed += got.missed;
      }
    expect(real).toBeGreaterThan(70);
    expect(extra).toBeLessThanOrEqual(1);
    expect(missed / real).toBeLessThan(0.05);
  });

  it("misses at most three in a hundred", () => {
    expect(total.real).toBeGreaterThan(80);
    expect(total.missed / total.real).toBeLessThan(0.03);
    console.info(`${total.real} compressions in ${Math.round(total.seconds)} seconds of film: ${total.missed} missed, ${total.extra} invented`);
  });
});
