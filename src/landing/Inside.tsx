"use client";

import { type CSSProperties, useEffect, useId, useRef } from "react";
import { DEEPEST } from "@/stage/scenes/inside";
import { Spring, stroke } from "@/stage/spring";
import { CLAIMS } from "@/data/sources";
import { insideScene, insideStates } from "@/stage/ready";
import { stillWanted, useStage } from "@/stage/useStage";
import { SourceLine } from "@/ui/SourceLine";
import { useDecimal, useWords } from "@/words";
import { aimAt } from "./frame";
import styles from "./Inside.module.css";

/** Resuscitation Council UK 2025: at least 5 cm, not more than 6 cm. */
const DEEP = { min: 5, max: 6 };

type Props = { onDepth?: (deepest: number) => void; lesson?: boolean };

/** The body from the inside. The hand on the ruler can be pulled down, and the blood answers. */
export function InsideView({ onDepth, lesson }: Props) {
  const t = useWords().inside;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef({ held: false, from: 0, start: 0, goal: 0, last: -1e9, unit: 40 });
  const handle = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  /** Many times a second, so it goes straight to the page. */
  const decimal = useDecimal();
  const keys = useId();
  const speak = useRef(decimal);
  const write = (cm: number) => {
    const b = box.current;
    if (!b || !handle.current || !figure.current) return;
    b.style.setProperty("--cm", cm.toFixed(3));
    const text = speak.current(cm);
    if (figure.current.textContent === text) return;
    figure.current.textContent = text;
    b.dataset.state = cm < DEEP.min - 0.05 ? "shallow" : cm > DEEP.max + 0.05 ? "deep" : "good";
    handle.current.setAttribute("aria-valuenow", cm.toFixed(1));
    handle.current.setAttribute("aria-valuetext", `${text} cm`);
  };
  const told = useRef(onDepth);
  useEffect(() => {
    told.current = onDepth;
    speak.current = decimal;
  });

  useStage(
    "inside",
    canvas,
    async () => {
      const scene = await insideScene();
      const still = stillWanted();
      const spring = new Spring(700, 40);
      let phase = 0;
      let landed = false;
      let deepest = 0;
      const frame = (dt: number, now: number) => {
        const g = grip.current;
        const visitor = g.held || now - g.last < 2600;
        let cm: number;
        if (visitor || !spring.resting) {
          cm = Math.max(0, spring.step(g.held ? g.goal : 0, dt));
          phase = 0;
          // One pull is told once, at the moment the hand lets go, and not again on the way up.
          if (g.held) deepest = Math.max(deepest, cm);
          else if (deepest > 0.5) {
            told.current?.(deepest);
            deepest = 0;
          }
        } else {
          if (!still) phase = (phase + (dt * 110) / 60) % 1;
          cm = lesson ? 0 : stroke(phase) * 5.5;
        }
        if (cm > 4.4 && !landed) {
          landed = true;
          scene.beat();
        }
        if (cm < 2) landed = false;
        scene.push(cm, dt);
        scene.tick(dt);
        write(cm);
      };
      return {
        scene,
        frame,
        states: insideStates(scene),
        fit: (w, h) => {
          const cam = scene.camera;
          cam.position.set(-0.55, 0.78, 2.7);
          if (w > 860 && !lesson) {
            cam.fov = 17.5;
            cam.lookAt(-0.1, 0.4, 0);
            aimAt(cam, { x: 0, y: 0, w: w * 0.66, h }, w, h);
          } else {
            cam.fov = lesson ? 18.5 : w / h > 1 ? 17 : 21;
            cam.lookAt(-0.12, 0.33, 0);
            aimAt(cam, { x: 0, y: 0, w: w * 0.92, h }, w, h);
          }
          if (box.current) grip.current.unit = parseFloat(getComputedStyle(box.current).getPropertyValue("--tall")) / DEEPEST;
        },
      };
    },
    () => {
      if (box.current) box.current.dataset.ready = "true";
    },
  );

  const hold = (e: React.PointerEvent) => {
    const g = grip.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (box.current) box.current.dataset.used = "true";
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

  return (
    <div
      ref={box}
      className={styles.view}
      data-lesson={lesson || undefined}
      style={{ "--a": DEEP.min / DEEPEST, "--b": DEEP.max / DEEPEST, "--of": DEEPEST } as CSSProperties}
    >
      <canvas ref={canvas} role="img" aria-label={t.scene} />
      <div className={styles.ruler} aria-hidden="true">
        <i className={styles.zone} />
        <span className={styles.five}>{t.five}</span>
        <span className={styles.six}>{t.six}</span>
      </div>
      <div
        ref={handle}
        className={styles.grip}
        role="slider"
        tabIndex={0}
        aria-label={t.depth}
        aria-valuemin={0}
        aria-valuemax={DEEPEST}
        aria-valuenow={0}
        aria-orientation="vertical"
        aria-describedby={keys}
        onPointerDown={hold}
        onPointerMove={pull}
        onPointerUp={free}
        onPointerCancel={free}
        onKeyDown={(e) => {
          const step = e.key === "ArrowDown" ? 0.5 : e.key === "ArrowUp" ? -0.5 : 0;
          if (!step) return;
          e.preventDefault();
          const g = grip.current;
          // Every push begins at the top, where the marker stands after the last one.
          if (!g.held) g.goal = 0;
          g.held = true;
          g.goal = Math.min(DEEPEST, Math.max(0, g.goal + step));
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") free();
        }}
        onBlur={free}
      >
        <b>
          <span ref={figure}>{decimal(0)}</span>
          <small>{t.cm}</small>
        </b>
        <em className={styles.pull} aria-hidden="true">
          {t.pull}
        </em>
        <em id={keys}>{t.keys}</em>
      </div>
    </div>
  );
}

export function Inside() {
  const t = useWords().inside;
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
