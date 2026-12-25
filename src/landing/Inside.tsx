"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { play } from "@/stage/play";
import { DEEPEST, type Inside as Scene } from "@/stage/scenes/inside";
import { Spring, stroke } from "@/stage/spring";
import { CLAIMS } from "@/data/sources";
import { Studio } from "@/stage/studio";
import { SourceLine } from "@/ui/SourceLine";
import { en } from "@/words/en";
import { aimAt } from "./frame";
import styles from "./Inside.module.css";

/** Resuscitation Council UK 2025: at least 5 cm, not more than 6 cm. */
const DEEP = { min: 5, max: 6 };

type Props = { onDepth?: (deepest: number) => void; compact?: boolean };

/** The body from the inside. The hand on the ruler can be pulled down, and the blood answers. */
export function InsideView({ onDepth, compact }: Props) {
  const t = en.inside;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef({ held: false, from: 0, start: 0, goal: 0, last: -1e9, unit: 40 });
  const [shown, setShown] = useState(0);
  const told = useRef(onDepth);
  useEffect(() => {
    told.current = onDepth;
  });

  useEffect(() => {
    const c = canvas.current;
    const b = box.current;
    if (!c || !b) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const { Inside } = await import("@/stage/scenes/inside");
      const scene: Scene = new Inside();
      await scene.load();
      await Studio.get().prepare(scene);
      if (gone) return;
      const spring = new Spring(700, 40);
      let phase = 0;
      let landed = false;
      let deepest = 0;
      loop = play(
        c,
        scene,
        (dt, now) => {
          const g = grip.current;
          const visitor = g.held || now - g.last < 2600;
          let cm: number;
          if (visitor || !spring.resting) {
            cm = Math.max(0, spring.step(g.held ? g.goal : 0, dt));
            phase = 0;
            deepest = Math.max(deepest, cm);
            if (!g.held && deepest > 0.5) {
              told.current?.(deepest);
              deepest = 0;
            }
          } else {
            if (!still) phase = (phase + (dt * 110) / 60) % 1;
            cm = stroke(phase) * 5.5;
          }
          if (cm > 4.4 && !landed) {
            landed = true;
            scene.beat();
          }
          if (cm < 2) landed = false;
          scene.push(cm, dt);
          scene.tick(dt);
          b.style.setProperty("--cm", cm.toFixed(3));
          setShown(Math.round(cm * 10) / 10);
        },
        (w, h) => {
          const cam = scene.camera;
          cam.position.set(-0.55, 0.78, 2.7);
          if (w > 900 && !compact) {
            cam.fov = 17.5;
            cam.lookAt(-0.1, 0.4, 0);
            aimAt(cam, { x: 0, y: 0, w: w * 0.66, h }, w, h);
          } else {
            cam.fov = w / h > 1 ? 17 : 21;
            cam.lookAt(-0.12, 0.33, 0);
            aimAt(cam, { x: 0, y: 0, w: w * 0.92, h }, w, h);
          }
          grip.current.unit = parseFloat(getComputedStyle(b).getPropertyValue("--tall")) / DEEPEST;
        },
      );
      c.dataset.ready = "true";
      b.dataset.ready = "true";
    }, { rootMargin: "900px" });
    near.observe(c);
    return () => {
      gone = true;
      near.disconnect();
      loop?.stop();
    };
  }, [compact]);

  const hold = (e: React.PointerEvent) => {
    const g = grip.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    g.held = true;
    g.start = e.clientY;
    g.goal = 0.6;
  };
  const pull = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g.held) return;
    g.goal = Math.min(DEEPEST, Math.max(0, 0.6 + (e.clientY - g.start) / Math.max(20, g.unit)));
  };
  const free = () => {
    const g = grip.current;
    if (!g.held) return;
    g.held = false;
    g.last = performance.now();
  };
  const state = shown < DEEP.min ? "shallow" : shown > DEEP.max ? "deep" : "good";

  return (
    <div
      ref={box}
      className={styles.view}
      data-state={state}
      style={{ "--a": DEEP.min / DEEPEST, "--b": DEEP.max / DEEPEST, "--of": DEEPEST } as CSSProperties}
    >
      <canvas ref={canvas} role="img" aria-label={t.scene} />
      <div className={styles.ruler} aria-hidden="true">
        <i className={styles.zone} />
        <span className={styles.five}>{t.five}</span>
        <span className={styles.six}>{t.six}</span>
      </div>
      <div
        className={styles.grip}
        role="slider"
        tabIndex={0}
        aria-label={t.depth}
        aria-valuemin={0}
        aria-valuemax={DEEPEST}
        aria-valuenow={shown}
        aria-valuetext={`${shown} cm`}
        aria-orientation="vertical"
        onPointerDown={hold}
        onPointerMove={pull}
        onPointerUp={free}
        onPointerCancel={free}
        onKeyDown={(e) => {
          const step = e.key === "ArrowDown" ? 0.5 : e.key === "ArrowUp" ? -0.5 : 0;
          if (!step) return;
          e.preventDefault();
          const g = grip.current;
          g.held = true;
          g.goal = Math.min(DEEPEST, Math.max(0, g.goal + step));
        }}
        onKeyUp={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") return;
          free();
        }}
        onBlur={() => {
          grip.current.goal = 0;
          free();
        }}
      >
        <b>
          {shown.toFixed(1)}
          <small>{t.cm}</small>
        </b>
      </div>
    </div>
  );
}

export function Inside() {
  const t = en.inside;
  return (
    <section id="learn" className={styles.inside} aria-labelledby="inside-title">
      <InsideView />
      <div className={styles.words}>
        <h2 id="inside-title">{t.title}</h2>
        <p>{t.line}</p>
        <p>{t.back}</p>
        <SourceLine of={CLAIMS["inside.line"]} />
      </div>
    </section>
  );
}
