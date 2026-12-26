"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lesson } from "@/lessons/types";
import type { LessonScene } from "@/stage/scenes/room";
import { mark } from "@/lib/learned";
import { leave, stayAt, stays } from "@/lib/steps";
import { early } from "@/stage/early";
import { kept, warmUp } from "@/stage/keep";
import { insideScene, insideStates, watchScene, watchStates } from "@/stage/ready";
import { stillWanted, useStage } from "@/stage/useStage";
import { Action } from "@/ui/Action";
import { LangSwitch } from "@/ui/LangSwitch";
import { Mark } from "@/ui/Mark";
import { Menu } from "@/ui/Menu";
import { Opening } from "@/ui/Opening";
import { SourceLine } from "@/ui/SourceLine";
import { useText, useWords } from "@/words";
import { Way } from "@/words/way";
import styles from "./Lesson.module.css";
import { Aloud } from "./Aloud";
import { More } from "./More";
import { Onward } from "./Onward";
import { AtHome, Practice, practiceOf } from "./Practice";
import { Room } from "./room";
import { CAST, HOLD, ROOMS } from "./rooms";
import { Task } from "./tasks";

/** One lesson: its steps in one continuous scene, and the practice at the end of them. */
export function LessonScreen({ lesson }: { lesson: Lesson }) {
  early(...(CAST[lesson.id] ?? []));
  const words = useWords();
  const say = useText();
  const t = words.lesson;
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [room, setRoom] = useState<LessonScene | null>(null);
  const [at, setAt] = useState(0);
  /** The same, for the picture that becomes ready later than the words. */
  const here = useRef(0);
  const goTo = useRef<(to: number) => void>(() => undefined);
  /** The board of the practice lies over the room. */
  const [covered, setCovered] = useState(false);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const practice = practiceOf(lesson);
  /** After the steps comes the practice, or what one can do at home where nothing can check it. */
  const last = lesson.steps.length;
  const step = at < lesson.steps.length ? lesson.steps[at] : null;
  const pictureAt = (i: number) => lesson.steps[i]?.picture ?? HOLD[lesson.id]!;

  useStage(
    "lesson",
    canvas,
    async () => {
      await document.fonts.load("800 60px 'Phudu Variable'");
      const scene = await kept(`lesson ${lesson.id}`, async () => {
        const s = await ROOMS[lesson.id]!();
        await s.load();
        return s;
      });
      // The body from the inside and the board belong to this page as well.
      if (lesson.steps.some((s) => s.picture === "inside")) {
        const inside = await insideScene();
        await warmUp(inside, insideStates(inside));
      }
      const watch = await watchScene();
      await warmUp(watch, watchStates(watch));
      const still = stillWanted();
      return {
        scene,
        frame: (dt) => scene.tick(dt, still),
        states: scene.states(),
      };
    },
    (scene) => {
      setRoom(scene);
      const picture = pictureAt(here.current);
      if (here.current && picture !== "inside") scene.show(picture, true);
    },
  );

  // From a short check one comes straight to the practice at the end, and whoever stopped in the middle goes on there.
  useEffect(() => {
    const stay = stays()[lesson.id];
    const there = location.hash === "#hands" ? last : lesson.steps.findIndex((s) => s.id === stay?.step);
    if (there >= 0) {
      here.current = there;
      setTimeout(() => {
        setAt(there);
        if (stay) setDone(new Set(stay.done.filter((id) => lesson.steps.some((s) => s.id === id))));
      }, 0);
    }
    const hands = () => location.hash === "#hands" && goTo.current(last);
    addEventListener("hashchange", hands);
    return () => removeEventListener("hashchange", hands);
  }, [last, lesson]);
  const learned = done.size >= lesson.steps.length;
  useEffect(() => {
    if (!learned) return;
    mark({ topic: lesson.id, how: "lesson", good: true });
    leave(lesson.id);
  }, [learned, lesson.id]);
  useEffect(() => {
    if (step && !learned) stayAt(lesson.id, step.id, [...done], at === 0);
  }, [step, learned, lesson.id, done, at]);

  const id = step?.id ?? "practice";
  const finish = useCallback(() => setDone((all) => (all.has(id) ? all : new Set(all).add(id))), [id]);
  const go = (to: number) => {
    const next = Math.min(last, Math.max(0, to));
    setAt(next);
    here.current = next;
    if (pictureAt(next) !== "inside") room?.show(pictureAt(next));
    window.scrollTo({ top: 0, behavior: "instant" });
    // The keyboard and the reader go along to the new step.
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  };
  useEffect(() => {
    goTo.current = go;
  });
  const ready = done.has(id);
  const names = [...lesson.steps.map((s) => ({ id: s.id, name: say(s.name) })), { id: "practice", name: practice ? t.cushion : t.home }];

  return (
    <Room.Provider value={room}>
      <Opening />
      <header className={styles.top}>
        <Way href="/" className={styles.home} aria-label={words.name}>
          <Mark size={34} />
          <span aria-hidden="true">{words.name}</span>
        </Way>
        <Way href="/lessons" className={styles.all}>
          {words.shelf.header}
        </Way>
        <div className={styles.at}>
          <LangSwitch />
          <p>{say(lesson.title)}</p>
          <Menu />
        </div>
      </header>
      <main className={styles.lesson} data-step={step ? step.picture : "practice"}>
        <canvas
          ref={canvas}
          className={styles.room}
          aria-hidden="true"
          data-off={covered || step?.picture === "inside" ? "" : undefined}
        />
        {step ? (
          <div className={styles.part} key={step.id}>
            <div>
              <h1 ref={title} tabIndex={-1}>
                {say(step.title)}
              </h1>
              <p className={styles.line}>{say(step.line)}</p>
              {step.must && <p className={styles.must}>{say(step.must)}</p>}
            </div>
            <div className={styles.do}>
              <Task task={step.task} picture={step.picture} done={finish} />
            </div>
            <div className={styles.foot}>
              {step.why || step.wrong ? (
                <details className={styles.why}>
                  <summary>{t.why}</summary>
                  {step.why && <p>{say(step.why)}</p>}
                  {step.wrong && <p>{say(step.wrong)}</p>}
                </details>
              ) : null}
              <Aloud said={step.must ? [step.line, step.must] : step.line} pack={`lesson-${lesson.id}`} />
              {step.line.sources.length > 0 && (
                <div className={styles.source}>
                  <SourceLine of={step.must ? [...new Set([...step.line.sources, ...step.must.sources])] : step.line.sources} />
                </div>
              )}
            </div>
          </div>
        ) : (
          practice ? <Practice lesson={lesson} id={practice} onCover={setCovered} /> : <AtHome lesson={lesson} />
        )}
      </main>
      <nav className={styles.way} aria-label={say(lesson.title)}>
        {at > 0 ? (
          <button type="button" className={styles.back} onClick={() => go(at - 1)}>
            {t.back}
          </button>
        ) : (
          <span />
        )}
        <ol>
          {names.map((s, i) => (
            <li key={s.id}>
              <button type="button" aria-current={i === at ? "step" : undefined} data-done={done.has(s.id) || i < at || undefined} onClick={() => go(i)}>
                <span>{s.name}</span>
              </button>
            </li>
          ))}
        </ol>
        {at < last ? (
          <Action tone={ready ? "shirt" : "floor"} onClick={() => go(at + 1)}>
            {at === 0 && step?.task.kind === "look" ? t.begin : ready ? t.next : t.skip}
          </Action>
        ) : covered ? (
          <span />
        ) : (
          // The page goes on below the practice, and nothing else says so.
          <Action tone="floor" onClick={() => document.getElementById("more-title")?.scrollIntoView({ behavior: stillWanted() ? "auto" : "smooth" })}>
            {words.more.down}
          </Action>
        )}
      </nav>
      {!step && !covered && (
        <>
          <More lesson={lesson} />
          <Onward from={lesson.id} />
        </>
      )}
    </Room.Provider>
  );
}
