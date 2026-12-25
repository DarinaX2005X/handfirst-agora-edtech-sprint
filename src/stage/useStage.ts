"use client";

import { type RefObject, useEffect, useRef } from "react";
import { build } from "./arrival";
import { play } from "./play";
import { Studio, type Shot } from "./studio";

type Made<S extends Shot> = {
  scene: S;
  frame: (dt: number, now: number) => boolean | void;
  fit?: (w: number, h: number) => void;
};

/**
 * Puts a scene into a canvas. `make` loads and builds it once; the picture is drawn when its turn has
 * come, and the canvas carries `data-ready` from then on.
 */
export function useStage<S extends Shot>(canvas: RefObject<HTMLCanvasElement | null>, make: () => Promise<Made<S>>, ready?: (scene: S) => void) {
  const maker = useRef(make);
  const told = useRef(ready);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let stop: (() => void) | undefined;
    build(async () => {
      if (gone) return;
      const { scene, frame, fit } = await maker.current();
      await Studio.get().prepare(scene);
      if (gone) return;
      stop = play(c, scene, frame, fit).stop;
      c.dataset.ready = "true";
      told.current?.(scene);
    }).catch(() => undefined);
    return () => {
      gone = true;
      stop?.();
    };
  }, [canvas]);
}

export const stillWanted = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
