import { createTeam } from "@/practice";
import type { FailureCode, Practice, PracticeState } from "@/practice/types";
import type { Cue, Push } from "./drill";

/**
 * Where the pushes of a team come from: the camera, an example that was written down, or nothing at all.
 * Everything is told on one clock in milliseconds, the clock of the source.
 */
export interface Feed {
  readonly kind: "camera" | "example" | "none";
  /** The picture of the camera, to show that it sees enough. */
  readonly video?: HTMLVideoElement;
  /** The state of the practice behind it, for everything that can go wrong with a camera. */
  readonly practice?: Practice;
  clock(): number;
  onPush(listener: (p: Push) => void): () => void;
  onRecount(listener: (all: Push[]) => void): () => void;
  /** Only the example presses by itself. */
  onCue(listener: (cue: Cue) => void): () => void;
  /** Off for good. */
  end(): void;
}

const off = () => undefined;

/** Without a camera: the screen leads, the speed can be heard, and nothing is measured. */
export function noFeed(): Feed {
  return { kind: "none", clock: () => performance.now(), onPush: () => off, onRecount: () => off, onCue: () => off, end: off };
}

/**
 * The camera of the laptop. It goes on only by the press that calls this, and off as soon as the round is
 * over, the page is left or the tab is hidden. The picture stays in the browser.
 */
export function cameraFeed(onGone: (why: FailureCode | null) => void): Feed {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const practice = createTeam({ video });
  // The picture tells its own time; between two pictures the clock of the page goes on.
  let shift = Number.POSITIVE_INFINITY;
  let ended = false;
  const offs: (() => void)[] = [
    practice.onSight((s) => {
      shift = Math.min(shift, performance.now() - s.at);
    }),
    practice.onState((s: PracticeState) => {
      if (s.stage === "failed") onGone(s.failure);
    }),
  ];
  const end = () => {
    if (ended) return;
    ended = true;
    practice.close();
    const stream = video.srcObject;
    if (stream instanceof MediaStream) for (const track of stream.getTracks()) track.stop();
    video.srcObject = null;
    for (const f of offs) f();
  };
  const hidden = () => {
    if (document.visibilityState !== "hidden" || ended) return;
    end();
    onGone(null);
  };
  document.addEventListener("visibilitychange", hidden);
  addEventListener("pagehide", end);
  offs.push(
    () => document.removeEventListener("visibilitychange", hidden),
    () => removeEventListener("pagehide", end),
  );
  void practice.start();
  return {
    kind: "camera",
    video,
    practice,
    clock: () => performance.now() - (Number.isFinite(shift) ? shift : 0),
    onPush: (listener) =>
      practice.onEvent((e) => {
        if (e.type === "rep") listener({ at: e.at, side: e.side });
      }),
    // The first pushes after each stop are told at once and then looked at again.
    onRecount: (listener) =>
      practice.onEvent((e) => {
        if (e.type === "recount") listener(e.reps.map(({ at, side }) => ({ at, side })));
      }),
    onCue: () => off,
    end,
  };
}

/** Seconds of a turn in the example: shorter than for real people, so that one can watch all of it. */
export const EXAMPLE_TURN = 17;
/** From, to and speed of each stretch of pushes, and the moments at which somebody presses. */
const PUSHES: [from: number, to: number, rate: number, side: "left" | "right"][] = [
  [2.4, 17.5, 109, "left"],
  [21.7, 33.2, 97, "right"],
  [40.1, 57.4, 112, "left"],
  [58.4, 76.4, 106, "right"],
];
const CUES: [number, Cue][] = [
  [6, "said"],
  [9.5, "said"],
  [12.5, "said"],
  [15.5, "said"],
  [22.5, "back"],
  [29.5, "on"],
  [36.6, "shock"],
];

/** A team of four goes through it once: a first change that takes too long, a shock, and a better change. */
export function exampleFeed(): Feed {
  const began = performance.now();
  const pushes: Push[] = PUSHES.flatMap(([from, to, rate, side]) => {
    const out: Push[] = [];
    for (let t = from * 1000, i = 0; t <= to * 1000; t += (60_000 / rate) * (1 + 0.035 * Math.sin(i * 2.3)), i++) out.push({ at: Math.round(t), side });
    return out;
  });
  const hear = new Set<(p: Push) => void>();
  const press = new Set<(cue: Cue) => void>();
  const events: [number, () => void][] = [
    ...pushes.map((p): [number, () => void] => [p.at, () => hear.forEach((l) => l(p))]),
    ...CUES.map(([at, cue]): [number, () => void] => [at * 1000, () => press.forEach((l) => l(cue))]),
  ].sort((a, b) => a[0] - b[0]);
  let next = 0;
  const timer = setInterval(() => {
    while (next < events.length && events[next][0] <= performance.now() - began) events[next++][1]();
  }, 25);
  const add = <T,>(set: Set<T>, one: T) => {
    set.add(one);
    return () => void set.delete(one);
  };
  return {
    kind: "example",
    clock: () => performance.now() - began,
    onPush: (l) => add(hear, l),
    onRecount: () => off,
    onCue: (l) => add(press, l),
    end: () => clearInterval(timer),
  };
}
