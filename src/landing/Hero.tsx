"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pace } from "@/lib/pace";
import { early } from "@/stage/early";
import { Rescue } from "@/stage/scenes/rescue";
import { Spring, stroke } from "@/stage/spring";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import { Action, ActionLink } from "@/ui/Action";
import { LESSON } from "@/ui/links";
import { Pace } from "@/ui/Pace";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import styles from "./Hero.module.css";
import { fitHero } from "./frame";

/** Pushes a minute of the woman on the picture, and how long the picture waits for the visitor. */
const HER_RATE = 110;
const PATIENCE = 3200;

export function Hero() {
  early("lan", "minh", "minh-bare", "heart", "brain");
  const words = useWords();
  const t = words.hero;
  const canvas = useRef<HTMLCanvasElement>(null);
  const hands = useRef({ held: false, since: 0, pushes: [] as number[], landed: false });
  const [ready, setReady] = useState(false);
  const [mine, setMine] = useState(false);
  const [rate, setRate] = useState<number | null>(HER_RATE);

  const down = useCallback(() => {
    const h = hands.current;
    if (h.held) return;
    h.held = true;
    h.since = performance.now();
    h.pushes.push(h.since);
    h.landed = false;
    setMine(true);
    setRate(pace(h.pushes, h.since));
    navigator.vibrate?.(12);
  }, []);
  const up = useCallback(() => {
    hands.current.held = false;
  }, []);

  useStage(
    "first",
    canvas,
    async () => {
      await document.fonts.load("800 60px 'Phudu Variable'");
      const scene = await kept("rescue", async () => {
        const s = new Rescue();
        await s.load();
        return s;
      });
      const still = stillWanted();
      const spring = new Spring(900, 46);
      let phase = 0;
      let beaten = false;
      let shown: number | null = HER_RATE;
      const frame = (dt: number, now: number) => {
        const h = hands.current;
        const visitor = now - (h.pushes[h.pushes.length - 1] ?? -1e9) < PATIENCE;
        if (visitor || !spring.resting) {
          // The hands follow the finger with a little weight, and a quick tap still reaches the bottom.
          const goal = h.held || now - h.since < 90 ? 1 : 0;
          const depth = Math.min(1.08, Math.max(0, spring.step(goal, dt)));
          if (goal && depth > 0.8 && !h.landed) {
            h.landed = true;
            scene.beat(1);
          }
          phase = 0;
          scene.press(depth);
          const rate = pace(h.pushes, now);
          if (rate !== shown && (rate === null || visitor)) setRate((shown = rate));
        } else {
          if (shown !== HER_RATE) {
            setRate((shown = HER_RATE));
            setMine(false);
          }
          if (!still) phase += (dt * HER_RATE) / 60;
          if (phase >= 1) {
            phase -= 1;
            beaten = false;
          }
          if (phase > 0.36 && !beaten) {
            beaten = true;
            scene.beat(0.85);
          }
          scene.press(stroke(phase));
        }
        scene.tick(dt);
      };
      return { scene, frame, fit: (w, h) => fitHero(scene, w, h, canvas.current), states: [() => scene.press(1)] };
    },
    () => setReady(true),
  );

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
      <h1 className={styles.name}>{words.name}</h1>
      <canvas ref={canvas} className={styles.scene} role="img" aria-label={t.scene} />
      <button type="button" className={styles.chest} aria-label={t.push} onPointerDown={down} tabIndex={-1} />
      <div className={styles.column}>
        <p className={styles.line}>{t.line}</p>
        <div className={styles.ways} data-above-floor="">
          <ActionLink href={LESSON}>{t.start}</ActionLink>
          <Way className={styles.all} href="/#skills">
            {t.all}
          </Way>
        </div>
        <div className={styles.push}>
          <Action
            tone="paper"
            onPointerDown={down}
            onKeyDown={(e) => {
              if ((e.code === "Space" || e.code === "Enter") && !e.repeat) down();
            }}
            onKeyUp={up}
          >
            {t.push}
          </Action>
          <Pace rate={rate} note={mine ? undefined : t.example} />
        </div>
      </div>
    </section>
  );
}
