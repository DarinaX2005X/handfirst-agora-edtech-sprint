"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { CardClock } from "@/game/engine/clock";
import { Air } from "@/game/engine/air";
import { Field } from "@/game/engine/field";
import { groundOf } from "@/game/engine/ground";
import { LAYER } from "@/game/engine/layers";
import { feel, Picture } from "@/game/engine/picture";
import { sky } from "@/game/engine/sky";
import { WorldPaint } from "@/game/engine/world";
import { saigon } from "@/game/places/saigon";
import { Crowd, face } from "@/game/people/crowd";
import { FIGURES, loadFigure, type Figure, type FigureName } from "@/game/people/figures";
import { ME } from "@/game/people/look";
import { ends, POSES, type PoseName } from "@/game/people/poses";
import { mix, stance } from "@/game/people/rig";

export function Lab() {
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let gone = false;
    (async () => {
      const q = new URLSearchParams(location.search);
      const picture = new Picture();
      canvas.current!.append(picture.studio.canvas);
      if (q.get("clock")) picture.clock = new CardClock(picture.renderer.getContext());
      const here = q.get("place") !== "0";
      const air = new Air(here ? saigon.mood : {
        keyFrom: [0.55, 0.8, 0.75], key: "#FFD9A6", keyPower: 0.95, skyLight: "#6F86D6", groundLight: "#5A3F6E", shadePower: 1.1,
        rimFrom: [-0.6, 0.5, -0.8], rim: "#8FC4FF", hazeWarm: "#E8795A", hazeCold: "#2C3F78", glowTo: [-1, -0.25], hazeAt: 60, zenith: "#1B2A63", cloudLit: "#FF9E7A", cloudShade: "#5A4A8A",
      });
      const field = new Field(air, here ? saigon.lit : { x: -30, z: -16, w: 60, d: 36 }, here ? saigon.lamps : [{ at: [-3, 3, 2], color: "#FFB45E", power: 1, reach: 2 }, { at: [3, 3, -1], color: "#6FF2D0", power: 0.8, reach: 1.6 }]);
      field.prepare(picture.renderer);
      const scene = new THREE.Scene();
      scene.add(sky(air));
      if (here) {
        await Promise.all([document.fonts.load("800 60px 'Phudu Variable'", "Nhà thuốc Cơm tấm Sườn"), document.fonts.load("700 60px 'Signika Variable'", "NGUYỄN TRÃI")]);
        const t0 = performance.now();
        saigon.build(scene, new WorldPaint(air), air);
        console.info("built", Math.round(performance.now() - t0));
        scene.add(groundOf(air, saigon.floors, saigon.paving, saigon.marks, picture.mirror));
      } else scene.add(groundOf(air, [{ x0: -30, z0: -20, x1: 30, z1: 20, y: 0, kind: "pavement" }], { tile: { deep: "#1E2F55", mid: "#27396A", high: "#33487E", hot: "#FF8A6A", dark: "#17244A" }, road: "#23284A", concrete: "#3A4170", paintLine: "#E8E4F0", wet: 0.35 }, "", picture.mirror));
      const figures = new Map<FigureName, Figure>();
      await Promise.all(FIGURES.map(async (n) => figures.set(n, await loadFigure(n))));
      const crowd = new Crowd(air, figures);
      scene.add(crowd.group);
      const names = (q.get("who")?.split(",") as FigureName[]) ?? FIGURES.filter((f) => f !== "me" && f !== "man-bare");
      const poses = (q.get("pose")?.split(",") as PoseName[]) ?? ["stand"];
      const rows = names.map(() => crowd.enter(ME));
      const camera = new THREE.PerspectiveCamera(Number(q.get("fov") ?? 40), 1, 0.05, 200);
      const n = (k: string, d: number) => Number(q.get(k) ?? d);
      const s = stance();
      const f = face();
      f.jaw = n("jaw", 0.05);
      f.blink = n("blink", 0);
      f.worry = n("worry", 0);
      f.raise = n("raise", 0);
      f.smile = n("smile", 0);
      f.pale = n("pale", 0);
      f.gazeX = n("gx", 0);
      const mood = feel();
      mood.blur = n("blur", 0);
      mood.focus = n("focus", 4);
      mood.narrow = n("narrow", 0);
      if (q.get("aa") === "4") picture.samples = 4;
      const times: number[] = [];
      let before = 0;
      (window as unknown as { times: number[] }).times = times;
      const frame = (now: number) => {
        if (gone) return;
        times.push(now - before);
        before = now;
        requestAnimationFrame(frame);
        const c = canvas.current!;
        const k = n("scale", 1);
        picture.size(c.clientWidth * k, c.clientHeight * k);
        camera.aspect = c.clientWidth / c.clientHeight;
        camera.updateProjectionMatrix();
        camera.position.set(n("x", 0), n("y", 1.4), n("z", 6));
        camera.lookAt(n("tx", 0), n("ty", 1), n("tz", 0));
        air.uniforms.time.value = now / 1000;
        field.begin();
        crowd.begin();
        names.forEach((name, i) => {
          const pose = poses[i % poses.length];
          const [a, b] = ends(pose in POSES ? pose : "stand");
          mix(a, b, 0.5 + 0.5 * Math.sin(now / 600 + i), s);
          const figure = figures.get(name)!;
          const root = { x: n("px", 0) + (i - (names.length - 1) / 2) * n("gap", 0.8), y: 0, z: n("pz", 0), yaw: n("yaw", 0), size: name === "kid" ? 0.72 : 1, head: name === "kid" ? 1.24 : 1 };
          crowd.write(rows[i], figure, s, root, f, 1, 0, 0, [0, 1, 0]);
          crowd.show(rows[i], figure, n("level", 0), LAYER.eye);
          crowd.show(rows[i], figure, 1, LAYER.shadow);
          crowd.show(rows[i], figure, 2, LAYER.mirror);
        });
        crowd.end();
        picture.render({ scene, camera, air, field, centre: new THREE.Vector3(n("cx", n("px", 0)), 0.5, n("cz", n("pz", 0))) }, mood, now / 1000);
        document.documentElement.dataset.ready = "1";
        (window as unknown as { info: object }).info = { ...picture.renderer.info.render, w: picture.width, h: picture.height, card: picture.clock?.spent };
      };
      requestAnimationFrame(frame);
    })();
    return () => {
      gone = true;
    };
  }, []);
  return <div ref={canvas} style={{ position: "fixed", inset: 0, overflow: "hidden" }} />;
}
