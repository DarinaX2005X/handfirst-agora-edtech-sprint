// Lays a run beside the truth. Pure: the same run always gives the same remarks.

import type { AedState } from "@/body/types";
import type { FactId } from "@/shared/types";
import type { Said } from "@/learn/schema";
import type { Around, Deed, Duty, Judgement, StateId, Truth, Weight } from "./schema";

export interface DeedLog {
  readonly t: number;
  readonly do: Deed;
  /** How long it was held, or how long the row of repeats took. */
  readonly seconds?: number;
  readonly times?: number;
  readonly facts?: readonly FactId[];
}

export interface StateLog {
  readonly t: number;
  readonly state: StateId;
}

/** What was around the player from this second on. */
export interface AroundLog {
  readonly t: number;
  readonly aed?: AedState;
  readonly alone?: boolean;
  readonly danger?: boolean;
  readonly doctor?: boolean;
  readonly crew?: boolean;
}

export interface RunLog {
  readonly states: readonly StateLog[];
  readonly around?: readonly AroundLog[];
  readonly deeds: readonly DeedLog[];
  readonly end: number;
}

export type RemarkKind = "done" | "late" | "wrong-measure" | "wrong-order" | "missing" | Judgement;

export interface Remark {
  readonly kind: RemarkKind;
  /** The duty or the deed it is about. */
  readonly about: string;
  readonly weight: Weight;
  readonly t?: number;
  /** Seconds between the moment it was due and the moment it was done. */
  readonly after?: number;
  readonly state?: StateId;
  readonly say?: Said;
}

export interface Judged {
  readonly remarks: readonly Remark[];
  /** What went right, in the order in which it happened. */
  readonly good: readonly Remark[];
  /** The one thing to work on next, if there is any. */
  readonly next?: Remark;
  readonly factsMissing: readonly FactId[];
}

type Span = { readonly state: StateId; readonly from: number; readonly to: number };

const spans = (run: RunLog): Span[] =>
  run.states.map((s, i) => ({ state: s.state, from: s.t, to: run.states[i + 1]?.t ?? run.end }));

const aroundAt = (run: RunLog, t: number): AroundLog =>
  (run.around ?? []).reduce<AroundLog>((acc, a) => (a.t <= t ? { ...acc, ...a } : acc), { t: 0 });

const matches = (want: Around | undefined, now: AroundLog): boolean => {
  if (!want) return true;
  const aed = now.aed ?? "absent";
  return (
    (want.aed === undefined || (Array.isArray(want.aed) ? want.aed.includes(aed) : aed === "absent")) &&
    (want.alone === undefined || want.alone === (now.alone ?? true)) &&
    (want.danger === undefined || want.danger === (now.danger ?? false)) &&
    (want.doctor === undefined || want.doctor === (now.doctor ?? false)) &&
    (want.crew === undefined || want.crew === (now.crew ?? false))
  );
};

/** The first second at which a duty was due: its state held and its circumstances were true. */
function dueAt(duty: Duty, run: RunLog): { t: number; state: StateId; to: number } | undefined {
  for (const span of spans(run)) {
    if (!duty.when.includes(span.state)) continue;
    const moments = [span.from, ...(run.around ?? []).map((a) => a.t).filter((t) => t > span.from && t < span.to)].sort((a, b) => a - b);
    const t = moments.find((m) => matches(duty.around, aroundAt(run, m)));
    if (t !== undefined) return { t, state: span.state, to: span.to };
  }
  return undefined;
}

const BAD: Readonly<Record<Judgement, Weight>> = { useless: 1, harmful: 2, never: 3 };
const RANK: Readonly<Record<RemarkKind, number>> = { never: 0, missing: 1, harmful: 2, late: 3, "wrong-measure": 4, "wrong-order": 5, useless: 6, done: 7 };

export function judge(truth: Truth, run: RunLog): Judged {
  const deeds = [...run.deeds].sort((a, b) => a.t - b.t);
  const stateAt = (t: number): StateId | undefined => [...run.states].reverse().find((s) => s.t <= t)?.state;
  const remarks: Remark[] = [];
  const good: Remark[] = [];
  const doneAt = new Map<string, number>();

  for (const duty of truth.duties) {
    const due = dueAt(duty, run);
    if (!due) continue;
    const fits = deeds.filter((d) => duty.do.includes(d.do) && (d.t >= due.t || d.t + (d.seconds ?? 0) >= due.t));
    const hits = duty.all ? duty.do.map((d) => fits.find((x) => x.do === d)) : [fits[0]];
    const first = hits[0];
    const base = { about: duty.id, weight: duty.weight, state: due.state };

    if (!first || hits.some((h) => h === undefined)) {
      // Too short a time to blame anybody for: the state was over before the duty was late.
      const allowed = duty.within?.good ?? 20;
      const waited = duty.within && typeof duty.within.from === "object" ? run.end - (doneAt.get(duty.within.from.duty) ?? run.end) : due.to - due.t;
      if (waited > allowed) remarks.push({ ...base, kind: "missing", t: due.t, say: duty.missing });
      continue;
    }

    const t = Math.max(...hits.map((h) => h?.t ?? 0));
    doneAt.set(duty.id, t);
    const zero = duty.within && typeof duty.within.from === "object" ? doneAt.get(duty.within.from.duty) : due.t;
    const after = zero === undefined ? undefined : Math.max(0, t - zero);
    const found: Remark = { ...base, kind: "done", t, ...(after === undefined ? {} : { after }) };

    if (duty.after?.some((id) => (doneAt.get(id) ?? Infinity) > t && truth.duties.some((d) => d.id === id && dueAt(d, run)))) {
      remarks.push({ ...found, kind: "wrong-order", say: duty.badly ?? duty.missing });
    } else if (duty.within && after !== undefined && after > duty.within.late) {
      remarks.push({ ...found, kind: "late", say: duty.badly ?? duty.missing });
    } else if (duty.dose && !doseFits(duty, first)) {
      remarks.push({ ...found, kind: "wrong-measure", say: duty.badly ?? duty.missing });
    } else good.push(found);
  }

  for (const deed of deeds) {
    const state = stateAt(deed.t);
    const verdict = truth.verdicts.find(
      (v) => v.do === deed.do && (v.when === "any" || (state !== undefined && v.when.includes(state))) && !(v.unless && matches(v.unless, aroundAt(run, deed.t))),
    );
    if (verdict && !remarks.some((r) => r.about === deed.do && r.kind === verdict.is))
      remarks.push({ kind: verdict.is, about: deed.do, weight: BAD[verdict.is], t: deed.t, ...(state ? { state } : {}), say: verdict.because });
  }

  remarks.sort((a, b) => b.weight - a.weight || RANK[a.kind] - RANK[b.kind] || (a.t ?? 0) - (b.t ?? 0));
  const told = new Set(deeds.flatMap((d) => d.facts ?? []));
  return {
    remarks,
    good: good.sort((a, b) => (a.t ?? 0) - (b.t ?? 0)),
    ...(remarks[0] ? { next: remarks[0] } : {}),
    factsMissing: deeds.some((d) => d.do === "call-ambulance") ? truth.tell.filter((f) => !told.has(f)) : [],
  };
}

/** Only what a log of times and seconds can show. Depth and pauses come from the model of the body. */
function doseFits(duty: Duty, deed: DeedLog): boolean {
  const dose = duty.dose;
  if (!dose) return true;
  if (dose.times && deed.times !== undefined && (deed.times < dose.times[0] || deed.times > dose.times[1])) return false;
  if (dose.seconds && deed.seconds !== undefined && (deed.seconds < dose.seconds[0] || deed.seconds > dose.seconds[1])) return false;
  if (dose.perMinute && deed.times && deed.seconds) {
    const rate = (deed.times / deed.seconds) * 60;
    if (rate < dose.perMinute[0] || rate > dose.perMinute[1]) return false;
  }
  return true;
}
