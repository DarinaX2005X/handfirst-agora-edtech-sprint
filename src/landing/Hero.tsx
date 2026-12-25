"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pace } from "@/lib/pace";
import { play } from "@/stage/play";
import { Rescue } from "@/stage/scenes/rescue";
import { Studio } from "@/stage/studio";
import { Action, ActionLink } from "@/ui/Action";
import { LESSON } from "@/ui/links";
import { Opening } from "@/ui/Opening";
import { Pace } from "@/ui/Pace";
import { en } from "@/words/en";
import styles from "./Hero.module.css";
import { frameRescue } from "./frame";

/** Pushes a minute of the woman on the picture, and how long the picture waits for the visitor. */
const HER_RATE = 110;
const PATIENCE = 3200;

/** One push: down quickly, up a little slower, a short rest at the top. 0 to 1 in time and depth. */
const stroke = (u: number) => (u < 0.42 ? Math.sin((u / 0.42) * (Math.PI / 2)) ** 2 : u < 0.92 ? Math.cos(((u - 0.42) / 0.5) * (Math.PI / 2)) ** 2 : 0);

export function Hero() {
  const t = en.hero;
  const canvas = useRef<HTMLCanvasElement>(null);
  const hands = useRef({ held: false, since: 0, pushes: [] as number[], landed: false });
  const [ready, setReady] = useState(false);
  const [mine, setMine] = useState(false);
  const [rate, setRate] = useState<number | null>(HER_RATE);
  const [held, setHeld] = useState(false);

  const down = useCallback(() => {
    const h = hands.current;
    if (h.held) return;
    h.held = true;
    h.since = performance.now();
    h.pushes.push(h.since);
    h.landed = false;
    setHeld(true);
    setMine(true);
    setRate(pace(h.pushes, h.since));
    navigator.vibrate?.(12);
  }, []);
  const up = useCallback(() => {
    hands.current.held = false;
    setHeld(false);
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    const scene = new Rescue();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phase = 0;
    let depth = 0;
    let speed = 0;
    let beaten = false;
    let shown: number | null = HER_RATE;
    (async () => {
      await Promise.all([scene.load(), document.fonts.load("800 60px 'Phudu Variable'")]);
      await Studio.get().prepare(scene);
      if (gone) return;
      loop = play(
        c,
        scene,
        (dt, now) => {
          const h = hands.current;
          const last = h.pushes[h.pushes.length - 1] ?? -1e9;
          const visitor = now - last < PATIENCE;
          if (visitor || depth > 0.01 || speed > 0.01) {
            // The hands follow the finger with a little weight, and a quick tap still reaches the bottom.
            const goal = h.held || now - h.since < 90 ? 1 : 0;
            speed += ((goal - depth) * 900 - speed * 46) * dt;
            depth = Math.min(1.08, Math.max(0, depth + speed * dt));
            if (goal && depth > 0.8 && !h.landed) {
              h.landed = true;
              scene.beat(1);
            }
            phase = 0;
            const live = pace(h.pushes, now);
            if (live !== shown && (live === null || visitor)) setRate((shown = live));
          } else if (!still) {
            if (shown !== HER_RATE) {
              setRate((shown = HER_RATE));
              setMine(false);
            }
            phase += (dt * HER_RATE) / 60;
            if (phase >= 1) {
              phase -= 1;
              beaten = false;
            }
            if (phase > 0.36 && !beaten) {
              beaten = true;
              scene.beat(0.85);
            }
          }
          scene.press(visitor || depth > 0.01 ? depth : stroke(phase));
          scene.tick(dt);
        },
        (w, h) => frameRescue(scene.camera, w, h),
      );
      setReady(true);
    })().catch((e) => {
      console.error(e);
      setReady(true);
    });
    return () => {
      gone = true;
      loop?.stop();
    };
  }, []);

  useEffect(() => {
    const typing = (e: KeyboardEvent) => (e.target as HTMLElement).closest("a, button, input, textarea, select, [contenteditable]");
    const press = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || typing(e) || window.scrollY > window.innerHeight * 0.6) return;
      e.preventDefault();
      down();
    };
    const release = (e: KeyboardEvent) => e.code === "Space" && up();
    addEventListener("keydown", press);
    addEventListener("keyup", release);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      removeEventListener("keydown", press);
      removeEventListener("keyup", release);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [down, up]);

  return (
    <section className={styles.hero} data-ready={ready || undefined}>
      <Opening ready={ready} />
      <h1 className={styles.name}>{en.name}</h1>
      <canvas ref={canvas} className={styles.scene} role="img" aria-label={t.scene} />
      <button type="button" className={styles.chest} aria-label={t.push} onPointerDown={down} tabIndex={-1} />
      <div className={styles.column}>
        <p className={styles.line}>{t.line}</p>
        <div className={styles.ways}>
          <ActionLink href={LESSON}>{t.start}</ActionLink>
          <a className={styles.all} href="#skills">
            {t.all}
          </a>
        </div>
        <div className={styles.push}>
          <Action
            tone="paper"
            onPointerDown={down}
            onKeyDown={(e) => {
              if ((e.code === "Space" || e.code === "Enter") && !e.repeat) down();
            }}
            onKeyUp={up}
            data-held={held || undefined}
          >
            {t.push}
          </Action>
          <Pace rate={rate} note={mine ? undefined : t.example} />
        </div>
      </div>
    </section>
  );
}
