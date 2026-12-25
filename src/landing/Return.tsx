"use client";

import { useEffect, useRef, useState } from "react";
import { stand } from "@/lib/pace";
import { play } from "@/stage/play";
import type { Pad } from "@/stage/scenes/pad";
import { Spring } from "@/stage/spring";
import { Studio } from "@/stage/studio";
import { CLAIMS } from "@/data/sources";
import { Action } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { Pace } from "@/ui/Pace";
import { en } from "@/words/en";
import { aimAt } from "./frame";
import styles from "./Return.module.css";

const TIMES = 10;

/** The rhythm from memory: ten pushes without any number, and only then the speed. */
export function Return() {
  const t = en.again;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Pad | null>(null);
  const hand = useRef({ held: false, since: -1e9, landed: true });
  const times = useRef<number[]>([]);
  const [left, setLeft] = useState(TIMES);
  const [rate, setRate] = useState<number | null>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        const { Pad: Scene } = await import("@/stage/scenes/pad");
        const scene = new Scene();
        await Studio.get().prepare(scene);
        if (gone) return;
        stage.current = scene;
        const spring = new Spring(620, 22);
        let quiet = 0;
        loop = play(c, scene, (dt, now) => {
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
          return quiet < 2.5;
        }, (w, h) => {
          // The floor runs on under the words.
          const wide = w > 760;
          aimAt(scene.camera, { x: 0, y: 0, w: wide ? w * 0.56 : w, h }, w, h);
        });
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
  }, []);

  const down = (x?: number, y?: number) => {
    const h = hand.current;
    const now = performance.now();
    if (x !== undefined && y !== undefined) {
      if (!stage.current?.touch(x, y)) return;
    } else stage.current?.centre();
    h.held = true;
    h.since = now;
    h.landed = false;
    navigator.vibrate?.(12);
    if (rate !== null) return;
    const all = times.current;
    // A long wait means that the visitor begins again.
    if (all.length && now - all[all.length - 1] > 2500) all.length = 0;
    all.push(now);
    setLeft(TIMES - all.length);
    if (all.length >= TIMES) setRate(Math.round((60000 * (all.length - 1)) / (all[all.length - 1] - all[0])));
  };
  const restart = () => {
    times.current = [];
    setRate(null);
    setLeft(TIMES);
  };

  return (
    <section className={styles.again} aria-labelledby="again-title">
      <div className={styles.pad}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={t.cushion}
          onPointerDown={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            down((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
          }}
        />
      </div>
      <div className={styles.words}>
        <h2 id="again-title">{t.title}</h2>
        <p>{t.line}</p>
        <SourceLine of={CLAIMS["again.line"]} />
        <div className={styles.try} aria-live="polite">
          {rate === null ? (
            <>
              <strong>{left}</strong>
              <p>{left === TIMES ? t.task : t.left}</p>
              <Action
                tone="paper"
                onPointerDown={() => down()}
                onPointerUp={() => (hand.current.held = false)}
                onKeyDown={(e) => {
                  if ((e.code === "Space" || e.code === "Enter") && !e.repeat) down();
                }}
                onKeyUp={() => (hand.current.held = false)}
              >
                {en.hero.push}
              </Action>
            </>
          ) : (
            <>
              <Pace rate={rate} />
              <p>{t.result[stand(rate)]}</p>
              <Action tone="paper" onClick={restart}>
                {t.once}
              </Action>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
