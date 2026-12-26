/**
 * One emergency for two to six people around one cushion. The drill knows who does what now, what comes
 * next, and afterwards how long nobody pushed. That one number is what the whole team shares: it gets
 * smaller only when people speak to each other and are ready before they are needed.
 *
 * It has no clock and no screen of its own. Times are milliseconds on the clock of the camera.
 */

export type Job =
  /** Pushes on the cushion. */
  | "push"
  /** Kneels on the other side with the hands ready. */
  | "next"
  /** Speaks with the ambulance. */
  | "call"
  /** Brings the defibrillator and uses it. */
  | "fetch"
  /** Opens the door and brings the crew in. */
  | "door"
  /** Watches the hands and tells the speed. */
  | "watch"
  /** Keeps the place free. */
  | "room";

/** What stands under a name: the task, and for whoever is back with the defibrillator what they do with it. */
export type Label = Job | "lay" | "shock";

/** What one press on the screen says. */
export type Cue = "begin" | "said" | "back" | "on" | "shock";

export type Phase =
  /** Nobody has begun. */
  | "before"
  /** The clock runs and nobody has pushed yet. */
  | "first"
  | "run"
  /** The machine looks at the heart: nobody may touch. */
  | "away"
  | "over";

export type Fetch = "going" | "laying" | "looking" | "done";

/** The four things the ambulance asks for. */
export const QUESTIONS = 4;
/** No push for so long means that nobody pushes. */
export const STOP = 1500;
/** Milliseconds the machine looks before the shock can be given. */
const LOOKS = 3000;
/** So long before a change the next one gets ready. */
const READY = 9000;
/** Around a change the longest gap is looked for in this window. */
const WINDOW = { before: 3000, after: 16000 };

export interface Options {
  /** Milliseconds of one turn. In a real emergency people change every one to two minutes. */
  turn?: number;
}

export interface Push {
  at: number;
  side?: "left" | "right" | null;
}

export interface Button {
  by: string;
  cue: Cue;
}

export interface Now {
  phase: Phase;
  /** Milliseconds since the beginning. */
  clock: number;
  jobs: Record<string, Job>;
  pusher: string;
  next: string;
  /** Milliseconds until the change, when it is near; 0 when it is due and has not happened yet. */
  change: number | null;
  /** The turn is over, but the next one is still on the phone or on the way. */
  wait: string | null;
  /** The question the ambulance asks now, or null when everything has been said. */
  question: number | null;
  fetch: Fetch;
  /** At most two at the same time, each belongs to one person. */
  buttons: Button[];
  /** The shock was given and nobody has pushed since. */
  shocked: boolean;
  /** Milliseconds without a push, once that is long enough to say so. */
  still: number | null;
  /** How far it has come, 0 to 1. */
  part: number;
}

type Turn = { by: string; from: number };

export class Drill {
  readonly turn: number;
  private began: number | null = null;
  private ended: number | null = null;
  private now = 0;
  private pushes: Push[] = [];
  private readonly turns: Turn[] = [];
  private question = 0;
  private fetch: Fetch = "going";
  private lookedAt = 0;
  private shockAt: number | null = null;
  private due: number | null = null;
  private k = 0;
  private whole = true;
  /** The tasks beside the cushion, and who has them. */
  private readonly spare = new Map<string, Job>();

  constructor(
    readonly people: readonly string[],
    options: Options = {},
  ) {
    if (people.length < 2 || people.length > 6) throw new Error("A team has two to six people");
    this.turn = options.turn ?? (people.length > 3 ? 30_000 : 40_000);
  }

  private get many() {
    return this.people.length;
  }
  private get pusher() {
    return this.people[this.k % this.many];
  }
  private get next() {
    return this.people[(this.k + 1) % this.many];
  }
  /** With two or three people the one who calls also takes over next; with more the hands stay free for that. */
  private get caller() {
    return this.people[this.many > 3 ? 2 : 1];
  }
  private get fetcher() {
    return this.people[Math.min(3, this.many - 1)];
  }
  private get called() {
    return this.question >= QUESTIONS;
  }

  begin(at: number) {
    if (this.began !== null) return;
    this.began = this.now = at;
    this.turns.push({ by: this.pusher, from: at });
  }

  /** A push was counted. It may come a moment after it happened. */
  push(p: Push) {
    if (this.began === null || this.ended !== null || p.at < this.began) return;
    this.pushes.push(p);
    this.now = Math.max(this.now, p.at);
    // The change has happened when somebody pushes on the other side, or after a gap.
    if (this.due !== null && p.at > this.due) {
      const before = this.pushes.at(-2);
      const other = p.side && before?.side && p.side !== before.side;
      if (other || !before || p.at - before.at > STOP) this.changed(p.at);
    }
  }

  /** The counting has thought again and gives the whole list anew. */
  recount(all: Push[]) {
    if (this.began !== null) this.pushes = all.filter((p) => p.at >= this.began!);
  }

  /** Every push so far, in milliseconds since the beginning. */
  marks(): number[] {
    return this.pushes.map((p) => p.at - (this.began ?? 0));
  }

  press(cue: Cue, at: number) {
    this.tick(at);
    if (cue === "begin") return this.begin(at);
    if (this.began === null || this.ended !== null) return;
    if (cue === "said" && !this.called) this.question++;
    else if (cue === "back" && this.fetch === "going") this.fetch = "laying";
    else if (cue === "on" && this.fetch === "laying") {
      this.fetch = "looking";
      this.lookedAt = at;
    } else if (cue === "shock" && this.fetch === "looking" && at - this.lookedAt >= LOOKS) {
      this.fetch = "done";
      this.shockAt = at;
      // Everybody has let go now anyway, so this is the moment at which a change costs nothing. Whoever
      // has a finger on the button cannot kneel ready at the same time.
      if (this.takesOver(at)) this.changed(at);
      else this.due = null;
    }
  }

  tick(at: number) {
    this.now = Math.max(this.now, at);
    if (this.began === null || this.ended !== null || this.fetch === "looking") return;
    const turn = this.turns.at(-1)!;
    const long = this.now - turn.from;
    if (this.due === null && long >= this.turn && this.free(this.next) && this.pushes.length) {
      if (this.fetch === "done" && this.k + 1 >= Math.max(3, this.many)) this.end(this.now);
      else this.due = this.now;
    }
    // Somebody has changed over so smoothly that there was no gap to be seen.
    if (this.due !== null && this.now - this.due > 7000 && !this.stands()) this.changed(this.due + 1);
  }

  end(at: number) {
    if (this.began !== null && this.ended === null) this.ended = Math.max(at, this.began);
  }

  /** Stopped by hand before the ambulance came. The way from the cushion to the button is nobody's gap. */
  stop() {
    if (this.ended !== null) return;
    this.whole = false;
    this.end(this.pushes.at(-1)?.at ?? this.now);
  }

  private free(who: string) {
    if (who === this.caller && !this.called) return false;
    return who !== this.fetcher || this.fetch === "done";
  }

  private changed(at: number) {
    this.k++;
    this.due = null;
    this.turns.push({ by: this.pusher, from: at });
  }

  /** Nobody pushes at this moment. */
  private stands() {
    const last = this.pushes.at(-1)?.at ?? this.began!;
    return this.now - last > STOP;
  }

  /** Whether somebody else pushes after the shock: not when hardly anybody is tired yet. */
  private takesOver(at: number) {
    return this.next !== this.fetcher && this.free(this.next) && at - this.turns.at(-1)!.from > this.turn / 3;
  }

  private jobs(): Record<string, Job> {
    // Whoever pushes after the shock kneels ready before the button is pressed.
    const near = this.changeIn() !== null || (this.fetch === "looking" && this.takesOver(this.now));
    const jobs: Record<string, Job> = {};
    const spare: string[] = [];
    for (const who of this.people) {
      if (who === this.pusher) jobs[who] = "push";
      else if (who === this.caller && !this.called) jobs[who] = "call";
      else if (who === this.fetcher && this.fetch !== "done") jobs[who] = "fetch";
      else if (who === this.next && (near || this.many < 4)) jobs[who] = "next";
      else spare.push(who);
    }
    // Whoever has such a task keeps it. A task that wanders from one to another is done by nobody.
    for (const who of [...this.spare.keys()]) if (!spare.includes(who)) this.spare.delete(who);
    for (const who of spare) {
      if (!this.spare.has(who)) this.spare.set(who, (["watch", "door"] as Job[]).find((j) => ![...this.spare.values()].includes(j)) ?? "room");
      jobs[who] = this.spare.get(who)!;
    }
    return jobs;
  }

  private changeIn(): number | null {
    if (this.began === null || this.ended !== null || this.fetch === "looking" || !this.free(this.next)) return null;
    if (this.due !== null) return 0;
    // The last turn ends with the ambulance and not with a change.
    if (this.fetch === "done" && this.k + 1 >= Math.max(3, this.many)) return null;
    const left = this.turn - (this.now - this.turns.at(-1)!.from);
    return left <= READY ? Math.max(0, left) : null;
  }

  look(): Now {
    const phase: Phase = this.began === null ? "before" : this.ended !== null ? "over" : this.fetch === "looking" ? "away" : this.pushes.length ? "run" : "first";
    const last = this.pushes.at(-1)?.at ?? this.began ?? this.now;
    const running = phase === "first" || phase === "run" || phase === "away";
    const buttons: Button[] = [];
    if (phase === "before") buttons.push({ by: this.pusher, cue: "begin" });
    if (running && phase !== "away" && !this.called) buttons.push({ by: this.caller, cue: "said" });
    if (running && (this.called || this.caller !== this.fetcher)) {
      if (this.fetch === "going") buttons.push({ by: this.fetcher, cue: "back" });
      if (this.fetch === "laying") buttons.push({ by: this.fetcher, cue: "on" });
      if (this.fetch === "looking" && this.now - this.lookedAt >= LOOKS) buttons.push({ by: this.fetcher, cue: "shock" });
    }
    const turns = Math.max(3, this.many);
    const inTurn = this.began === null ? 0 : Math.min(1, (this.now - this.turns.at(-1)!.from) / this.turn);
    return {
      phase,
      clock: this.began === null ? 0 : (this.ended ?? this.now) - this.began,
      jobs: this.jobs(),
      pusher: this.pusher,
      next: this.next,
      change: running ? this.changeIn() : null,
      wait: running && phase !== "away" && this.now - this.turns.at(-1)!.from >= this.turn && !this.free(this.next) ? this.next : null,
      question: running && !this.called ? this.question : null,
      fetch: this.fetch,
      buttons,
      shocked: this.shockAt !== null && last < this.shockAt,
      still: running && this.now - last > STOP ? this.now - last : null,
      part: phase === "over" ? 1 : Math.min(0.99, (this.k + inTurn) / turns),
    };
  }

  /** What happened, worked out once more from the whole list when everything is over. */
  outcome(): Outcome {
    const began = this.began ?? 0;
    const ended = this.ended ?? this.now;
    const pushes = [...this.pushes].filter((p) => p.at >= began && p.at <= ended + 500).sort((a, b) => a.at - b.at);
    const turns: Turn[] = this.turns.map((t, i) => (i ? { ...t, from: boundary(pushes, t.from, this.turns[i + 1]?.from ?? Number.POSITIVE_INFINITY) } : { ...t }));
    const by = (at: number) => turns.findLast((t) => at >= t.from - 1)?.by ?? turns[0].by;

    const gaps: Gap[] = [];
    const first = pushes[0]?.at ?? ended;
    if (first > began) gaps.push({ why: "first", at: 0, length: first - began, by: turns[0].by });
    for (let i = 1; i <= pushes.length && pushes.length; i++) {
      const a = pushes[i - 1].at;
      const b = pushes[i]?.at ?? ended;
      const shock = this.shockAt !== null && a <= this.shockAt && b >= this.shockAt;
      const turn = turns.find((t, k) => k > 0 && t.from > a && t.from <= b + 1);
      if (b - a <= STOP && !turn) continue;
      if (i === pushes.length && !shock && b - a <= STOP * 2) continue;
      gaps.push({ why: shock ? "shock" : turn ? "change" : "stop", at: a - began, length: b - a, by: turn?.by ?? by(b), from: by(a) });
    }
    const seconds = (ms: number) => Math.round(ms / 100) / 10;
    const long = gaps.filter((g) => g.length > STOP);
    return {
      whole: this.whole,
      lasted: seconds(ended - began),
      still: seconds(long.reduce((sum, g) => sum + g.length, 0)),
      gaps: gaps.map((g) => ({ ...g, at: seconds(g.at), length: seconds(g.length) })),
      shocked: this.shockAt === null ? null : seconds(this.shockAt - began),
      bars: pushes.map((p) => ({ at: seconds(p.at - began), by: by(p.at) })),
      each: this.people.map((id) => {
        const own = pushes.filter((p) => by(p.at) === id);
        return { id, pushes: own.length, rate: rateOf(own.map((p) => p.at)) };
      }),
    };
  }
}

export interface Gap {
  /** Before the first push, at a change, around the shock, or in the middle of a turn. */
  why: "first" | "change" | "shock" | "stop";
  at: number;
  length: number;
  /** Who pushed afterwards, and who before. */
  by: string;
  from?: string;
}

/** All times in seconds. */
export interface Outcome {
  /** False when somebody stopped the round: fewer seconds without a push are no better work then. */
  whole: boolean;
  lasted: number;
  still: number;
  gaps: Gap[];
  shocked: number | null;
  bars: { at: number; by: string }[];
  each: { id: string; pushes: number; rate: number | null }[];
}

/**
 * The first push of the next person. The cue on the screen and the counting are both a little late, so the
 * place is looked for in the list: where the side changes, or else at the longest gap near the cue.
 */
function boundary(pushes: Push[], cue: number, until: number): number {
  let best = cue;
  let long = -1;
  for (let i = 1; i < pushes.length; i++) {
    const a = pushes[i - 1];
    const b = pushes[i];
    // The change after this one is not looked for here.
    if (b.at < cue - WINDOW.before || a.at > cue + WINDOW.after || b.at >= until) continue;
    const other = !!a.side && !!b.side && a.side !== b.side;
    const weight = other ? 1e6 - Math.abs(b.at - cue) : b.at - a.at;
    if (weight > long) {
      long = weight;
      best = b.at;
    }
  }
  return best;
}

/** The usual speed of somebody, without the gaps. */
function rateOf(times: number[]): number | null {
  const steps = times
    .slice(1)
    .map((t, i) => t - times[i])
    .filter((d) => d <= STOP)
    .sort((a, b) => a - b);
  return steps.length < 8 ? null : Math.round(60_000 / steps[steps.length >> 1]);
}
