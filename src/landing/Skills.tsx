"use client";

import { useEffect, useRef, useState } from "react";
import { SKILLS } from "@/data/skills";
import { PRACTICES } from "@/practice/info";
import type { PracticeId } from "@/practice/types";
import { play } from "@/stage/play";
import type { Place, Skills as Stage } from "@/stage/scenes/skills";
import { Studio } from "@/stage/studio";
import { ActionLink } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { Switch } from "@/ui/Switch";
import { en } from "@/words/en";
import { aimAt } from "./frame";
import styles from "./Skills.module.css";

export function Skills() {
  const t = en.skills;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const [skill, setSkill] = useState<PracticeId>("compressions");
  const [place, setPlace] = useState<Place>("home");
  const wish = useRef<[PracticeId, Place]>(["compressions", "home"]);

  useEffect(() => {
    wish.current = [skill, place];
    stage.current?.show(skill, place);
  }, [skill, place]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let loop: ReturnType<typeof play> | undefined;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The people of this section arrive when the visitor comes near.
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const { Skills: Scene } = await import("@/stage/scenes/skills");
      const scene = new Scene();
      await scene.load();
      await Studio.get().prepare(scene);
      if (gone) return;
      scene.show(...wish.current, true);
      stage.current = scene;
      loop = play(
        c,
        scene,
        (dt) => scene.tick(dt, still),
        (w, h) => {
          // On a wide page the canvas starts further left than the people, so that the floor has no edge.
          const extra = w > 700 ? innerWidth * 0.2 : 0;
          aimAt(scene.camera, { x: extra, y: 0, w: w - extra, h }, w, h);
        },
      );
      c.dataset.ready = "true";
    }, { rootMargin: "900px" });
    near.observe(c);
    return () => {
      gone = true;
      near.disconnect();
      loop?.stop();
    };
  }, []);

  const now = t.of[skill];
  return (
    <section id="skills" className={styles.skills} aria-labelledby="skills-title">
      <header className={styles.head}>
        <h2 id="skills-title">{t.title}</h2>
        <p>{t.line}</p>
      </header>
      <ul className={styles.list}>
        {SKILLS.map((s) => {
          const words = t.of[s.id];
          const open = s.id === skill;
          return (
            <li key={s.id} data-open={open || undefined}>
              <h3>
                <button type="button" aria-expanded={open} aria-controls={`skill-${s.id}`} onClick={() => setSkill(s.id)}>
                  {words.name}
                </button>
              </h3>
              <div className={styles.more} id={`skill-${s.id}`} inert={!open}>
                <div>
                  <p>{words.what}</p>
                  <SourceLine of={s.sources} />
                  {s.lesson && (
                    <ActionLink href={s.lesson} tone="paper" small>
                      {t.open}
                    </ActionLink>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className={styles.stage}>
        <canvas ref={canvas} role="img" aria-label={`${now.name}. ${place === "person" ? now.what : now.things}`} />
        <Switch
          label={t.title}
          value={place}
          onChange={setPlace}
          options={[
            ["person", t.person],
            ["home", t.home],
          ]}
        />
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{t.home}</dt>
          <dd>{now.things}</dd>
        </div>
        {PRACTICES[skill] && (
          <>
            <div>
              <dt>{t.counts}</dt>
              <dd>{now.checks}</dd>
            </div>
            <div>
              <dt>{t.cannot}</dt>
              <dd>{now.cannot}</dd>
            </div>
          </>
        )}
      </dl>
    </section>
  );
}
