import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { vi } from "vitest";
import { FIGURES, loadFigure, type Figure, type FigureName } from "../people/figures";
import type { Place } from "../places/place";
import { Theatre } from "./theatre";

/** For tests: the stage with everybody on it, and nothing that draws. It needs no browser and no graphics card. */
const figures = new Map<FigureName, Figure>();

/** The bodies of all people, read from the files instead of the network. */
export async function loadPeople() {
  if (figures.size) return;
  vi.stubGlobal("fetch", async (url: string) => {
    const file = gunzipSync(readFileSync(`public${url}`));
    return { ok: true, body: { pipeThrough: () => new Blob([new Uint8Array(file)]).stream() } };
  });
  for (const n of FIGURES) figures.set(n, await loadFigure(n));
  vi.unstubAllGlobals();
}

export function stageOf(place: Place): Theatre {
  const picture = { mirror: { map: { value: null }, matrix: { value: new THREE.Matrix4() }, on: { value: 1 } }, width: 1600, height: 900, render: () => undefined };
  const Open = Theatre as unknown as new (p: unknown, place: Place, f: typeof figures) => Theatre;
  return new Open(picture, place, figures);
}
