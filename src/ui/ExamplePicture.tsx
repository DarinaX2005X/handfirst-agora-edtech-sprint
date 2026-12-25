"use client";

import { useEffect, useRef } from "react";
import type { Practice } from "@/practice/types";
import { watchScene, watchStates } from "@/stage/ready";
import { Spring } from "@/stage/spring";
import { useStage } from "@/stage/useStage";
import { useWords } from "@/words";
import { drawLines } from "./lines";

/** Stands where the camera picture will be: a drawn learner who moves with the numbers of an example. */
export function ExamplePicture({ practice, onNear }: { practice: Practice; onNear?: () => void }) {
  const words = useWords();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const near = useRef(onNear);
  useEffect(() => {
    near.current = onNear;
  });
  const now = useRef({ push: 0, bent: false, flash: 0 });
  useEffect(() => {
    const n = now.current;
    const off = [
      practice.onSight((s) => {
        n.push = s.push === null ? 0 : (s.push + 1) / 2;
      }),
      practice.onEvent((e) => {
        if (e.type === "rep") n.flash = 1;
      }),
      practice.onState((s) => {
        n.bent = s.readings.find((r) => r.id === "arms")?.stands === "below";
      }),
    ];
    return () => off.forEach((f) => f());
  }, [practice]);

  useStage(
    "camera",
    canvas,
    async () => {
      const scene = await watchScene();
      const soft = new Spring(1600, 78);
      let down = false;
      const frame = (dt: number) => {
        const n = now.current;
        const depth = Math.min(1.05, Math.max(0, soft.step(n.push, dt)));
        if (depth > 0.8 && !down) {
          down = true;
          scene.beat();
        }
        if (depth < 0.4) down = false;
        scene.set(depth, n.bent);
        scene.tick(dt);
        n.flash = Math.max(0, n.flash - dt * 4);
        if (lines.current) drawLines(lines.current, { ...scene.sight(), bent: n.bent, flash: n.flash });
      };
      return {
        scene,
        frame,
        states: watchStates(scene),
        fit: (w, h) => {
          scene.camera.fov = w / h > 1.2 ? 28 : 31;
          scene.camera.aspect = w / h;
          scene.camera.updateProjectionMatrix();
          scene.camera.updateMatrixWorld();
        },
      };
    },
    () => near.current?.(),
  );

  return (
    <>
      <canvas ref={canvas} role="img" aria-label={words.board.example} />
      <canvas ref={lines} aria-hidden="true" />
    </>
  );
}
