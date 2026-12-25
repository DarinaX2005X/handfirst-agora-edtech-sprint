import { describe, expect, it } from "vitest";
import { problems, standsOnOthers } from "@/learn/check";
import { STATES, TRUTHS, judge, type Truth } from "./index";
import type { RunLog } from "./judge";
import type { Within } from "./schema";

const all = Object.values(TRUTHS) as Truth[];

/** The model run of a truth as a log, followed until twenty seconds after its last deed. */
const model = (t: Truth): RunLog => {
  const last = Math.max(...t.model.deeds.map((d) => d.t + (d.seconds ?? 0)), ...t.model.states.map((s) => s.t));
  return {
    states: t.model.states,
    deeds: t.model.deeds,
    around: [{ t: 0, alone: false, ...pick(t) }],
    end: last + 5,
  };
};
const pick = (t: Truth) => (t.model.around?.danger ? { danger: true } : {});

describe("states", () => {
  it("are described in both languages with sources", () => expect(problems(STATES)).toEqual([]));
});

describe.each(all.map((t) => [t.id, t] as const))("%s", (_id, truth) => {
  it("has every sentence in both languages, with sources that exist", () => {
    expect(problems(truth)).toEqual([]);
  });

  it("rests every duty and every verdict on somebody other than us", () => {
    for (const d of truth.duties) expect(standsOnOthers(d.missing.by), d.id).toBe(true);
    for (const v of truth.verdicts) expect(standsOnOthers(v.because.by), v.do).toBe(true);
    for (const h of truth.hard) expect(standsOnOthers(h.noticed.by), h.to).toBe(true);
  });

  it("names only duties that exist", () => {
    const ids = truth.duties.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    const refs = truth.duties.flatMap((d) => [...(d.after ?? []), ...fromDuty(d.within)]);
    for (const r of refs) expect(ids).toContain(r);
  });

  it("does not praise and forbid the same deed in the same state", () => {
    for (const v of truth.verdicts) {
      const states = v.when === "any" ? truth.rules.map((r) => r.state) : v.when;
      for (const s of states) {
        const due = truth.duties.filter((d) => d.when.includes(s) && d.do.includes(v.do) && !v.unless);
        const nice = truth.welcome.filter((w) => w.do === v.do && w.when !== "any" && w.when.includes(s));
        expect([...due.map((d) => d.id), ...nice.map((w) => w.do)], `${v.do} in ${s}`).toEqual([]);
      }
    }
  });

  it("has nothing to criticise in the model run", () => {
    const r = judge(truth, model(truth));
    expect(r.remarks.filter((x) => x.weight >= 2)).toEqual([]);
    expect(r.good.length).toBeGreaterThan(2);
  });

  it("notices when nothing was done", () => {
    const r = judge(truth, { ...model(truth), deeds: [], end: 300 });
    expect(r.next?.kind).toBe("missing");
    expect(r.next?.weight).toBe(3);
    expect(r.next?.say?.en).toBeTruthy();
  });

  it("notices a forbidden act", () => {
    const m = model(truth);
    const r = judge(truth, { ...m, deeds: [...m.deeds, { t: 5, do: "put-in-mouth" }] });
    expect(r.remarks[0]?.about).toBe("put-in-mouth");
    expect(r.remarks[0]?.kind).toBe("never");
  });

  it("gives a yardstick that is written down as ours or as the guideline's", () => {
    for (const d of truth.duties) if (d.within) expect(d.within.good).toBeLessThan(d.within.late);
  });
});

const fromDuty = (w: Within | undefined): string[] => (w && typeof w.from === "object" ? [w.from.duty] : []);
