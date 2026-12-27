"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Lesson } from "@/lessons/types";
import { chime, wakeSound } from "@/lib/sound";
import { loadExample } from "@/practice";
import { PRACTICES } from "@/practice/info";
import { usePractice } from "@/practice/react";
import type { FailureCode, Practice as Session, PracticeId, PracticeState, Recording } from "@/practice/types";
import { Action, ActionLink } from "@/ui/Action";
import { Board } from "@/ui/Board";
import { ExamplePicture } from "@/ui/ExamplePicture";
import { drawLines } from "@/ui/lines";
import { useText, useWords } from "@/words";
import { useSay } from "@/words/say";
import { ByBeat } from "./ByBeat";
import { CameraSession } from "./camera";
import { Led } from "./Led";
import styles from "./Practice.module.css";
import { Result } from "./Result";
import { voice } from "@/voice";
import { Sheet } from "./Sheet";
import { Shown } from "./Shown";
import { Square } from "./Square";

/** `beat` measures nothing: it keeps the time for somebody whose hands nothing here can see. */
type Way = "camera" | "phone" | "led" | "example" | "beat";
type Mode = { way: "camera"; session: CameraSession } | { way: Exclude<Way, "camera"> };
type Pick = (way: Way) => void;

const isPhone = () => matchMedia("(pointer: coarse)").matches;
const never = () => () => undefined;
const BEATS: PracticeId[] = ["compressions", "child-compressions", "baby-compressions"];
const WITHOUT_EXAMPLE: PracticeId[] = ["baby-compressions", "abdominal-thrusts"];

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
  const back = useCallback(() => setMode(null), []);
  /** Only ever called by a press: this is where the camera goes on. */
  const pick: Pick = (way) => {
    if (way !== "example") {
      wakeSound();
      voice().unlock();
    }
    setMode(way === "camera" ? { way, session: CameraSession.open(id) } : { way });
  };
  if (!mode) return <Choice lesson={lesson} id={id} pick={pick} />;
  if (mode.way === "camera") return <Camera id={id} session={mode.session} back={back} pick={pick} />;
  if (mode.way === "example") return <Example id={id} back={back} />;
  if (mode.way === "led") return <Led id={id} back={back} />;
  if (mode.way === "beat") return <ByBeat id={id} back={back} />;
  return <UnderCushion id={id} back={back} pick={pick} />;
}

function Choice({ lesson, id, pick }: { lesson: Lesson; id: PracticeId; pick: Pick }) {
  const words = useWords();
  const text = useText();
  const say = useSay();
  const t = words.practice;
  const phone = useSyncExternalStore(never, isPhone, () => false);
  const info = PRACTICES[id]!;
  return (
    <div className={styles.choice}>
      <h1>{t.title}</h1>
      <p>
        {text(lesson.home.prepare)} {text(lesson.home.safety)}
      </p>
      <ul className={styles.things}>
        {info.things.map((thing) => (
          <li key={thing}>{say.thing[thing]}</li>
        ))}
      </ul>
      <ul className={styles.ways}>
        {info.ways.includes("camera") ? (
          <li>
            <Action wide size="large" onClick={() => pick("camera")}>
              {t.camera}
            </Action>
            <p>
              {id === "baby-compressions" ? t.cameraClose : phone ? t.cameraPhone : t.cameraLine} {t.private} {t.loads} {info.loads} {t.mb}.
            </p>
          </li>
        ) : (
          <li>
            <Action wide size="large" onClick={() => pick("led")}>
              {t.led}
            </Action>
            <p>{t.ledLine}</p>
          </li>
        )}
        {info.ways.includes("phone") && (
          <li>
            {phone ? (
              <Action wide size="large" tone="floor" onClick={() => pick("phone")}>
                {t.phoneHere}
              </Action>
            ) : (
              <>
                <Square />
                <h2>{t.phone}</h2>
              </>
            )}
            <p>{phone ? t.phoneHereLine : t.phoneLine}</p>
          </li>
        )}
      </ul>
      <p className={styles.more}>
        {!WITHOUT_EXAMPLE.includes(id) && (
          <button type="button" className={styles.link} onClick={() => pick("example")}>
            {t.example}
          </button>
        )}
        {info.ways.includes("camera") && info.ways.includes("led") && (
          <button type="button" className={styles.link} onClick={() => pick("led")}>
            {t.ledToo}
          </button>
        )}
        {BEATS.includes(id) && (
          <button type="button" className={styles.link} onClick={() => pick("beat")}>
            {t.beat}
          </button>
        )}
      </p>
    </div>
  );
}

/** The end of a lesson whose movements nothing here can check: how to practise them all the same. */
export function AtHome({ lesson }: { lesson: Lesson }) {
  const t = useWords().practice;
  const text = useText();
  return (
    <div className={styles.choice} data-home="">
      <h1>{t.title}</h1>
      <p>{text(lesson.home.prepare)}</p>
      <ul className={styles.things}>
        <li>{text(lesson.home.things)}</li>
      </ul>
      <p>{text(lesson.home.safety)}</p>
      <p>{t.alone}</p>
      <div>
        <ActionLink href="/#skills" size="large" wide>
          {t.next}
        </ActionLink>
      </div>
    </div>
  );
}

type Frame = {
  practice: Session;
  state: PracticeState;
  picture: ReactNode;
  back: () => void;
  /** The press on "once more". */
  again?: () => void;
  /** The press on "finish". */
  stop?: () => void;
  example?: boolean;
  aspect?: number;
  cover?: ReactNode;
  /** Said for as long as the camera is on. */
  live?: boolean;
};

/** Frame of every running practice: the board, the button that ends it, and the result afterwards. */
function Running({ practice, state, picture, back, again, stop, example, aspect, cover, live }: Frame) {
  const words = useWords();
  const t = words.practice;

  if (state.stage === "finished" && state.result) {
    const once = again ?? (() => void practice.again());
    return example ? <Shown result={state.result} again={once} back={back} /> : <Result result={state.result} again={once} back={back} />;
  }
  return (
    <div className={styles.running}>
      <Board
        practice={practice}
        state={state}
        picture={picture}
        fit
        aspect={aspect}
        sound={!example}
        cover={cover}
        live={live ? t.live : example ? words.camera.note : undefined}
        foot={
          <>
            {state.stage === "doing" && (
              <Action tone="paper" small onClick={stop ?? (() => practice.stop())}>
                {t.stop}
              </Action>
            )}
            <button type="button" onClick={back}>
              {live ? t.off : t.other}
            </button>
          </>
        }
      />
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
  const lines = useSightLines(practice);
  const drawn = id === "compressions";
  // A recording asks for nothing and opens nothing, so it may begin by itself.
  useEffect(() => {
    if (!drawn) void practice.start();
  }, [practice, drawn]);
  return (
    <Running
      practice={practice}
      state={state}
      back={back}
      example
      // Hardly begun, there is nothing to tell about it.
      stop={() => (short(state) ? back() : practice.stop())}
      aspect={drawn ? undefined : example.aspect}
      picture={
        drawn ? (
          <ExamplePicture practice={practice} onNear={() => void practice.start()} />
        ) : (
          <div className={styles.sight}>
            <canvas ref={lines} aria-hidden="true" />
          </div>
        )
      }
    />
  );
}

/** An example that was stopped before five movements, or before five seconds of holding. */
const short = (s: PracticeState) => {
  const first = s.readings[0];
  return !first || (first.value ?? 0) < 5;
};

/** Draws what the code sees: arms, hands, the thing and the places where something belongs. */
function useSightLines(practice: Session, told?: (aspect: number) => void) {
  const lines = useRef<HTMLCanvasElement>(null);
  const tell = useRef(told);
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
        tell.current?.(s.aspect);
        flash = Math.max(0, flash - (s.at - before) / 250);
        before = s.at;
        if (!lines.current) return;
        drawLines(lines.current, {
          arms: s.arms.filter((a) => a.sure > 0.5).map((a) => a.points),
          hands: s.hands.filter((h) => h.sure > 0.5).map((h) => h.points),
          thing: s.thing,
          places: s.places,
          head: s.head,
          bent,
          flash,
        });
      }),
    ];
    return () => off.forEach((f) => f());
  }, [practice]);
  return lines;
}

function useSessionState(practice: Session): PracticeState {
  return useSyncExternalStore(
    useCallback((changed: () => void) => practice.onState(changed), [practice]),
    () => practice.state,
    () => practice.state,
  );
}

/** Shows a session that a press has opened. This screen never opens the camera by itself, and leaving it ends the session. */
function Camera({ id, session, back, pick }: { id: PracticeId; session: CameraSession; back: () => void; pick: Pick }) {
  const say = useSay();
  const { practice, video } = session;
  const state = useSessionState(practice);
  const place = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(16 / 9);
  const lines = useSightLines(practice, setAspect);
  const { stage } = state;
  const board = stage !== "finished";
  useEffect(() => {
    if (board) place.current?.prepend(video);
  }, [video, board]);
  useEffect(() => {
    const off = session.onEnd(back);
    return () => {
      off();
      session.end();
    };
  }, [session, back]);
  return (
    <Running
      practice={practice}
      state={state}
      back={back}
      again={() => session.again()}
      stop={() => session.stop()}
      live={stage === "loading" || stage === "placing" || stage === "ready" || stage === "doing"}
      aspect={aspect}
      cover={
        stage === "failed" ? (
          <Stuck text={say.failure[state.failure ?? "broken"]} why={state.failure} id={id} retry={() => session.again()} pick={pick} />
        ) : stage === "asking" || stage === "loading" ? (
          <GetReady id={id} asking={stage === "asking"} part={stage === "loading" ? state.loading : 0} />
        ) : null
      }
      picture={
        <div className={styles.mirror} ref={place}>
          <canvas ref={lines} aria-hidden="true" />
        </div>
      }
    />
  );
}

function UnderCushion({ id, back, pick }: { id: PracticeId; back: () => void; pick: Pick }) {
  const words = useWords();
  const say = useSay();
  const t = words.practice;
  const options = useMemo(() => ({ way: "phone" as const }), []);
  const { practice, state } = usePractice(id, options);
  const idle = state.stage === "idle";
  const { stage } = state;
  const lies = stage === "placing" || stage === "ready" || stage === "doing";
  const over = stage === "finished";
  useEffect(() => {
    if (over) chime("over");
  }, [over]);
  return (
    <>
    {lies && <Sheet state={state} stop={() => practice.stop()} />}
    <Running
      practice={practice}
      state={state}
      back={back}
      aspect={1}
      cover={
        idle ? (
          <div className={styles.cover}>
            <p>{t.under}</p>
            <p>{t.tones}</p>
            <Action tone="paper" onClick={() => void practice.start()}>
              {words.lesson.begin}
            </Action>
          </div>
        ) : state.stage === "failed" ? (
          <Stuck text={say.failure[state.failure ?? "broken"]} why={state.failure} id={id} retry={() => void practice.start()} pick={pick} />
        ) : null
      }
      picture={<div className={styles.under} />}
    />
    </>
  );
}

/** While the browser asks and the eyes of the site arrive: how to sit so that they will see enough. */
function GetReady({ id, asking, part }: { id: PracticeId; asking: boolean; part: number }) {
  const t = useWords().practice;
  const tips = id === "baby-compressions" ? t.tipsClose : t.tips;
  return (
    <div className={styles.cover} role="status">
      <h2>{asking ? t.asking : t.loading}</h2>
      <ol>
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ol>
      <div className={styles.part}>
        <i style={{ transform: `scaleX(${Math.max(0.04, part)})` }} />
      </div>
    </div>
  );
}

/** Something keeps the practice from starting. There is always another way on. */
function Stuck({ text, why, id, retry, pick }: { text: string; why: FailureCode | null; id: PracticeId; retry: () => void; pick: Pick }) {
  const t = useWords().practice;
  const hopeless = why === "camera-missing" || why === "motion-missing";
  return (
    <div className={styles.cover} role="alert">
      <p>{text}</p>
      <div className={styles.outs}>
        {/* Also without a camera: somebody may have plugged one in just now. A phone without sensors gets none. */}
        {why !== "motion-missing" && (
          <Action tone={hopeless ? "wall" : "paper"} onClick={retry}>
            {t.retry}
          </Action>
        )}
        {BEATS.includes(id) && (
          <Action tone={hopeless ? "paper" : "wall"} onClick={() => pick("beat")}>
            {t.beat}
          </Action>
        )}
        {!WITHOUT_EXAMPLE.includes(id) && (
          <Action tone="wall" onClick={() => pick("example")}>
            {t.example}
          </Action>
        )}
      </div>
    </div>
  );
}
