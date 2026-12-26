"use client";

import { useEffect, useRef, useState } from "react";
import { stand } from "@/lib/pace";
import { Spring } from "@/stage/spring";
import { kept } from "@/stage/keep";
import { useStage } from "@/stage/useStage";
import { CLAIMS } from "@/data/sources";
import { Action } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { Pace } from "@/ui/Pace";
import { useWords } from "@/words";
import { unit } from "@/words/count";
import { Way } from "@/words/way";
import { aimAt } from "./frame";
import { Pad } from "./scenes";
import styles from "./Return.module.css";

const TIMES = 10;

/** The rhythm from memory: ten pushes without any number, and only then the speed. */
export function Return() {
  const words = useWords();
  const t = words.again;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Pad | null>(null);
  const hand = useRef({ held: false, since: -1e9, landed: true });
  const times = useRef<number[]>([]);
  const [left, setLeft] = useState(TIMES);
  const [rate, setRate] = useState<number | null>(null);
  /** When the result came. The last push, or one more in the same rhythm, must not wipe it away. */
  const came = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  useStage(
    "again",
    canvas,
    async () => {
      const scene = await kept("pad", async () => new Pad());
      const spring = new Spring(620, 22);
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
        return quiet < 2.5;
      };
      return {
        scene,
        frame,
        states: [() => scene.press(1), () => scene.press(0)],
        // The floor runs on under the words.
        fit: (w, h) => aimAt(scene.camera, { x: 0, y: 0, w: w > 1000 ? w * 0.56 : w, h }, w, h),
      };
    },
    (scene) => (stage.current = scene),
  );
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
    if (all.length < TIMES) return;
    came.current = now;
    setRate(Math.round((60000 * (all.length - 1)) / (all[all.length - 1] - all[0])));
  };
  // Whoever pushed with the keyboard finds it on the button that begins again, and only a new press on it does so.
  const byKey = useRef(false);
  useEffect(() => {
    if (rate !== null && byKey.current) box.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [rate]);
  const restart = () => {
    // Whoever is still pushing in the rhythm does not mean this button.
    const now = performance.now();
    const soon = now - came.current < 1200;
    came.current = now;
    if (soon) return;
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
        <p>
          <Way href="/lessons" className={styles.see}>
            {words.progress.title}
          </Way>
        </p>
        <SourceLine of={CLAIMS["again.line"]} />
        <div className={styles.try} aria-live="polite" ref={box}>
          {rate === null ? (
            <>
              <strong>{left}</strong>
              <p>{left === TIMES ? t.task : unit(left, t.left)}</p>
              <Action
                key="push"
                tone="paper"
                onPointerDown={() => {
                  byKey.current = false;
                  down();
                }}
                onPointerUp={() => (hand.current.held = false)}
                onKeyDown={(e) => {
                  if ((e.code !== "Space" && e.code !== "Enter") || e.repeat) return;
                  byKey.current = true;
                  down();
                }}
                onKeyUp={() => (hand.current.held = false)}
              >
                {words.hero.push}
              </Action>
            </>
          ) : (
            <>
              <Pace rate={rate} />
              <p>{t.result[stand(rate)]}</p>
              <Action key="again" tone="paper" onClick={restart}>
                {t.once}
              </Action>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
