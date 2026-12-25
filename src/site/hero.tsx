"use client";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/ui/button";
import css from "./hero.module.css";
import type { PressScene, PressState } from "./press-scene";

function tell({ pushes, rate }: PressState) {
  if (pushes === 0) return "";
  if (rate === 0) return "Keep going, twice a second";
  if (rate < 95) return `${rate} a minute, a little faster`;
  if (rate <= 125) return `${rate} a minute, this is the rhythm that keeps blood moving`;
  return `${rate} a minute, a little slower`;
}

export function Hero() {
  const box = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [here, setHere] = useState(false);
  const [line, setLine] = useState("");

  useEffect(() => {
    const host = box.current!, view = canvas.current!;
    let scene: PressScene | null = null, id = 0, last = 0, gone = false, seen = true;
    const size = () => scene?.resize(view.clientWidth, view.clientHeight);
    const loop = (now: number) => {
      id = requestAnimationFrame(loop);
      if (!scene || !seen || document.hidden) { last = now; return; }
      const ms = now - last; last = now;
      if (scene.stage.watch(ms)) size();
      scene.frame(now / 1000, ms / 1000);
    };
    void import("./press-scene").then(async ({ PressScene }) => {
      if (gone) return;
      scene = new PressScene(view, { reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, onPush: (s) => setLine(tell(s)) });
      await scene.load();
      if (gone) return scene.dispose();
      size();
      last = performance.now();
      id = requestAnimationFrame(loop);
      (window as unknown as { hero?: PressScene }).hero = scene;
      requestAnimationFrame(() => setHere(true));
    }).catch((e) => { console.error(e); setHere(true); });

    const move = (e: PointerEvent) => {
      const r = view.getBoundingClientRect();
      scene?.point(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    };
    const down = (e: PointerEvent) => { if ((e.target as Element).closest("a, button")) return; move(e); scene?.push(true); };
    const up = () => scene?.push(false);
    const keyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || (e.target as Element).closest?.("a, button, input, textarea")) return;
      if (scrollY > innerHeight * 0.6) return;
      e.preventDefault();
      scene?.push(true);
    };
    const keyUp = (e: KeyboardEvent) => { if (e.code === "Space") up(); };
    const resize = new ResizeObserver(size); resize.observe(view);
    const look = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); look.observe(host);
    host.addEventListener("pointermove", move); host.addEventListener("pointerdown", down);
    addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("keydown", keyDown); addEventListener("keyup", keyUp);
    return () => {
      gone = true; cancelAnimationFrame(id); resize.disconnect(); look.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("keydown", keyDown); removeEventListener("keyup", keyUp);
      scene?.dispose();
    };
  }, []);

  return (
    <section ref={box} className={css.hero}>
      <h1 className="hidden">Handfirst</h1>
      <canvas ref={canvas} className={css.canvas} aria-hidden="true" />
      <div className={css.say}>
        <p>Learn first aid with your own hands, one emergency at a time, and then try it all together in a 3D simulator</p>
      </div>
      <div className={css.go}>
        <p className={css.beat} aria-live="polite">{line}</p>
        <ButtonLink href="/learn" tone="tomato" wide>Start learning</ButtonLink>
        <ButtonLink href="/simulator" tone="butter" wide>Open the simulator</ButtonLink>
      </div>
      <div className={css.cover} data-gone={here}><div className={css.pad} role="status" aria-label="Loading" /></div>
    </section>
  );
}
