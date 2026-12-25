"use client";

import { useEffect, useRef } from "react";
import { play } from "@/stage/play";
import { Spring } from "@/stage/spring";
import { Studio } from "@/stage/studio";
import { en } from "@/words/en";
import styles from "./CushionFloor.module.css";
import { aimAt } from "./frame";

/** The floor of the first screen with a cushion on it. It can be pushed. */
export function CushionFloor({ from = 0.42 }: { from?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hand = useRef({ held: false, since: -1e9, landed: true });

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        const { Rescue } = await import("@/stage/scenes/rescue");
        const scene = new Rescue(true);
        await Studio.get().prepare(scene);
        if (gone) return;
        const spring = new Spring(620, 24);
        let quiet = 0;
        loop = play(
          c,
          scene,
          (dt, now) => {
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
          },
          (w, h) => {
            scene.camera.fov = 24;
            scene.camera.position.set(-1.0, 0.95, 2.35);
            scene.camera.lookAt(0.02, 0.16, 0);
            const y = h * from;
            aimAt(scene.camera, { x: 0, y, w, h: h - y }, w, h);
          },
        );
        c.dataset.ready = "true";
      },
      { rootMargin: "700px" },
    );
    near.observe(c);
    const up = () => {
      hand.current.held = false;
    };
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      gone = true;
      near.disconnect();
      loop?.stop();
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [from]);

  return (
    <canvas
      ref={canvas}
      className={styles.floor}
      role="img"
      aria-label={en.closing.scene}
      onPointerDown={() => {
        hand.current = { held: true, since: performance.now(), landed: false };
      }}
    />
  );
}
