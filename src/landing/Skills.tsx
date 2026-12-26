"use client";

import { useEffect, useRef, useState } from "react";
import { lessonAt } from "@/data/open";
import { SKILLS } from "@/data/skills";
import { useLeft } from "@/lib/left";
import { PRACTICES } from "@/practice/info";
import type { PracticeId } from "@/practice/types";
import type { Place, Skills as Stage } from "@/stage/scenes/skills";
import { kept } from "@/stage/keep";
import { stillWanted, useStage } from "@/stage/useStage";
import { ActionLink } from "@/ui/Action";
import { SourceLine } from "@/ui/SourceLine";
import { Switch } from "@/ui/Switch";
import { useWords } from "@/words";
import { Way } from "@/words/way";
import { aimAt } from "./frame";
import { Skills as Scene } from "./scenes";
import styles from "./Skills.module.css";

/** Lessons for which nothing can check a practice yet. */
const MORE = ["baby-choking", "recovery-position"] as const;

export function Skills() {
  const t = useWords().skills;
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [skill, setSkill] = useState<PracticeId>("compressions");
  const [place, setPlace] = useState<Place>("home");
  useLeft("skill", skill, setSkill);
  useLeft("place", place, setPlace);
  const wish = useRef<[PracticeId, Place]>(["compressions", "home"]);

  useEffect(() => {
    wish.current = [skill, place];
    stage.current?.show(skill, place);
  }, [skill, place]);

  useStage(
    "skills",
    canvas,
    async () => {
      const scene = await kept("skills", async () => {
        const s = new Scene();
        await s.load();
        return s;
      });
      const still = stillWanted();
      return {
        scene,
        frame: (dt) => scene.tick(dt, still),
        fit: (w, h) => {
          // On a wide page the canvas starts further left than the people, so that the floor has no edge.
          const extra = w > 700 ? innerWidth * 0.2 : 0;
          aimAt(scene.camera, { x: extra, y: 0, w: w - extra, h }, w, h);
        },
        states: SKILLS.flatMap(({ id }) =>
          (["person", "home"] as const).map((place) => () => {
            scene.show(id, place, true);
            scene.tick(0.5);
          }),
        ).concat(() => scene.show(...wish.current, true)),
      };
    },
    (scene) => {
      scene.show(...wish.current, true);
      stage.current = scene;
    },
  );

  const now = t.of[skill];
  const chosen = SKILLS.find((s) => s.id === skill)!;
  const lesson = lessonAt(chosen.id);
  return (
    <section id="skills" className={styles.skills} aria-labelledby="skills-title">
      <header className={styles.head}>
        <h2 id="skills-title">{t.title}</h2>
        <p>{t.line}</p>
      </header>
      <ul className={styles.list} role="tablist" aria-label={t.title} aria-orientation="vertical">
        {SKILLS.map((s) => (
          <li key={s.id} role="presentation">
            <button
              type="button"
              role="tab"
              id={`tab-${s.id}`}
              aria-selected={s.id === skill}
              aria-controls="skill"
              onClick={() => {
                setSkill(s.id);
                // On a phone the list stands below the picture that it changes.
                const box = view.current;
                if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start", behavior: stillWanted() ? "auto" : "smooth" });
              }}
            >
              {t.of[s.id].name}
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.stage} ref={view}>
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
      <div className={styles.about} id="skill" role="tabpanel" aria-labelledby={`tab-${skill}`}>
        <div key={skill}>
          <p className={styles.what}>{now.what}</p>
          <SourceLine of={chosen.sources} />
          {lesson && (
            <ActionLink href={lesson} tone="paper" small>
              {t.open}
            </ActionLink>
          )}
        </div>
        <dl key={`${skill}-facts`}>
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
                <dt>{t.yours}</dt>
                <dd>{now.yours}</dd>
              </div>
            </>
          )}
        </dl>
      </div>
      <p className={styles.also}>
        <span>{t.also}</span>
        {MORE.map((id) => (
          <Way key={id} href={lessonAt(id)!}>
            {t.more[id]}
          </Way>
        ))}
      </p>
    </section>
  );
}
