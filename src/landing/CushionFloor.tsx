"use client";

import { useEffect, useRef } from "react";
import { Spring } from "@/stage/spring";
import { kept } from "@/stage/keep";
import { useStage } from "@/stage/useStage";
import { useWords } from "@/words";
import styles from "./CushionFloor.module.css";
import { aimAt } from "./frame";

/** The floor of the first screen with a cushion on it. It can be pushed. */
export function CushionFloor({ from = 0.42 }: { from?: number }) {
  const words = useWords();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hand = useRef({ held: false, since: -1e9, landed: true });

  useStage("closing", canvas, async () => {
    const scene = await kept("after", async () => new (await import("@/stage/scenes/rescue")).Rescue(true));
    const spring = new Spring(620, 24);
    let quiet = 0;
    const frame = (dt: number, now: number) => {
      const h = hand.current;
      const goal = h.held || now - h.since < 100 ? 1 : 0;
      const depth = spring.step(goal, dt);
      if (goal && depth > 0.75 && !h.landed) {
        h.landed = true;
        scene.beat();
      }
      scene.press(depth);
      scene.tick(dt);
      quiet = goal || !spring.resting ? 0 : quiet + dt;
      return quiet < 2.6;
    };
    const fit = (w: number, h: number) => {
      scene.camera.fov = 24;
      scene.camera.position.set(-1.0, 0.95, 2.35);
      scene.camera.lookAt(0.02, 0.16, 0);
      const y = h * from;
      aimAt(scene.camera, { x: 0, y, w, h: h - y }, w, h);
    };
    return { scene, frame, fit, states: [() => scene.press(1), () => scene.press(0)] };
  });
  useEffect(() => {
    const up = () => {
      hand.current.held = false;
    };
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      className={styles.floor}
      role="img"
      aria-label={words.closing.scene}
      onPointerDown={() => {
        hand.current = { held: true, since: performance.now(), landed: false };
      }}
    />
  );
}
