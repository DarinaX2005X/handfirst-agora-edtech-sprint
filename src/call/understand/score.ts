import type { ActId, FactId, Lang, Understanding } from "../types";

/** How well the rules read sentences whose meaning was written down beforehand. */

export interface Example {
  text: string;
  asked: FactId | null;
  expect: {
    place?: { says: string; enough: boolean };
    happened?: string[];
    people?: number | "many";
    age?: { years?: number; group?: string };
    awake?: string;
    breathing?: string;
    bleeding?: string;
    danger?: string[];
    phone?: string;
  };
  unknown: FactId[];
  acts: ActId[];
  from: string;
}

export interface Tally {
  right: number;
  /** Said by the caller and not understood, or understood as something else. */
  missed: number;
  /** Understood without having been said. */
  made: number;
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().match(/[\p{L}\d]+/gu) ?? [];

export function samePlace(a: string, b: string): boolean {
  const skip = /^(the|a|at|in|on|o|tai|no|number|so|dia|chi|ngay|just)$/;
  const x = plain(a).filter((w) => !skip.test(w));
  const y = plain(b).filter((w) => !skip.test(w));
  if (!x.length || !y.length) return plain(a).join(" ") === plain(b).join(" ");
  const both = y.filter((w) => x.includes(w)).length;
  return (2 * both) / (x.length + y.length) >= 0.7;
}

/** The differences between what was meant and what was understood, one line each. */
export function differences(e: Example, u: Understanding): { fact: string; kind: "missed" | "wrong" | "made"; want: string; got: string }[] {
  const out: ReturnType<typeof differences> = [];
  const f = u.facts;
  const put = (fact: string, want: unknown, got: unknown, same: boolean) => {
    if (want === undefined && got === undefined) return;
    if (want !== undefined && got !== undefined && same) return;
    out.push({ fact, kind: got === undefined ? "missed" : want === undefined ? "made" : "wrong", want: JSON.stringify(want) ?? "", got: JSON.stringify(got) ?? "" });
  };
  const w = e.expect;
  put("place", w.place, f.place?.value, !!w.place && !!f.place && samePlace(f.place.value.says, w.place.says) && f.place.value.enough === w.place.enough);
  const set = (a?: string[]) => [...(a ?? [])].sort().join();
  put("happened", w.happened, f.happened?.value, set(w.happened) === set(f.happened?.value));
  put("people", w.people, f.people?.value, w.people === f.people?.value);
  put("age", w.age, f.age?.value, w.age?.years !== undefined ? Math.abs((f.age?.value.years ?? -9) - w.age.years) < 0.05 : f.age?.value.group === w.age?.group);
  put("awake", w.awake, f.awake?.value, w.awake === f.awake?.value);
  put("breathing", w.breathing, f.breathing?.value, w.breathing === f.breathing?.value);
  put("bleeding", w.bleeding, f.bleeding?.value, w.bleeding === f.bleeding?.value);
  put("danger", w.danger, f.danger?.value, set(w.danger) === set(f.danger?.value));
  put("phone", w.phone, f.phone?.value, w.phone === f.phone?.value);
  const list = (name: string, a: string[], b: string[]) => {
    for (const x of a) if (!b.includes(x)) out.push({ fact: `${name}:${x}`, kind: "missed", want: x, got: "" });
    for (const x of b) if (!a.includes(x)) out.push({ fact: `${name}:${x}`, kind: "made", want: "", got: x });
  };
  list("unknown", e.unknown ?? [], u.unknown);
  // These came after the sentences had been labelled.
  list("act", e.acts ?? [], u.acts.filter((a) => (e.acts ?? []).includes(a) || !["aed-shock", "aed-no-shock", "aed-clear", "no-change", "phone-dying", "ask-drink", "ask-move", "ask-drive", "baby-out", "cold", "despair", "breath-changed", "breaths-done", "sign-of-life", "foam", "ask-water", "ask-cord", "aed-coming", "naloxone", "pen-given", "ask-second-pen", "ask-drain", "ask-vomit"].includes(a)));
  return out;
}

export interface Score {
  sentences: number;
  /** Every fact of the sentence right and nothing invented. */
  allFacts: number;
  /** The same with everything else the caller does. */
  all: number;
  facts: Record<string, Tally>;
  acts: Tally;
  /** Mistakes that would lead to wrong help: awake or breathing the other way round, or life read as fine. */
  dangerous: number;
}

export function score(list: Example[], read: (e: Example) => Understanding): Score {
  const out: Score = { sentences: list.length, allFacts: 0, all: 0, facts: {}, acts: { right: 0, missed: 0, made: 0 }, dangerous: 0 };
  const names = ["place", "happened", "awake", "breathing", "people", "age", "bleeding", "danger", "phone"] as const;
  for (const n of names) out.facts[n] = { right: 0, missed: 0, made: 0 };
  for (const e of list) {
    const u = read(e);
    const d = differences(e, u);
    const wrongFacts = d.filter((x) => !x.fact.includes(":"));
    if (!wrongFacts.length) out.allFacts++;
    if (!d.length) out.all++;
    for (const n of names) {
      const x = wrongFacts.find((k) => k.fact === n);
      if (!x) {
        if (e.expect[n] !== undefined) out.facts[n].right++;
      } else if (x.kind === "made") out.facts[n].made++;
      else {
        out.facts[n].missed++;
        if (x.kind === "wrong") out.facts[n].made++;
      }
    }
    for (const x of d.filter((k) => k.fact.startsWith("act"))) out.acts[x.kind === "made" ? "made" : "missed"]++;
    out.acts.right += (e.acts ?? []).filter((a) => u.acts.includes(a)).length;
    const bad = (v?: string) => v === "none" || v === "odd" || v === "no";
    const fine = (v?: string) => v === "normal" || v === "yes";
    for (const n of ["awake", "breathing"] as const) {
      const a = e.expect[n];
      const b = u.facts[n]?.value;
      if ((bad(a) && fine(b)) || (fine(a) && bad(b))) out.dangerous++;
    }
  }
  return out;
}

export function parse(jsonl: string): Example[] {
  return jsonl.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l) as Example);
}

export function table(lang: Lang | string, s: Score): string {
  const pc = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "-");
  const rows = Object.entries({ ...s.facts, "other acts": s.acts }).map(([n, t]) => `${n.padEnd(12)} found ${pc(t.right, t.right + t.missed).padStart(4)} of ${String(t.right + t.missed).padStart(3)}   correct ${pc(t.right, t.right + t.made).padStart(4)}`);
  const sum = Object.values(s.facts).reduce((a, t) => ({ right: a.right + t.right, missed: a.missed + t.missed, made: a.made + t.made }), { right: 0, missed: 0, made: 0 });
  return [`${lang}: ${s.sentences} sentences, all facts right in ${pc(s.allFacts, s.sentences)}, everything right in ${pc(s.all, s.sentences)}, dangerous mistakes ${s.dangerous}`, ...rows, `${"all facts".padEnd(12)} found ${pc(sum.right, sum.right + sum.missed).padStart(4)} of ${String(sum.right + sum.missed).padStart(3)}   correct ${pc(sum.right, sum.right + sum.made).padStart(4)}`].join("\n");
}
