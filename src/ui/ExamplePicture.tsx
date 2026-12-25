"use client";

import { useEffect, useRef } from "react";
import type { Practice } from "@/practice/types";
import { play } from "@/stage/play";
import { Spring } from "@/stage/spring";
import { Studio } from "@/stage/studio";
import { en } from "@/words/en";
import { drawLines } from "./lines";

/** Stands where the camera picture will be: a drawn learner who moves with the numbers of an example. */
export function ExamplePicture({ practice, onNear }: { practice: Practice; onNear?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const near = useRef(onNear);
  useEffect(() => {
    near.current = onNear;
  });
  useEffect(() => {
    const c = canvas.current;
    const l = lines.current;
    if (!c || !l) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    let push = 0;
    let bent = false;
    let flash = 0;
    const off = [
      practice.onSight((s) => {
        push = s.push === null ? 0 : (s.push + 1) / 2;
      }),
      practice.onEvent((e) => {
        if (e.type === "rep") flash = 1;
      }),
      practice.onState((s) => {
        bent = s.readings.find((r) => r.id === "arms")?.stands === "below";
      }),
    ];
    const watch = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        const { Watch } = await import("@/stage/scenes/watch");
        const scene = new Watch();
        await scene.load();
        await Studio.get().prepare(scene);
        if (gone) return;
        const soft = new Spring(1600, 78);
        let down = false;
        loop = play(
          c,
          scene,
          (dt) => {
            const depth = Math.min(1.05, Math.max(0, soft.step(push, dt)));
            if (depth > 0.8 && !down) {
              down = true;
              scene.beat();
            }
            if (depth < 0.4) down = false;
            scene.set(depth, bent);
            scene.tick(dt);
            flash = Math.max(0, flash - dt * 4);
            drawLines(l, { ...scene.sight(), bent, flash });
          },
          (w, h) => {
            const shape = w / h;
            scene.camera.fov = shape > 1.2 ? 28 : 31;
            scene.camera.updateMatrixWorld();
            scene.camera.aspect = shape;
            scene.camera.updateProjectionMatrix();
          },
        );
        near.current?.();
      },
      { rootMargin: "300px" },
    );
    watch.observe(c);
    return () => {
      gone = true;
      watch.disconnect();
      loop?.stop();
      off.forEach((f) => f());
    };
  }, [practice]);
  return (
    <>
      <canvas ref={canvas} role="img" aria-label={en.board.example} />
      <canvas ref={lines} aria-hidden="true" />
    </>
  );
}
