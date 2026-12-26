import { FLOW } from "../body";
import type { Look, Recording, Side } from "../types";
import { Chance } from "./chance";
import { type Beat, beatsOf, pressAt } from "./compressions";

/** So long this side pushes at this rate, or nobody does. */
export type Turn = { side: Side; seconds: number; rate: number } | { nobody: number };
/** Something else that happens in the picture, from this second on. */
export type Other = { at: number; what: "walks-past" | "lays-paper" | "leans-over" };

export const TURNS: Turn[] = [
  { side: "left", seconds: 45, rate: 108 },
  { nobody: 2.4 },
  { side: "right", seconds: 30, rate: 96 },
  { nobody: 5 },
  { side: "right", seconds: 20, rate: 100 },
  { nobody: 6 },
  { side: "left", seconds: 20, rate: 104 },
];

const CELLS = FLOW.columns * FLOW.rows;
/** Columns of the grid in which each person kneels; the cushion lies between them. */
const PLACE = { left: [1, 4], right: [7, 10] } as const;

/**
 * Two people on both sides of a cushion, one pushes and the other waits. Calculated, not filmed:
 * only how each part of the picture moves, for tests and for a screen without a camera.
 */
export function computedTeam(turns: Turn[] = TURNS, others: Other[] = [], options: { fps?: number; seed?: number; before?: number } = {}): Recording {
  const { fps = 25, seed = 5, before = 2500 } = options;
  const chance = new Chance(seed);
  const beats: Record<Side, Beat[]> = { left: [], right: [] };
  let end = before;
  let last = before;
  for (const turn of turns) {
    if ("nobody" in turn) {
      end = last + turn.nobody * 1000;
      continue;
    }
    // The first push comes right at the end of the pause.
    const step = 60000 / turn.rate;
    const run = beatsOf([{ reps: Math.round((turn.seconds * turn.rate) / 60), rate: turn.rate, depth: turn.side === "left" ? 0.045 : 0.035 }], end - step, chance);
    beats[turn.side].push(...run.beats);
    last = run.end;
    end = last;
  }
  const looks: Look[] = [];
  const rest = { left: 0, right: 0 };
  let old = { left: 0, right: 0 };
  for (let t = 0; t < last + 1500; t += 1000 / fps) {
    const now = { left: pressAt(beats.left, t), right: pressAt(beats.right, t) };
    const flow: number[] = [];
    for (let i = 0; i < CELLS; i++) {
      const column = i % FLOW.columns;
      const row = Math.floor(i / FLOW.columns);
      let move = chance.around(0, 4e-5);
      for (const side of ["left", "right"] as const) {
        const [from, to] = PLACE[side];
        if (column < from || column > to || row < 1) continue;
        // Shoulders and arms go down as one, the legs stay.
        move += (now[side] - old[side]) * (row < 6 ? 1 : 0.2);
        // Whoever waits breathes, shifts and gestures.
        if (column === to && row < 5) move += Math.sin(t / 610 + (side === "left" ? 0 : 2)) * 0.0004 + rest[side];
      }
      for (const other of others) move += stir(other, t - other.at * 1000, column, row, fps);
      flow.push(Math.round(move * 1e5), 220);
    }
    old = now;
    for (const side of ["left", "right"] as const) rest[side] = rest[side] * 0.9 + chance.around(0, 0.0002);
    looks.push({ t: Math.round(t), looked: false, pose: null, hands: [], flow, light: 0.4 });
  }
  const reps = [...beats.left, ...beats.right].map((b) => b.at).sort((a, b) => a - b);
  const pauses: [number, number][] = [];
  for (let i = 1; i < reps.length; i++) if (reps[i] - reps[i - 1] > 1500) pauses.push([reps[i - 1], reps[i]]);
  return { format: 1, practice: "compressions", way: "camera", from: "computed", note: "Calculated, not filmed.", aspect: 16 / 9, looks, marks: { reps, pauses } };
}

/** How far a cell moves down in this picture because of somebody else. */
function stir({ what }: Other, t: number, column: number, row: number, fps: number): number {
  const sway = (hz: number, height: number) => (height * 2 * Math.PI * hz * Math.cos(2 * Math.PI * hz * (t / 1000))) / fps;
  if (what === "walks-past") {
    // Through the whole picture in four seconds, up and down a little with every step.
    const x = (t / 4000) * FLOW.columns;
    return t > 0 && t < 4000 && Math.abs(column - x) < 1.5 ? sway(1.9, 0.02) : 0;
  }
  if (what === "lays-paper") return t > 0 && t < 2000 && (column === 5 || column === 6) && row > 3 ? sway(0.5, 0.12) : 0;
  return t > 0 && t < 3000 && column > 3 && column < 8 && row < 5 ? sway(1 / 3, 0.15) : 0;
}
