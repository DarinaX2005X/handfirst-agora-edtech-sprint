import type { PlaceId } from "@/shared/types";

/** How a place answers a voice. Computed, so that nothing has to be downloaded. */
export interface Room {
  /** Seconds until the echo has died away. */
  decay: number;
  /** Seconds before the first echo comes back. */
  delay: number;
  /** Single strong echoes: seconds and strength. */
  walls: readonly (readonly [number, number])[];
  /** How dull the echo becomes, 0 bright to 1 dull. */
  damp: number;
  /** How much echo there is next to the voice itself, for somebody who stands close. */
  wet: number;
}

export const ROOMS: Readonly<Record<PlaceId | "plain", Room>> = {
  // Narrow houses on both sides of the street: short slaps, no hall.
  saigon: { decay: 0.55, delay: 0.012, walls: [[0.019, 0.5], [0.034, 0.36], [0.058, 0.22], [0.083, 0.12]], damp: 0.55, wet: 0.14 },
  // A tiled tunnel.
  metro: { decay: 2.3, delay: 0.022, walls: [[0.017, 0.35], [0.041, 0.3], [0.067, 0.24], [0.112, 0.2], [0.171, 0.13]], damp: 0.42, wet: 0.34 },
  // Open air. Only the rock on the other side of the road gives something back.
  road: { decay: 0.9, delay: 0.05, walls: [[0.047, 0.3], [0.29, 0.1]], damp: 0.75, wet: 0.05 },
  plain: { decay: 0.2, delay: 0.005, walls: [], damp: 0.6, wet: 0 },
};

/** The echo of a room as two channels, always the same for the same room. */
export function echo(room: Room, rate: number): [Float32Array, Float32Array] {
  const size = Math.max(1, Math.round((room.delay + room.decay) * rate));
  const sides: [Float32Array, Float32Array] = [new Float32Array(size), new Float32Array(size)];
  sides.forEach((out, side) => {
    const random = seeded(side + 7);
    let dull = 0;
    const start = Math.round(room.delay * rate);
    for (let i = start; i < size; i++) {
      const age = (i - start) / rate / room.decay;
      const noise = (random() * 2 - 1) * 10 ** (-3 * age);
      // High tones die first, the more the older the echo is.
      const keep = room.damp * (0.35 + 0.65 * age);
      dull = noise * (1 - keep) + dull * keep;
      out[i] = dull * Math.min(1, (i - start) / (0.004 * rate));
    }
    for (const [at, strength] of room.walls) {
      // The two ears never hear a wall at the same moment.
      const i = Math.round((at + (side ? 0.00031 : 0)) * rate);
      if (i < size) out[i] = out[i]! + strength * (side ? 0.85 : 1);
    }
  });
  const power = Math.sqrt(sides.reduce((sum, out) => sum + out.reduce((s, v) => s + v * v, 0), 0) / 2) || 1;
  for (const out of sides) for (let i = 0; i < size; i++) out[i]! /= power;
  return sides;
}

function seeded(seed: number): () => number {
  let state = seed * 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
