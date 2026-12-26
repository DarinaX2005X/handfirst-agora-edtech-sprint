"use client";

import { type RefObject, useEffect, useRef } from "react";
import { build } from "./arrival";
import { warmUp } from "./keep";
import { play } from "./play";
import { Studio, type Shot } from "./studio";

type Made<S extends Shot> = {
  scene: S;
  frame: (dt: number, now: number) => boolean | void;
  fit?: (w: number, h: number) => void;
  /** Every state the scene can show later. Each is drawn once while the page is being made ready. */
  states?: (() => void)[];
  /** These are not all states of the scene. The page that shows the others makes them ready itself. */
  partly?: boolean;
};

/**
 * Puts a scene into a canvas. `make` loads and builds it once, while the loading screen stands.
 * `name` is the key of the words that the loading screen shows meanwhile.
 */
export function useStage<S extends Shot>(
  name: string,
  canvas: RefObject<HTMLCanvasElement | null>,
  make: () => Promise<Made<S>>,
  ready?: (scene: S) => void,
) {
  const maker = useRef(make);
  const told = useRef(ready);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let stop: (() => void) | undefined;
    build(name, async (step) => {
      if (gone) return;
      const { scene, frame, fit, states = [], partly } = await maker.current();
      step(0.4);
      if (gone) return;
      const box = [Math.max(64, c.clientWidth), Math.max(64, c.clientHeight)] as const;
      fit?.(...box);
      const all = states.map((state, i) => () => {
        state();
        step(0.4 + (0.6 * i) / states.length);
      });
      await warmUp(
        scene,
        all,
        () => {
          Studio.get().reserve(...box);
          Studio.get().render(scene, ...box);
        },
        !partly,
      );
      if (gone) return;
      stop = play(c, scene, frame, fit).stop;
      c.dataset.ready = "true";
      told.current?.(scene);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [canvas, name]);
}

export const stillWanted = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
