"use client";

import { useEffect, useRef, useState } from "react";
import type { Level, Street } from "@/stage/scenes/street";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import { Switch } from "@/ui/Switch";
import { en } from "@/words/en";
import styles from "./Game.module.css";

export function Game() {
  const t = en.game;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Street | null>(null);
  const [level, setLevel] = useState<Level>("medium");
  const wish = useRef<Level>("medium");

  useEffect(() => {
    wish.current = level;
    stage.current?.level(level);
  }, [level]);

  useStage(
    "game",
    canvas,
    async () => {
      await document.fonts.load("800 60px 'Phudu Variable'", "Nhà thuốc Cơm tấm Sườn Sửa xe máy");
      const scene = await kept("street", async () => {
        const s = new (await import("@/stage/scenes/street")).Street();
        s.level(wish.current);
        await s.load();
        return s;
      });
      const still = stillWanted();
      return {
        scene,
        frame: (dt) => scene.tick(dt, still),
        states: [
          () => {
            scene.level("hard");
            for (let i = 0; i < 20; i++) scene.tick(0.05);
          },
          () => {
            scene.level(wish.current);
            for (let i = 0; i < 20; i++) scene.tick(0.05);
          },
        ],
        fit: (w, h) => {
          scene.camera.fov = w / h > 1.4 ? 38 : 46;
        },
      };
    },
    (scene) => {
      scene.level(wish.current);
      stage.current = scene;
    },
  );
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const look = (e: PointerEvent) => {
      const box = c.getBoundingClientRect();
      stage.current?.glance(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    };
    c.addEventListener("pointermove", look);
    return () => c.removeEventListener("pointermove", look);
  }, []);

  return (
    <section id="game" className={styles.game} aria-labelledby="game-title">
      <div className={styles.street}>
        <canvas ref={canvas} role="img" aria-label={t.scene} />
      </div>
      <div className={styles.words}>
        <h2 id="game-title">{t.title}</h2>
        <p>{t.line}</p>
        <div className={styles.level}>
          <Switch
            label={t.level}
            value={level}
            onChange={setLevel}
            options={[
              ["easy", t.levels.easy],
              ["medium", t.levels.medium],
              ["hard", t.levels.hard],
            ]}
          />
          <p aria-live="polite">{t.of[level]}</p>
        </div>
      </div>
    </section>
  );
}
