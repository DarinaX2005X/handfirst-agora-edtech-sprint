"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Lesson } from "@/lessons/types";
import { keep, runs } from "@/lib/runs";
import { wakeSound } from "@/lib/sound";
import { loadExample, say } from "@/practice";
import { PRACTICES } from "@/practice/info";
import { usePractice } from "@/practice/react";
import type { Practice as Session, PracticeId, PracticeState, Recording, Way } from "@/practice/types";
import { Action } from "@/ui/Action";
import { Board } from "@/ui/Board";
import { ExamplePicture } from "@/ui/ExamplePicture";
import { drawLines } from "@/ui/lines";
import { useText, useWords } from "@/words";
import styles from "./Practice.module.css";
import { Result } from "./Result";

type Mode = Way | "example";

const isPhone = () => matchMedia("(pointer: coarse)").matches;
const never = () => () => undefined;

/** The practice of a lesson, when code can check it. */
export const practiceOf = (lesson: Lesson): PracticeId | null =>
  lesson.id in PRACTICES ? (lesson.id as PracticeId) : null;

/** The practice at the end of a lesson: choose how to be watched, do it, and see what was measured. */
export function Practice({ lesson, id, onCover }: { lesson: Lesson; id: PracticeId; onCover: (covered: boolean) => void }) {
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => {
    onCover(mode !== null);
    return () => onCover(false);
  }, [mode, onCover]);
  const back = () => setMode(null);
  if (!mode) return <Choice lesson={lesson} id={id} pick={setMode} />;
  if (mode === "example") return <Example id={id} back={back} />;
  if (mode === "phone") return <UnderCushion id={id} back={back} />;
  return <Camera id={id} back={back} />;
}

function Choice({ lesson, id, pick }: { lesson: Lesson; id: PracticeId; pick: (mode: Mode) => void }) {
  const words = useWords();
  const text = useText();
  const t = words.practice;
  const phone = useSyncExternalStore(never, isPhone, () => false);
  const info = PRACTICES[id]!;
  const start = (mode: Mode) => {
    if (mode !== "example") wakeSound();
    pick(mode);
  };
  return (
    <div className={styles.choice}>
      <h1>{t.title}</h1>
      <p>
        {text(lesson.home.prepare)} {t.line} {text(lesson.home.safety)}
      </p>
      <ul className={styles.ways}>
        {info.ways.includes("camera") && (
          <li>
            <Action wide onClick={() => start("camera")}>
              {t.camera}
            </Action>
            <p>
              {t.cameraLine} {t.private} {t.loads} {info.loads} {t.mb}.
            </p>
          </li>
        )}
        {info.ways.includes("phone") && (
          <li>
            {phone ? (
              <Action wide tone="floor" onClick={() => start("phone")}>
                {t.phone}
              </Action>
            ) : (
              <h2>{t.phone}</h2>
            )}
            <p>{t.phoneLine}</p>
          </li>
        )}
      </ul>
      <button type="button" className={styles.link} onClick={() => start("example")}>
        {t.example}
      </button>
    </div>
  );
}

type Frame = {
  practice: Session;
  state: PracticeState;
  picture: ReactNode;
  back: () => void;
  example?: boolean;
  aspect?: number;
  cover?: ReactNode;
};

/** Frame of every running practice: the board, the button that ends it, and the result afterwards. */
function Running({ practice, state, picture, back, example, aspect, cover }: Frame) {
  const words = useWords();
  const t = words.practice;
  const [earlier] = useState(() => (example ? undefined : runs().filter((r) => r.practice === practice.info.id).at(-1)));
  const kept = useRef<unknown>(null);
  useEffect(() => {
    if (example || !state.result || kept.current === state.result) return;
    kept.current = state.result;
    if (state.result.reps.length >= 10) keep(state.result);
  }, [state.result, example]);

  if (state.stage === "finished" && state.result)
    return <Result result={state.result} example={example} earlier={earlier} again={() => void practice.again()} back={back} />;
  return (
    <div className={styles.running}>
      <Board
        practice={practice}
        state={state}
        picture={picture}
        note={example ? words.camera.note : undefined}
        aspect={aspect}
        sound={!example}
        cover={cover}
      />
      <div className={styles.below}>
        <button type="button" className={styles.link} onClick={back}>
          {t.other}
        </button>
        {state.stage === "doing" && (
          <Action tone="paper" onClick={() => practice.stop()}>
            {t.stop}
          </Action>
        )}
      </div>
    </div>
  );
}

function Example({ id, back }: { id: PracticeId; back: () => void }) {
  const [example, setExample] = useState<Recording | null>(null);
  useEffect(() => {
    let live = true;
    loadExample(id).then(
      (r) => live && setExample(r),
      (e) => console.error(e),
    );
    return () => {
      live = false;
    };
  }, [id]);
  return example ? <Played id={id} example={example} back={back} /> : <div className={styles.running} />;
}

function Played({ id, example, back }: { id: PracticeId; example: Recording; back: () => void }) {
  const { practice, state } = usePractice(id, { replay: example });
  return (
    <Running
      practice={practice}
      state={state}
      back={back}
      example
      picture={<ExamplePicture practice={practice} onNear={() => void practice.start()} />}
    />
  );
}

function Camera({ id, back }: { id: PracticeId; back: () => void }) {
  const t = useWords().practice;
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const options = useMemo(() => ({ way: "camera" as const, video }), [video]);
  const { practice, state } = usePractice(id, options);
  const lines = useRef<HTMLCanvasElement>(null);
  const [aspect, setAspect] = useState(16 / 9);
  useEffect(() => {
    if (video) void practice.start();
  }, [practice, video]);
  useEffect(() => {
    let flash = 0;
    let before = 0;
    let bent = false;
    const off = [
      practice.onEvent((e) => {
        if (e.type === "rep") flash = 1;
      }),
      practice.onState((s) => {
        bent = s.readings.find((r) => r.id === "arms")?.stands === "below";
      }),
      practice.onSight((s) => {
        setAspect(s.aspect);
        flash = Math.max(0, flash - (s.at - before) / 250);
        before = s.at;
        if (!lines.current) return;
        drawLines(lines.current, {
          arms: s.arms.filter((a) => a.sure > 0.5).map((a) => a.points),
          thing: s.thing,
          places: s.places,
          bent,
          flash,
        });
      }),
    ];
    return () => off.forEach((f) => f());
  }, [practice]);
  const failed = state.stage === "failed";
  const cover =
    state.stage === "asking" ? t.asking : state.stage === "loading" ? t.loading : failed ? say.failure[state.failure ?? "broken"] : null;
  return (
    <Running
      practice={practice}
      state={state}
      back={back}
      aspect={aspect}
      cover={
        cover && (
          <Cover
            text={cover}
            part={state.stage === "loading" ? state.loading : undefined}
            act={failed ? { text: t.again, run: () => void practice.start() } : undefined}
          />
        )
      }
      picture={
        <div className={styles.mirror}>
          <video ref={setVideo} muted playsInline />
          <canvas ref={lines} aria-hidden="true" />
        </div>
      }
    />
  );
}

function UnderCushion({ id, back }: { id: PracticeId; back: () => void }) {
  const words = useWords();
  const t = words.practice;
  const options = useMemo(() => ({ way: "phone" as const }), []);
  const { practice, state } = usePractice(id, options);
  const idle = state.stage === "idle";
  const failed = state.stage === "failed";
  return (
    <Running
      practice={practice}
      state={state}
      back={back}
      aspect={1}
      cover={
        (idle || failed) && (
          <Cover
            text={idle ? t.under : say.failure[state.failure ?? "broken"]}
            act={{ text: idle ? words.lesson.begin : t.again, run: () => void practice.start() }}
          />
        )
      }
      picture={<div className={styles.under}>{state.stage !== "doing" && !idle && <p>{t.under}</p>}</div>}
    />
  );
}

/** Lies over the picture while there is nothing to see in it. */
function Cover({ text, part, act }: { text: string; part?: number; act?: { text: string; run: () => void } }) {
  return (
    <div className={styles.cover} role="status">
      <p>{text}</p>
      {part !== undefined && (
        <div className={styles.part}>
          <i style={{ transform: `scaleX(${Math.max(0.03, part)})` }} />
        </div>
      )}
      {act && (
        <Action tone="paper" onClick={act.run}>
          {act.text}
        </Action>
      )}
    </div>
  );
}
