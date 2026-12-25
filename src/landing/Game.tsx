"use client";

import { useEffect, useRef, useState } from "react";
import { play } from "@/stage/play";
import type { Level, Street } from "@/stage/scenes/street";
import { Studio } from "@/stage/studio";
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

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        const { Street: Scene } = await import("@/stage/scenes/street");
        await document.fonts.load("800 60px 'Phudu Variable'", "Nhà thuốc Cơm tấm Sườn Sửa xe máy");
        const scene = new Scene();
        scene.level(wish.current);
        await scene.load();
        await Studio.get().prepare(scene);
        if (gone) return;
        stage.current = scene;
        loop = play(
          c,
          scene,
          (dt) => scene.tick(dt, still),
          (w, h) => {
            scene.camera.fov = w / h > 1.4 ? 38 : 46;
            scene.camera.updateProjectionMatrix();
          },
        );
        c.dataset.ready = "true";
      },
      { rootMargin: "900px" },
    );
    near.observe(c);
    const look = (e: PointerEvent) => {
      const box = c.getBoundingClientRect();
      stage.current?.glance(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    };
    c.addEventListener("pointermove", look);
    return () => {
      gone = true;
      near.disconnect();
      loop?.stop();
      c.removeEventListener("pointermove", look);
    };
  }, []);

  return (
    <section id="game" className={styles.game} aria-labelledby="game-title">
      <canvas ref={canvas} role="img" aria-label={t.scene} />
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
          <p className={styles.closed}>{en.skills.closed}</p>
        </div>
      </div>
    </section>
  );
}
